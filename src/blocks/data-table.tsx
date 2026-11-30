"use client"

import { Box, ButtonGroup, Button, Checkbox, Flex, HStack, IconButton, Menu, NativeSelect, Pagination, Portal, Table, Text, useChakraContext, VisuallyHidden, type TableRootProps } from "@chakra-ui/react"
import { Fragment, useEffect, useRef, type MouseEvent, type ReactNode } from "react"
import { LuArrowDown, LuArrowUp, LuArrowUpDown, LuChevronLeft, LuChevronRight, LuEllipsis } from "react-icons/lu"

import { useUiLocale, useUiMessages } from "../i18n.js"

export type SortDirection = "asc" | "desc"

export interface DataSort {
  by: { key: string; direction: SortDirection } | null
  onChange: (by: { key: string; direction: SortDirection } | null) => void
}

export interface DataPagination {
  /** 1-based. */
  page: number
  pageSize: number
  onPageChange: (page: number) => void
  /** Shows the rows-per-page select when given; the page goes back to 1 with it. */
  onPageSizeChange?: (pageSize: number) => void
  /** Choices in the rows-per-page select; defaults to `[10, 25, 50]`. */
  pageSizes?: number[]
  /** Total rows when the server pages (`rows` is then the current page); leave out to page `rows` in the browser. */
  count?: number
}

export interface DataColumn<T> {
  key: string
  header: ReactNode
  /** The header as text, for the label in front of the value on a phone; defaults to `header` when it is a string. */
  label?: string
  /**
   * Return `null`, `undefined`, `false` or `""` when the row has no value: the
   * card on a phone then leaves out the whole line, label included, and the
   * table shows the table's `emptyCell`. The `primary` column's line stays
   * (showing `emptyCell` when it has no value), and so does one line on a card
   * that would otherwise have none. Anything else counts as a value, `0`
   * included; the table cannot see what a component renders, so return `null`
   * rather than an empty list or a component that renders nothing.
   */
  cell: (row: T) => ReactNode
  /**
   * Makes the header a sort button (needs the table's `sort`): the value rows
   * are compared by. `null` sorts last in either direction.
   */
  sortValue?: (row: T) => string | number | Date | null
  /** Amounts, quantities, prices: right-aligned with tabular figures. */
  numeric?: boolean
  /**
   * "primary": the row's name; the title of the row's card on a phone.
   * "secondary": detail that can go when space runs out; hidden below lg.
   */
  priority?: "primary" | "secondary"
  width?: string
}

export interface RowAction {
  value: string
  label: ReactNode
  icon?: ReactNode
  onSelect: () => void
  /** Destructive actions (cancel, delete, mark unpurchasable) are shown in red. */
  danger?: boolean
  disabled?: boolean
}

export interface DataTableSelection<T> {
  selected: readonly string[]
  onChange: (ids: string[]) => void
  /** Rows that cannot be picked get no checkbox. */
  canSelect?: (row: T) => boolean
}

export interface DataTableProps<T> extends Omit<TableRootProps, "children" | "rows" | "columns"> {
  rows: T[]
  columns: DataColumn<T>[]
  getRowId: (row: T) => string
  /** Checkboxes for picking rows; act on the pick with a SelectionBar. */
  selection?: DataTableSelection<T>
  /**
   * Controlled sorting for the columns with a `sortValue`: a header click goes
   * ascending, descending, then off. On a phone, where cards have no headers,
   * the table shows a sort select instead. Not applied when `pagination.count`
   * is set: the server sorts and `rows` arrive in order.
   */
  sort?: DataSort
  /** Splits the rows into pages, under the table. Picks persist across pages; the header checkbox picks the current page. */
  pagination?: DataPagination
  /** A row's actions, folded into one ⋯ menu at the end of the row. */
  rowActions?: (row: T) => RowAction[]
  /**
   * Makes the whole row clickable with a pointer, e.g. to open the record;
   * `event.metaKey`/`ctrlKey` tell a click meant for a new tab apart. Clicks
   * that do not count: on what is interactive inside the row (links, buttons,
   * inputs, the checkbox, the ⋯ menu, anything under `data-row-click-ignore`,
   * which compound widgets such as a slider need), ones that end a drag
   * selecting text, and ones that close an open menu or popover.
   *
   * Rows take no focus: keyboard and screen reader users open the record
   * through a link in the row, so keep one (usually the `primary` column).
   */
  onRowClick?: (row: T, event: MouseEvent<HTMLTableRowElement>) => void
  /** Splits the rows under group headings (e.g. by vendor), in first-seen order. */
  groupBy?: (row: T) => string
  /** Gets all of the group's rows, not just the ones on this page. */
  groupLabel?: (key: string, rows: T[]) => ReactNode
  /** Shown instead of the table when there are no rows, e.g. an EmptyState. */
  empty?: ReactNode
  /** Shown in a cell whose column has no value for the row (see `DataColumn.cell`), e.g. "—"; empty by default. */
  emptyCell?: ReactNode
  /** Names the table for screen readers. */
  "aria-label"?: string
}

type SortValue = string | number | Date | null

// Invalid dates, NaN and null all count as "no value" and sort last, whichever the direction.
function normalize(v: SortValue): string | number | null {
  const x = v instanceof Date ? v.getTime() : v
  return x === null || (typeof x === "number" && Number.isNaN(x)) ? null : x
}

function compareValues(a: SortValue, b: SortValue, collator: Intl.Collator, sign: number) {
  const x = normalize(a)
  const y = normalize(b)
  if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1
  const order = typeof x === "number" && typeof y === "number" ? x - y : collator.compare(String(x), String(y))
  return order * sign
}

function nextSort(by: DataSort["by"], key: string): DataSort["by"] {
  if (by?.key !== key) return { key, direction: "asc" }
  return by.direction === "asc" ? { key, direction: "desc" } : null
}

function groupRows<T>(rows: T[], groupBy?: (row: T) => string): [string, T[]][] {
  if (!groupBy) return [["", rows]]
  const groups = new Map<string, T[]>()
  for (const row of rows) {
    const key = groupBy(row)
    groups.set(key, [...(groups.get(key) ?? []), row])
  }
  return [...groups]
}

// Side padding of every header and body cell from md up; one value, so the columns line up.
const cellPx = "3"

// Below md the same rows lay out as cards: one DOM, so tests and screen readers see one table.
const cardRow = {
  display: { base: "block", md: "table-row" },
  borderWidth: { base: "1px", md: "0" },
  rounded: { base: "l3", md: "0" },
  px: { base: "3", md: "0" },
  py: { base: "2", md: "0" },
  mb: { base: "3", md: "0" },
  position: "relative",
} as const

const cardCell = {
  display: { base: "flex", md: "table-cell" },
  justifyContent: "space-between",
  gap: "4",
  borderBottomWidth: { base: "0", md: "1px" },
  px: { base: "0", md: cellPx },
  py: { base: "1", md: "2" },
  _before: { base: { content: "attr(data-label)", color: "fg.muted", flexShrink: 0 }, md: { content: "none" } },
} as const

// A card's name and checkbox have no label: they start at the left, with no empty label taking up the gap.
const unlabeledCell = { ...cardCell, justifyContent: "flex-start", _before: { content: "none" } } as const

// On a card the checkbox and the ⋯ button sit beside the first line instead of on lines of their own.
// Each takes a box one line high where the first line starts (the card's py 2 plus the cell's py 1),
// and centers in it, so it lines up with that line's text whatever the table's size.
const cardCorner = {
  position: { base: "absolute", md: "static" },
  top: "3",
  h: { base: "1lh", md: "auto" },
  py: { base: "0", md: "2" },
  alignItems: "center",
} as const

const cardCheckboxCell = { ...unlabeledCell, ...cardCorner, insetStart: "3" } as const

const cardActionsCell = { ...unlabeledCell, ...cardCorner, justifyContent: "flex-end", insetEnd: "1" } as const

// What a click inside a row lands on that does its own thing, so the row does not take the click as well.
// Parts with no role of their own (a slider's track, an editable's preview) need `data-row-click-ignore`.
const interactive = [
  "a[href]",
  "button",
  "input",
  "select",
  "textarea",
  "label",
  "summary",
  "audio[controls]",
  "video[controls]",
  "[contenteditable]:not([contenteditable='false'])",
  ...[
    "button",
    "link",
    "checkbox",
    "radio",
    "switch",
    "slider",
    "spinbutton",
    "combobox",
    "textbox",
    "searchbox",
    "tab",
    "option",
    "treeitem",
    "menuitem",
    "menuitemcheckbox",
    "menuitemradio",
  ].map((role) => `[role=${role}]`),
  "[data-row-click-ignore]",
].join(",")

// Open menus, popovers and selects (Chakra's, and the ones apps put in cells); tooltips close on their own and do not count.
const openOverlay = "[data-scope][data-part=content][data-state=open]:not([data-scope=tooltip]):not([data-scope=hover-card])"

function isRowOwnClick(e: MouseEvent<HTMLTableRowElement>, overlayOpenAtPress: boolean) {
  const row = e.currentTarget
  const target = e.target
  // A click outside an open menu is there to close it, not to open the row it lands on.
  if (overlayOpenAtPress) return false
  // React events bubble out of portals: a click in a row's ⋯ menu reaches the row, though the menu is not in it.
  if (!(target instanceof Element) || !row.contains(target)) return false
  const hit = target.closest(interactive)
  if (hit && row.contains(hit)) return false
  // A drag that selected text ends in a click, even when it started in another row; that is someone copying, not opening.
  return !window.getSelection()?.toString().trim()
}

const hasValue = (v: ReactNode) => v !== null && v !== undefined && v !== false && v !== ""

function sortArrow(dir: "asc" | "desc" | null) {
  return dir === "asc" ? <LuArrowUp /> : dir === "desc" ? <LuArrowDown /> : <LuArrowUpDown opacity="0.4" />
}

// The select shows the default order when `by` names a column that cannot sort.
function sortSelectValue<T>(key: string, sortable: DataColumn<T>[]) {
  return sortable.some((c) => c.key === key) ? key : ""
}

/**
 * The table for records people pick from and act on: numbers right-aligned,
 * secondary columns dropped when space runs out, a row's actions in one ⋯
 * menu, optional checkboxes and group headings, and cards instead of columns
 * on a phone.
 */
export function DataTable<T>({
  rows,
  columns,
  getRowId,
  selection,
  sort,
  pagination,
  rowActions,
  onRowClick,
  groupBy,
  groupLabel,
  empty,
  emptyCell,
  ...rest
}: DataTableProps<T>) {
  const m = useUiMessages().data
  const locale = useUiLocale()
  // Style props (margins, width…) go on the whole block; the rest (size, variant, aria-label…) on the table.
  const [blockStyle, tableProps] = useChakraContext().splitCssProps(rest)

  // Sort, then page, then group. With groupBy the groups keep their first-seen
  // order and rows sort within each, so the page still slices what the sort shows.
  const sortColumn = sort?.by && pagination?.count === undefined ? columns.find((c) => c.key === sort.by!.key && c.sortValue) : undefined
  const sorted = (() => {
    const active = sortColumn?.sortValue && sort?.by
    // Groups keep their first-seen order whether or not a sort is active, so a page never repeats a group.
    if (!active) return groupBy ? groupRows(rows, groupBy).flatMap(([, list]) => list) : rows
    const collator = new Intl.Collator(locale)
    const sign = sort.by!.direction === "asc" ? 1 : -1
    const value = sortColumn!.sortValue!
    const sortGroup = (list: T[]) => [...list].sort((a, b) => compareValues(value(a), value(b), collator, sign))
    return groupBy ? groupRows(rows, groupBy).flatMap(([, list]) => sortGroup(list)) : sortGroup(rows)
  })()

  // A group's label sees the whole group, even when its rows span pages (in server paging, only the rows it was given).
  const fullGroups = new Map(groupBy ? groupRows(sorted, groupBy) : [])

  const total = pagination ? (pagination.count ?? sorted.length) : sorted.length
  const pageSize = Math.max(1, pagination?.pageSize ?? 1)
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const page = pagination ? Math.min(Math.max(1, pagination.page), pageCount) : 1
  const pageRows = pagination && pagination.count === undefined ? sorted.slice((page - 1) * pageSize, page * pageSize) : sorted

  // A list that shrank below the current page asks the app for the last page once, not on every render.
  const paginationRef = useRef(pagination)
  useEffect(() => {
    paginationRef.current = pagination
  })
  const requestedPage = pagination?.page
  const loaded = total > 0 // an empty total is usually rows still loading; keep the requested page until they arrive
  useEffect(() => {
    if (loaded && requestedPage !== undefined && requestedPage > pageCount) paginationRef.current?.onPageChange(pageCount)
  }, [requestedPage, pageCount, loaded])

  // Whether a menu or popover was open when the press began. Read on window in the capture phase, before
  // any overlay's outside-press handling can close it, so the click that follows knows it was a closing click.
  const overlayOpenAtPress = useRef(false)
  const rowsClickable = onRowClick !== undefined
  useEffect(() => {
    if (!rowsClickable) return
    const onPress = () => {
      overlayOpenAtPress.current = document.querySelector(openOverlay) !== null
    }
    window.addEventListener("pointerdown", onPress, true)
    return () => window.removeEventListener("pointerdown", onPress, true)
  }, [rowsClickable])

  if (rows.length === 0 && empty) return <Box {...blockStyle}>{empty}</Box>

  const selected = new Set(selection?.selected ?? [])
  const selectable = selection ? pageRows.filter((r) => selection.canSelect?.(r) ?? true) : []
  const toggle = (ids: string[], on: boolean) => {
    if (!selection) return
    const next = new Set(selected)
    for (const id of ids) {
      if (on) next.add(id)
      else next.delete(id)
    }
    selection.onChange([...next])
  }
  const allState = (ids: string[]) => {
    const picked = ids.filter((id) => selected.has(id)).length
    return picked === 0 ? false : picked === ids.length ? true : "indeterminate"
  }
  // A group heading spans every column but the checkbox column, which has its own cell in that row.
  const groupSpan = columns.length + (rowActions ? 1 : 0)
  const sortable = sort ? columns.filter((c) => c.sortValue) : []
  const columnText = (c: DataColumn<T>) => c.label ?? (typeof c.header === "string" ? c.header : c.key)
  const hideSecondary = (c: DataColumn<T>) => (c.priority === "secondary" ? { hideBelow: "lg" as const } : {})

  const checkbox = (checked: boolean | "indeterminate", label: string, onChange: (on: boolean) => void) => (
    // One line high, with the box centered in it: the root's own `verticalAlign: top` would otherwise
    // leave its 16px box at the top of the 20px line, above the text beside it.
    <Checkbox.Root size="sm" h="1lh" checked={checked} onCheckedChange={(e) => onChange(e.checked === true)} aria-label={label}>
      <Checkbox.HiddenInput />
      <Checkbox.Control />
    </Checkbox.Root>
  )

  const sortByValue = sort?.by?.key ?? ""
  const sortSelect = sortable.length > 0 && sort && (
    <HStack hideFrom="md" gap="2">
      <NativeSelect.Root size="sm" flex="1">
        <NativeSelect.Field
          aria-label={m.sortBy}
          value={sortSelectValue(sortByValue, sortable)}
          onChange={(e) => {
            const key = e.currentTarget.value
            sort.onChange(key ? { key, direction: sort.by?.direction ?? "asc" } : null)
          }}
        >
          <option value="">{m.defaultOrder}</option>
          {sortable.map((c) => (
            <option key={c.key} value={c.key}>
              {m.sortBy}: {columnText(c)}
            </option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
      {sort.by && (
        <IconButton
          size="sm"
          variant="outline"
          aria-label={sort.by.direction === "asc" ? m.sortDescending : m.sortAscending}
          onClick={() => sort.onChange({ key: sort.by!.key, direction: sort.by!.direction === "asc" ? "desc" : "asc" })}
        >
          {sort.by.direction === "asc" ? <LuArrowUp /> : <LuArrowDown />}
        </IconButton>
      )}
    </HStack>
  )

  const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""))
  const sizes = pagination ? [...new Set([...(pagination.pageSizes ?? [10, 25, 50]), pageSize])].sort((x, y) => x - y) : []
  // The size select stays while some size would split the list, so a big pick can be undone.
  const pager = pagination && (total > pageSize || (pagination.onPageSizeChange && total > sizes[0]!)) && (
    <Flex gap="3" align="center" justify="space-between" wrap="wrap">
      <HStack gap="3">
        <Text textStyle="sm" color="fg.muted" fontVariantNumeric="tabular-nums">
          {fill(m.range, { from: (page - 1) * pageSize + 1, to: Math.min(page * pageSize, total), total })}
        </Text>
        {pagination.onPageSizeChange && (
          <NativeSelect.Root size="xs" w="auto">
            <NativeSelect.Field
              aria-label={m.rowsPerPage}
              value={pageSize}
              onChange={(e) => {
                pagination.onPageSizeChange!(Number(e.currentTarget.value))
                pagination.onPageChange(1)
              }}
            >
              {sizes.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        )}
      </HStack>
      {total > pageSize && (
      <Pagination.Root
        count={total}
        pageSize={pageSize}
        page={page}
        onPageChange={(e) => pagination.onPageChange(e.page)}
        translations={{
          rootLabel: m.pagination,
          prevTriggerLabel: m.previousPage,
          nextTriggerLabel: m.nextPage,
          itemLabel: ({ page: n }) => fill(m.goToPage, { page: n }),
        }}
      >
        <ButtonGroup variant="ghost" size="sm" attached={false}>
          <Pagination.PrevTrigger asChild>
            <IconButton>
              <LuChevronLeft />
            </IconButton>
          </Pagination.PrevTrigger>
          <Pagination.Items
            ellipsis={
              <IconButton as="span" variant="ghost" hideBelow="md">
                <LuEllipsis />
              </IconButton>
            }
            render={(item) => (
              <IconButton hideBelow="md" variant={{ base: "ghost", _selected: "outline" }}>
                {item.value}
              </IconButton>
            )}
          />
          <Text hideFrom="md" textStyle="sm" px="2" fontVariantNumeric="tabular-nums" aria-live="polite">
            {fill(m.pageOf, { page, pages: pageCount })}
          </Text>
          <Pagination.NextTrigger asChild>
            <IconButton>
              <LuChevronRight />
            </IconButton>
          </Pagination.NextTrigger>
        </ButtonGroup>
      </Pagination.Root>
      )}
    </Flex>
  )

  return (
    // A Box, not a Stack: the app's style props come last so they win (display, gap), and the CSS
    // `direction` property must not be read as Stack's flex direction.
    <Box display="flex" flexDirection="column" gap="3" {...blockStyle}>
    {sortSelect}
    <Table.ScrollArea>
      <Table.Root size="sm" display={{ base: "block", md: "table" }} {...tableProps}>
        {/* Header cells take the body cells' side padding (cellPx), so the checkboxes and column text line up; their vertical padding comes from the table's size. */}
        <Table.Header display={{ base: "none", md: "table-header-group" }}>
          <Table.Row>
            {selection && (
              <Table.ColumnHeader w="10" px={cellPx}>
                {selectable.length > 0 && checkbox(allState(selectable.map(getRowId)), m.selectAll, (on) => toggle(selectable.map(getRowId), on))}
              </Table.ColumnHeader>
            )}
            {columns.map((c) => {
              const dir = sort?.by?.key === c.key ? sort.by.direction : null
              return (
                <Table.ColumnHeader
                  key={c.key}
                  px={cellPx}
                  textAlign={c.numeric ? "end" : "start"}
                  w={c.width}
                  whiteSpace="nowrap"
                  color="fg.muted"
                  fontWeight="medium"
                  aria-sort={sort && c.sortValue ? (dir === "asc" ? "ascending" : dir === "desc" ? "descending" : "none") : undefined}
                  {...hideSecondary(c)}
                >
                  {sort && c.sortValue ? (
                    <Button
                      variant="plain"
                      size="sm"
                      h="auto"
                      minW="0"
                      p="0"
                      fontWeight="inherit"
                      color={dir ? "fg" : "inherit"}
                      _hover={{ color: "fg" }}
                      onClick={() => sort.onChange(nextSort(sort.by, c.key))}
                    >
                      {/* A numeric heading ends where its numbers end, so its arrow goes before the text. */}
                      {c.numeric && sortArrow(dir)}
                      {c.header}
                      {!c.numeric && sortArrow(dir)}
                    </Button>
                  ) : (
                    c.header
                  )}
                </Table.ColumnHeader>
              )
            })}
            {rowActions && <Table.ColumnHeader w="10" px={cellPx} />}
          </Table.Row>
        </Table.Header>
        <Table.Body display={{ base: "block", md: "table-row-group" }}>
          {groupRows(pageRows, groupBy).map(([key, groupRowsList]) => {
            const groupIds = groupRowsList.filter((r) => selection?.canSelect?.(r) ?? true).map(getRowId)
            return (
              <Fragment key={key}>
                {groupBy && (
                  <Table.Row display={{ base: "flex", md: "table-row" }} alignItems="center" gap="2" mb={{ base: "2", md: "0" }}>
                    {selection && (
                      <Table.Cell borderBottomWidth={{ base: "0", md: "1px" }} px={{ base: "0", md: cellPx }} py={{ md: "3" }}>
                        {groupIds.length > 0 && checkbox(allState(groupIds), m.selectAll, (on) => toggle(groupIds, on))}
                      </Table.Cell>
                    )}
                    <Table.Cell colSpan={groupSpan} fontWeight="semibold" borderBottomWidth={{ base: "0", md: "1px" }} px={{ base: "0", md: cellPx }} py={{ md: "3" }}>
                      {groupLabel ? groupLabel(key, fullGroups.get(key) ?? groupRowsList) : key}
                    </Table.Cell>
                  </Table.Row>
                )}
                {groupRowsList.map((row) => {
                  const id = getRowId(row)
                  const actions = rowActions?.(row) ?? []
                  const canPick = selection && (selection.canSelect?.(row) ?? true)
                  const values = columns.map((c) => c.cell(row))
                  // A card shows a column's line unless the column is secondary (hidden below lg) or has no value here; the primary line always stays.
                  const onCard = columns.map((c, i) => c.priority === "primary" || (c.priority !== "secondary" && hasValue(values[i])))
                  // A card with no line would be only its padding, too short for its checkbox and ⋯ button: keep the first line it can show.
                  if (!onCard.includes(true)) {
                    const fallback = columns.findIndex((c) => c.priority !== "secondary")
                    if (fallback >= 0) onCard[fallback] = true
                  }
                  const firstOnCard = onCard.indexOf(true)
                  return (
                    <Table.Row
                      key={id}
                      css={cardRow}
                      data-selected={selected.has(id) ? "" : undefined}
                      _selected={{ bg: "brand.subtle/40" }}
                      // Not Table.Root's `interactive` variant: that would light up the group headings too.
                      // A light hover, so the ⋯ button's darker one still shows on top of it.
                      // A picked row keeps its tint under the pointer, a shade darker.
                      {...(onRowClick && {
                        cursor: "pointer",
                        _hover: { bg: "bg.subtle", _selected: { bg: "brand.subtle/60" } },
                        onClick: (e: MouseEvent<HTMLTableRowElement>) => {
                          if (isRowOwnClick(e, overlayOpenAtPress.current)) onRowClick(row, e)
                        },
                      })}
                    >
                      {selection && (
                        // The checkbox's whole cell is its target, so a near miss picks nothing rather than opening the row.
                        <Table.Cell data-row-click-ignore={canPick ? "" : undefined} css={canPick ? cardCheckboxCell : unlabeledCell} data-label="" w={{ md: "10" }} display={canPick ? undefined : { base: "none", md: "table-cell" }}>
                          {canPick && checkbox(selected.has(id), m.selectRow, (on) => toggle([id], on))}
                        </Table.Cell>
                      )}
                      {columns.map((c, i) => {
                        const label = c.label ?? (typeof c.header === "string" ? c.header : "")
                        const primary = c.priority === "primary"
                        const value = values[i]
                        const first = i === firstOnCard
                        return (
                          <Table.Cell
                            key={c.key}
                            css={primary ? unlabeledCell : cardCell}
                            data-label={primary ? "" : label}
                            // A line with nothing to say leaves the card; the table keeps the cell so the columns line up.
                            display={onCard[i] || c.priority === "secondary" ? undefined : { base: "none", md: "table-cell" }}
                            // The card's first line leaves room for the checkbox at its top left and the ⋯ button at its top right.
                            ps={first && canPick ? { base: "7", md: cellPx } : undefined}
                            pe={first && rowActions ? { base: "8", md: cellPx } : undefined}
                            textAlign={c.numeric ? "end" : "start"}
                            fontVariantNumeric={c.numeric ? "tabular-nums" : undefined}
                            whiteSpace={c.numeric ? "nowrap" : undefined}
                            fontWeight={primary ? "medium" : undefined}
                            {...hideSecondary(c)}
                          >
                            <Text as="span" textAlign={c.numeric ? "end" : primary ? "start" : { base: "end", md: "start" }} minW="0" overflowWrap={{ base: "anywhere", md: "normal" }}>
                              {hasValue(value) ? (
                                value
                              ) : (
                                // A screen reader says "no value" rather than reading out the dash.
                                emptyCell !== undefined && (
                                  <>
                                    <span aria-hidden="true">{emptyCell}</span>
                                    <VisuallyHidden>{m.noValue}</VisuallyHidden>
                                  </>
                                )
                              )}
                            </Text>
                          </Table.Cell>
                        )
                      })}
                      {rowActions && (
                        <Table.Cell data-row-click-ignore={actions.length > 0 ? "" : undefined} css={cardActionsCell} data-label="" w={{ md: "10" }} textAlign="end">
                          {actions.length > 0 && (
                            <Menu.Root positioning={{ placement: "bottom-end" }}>
                              <Menu.Trigger asChild>
                                <IconButton
                                  size="xs"
                                  variant="ghost"
                                  aria-label={m.rowActions}
                                  // On a clickable row, which already lights up under the pointer, the button's own hover goes two steps darker.
                                  {...(onRowClick && { _hover: { bg: "bg.emphasized" }, _expanded: { bg: "bg.emphasized" } })}
                                >
                                  <LuEllipsis />
                                </IconButton>
                              </Menu.Trigger>
                              <Portal>
                                <Menu.Positioner>
                                  <Menu.Content>
                                    {actions.map((a) => (
                                      <Menu.Item key={a.value} value={a.value} disabled={a.disabled} onSelect={a.onSelect} color={a.danger ? "fg.error" : undefined} _highlighted={a.danger ? { bg: "bg.error", color: "fg.error" } : undefined}>
                                        {a.icon}
                                        {a.label}
                                      </Menu.Item>
                                    ))}
                                  </Menu.Content>
                                </Menu.Positioner>
                              </Portal>
                            </Menu.Root>
                          )}
                        </Table.Cell>
                      )}
                    </Table.Row>
                  )
                })}
              </Fragment>
            )
          })}
        </Table.Body>
      </Table.Root>
    </Table.ScrollArea>
    {pager}
    </Box>
  )
}
