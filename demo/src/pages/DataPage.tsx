import { Badge, Button, Card, CloseButton, createListCollection, Dialog, HStack, Link, Portal, Select, Stack, Text } from "@chakra-ui/react"
import { DataTable, EmptyState, FactList, FilterBar, MemberAvatar, TitleBar, SelectionBar, toaster, Totals, type DataColumn, type DataSort } from "@team6083/ui"
import { useEffect, useMemo, useState } from "react"
import { LuCheck, LuEye, LuSearchX, LuShoppingCart, LuX } from "react-icons/lu"

import { formatMoney, ITEMS, STATUS_COLOR, STATUS_LABEL, type Item, type ItemStatus } from "../data"
import { AVATARS } from "../avatars"
import { Example } from "../Example"

const statuses = createListCollection({
  items: (Object.keys(STATUS_LABEL) as ItemStatus[]).map((value) => ({ value, label: STATUS_LABEL[value] })),
})

const itemUrl = (item: Item) => `#items/${item.id}`

const COLUMNS: DataColumn<Item>[] = [
  { key: "name", header: "Item", priority: "primary", sortValue: (item) => item.name, cell: (item) => <Link href={itemUrl(item)}>{item.name}</Link> },
  {
    key: "requester",
    header: "Requested by",
    priority: "secondary",
    sortValue: (item) => item.requester,
    cell: (item) => (
      <HStack gap="2">
        <MemberAvatar name={item.requester} image={AVATARS[item.requester]} size="2xs" />
        {item.requester}
      </HStack>
    ),
  },
  { key: "status", header: "Status", cell: (item) => <Badge colorPalette={STATUS_COLOR[item.status]}>{STATUS_LABEL[item.status]}</Badge> },
  { key: "quantity", header: "Qty", numeric: true, sortValue: (item) => item.quantity, cell: (item) => item.quantity },
  // No subsystem: the card leaves the line out, the table shows emptyCell.
  { key: "subsystem", header: "Subsystem", sortValue: (item) => item.subsystem ?? null, cell: (item) => item.subsystem },
  { key: "total", header: "Total", numeric: true, sortValue: (item) => item.quantity * item.unitPrice, cell: (item) => formatMoney(item.quantity * item.unitPrice) },
]

export function DataPage() {
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState<string[]>([])
  const [grouping, setGrouping] = useState<"vendor" | "status" | null>("vendor")
  const [selected, setSelected] = useState<string[]>([])
  const [sort, setSort] = useState<DataSort["by"]>(null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(4)

  const rows = useMemo(
    () =>
      ITEMS.filter((item) => item.name.toLowerCase().includes(search.trim().toLowerCase()) && (status.length === 0 || status.includes(item.status))),
    [search, status],
  )
  const picked = ITEMS.filter((item) => selected.includes(item.id))
  const subtotal = picked.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)
  const shipping = picked.length > 0 ? 600 : 0

  const act = (title: string) => {
    toaster.create({ title, type: "success" })
    setSelected([])
  }

  return (
    <>
      <TitleBar
        level={1}
        mb="6"
        title="2026 春季採購"
        after={<Badge colorPalette="green">Open</Badge>}
        description="Data pages: a table people pick rows from and act on. Narrow the window to see the rows turn into cards."
      />

      <Example
        title="FilterBar, DataTable and SelectionBar"
        framed={false}
        description="Search and one 篩選 button instead of a row of selects; rows grouped under headings; pick rows by row, group or all, then act on them in the bar that appears at the bottom. Each row's own actions sit in its ⋯ menu; click anywhere else on a row to open it (⌘/ctrl-click for a new tab), or Tab to the item's link. Click a header to sort (ascending, descending, off; on a phone use the sort select above the cards), and use the pager under the table; picks stay when you change page, and the header checkbox picks the current page. Sorting and paging are controlled, so the app can keep them in the URL or send them to a server. On a phone the bar's Clear selection becomes an ✕, so the count and the main action share one line; further actions wrap to a row of their own."
        code={`
<FilterBar
  search={{ value: search, onChange: setSearch }}
  activeCount={status.length}
  onClear={() => setStatus([])}
  positioning={{ placement: "right-start", flip: ["bottom-end"] }} // beside the button; under it on a phone
  // Grouping is a display choice, not a filter: it is not in activeCount and Clear filters leaves it.
  grouping={{ options: [{ value: "vendor", label: "Vendor" }, { value: "status", label: "Status" }], value: grouping, onChange: (g) => { setGrouping(g); setPage(1) } }}
>
  <Select.Root …>{/* filter fields */}</Select.Root>
</FilterBar>

// The name links to the item, for keyboards, screen readers and opening it in a new tab.
const columns = [
  { key: "name", header: "Item", priority: "primary", cell: (item) => <Link href={itemUrl(item)}>{item.name}</Link> },
  …
]

<DataTable
  rows={rows}
  columns={columns}
  getRowId={(item) => item.id}
  groupBy={grouping === "vendor" ? (item) => item.vendor : grouping === "status" ? (item) => STATUS_LABEL[item.status] : undefined}
  sort={{ by: sort, onChange: setSort }}
  pagination={{ page, pageSize, onPageChange: setPage, onPageSizeChange: setPageSize, pageSizes: [4, 8] }}
  selection={{ selected, onChange: setSelected, canSelect: (item) => item.status === "approved" }}
  rowActions={(item) => [
    { value: "view", label: "View", icon: <LuEye />, onSelect: () => open(item) },
    { value: "cancel", label: "Cancel", icon: <LuX />, danger: true, onSelect: () => cancel(item) },
  ]}
  // The whole row opens the item; the checkbox, the ⋯ menu and the name's link keep their own clicks.
  onRowClick={(item, e) => (e.metaKey || e.ctrlKey ? window.open(itemUrl(item)) : navigate(itemUrl(item)))}
  emptyCell="—" // in the table; a card leaves out a line whose cell returns null
  empty={<EmptyState title="Nothing matches" />}
/>

<SelectionBar count={selected.length} onClear={() => setSelected([])}>
  <Button size="sm">Place order</Button>
</SelectionBar>
`}
      >
        <Stack gap="0">
          <FilterBar
            search={{ value: search, onChange: setSearch, placeholder: "Search items" }}
            activeCount={status.length}
            onClear={() => setStatus([])}
            positioning={{ placement: "right-start", flip: ["bottom-end"] }}
            grouping={{
              options: [
                { value: "vendor", label: "Vendor" },
                { value: "status", label: "Status" },
              ],
              value: grouping,
              onChange: (g) => { setGrouping(g); setPage(1) },
            }}
          >
            <Select.Root multiple collection={statuses} size="sm" value={status} onValueChange={(e) => setStatus(e.value)}>
              <Select.HiddenSelect />
              <Select.Label>Status</Select.Label>
              <Select.Control>
                <Select.Trigger>
                  <Select.ValueText placeholder="Any status" />
                </Select.Trigger>
                <Select.IndicatorGroup>
                  <Select.Indicator />
                </Select.IndicatorGroup>
              </Select.Control>
              <Portal>
                <Select.Positioner>
                  <Select.Content>
                    {statuses.items.map((item) => (
                      <Select.Item key={item.value} item={item}>
                        {item.label}
                        <Select.ItemIndicator />
                      </Select.Item>
                    ))}
                  </Select.Content>
                </Select.Positioner>
              </Portal>
            </Select.Root>
          </FilterBar>

          <DataTable
            aria-label="Items"
            rows={rows}
            columns={COLUMNS}
            getRowId={(item) => item.id}
            groupBy={grouping === "vendor" ? (item) => item.vendor : grouping === "status" ? (item) => STATUS_LABEL[item.status] : undefined}
            groupLabel={(group, items) => `${group} · ${items.length}`}
            sort={{ by: sort, onChange: setSort }}
            pagination={{ page, pageSize, onPageChange: setPage, onPageSizeChange: setPageSize, pageSizes: [4, 8] }}
            selection={{ selected, onChange: setSelected, canSelect: (item) => item.status === "approved" }}
            rowActions={(item) => [
              { value: "view", label: "View", icon: <LuEye />, onSelect: () => toaster.create({ title: item.name }) },
              { value: "approve", label: "Approve", icon: <LuCheck />, disabled: item.status !== "requested", onSelect: () => act(`Approved ${item.name}`) },
              { value: "cancel", label: "Cancel", icon: <LuX />, danger: true, onSelect: () => act(`Cancelled ${item.name}`) },
            ]}
            onRowClick={(item, e) => (e.metaKey || e.ctrlKey ? window.open(itemUrl(item)) : toaster.create({ title: `Opened ${item.name}` }))}
            emptyCell="—"
            empty={<EmptyState icon={<LuSearchX />} title="Nothing matches" description="Try another search or clear the filters." />}
          />

          <SelectionBar count={selected.length} onClear={() => setSelected([])}>
            <Button size="sm" variant="outline" onClick={() => act(`Sent ${selected.length} back for review`)}>
              Send back
            </Button>
            <Button size="sm" onClick={() => act(`Ordered ${selected.length} items`)}>
              <LuShoppingCart />
              Place order
            </Button>
          </SelectionBar>
          <Text textStyle="xs" color="fg.muted" mt="3">
            Only approved items can be picked; the others have no checkbox.
          </Text>
        </Stack>
      </Example>

      <CursorPaged />

      <OnASurface />

      <Example
        title="Totals"
        description="Amounts that add up, right-aligned under a list; the emphasized line is what gets paid. Pick rows above to change it."
        code={`
<Totals
  lines={[
    { label: "Subtotal", value: formatMoney(subtotal) },
    { label: "Shipping", value: formatMoney(shipping), hint: "Flat rate per order" },
    { label: "Total", value: formatMoney(subtotal + shipping), emphasis: true },
  ]}
/>
`}
      >
        <Totals
          lines={[
            { label: `Subtotal (${picked.length} items)`, value: formatMoney(subtotal) },
            { label: "Shipping", value: formatMoney(shipping), hint: "Flat rate per order" },
            { label: "Total", value: formatMoney(subtotal + shipping), emphasis: true },
          ]}
        />
      </Example>

      <Example
        title="FactList"
        description="One record's facts, label over value: two columns on a phone, columns at least 12rem wide from md."
        code={`
<FactList
  items={[
    { label: "Vendor", value: "REV Robotics" },
    { label: "Requested by", value: "林怡君" },
  ]}
/>
`}
      >
        <FactList
          items={[
            { label: "Batch", value: "2026 春季採購" },
            { label: "Vendor", value: "REV Robotics" },
            { label: "Requested by", value: <HStack gap="2"><MemberAvatar name="林怡君" image={AVATARS["林怡君"]} size="2xs" />林怡君</HStack> },
            { label: "Status", value: <Badge colorPalette="blue">Approved</Badge> },
            { label: "Requested on", value: "2026-03-02 14:20" },
            { label: "Budget line", value: "Drivetrain" },
            {
              label: "Product page",
              value: <Link href="https://www.revrobotics.com/rev-21-1650-neo-brushless-motor-v1-1/">www.revrobotics.com/rev-21-1650-neo-brushless-motor-v1-1/</Link>,
            },
          ]}
        />
      </Example>
    </>
  )
}

// A stand-in for an API that pages by cursor: it sorts, takes a `limit`, returns `{ items, nextCursor }` and
// never a total. Each key sorts one way only: name A to Z, total highest first.
type ServerSort = "name" | "-total"
const totalOf = (item: Item) => item.quantity * item.unitPrice

function listItems(sort: ServerSort, cursor: string | null, limit: number) {
  const sorted = [...ITEMS].sort(sort === "name" ? (a, b) => a.name.localeCompare(b.name) : (a, b) => totalOf(b) - totalOf(a))
  const start = cursor ? Number(atob(cursor)) : 0
  const end = start + limit
  return { items: sorted.slice(start, end), nextCursor: end < sorted.length ? btoa(String(end)) : null }
}

const CURSOR_COLUMNS: DataColumn<Item>[] = [
  { key: "name", header: "Item", priority: "primary", sortDirections: ["asc"], cell: (item) => <Link href={itemUrl(item)}>{item.name}</Link> },
  { key: "vendor", header: "Vendor", priority: "secondary", cell: (item) => item.vendor },
  { key: "total", header: "Total", numeric: true, sortDirections: ["desc"], cell: (item) => formatMoney(totalOf(item)) },
]

function CursorPaged() {
  const [sort, setSort] = useState<ServerSort>("name")
  const [pageSize, setPageSize] = useState(4)
  // The cursor of each page after the first, in the order visited; the page shown is the last one's.
  const [cursors, setCursors] = useState<string[]>([])
  const cursor = cursors.at(-1) ?? null
  const request = `${sort} ${pageSize} ${cursor}`
  const [loaded, setLoaded] = useState<{ request: string; items: Item[]; nextCursor: string | null } | null>(null)
  const loading = loaded?.request !== request

  // A pretend round trip, so the pager shows its loading state; the last page stays on screen meanwhile.
  useEffect(() => {
    const timer = setTimeout(() => setLoaded({ request, ...listItems(sort, cursor, pageSize) }), 400)
    return () => clearTimeout(timer)
  }, [request, sort, cursor, pageSize])

  // Next adds the cursor the server gave for the page after this one; Previous, and page 1, go back to a kept one.
  const goTo = (page: number) => {
    const next = loaded?.nextCursor
    if (page > cursors.length + 1 && next) setCursors([...cursors, next])
    else setCursors(cursors.slice(0, page - 1))
  }

  return (
    <Example
      title="DataTable paged by cursor"
      framed={false}
      description="For an API that sorts and pages by cursor, takes a page size and gives no total. The rows show in the order they arrive (a manual sort), each column sorts only the way the server can (Item A to Z, Total highest first: a second click goes back to the default order), and the pager offers previous and next around the page number. Given a total as well, it would also show the page count and the number of rows."
      code={`
const columns = [
  { key: "name", header: "Item", priority: "primary", sortDirections: ["asc"], cell: … },
  { key: "total", header: "Total", numeric: true, sortDirections: ["desc"], cell: … },
]

// cursors: the cursor of each page after the first; the request uses the last one.
<DataTable
  rows={data.items}
  columns={columns}
  getRowId={(item) => item.id}
  sort={{ by: tableSortOf(sort), onChange: (by) => { setSort(serverSortOf(by)); setCursors([]) }, manual: true }}
  pagination={{
    page: cursors.length + 1,
    pageSize,
    hasNext: data.nextCursor !== null, // false on the last page, never left out
    loading: isFetching,
    // Next adds the cursor for the page after this one; Previous (and page 1) drop back to a kept one.
    onPageChange: (page) => setCursors(page > cursors.length + 1 ? [...cursors, data.nextCursor] : cursors.slice(0, page - 1)),
    onPageSizeChange: setPageSize, // page 1 follows, which clears the cursors
    pageSizes: [4, 8],
  }}
/>
`}
    >
      <DataTable
        rows={loaded?.items ?? []}
        columns={CURSOR_COLUMNS}
        getRowId={(item) => item.id}
        aria-label="Items, paged by cursor"
        sort={{
          by: sort === "-total" ? { key: "total", direction: "desc" } : { key: "name", direction: "asc" },
          onChange: (by) => {
            setSort(by?.key === "total" ? "-total" : "name")
            setCursors([])
          },
          manual: true,
        }}
        pagination={{
          page: cursors.length + 1,
          pageSize,
          hasNext: loaded?.nextCursor != null,
          loading,
          onPageChange: goTo,
          onPageSizeChange: setPageSize,
          pageSizes: [4, 8],
        }}
      />
    </Example>
  )
}

function OnASurface() {
  const [selected, setSelected] = useState<string[]>([])
  const table = (
    <DataTable
      aria-label="Items in a card or dialog"
      rows={ITEMS.slice(0, 3)}
      columns={COLUMNS.filter((c) => c.priority !== "secondary")}
      getRowId={(item) => item.id}
      selection={{ selected, onChange: setSelected }}
      onRowClick={(item) => toaster.create({ title: `Opened ${item.name}` })}
      emptyCell="—"
    />
  )

  return (
    <Example
      title="DataTable in a card or dialog"
      framed={false}
      description="Rows have no background of their own, so the table takes the color of what it is on. Check the hover and a picked row in both color modes."
      code={`
<Card.Root size="sm">
  <Card.Body>
    <DataTable rows={rows} columns={columns} getRowId={(item) => item.id} />
  </Card.Body>
</Card.Root>
`}
    >
      <Card.Root size="sm">
        <Card.Body gap="3" alignItems="stretch">
          {table}
          <Dialog.Root size="lg">
            <Dialog.Trigger asChild>
              <Button size="sm" variant="outline" alignSelf="flex-start">
                Open in a dialog
              </Button>
            </Dialog.Trigger>
            <Portal>
              <Dialog.Backdrop />
              <Dialog.Positioner>
                <Dialog.Content>
                  <Dialog.Header>
                    <Dialog.Title>Items</Dialog.Title>
                  </Dialog.Header>
                  <Dialog.Body>{table}</Dialog.Body>
                  <Dialog.CloseTrigger asChild>
                    <CloseButton size="sm" />
                  </Dialog.CloseTrigger>
                </Dialog.Content>
              </Dialog.Positioner>
            </Portal>
          </Dialog.Root>
        </Card.Body>
      </Card.Root>
    </Example>
  )
}
