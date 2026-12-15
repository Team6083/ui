"use client"

import {
  Badge,
  Button,
  CloseButton,
  DataList,
  Flex,
  Group,
  HStack,
  Icon,
  Input,
  InputGroup,
  Menu,
  Popover,
  Portal,
  Span,
  Stack,
  Text,
  type ConditionalValue,
  type FlexProps,
  type PopoverRootProps,
} from "@chakra-ui/react"
import { useRef, type ReactNode } from "react"
import { LuListFilter, LuRows3, LuSearch, LuX } from "react-icons/lu"

import { Tooltip } from "../chakra/tooltip.js"
import { useUiMessages } from "../i18n.js"

export interface FilterBarProps<V extends string = string> extends Omit<FlexProps, "children"> {
  search?: { value: string; onChange: (value: string) => void; placeholder?: string }
  /** How many filters are set; shown on the button so a filtered list never looks complete. */
  activeCount?: number
  onClear?: () => void
  /** The filter fields (selects, date pickers), shown in a popover under the 篩選 button. */
  children?: ReactNode
  /**
   * Grouping the rows, shown as a `GroupByMenu` between the search box and the
   * 篩選 button. It is not a filter: not counted in `activeCount`, and Clear
   * filters leaves it.
   */
  grouping?: GroupByMenuProps<V>
  /** Actions on the right of the bar, e.g. 新增批次 when the page header is far away. */
  actions?: ReactNode
  /**
   * Where the filter popover opens, merged over the default (below the button,
   * flipping above it when there is no room). While it is open it keeps the
   * button's horizontal place and width from when it opened; passing
   * `getAnchorElement` replaces that.
   */
  positioning?: PopoverRootProps["positioning"]
}

/** A search box and one 篩選 button, instead of a row of always-open selects. */
export function FilterBar<V extends string = string>({ search, activeCount = 0, onClear, children, grouping, actions, positioning, ...rest }: FilterBarProps<V>) {
  const m = useUiMessages().data
  // The button's left edge (in the page) and width when the popover opened. The button grows
  // with the badge, and on a phone moves as the search box shrinks; the open popover keeps to
  // this instead, so it doesn't slide sideways. Its vertical place is live, so it still
  // follows scrolling, flips and its own size. Measured again when the window's width changes
  // (a resize, a phone turning) and on the next open. A container scrolled sideways isn't
  // followed while open.
  const trigger = useRef<HTMLButtonElement>(null)
  const openedAt = useRef<{ left: number; width: number; viewport: number } | null>(null)
  // The trigger as zag sees it: its live vertical place with the saved horizontal one.
  // contextElement keeps scroll listeners on the trigger's real scrolling ancestors.
  const anchor: NonNullable<PopoverRootProps["positioning"]>["getAnchorElement"] = () => {
    const el = trigger.current
    if (!el) return null
    return {
      contextElement: el,
      getBoundingClientRect: () => {
        const r = el.getBoundingClientRect()
        const viewport = window.innerWidth // includes the scrollbar, so one appearing as the list shrinks doesn't count
        if (openedAt.current?.viewport !== viewport) openedAt.current = { left: r.left + window.scrollX, width: r.width, viewport }
        return new DOMRect(openedAt.current.left - window.scrollX, r.top, openedAt.current.width, r.height)
      },
    }
  }
  return (
    <Flex gap="2" align="center" wrap="wrap" mb="3" {...rest}>
      {search && (
        <InputGroup startElement={<LuSearch />} flex="1" minW="48" maxW={{ md: "sm" }}>
          <Input size="sm" value={search.value} onChange={(e) => search.onChange(e.currentTarget.value)} placeholder={search.placeholder ?? m.search} aria-label={search.placeholder ?? m.search} />
        </InputGroup>
      )}
      {grouping && <GroupByMenu {...grouping} />}
      {children && (
        <Popover.Root
          positioning={{ placement: "bottom-start", getAnchorElement: anchor, ...positioning }}
          onOpenChange={(e) => {
            if (!e.open) openedAt.current = null
          }}
          lazyMount
          unmountOnExit
        >
          <Popover.Trigger asChild>
            <Button ref={trigger} size="sm" variant="outline">
              <LuListFilter />
              {m.filter}
              {activeCount > 0 && (
                <Badge size="sm" colorPalette="brand" variant="solid">
                  {activeCount}
                </Badge>
              )}
            </Button>
          </Popover.Trigger>
          <Portal>
            <Popover.Positioner>
              {/* Content is capped at the room left on screen; scroll inside it instead of spilling over the page. */}
              <Popover.Content w="xs" overflowY="auto">
                <Popover.Body>
                  <Stack gap="3">{children}</Stack>
                </Popover.Body>
                {onClear && activeCount > 0 && (
                  <Popover.Footer justifyContent="flex-end">
                    <Button size="xs" variant="ghost" onClick={onClear}>
                      {m.clearFilters}
                    </Button>
                  </Popover.Footer>
                )}
              </Popover.Content>
            </Popover.Positioner>
          </Portal>
        </Popover.Root>
      )}
      {onClear && activeCount > 0 && (
        <Button size="sm" variant="ghost" onClick={onClear}>
          <LuX />
          {m.clearFilters}
        </Button>
      )}
      {actions && (
        <HStack gap="2" ms="auto">
          {actions}
        </HStack>
      )}
    </Flex>
  )
}

export interface GroupByMenuProps<V extends string = string> {
  /** The ways to group, without "no grouping" (the menu adds that itself). */
  options: { value: V; label: string }[]
  /**
   * The current grouping; `null` is not grouped. A value that is not in `options`
   * shows as not grouped, so an app can hide an option from some viewers without
   * resetting the choice it stored.
   */
  value: V | null
  onChange: (value: V | null) => void
}

// Radio values are the options' indexes and "none" is -1, so no option value can clash with it.
const NO_GROUPING = "-1"

/**
 * One control for grouping rows: a button whose
 * label shows the current grouping and opens the choices, with an ✕ beside it
 * to remove the grouping while one is set. Pass the choice to `DataTable`'s
 * `groupBy`. On a data page, give it to `FilterBar`'s `grouping`, which puts it
 * beside the 篩選 button; use it on its own only where there is no FilterBar.
 *
 * Grouping is how the rows are shown, not which rows are shown, so it is not
 * a filter: it is not counted in `FilterBar`'s `activeCount` and Clear filters
 * leaves it. Keeping the choice (in localStorage, say) is up to the app.
 */
export function GroupByMenu<V extends string = string>({ options, value, onChange }: GroupByMenuProps<V>) {
  const m = useUiMessages().data
  // The ✕ goes away once pressed; focus moves back to the button so keyboard users keep their place.
  const trigger = useRef<HTMLButtonElement>(null)
  const index = value === null ? -1 : options.findIndex((o) => o.value === value)
  const current = index === -1 ? null : options[index]!
  return (
    <Menu.Root positioning={{ placement: "bottom-end" }}>
      <Group attached>
        <Menu.Trigger asChild>
          <Button ref={trigger} size="sm" variant="outline">
            <LuRows3 />
            {current ? m.groupBySet.replace("{option}", () => current.label) : m.groupBy}
          </Button>
        </Menu.Trigger>
        {current && (
          <CloseButton
            size="sm"
            variant="outline"
            aria-label={m.removeGrouping}
            onClick={() => {
              onChange(null)
              trigger.current?.focus()
            }}
          />
        )}
      </Group>
      <Portal>
        <Menu.Positioner>
          <Menu.Content>
            <Menu.RadioItemGroup
              value={String(index)}
              onValueChange={(e) => {
                const picked = options[Number(e.value)]
                onChange(picked ? picked.value : null)
              }}
            >
              <Menu.RadioItem value={NO_GROUPING}>
                {m.noGrouping}
                <Menu.ItemIndicator />
              </Menu.RadioItem>
              {options.map((o, i) => (
                <Menu.RadioItem key={o.value} value={String(i)}>
                  {o.label}
                  <Menu.ItemIndicator />
                </Menu.RadioItem>
              ))}
            </Menu.RadioItemGroup>
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  )
}

export interface SelectionBarProps extends Omit<FlexProps, "children"> {
  count: number
  onClear: () => void
  /** What can be done to the picked rows; the main one solid, the rest outline. */
  children: ReactNode
}

/**
 * Appears once rows are picked, pinned to the bottom of the screen, with what
 * can be done to them. Actions on a pick live here instead of as disabled
 * "(0)" buttons above the table.
 *
 * On a phone (below `sm`) Clear selection is an ✕ with a tooltip, so the
 * count, the ✕ and one main action fit on one line. The count is never
 * shortened; actions that do not fit move to a row of their own.
 */
export function SelectionBar({ count, onClear, children, ...rest }: SelectionBarProps) {
  const m = useUiMessages().data
  if (count === 0) return null
  const selected = m.selected.replace("{count}", () => String(count))
  return (
    <Flex
      role="region"
      aria-label={selected}
      position="sticky"
      bottom="4"
      zIndex="sticky"
      mt="3"
      align="center"
      gap="3"
      wrap="wrap"
      bg="bg.panel"
      borderWidth="1px"
      rounded="l3"
      shadow="lg"
      px="4"
      py="2.5"
      {...rest}
    >
      {/* Never shortened: a cut count could show a wrong number. The actions wrap instead. */}
      <Text fontWeight="medium" fontVariantNumeric="tabular-nums" whiteSpace="nowrap" flexShrink="0">
        {selected}
      </Text>
      {/* One button, so one name for screen readers: text from sm, an ✕ (with a tooltip) below. */}
      <Tooltip content={m.clearSelection} contentProps={{ hideFrom: "sm" }}>
        <Button size="xs" variant="ghost" flexShrink="0" px={{ smDown: "0" }} aria-label={m.clearSelection} onClick={onClear}>
          <Icon hideFrom="sm" aria-hidden>
            <LuX />
          </Icon>
          <Span hideBelow="sm">{m.clearSelection}</Span>
        </Button>
      </Tooltip>
      <HStack gap="2" ms="auto" wrap="wrap">
        {children}
      </HStack>
    </Flex>
  )
}

export interface Fact {
  label: ReactNode
  value: ReactNode
}

export interface FactListProps extends Omit<DataList.RootProps, "children"> {
  items: Fact[]
  /**
   * The narrowest a column may get; as many columns as fit side by side.
   * Defaults to 9rem on a phone (two columns) and 12rem from md, so a date and
   * time never wrap.
   */
  minChildWidth?: ConditionalValue<string>
}

const columnsOf = (width: string) => `repeat(auto-fit, minmax(${width}, 1fr))`

function gridColumns(width: ConditionalValue<string>): ConditionalValue<string> {
  if (typeof width === "string") return columnsOf(width)
  if (Array.isArray(width)) return width.map((w) => (w == null ? w : columnsOf(w)))
  return Object.fromEntries(Object.entries(width).map(([bp, w]) => [bp, w == null ? w : columnsOf(w as string)]))
}

/**
 * One record's facts, label over value, in as many columns as fit.
 *
 * Chakra's DataList stacks items in one column; a record's page needs them side
 * by side, with columns wide enough that a date and time never wrap. Pass the
 * facts as a list instead of writing out DataList's parts for each one.
 */
export function FactList({ items, minChildWidth = { base: "9rem", md: "12rem" }, ...rest }: FactListProps) {
  return (
    // alignItems: a fact is as tall as its own content, not its row, so a badge beside a taller fact keeps its size.
    <DataList.Root orientation="vertical" display="grid" gridTemplateColumns={gridColumns(minChildWidth)} alignItems="start" {...rest}>
      {items.map((item, i) => (
        <DataList.Item key={i} minW="0">
          <DataList.ItemLabel>{item.label}</DataList.ItemLabel>
          {/* A long token (a URL, a reference) breaks inside its own column instead of running into the next. On the
              value's elements too: the preflight gives every element break-word, which does not let a flex item shrink. */}
          <DataList.ItemValue css={{ "&, & *": { overflowWrap: "anywhere" } }}>
            {item.value}
          </DataList.ItemValue>
        </DataList.Item>
      ))}
    </DataList.Root>
  )
}

export interface TotalsLine {
  label: ReactNode
  value: ReactNode
  /** The bottom line (the total to pay); set apart and in bold. */
  emphasis?: boolean
  /** A note under the amount, e.g. how shipping is charged. */
  hint?: ReactNode
}

export interface TotalsProps extends Omit<DataList.RootProps, "children"> {
  lines: TotalsLine[]
}

/**
 * Amounts that add up, under a list or table: right-aligned in tabular figures,
 * the emphasized line (the total) set apart by a rule and in bold.
 *
 * Built on Chakra's horizontal DataList; this adds the alignment and the total's
 * emphasis so every app's totals read the same.
 */
export function Totals({ lines, ...rest }: TotalsProps) {
  return (
    <DataList.Root orientation="horizontal" gap="2" ms="auto" w="full" maxW={{ md: "sm" }} {...rest}>
      {lines.map((line, i) => (
        <DataList.Item
          key={i}
          justifyContent="space-between"
          alignItems="flex-start"
          fontWeight={line.emphasis ? "semibold" : undefined}
          {...(line.emphasis && i > 0 ? { borderTopWidth: "1px", pt: "2" } : {})}
        >
          <DataList.ItemLabel minW="0" color={line.emphasis ? "fg" : undefined}>
            {line.label}
          </DataList.ItemLabel>
          <DataList.ItemValue flexDirection="column" alignItems="flex-end" textAlign="end">
            <Text as="span" fontVariantNumeric="tabular-nums" whiteSpace="nowrap">
              {line.value}
            </Text>
            {line.hint && (
              <Text as="span" textStyle="xs" color="fg.muted" fontWeight="normal">
                {line.hint}
              </Text>
            )}
          </DataList.ItemValue>
        </DataList.Item>
      ))}
    </DataList.Root>
  )
}
