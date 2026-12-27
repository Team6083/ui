"use client"

import { Box, ButtonGroup, Button, Checkbox, Flex, HStack, IconButton, Menu, NativeSelect, Pagination, Portal, Table, Text, useChakraContext, VisuallyHidden, type TableRootProps } from "@chakra-ui/react"
import { Fragment, useEffect, useRef, type MouseEvent, type ReactNode } from "react"
import { LuArrowDown, LuArrowUp, LuArrowUpDown, LuChevronLeft, LuChevronRight, LuEllipsis } from "react-icons/lu"

import { useUiLocale, useUiMessages } from "../i18n.js"

export type SortDirection = "asc" | "desc"

export interface DataSort {
  by: { key: string; direction: SortDirection } | null
  onChange: (by: { key: string; direction: SortDirection } | null) => void
  /**
   * The app (usually its server) sorts: `rows` arrive in the order `by` names
   * and the table shows them as they are. Implied when the server pages
   * (`pagination.count` or `pagination.hasNext`).
   */
  manual?: boolean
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
  /**
   * The server pages one step at a time (by cursor): whether there is a page
   * after this one. `rows` is then the current page, and the pager offers the
   * previous and the next page, calling `onPageChange(page - 1)` or
   * `onPageChange(page + 1)`; the app keeps the cursor of each page it has
   * visited. With `count` too, the pager also shows the page count and the
   * total, still without jumping to a page.
   *
   * Pass a boolean on every page and while a page loads, `false` on the last:
   * left out, the pages are numbered, and the table pages and sorts `rows` in
   * the browser and may call `onPageChange` with its last page, which drops a
   * cursor app's place. So not `hasNext: data && data.nextCursor !== null`,
   * which is `undefined` while `data` loads, but
   * `hasNext: data?.nextCursor != null`. In development the table warns when
   * `hasNext` goes from a boolean to `undefined`.
   */
  hasNext?: boolean
  /** A page is being fetched: the pager's buttons wait for it, and the table is marked busy. */
  loading?: boolean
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
  /**
   * The directions the column sorts in, in the order a header click goes
   * through them before going off; defaults to `["asc", "desc"]`. Give one
   * direction when the server sorts this key only one way, e.g. `["desc"]`
   * for newest first. With a manual `sort` it also makes the header a sort
   * button without a `sortValue`.
   */
  sortDirections?: readonly SortDirection[]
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
   * Controlled sorting for the columns with a `sortValue` (or, when `manual`,
   * with `sortDirections`): a header click goes through the column's
   * directions (ascending, descending), then off. On a phone, where cards have
   * no headers, the table shows a sort select instead. Not applied when
   * `manual` or when the server pages: `rows` then arrive in order.
   */
  sort?: DataSort
  /**
   * Splits the rows into pages, under the table. Picks persist across pages;
   * the header checkbox picks the current page. When the server pages, pass
   * `count` (a total) or `hasNext` (a cursor), or both.
   */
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

const bothDirections: readonly SortDirection[] = ["asc", "desc"]

function directionsOf<T>(c: DataColumn<T> | undefined): readonly SortDirection[] {
  const own = c?.sortDirections?.filter((d, i, all) => all.indexOf(d) === i)
  return own && own.length > 0 ? own : bothDirections
}

// A header click: the column's first direction, then each next one, then off.
function nextSort(by: DataSort["by"], key: string, directions: readonly SortDirection[]): DataSort["by"] {
  if (by?.key !== key) return { key, direction: directions[0]! }
  const next = directions[directions.indexOf(by.direction) + 1]
  return next ? { key, direction: next } : null
}

function groupRows<T>(rows: T[], groupBy?: (row: T) => string): [string, T[]][] {
  if (!groupBy) return [["", rows]]
  const groups = new Map<string, T[]>()
  for (const row of rows) {
    const key = groupBy(row)
    const list = groups.get(key)
    if (list) list.push(row)
    else groups.set(key, [row])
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

// Bundlers (Next.js, Vite) replace `process.env.NODE_ENV`; where nothing does and there is no `process`, stay quiet.
// Declared in this module, so neither the package nor the apps building it need Node's types.
declare const process: { env: { NODE_ENV?: string } }
function isDevelopment() {
  try {
    return process.env.NODE_ENV !== "production"
  } catch {
    return false
  }
}

const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""))

// An unsorted header shows, faintly, where a click takes it: both ways, or the one way the column sorts.
function sortArrow(dir: SortDirection | null, directions: readonly SortDirection[]) {
  if (dir) return dir === "asc" ? <LuArrowUp /> : <LuArrowDown />
  if (directions.length > 1) return <LuArrowUpDown opacity="0.4" />
  return directions[0] === "asc" ? <LuArrowUp opacity="0.4" /> : <LuArrowDown opacity="0.4" />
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

  // A cursor pages one step at a time: previous and next, never a page picked out of a list.
  const stepped = pagination?.hasNext !== undefined
  const serverPaged = pagination !== undefined && (pagination.count !== undefined || stepped)
  // When the server pages it also sorts: the table keeps `rows` in the order they came.
  const manualSort = sort?.manual === true || serverPaged
  // Sorting in the browser needs a value to compare; a manual sort only needs to know the column sorts.
  const canSort = (c: DataColumn<T>) => c.sortValue !== undefined || (manualSort && c.sortDirections !== undefined)

  // Sort, then page, then group. With groupBy the groups keep their first-seen
  // order and rows sort within each, so the page still slices what the sort shows.
  const sortColumn = sort?.by && !manualSort ? columns.find((c) => c.key === sort.by!.key && c.sortValue) : undefined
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

  // With no total (a cursor alone) `total` is just this page's rows, and the page count is unknown.
  const total = pagination ? (pagination.count ?? sorted.length) : sorted.length
  const knownTotal = pagination !== undefined && (pagination.count !== undefined || !stepped)
  const pageSize = Math.max(1, pagination?.pageSize ?? 1)
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  // A cursor's page is taken as given, total or not: it steps from where it is, so holding it to a page
  // count that shrank meanwhile (rows deleted) would number it wrong and make Previous skip a page.
  const page = !pagination ? 1 : stepped ? Math.max(1, pagination.page) : Math.min(Math.max(1, pagination.page), pageCount)
  const pageRows = pagination && !serverPaged ? sorted.slice((page - 1) * pageSize, page * pageSize) : sorted

  // A cursor list that drops `hasNext` (e.g. `data && …` while loading) turns into a numbered one for a render:
  // it then pages and sorts `rows` itself and may ask for a last page. Say so once, in development.
  const hadHasNext = useRef(false)
  const warnedHasNext = useRef(false)
  const hasNextGiven = pagination?.hasNext !== undefined
  useEffect(() => {
    if (hasNextGiven) hadHasNext.current = true
    else if (pagination && hadHasNext.current && !warnedHasNext.current && isDevelopment()) {
      warnedHasNext.current = true
      console.warn(
        "DataTable: pagination.hasNext went from a boolean to undefined, so the table paged `rows` as numbered pages. " +
          "Pass a boolean on every page and while one loads (`false` on the last), e.g. `hasNext: data?.nextCursor != null`.",
      )
    }
  }, [hasNextGiven, pagination])

  // A list that shrank below the current page asks the app for the last page once, not on every render.
  // Not with a cursor: it can only step back, one page at a time, from where it is.
  const paginationRef = useRef(pagination)
  useEffect(() => {
    paginationRef.current = pagination
  })
  const requestedPage = stepped ? undefined : pagination?.page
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
  const sortable = sort ? columns.filter(canSort) : []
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
  // The direction button flips between the column's two directions; a column sorted one way only has none.
  const sortByColumn = sortable.find((c) => c.key === sortByValue)
  const sortSelect = sortable.length > 0 && sort && (
    <HStack hideFrom="md" gap="2">
      <NativeSelect.Root size="sm" flex="1">
        <NativeSelect.Field
          aria-label={m.sortBy}
          value={sortSelectValue(sortByValue, sortable)}
          onChange={(e) => {
            const key = e.currentTarget.value
            // The new column keeps the current direction when it sorts that way, else takes its first.
            const directions = directionsOf(sortable.find((c) => c.key === key))
            const direction = sort.by && directions.includes(sort.by.direction) ? sort.by.direction : directions[0]!
            sort.onChange(key ? { key, direction } : null)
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
      {sort.by && sortByColumn && directionsOf(sortByColumn).length > 1 && (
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

  const sizes = pagination ? [...new Set([...(pagination.pageSizes ?? [10, 25, 50]), pageSize])].sort((x, y) => x - y) : []
  // Whether there is another page to go to.
  const manyPages = stepped ? page > 1 || pagination?.hasNext === true : total > pageSize
  // Whether a smaller size would split the list; with a cursor and no total, as far as this page tells.
  const splittable = knownTotal ? total > sizes[0]! : manyPages || rows.length > sizes[0]!
  // A button that would move to another page waits while one loads.
  const waiting = pagination?.loading ? { disabled: true } : {}
  // The size select stays while some size would split the list, so a big pick can be undone.
  const pager = pagination && (manyPages || (pagination.onPageSizeChange && splittable)) && (
    <Flex gap="3" align="center" justify="space-between" wrap="wrap">
      <HStack gap="3">
        {knownTotal && (
          <Text textStyle="sm" color="fg.muted" fontVariantNumeric="tabular-nums">
            {/* A cursor cannot say which rows a page holds, only how many there are in all. */}
            {stepped ? fill(m.rowCount, { total }) : fill(m.range, { from: (page - 1) * pageSize + 1, to: Math.min(page * pageSize, total), total })}
          </Text>
        )}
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
      {manyPages &&
        (stepped ? (
          // A cursor steps: previous and next around where the list is, the same buttons as the numbered pager.
          <HStack as="nav" aria-label={m.pagination}>
            <ButtonGroup variant="ghost" size="sm" attached={false}>
              <IconButton aria-label={m.previousPage} disabled={page <= 1} {...waiting} onClick={() => pagination.onPageChange(page - 1)}>
                <LuChevronLeft />
              </IconButton>
              <Text textStyle="sm" px="2" fontVariantNumeric="tabular-nums" aria-live="polite">
                {knownTotal ? fill(m.pageOf, { page, pages: Math.max(pageCount, page) }) : fill(m.pageNumber, { page })}
              </Text>
              <IconButton aria-label={m.nextPage} disabled={!pagination.hasNext} {...waiting} onClick={() => pagination.onPageChange(page + 1)}>
                <LuChevronRight />
              </IconButton>
            </ButtonGroup>
          </HStack>
        ) : (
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
                <IconButton {...waiting}>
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
                  <IconButton hideBelow="md" variant={{ base: "ghost", _selected: "outline" }} {...waiting}>
                    {item.value}
                  </IconButton>
                )}
              />
              <Text hideFrom="md" textStyle="sm" px="2" fontVariantNumeric="tabular-nums" aria-live="polite">
                {fill(m.pageOf, { page, pages: pageCount })}
              </Text>
              <Pagination.NextTrigger asChild>
                <IconButton {...waiting}>
                  <LuChevronRight />
                </IconButton>
              </Pagination.NextTrigger>
            </ButtonGroup>
          </Pagination.Root>
        ))}
    </Flex>
  )

  // An empty page of a cursor-paged list keeps its pager: its rows may have gone away meanwhile (the way
  // back), or a server that filters as it pages sent an empty page with more after it (the way on).
  if (rows.length === 0 && empty)
    return stepped && pager ? (
      <Box display="flex" flexDirection="column" gap="3" {...blockStyle}>
        {empty}
        {pager}
      </Box>
    ) : (
      <Box {...blockStyle}>{empty}</Box>
    )

  return (
    // A Box, not a Stack: the app's style props come last so they win (display, gap), and the CSS
    // `direction` property must not be read as Stack's flex direction.
    <Box display="flex" flexDirection="column" gap="3" {...blockStyle}>
    {sortSelect}
    <Table.ScrollArea>
      <Table.Root size="sm" display={{ base: "block", md: "table" }} aria-busy={pagination?.loading || undefined} {...tableProps}>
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
                  aria-sort={sort && canSort(c) ? (dir === "asc" ? "ascending" : dir === "desc" ? "descending" : "none") : undefined}
                  {...hideSecondary(c)}
                >
                  {sort && canSort(c) ? (
                    <Button
                      variant="plain"
                      size="sm"
                      h="auto"
                      minW="0"
                      p="0"
                      fontWeight="inherit"
                      color={dir ? "fg" : "inherit"}
                      _hover={{ color: "fg" }}
                      onClick={() => sort.onChange(nextSort(sort.by, c.key, directionsOf(c)))}
                    >
                      {/* A numeric heading ends where its numbers end, so its arrow goes before the text. */}
                      {c.numeric && sortArrow(dir, directionsOf(c))}
                      {c.header}
                      {!c.numeric && sortArrow(dir, directionsOf(c))}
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
                      // Rows are transparent, so the hover is translucent to show on any surface: `bg.subtle` is the color
                      // of a dark card, `bg.muted` that of a subtle one. The ⋯ button's own hover goes darker still.
                      // A picked row keeps its tint under the pointer, a shade darker.
                      {...(onRowClick && {
                        cursor: "pointer",
                        _hover: { bg: "bg.emphasized/50", _selected: { bg: "brand.subtle/60" } },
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
                                  // On a clickable row, which already lights up under the pointer, the button's own hover goes a step darker.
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
