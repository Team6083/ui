import { Badge, HStack, Popover, Portal } from "@chakra-ui/react"
import { fireEvent, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { LuArrowDown, LuArrowUpDown } from "react-icons/lu"

import { renderWithUi } from "../test-utils.js"
import { DataTable, type DataColumn, type DataPagination, type DataSort } from "./data-table.js"
import { FactList, FilterBar, GroupByMenu, SelectionBar, Totals } from "./data-parts.js"

interface Item {
  id: string
  name: string
  vendor: string
  qty: number
  ordered: boolean
}

const items: Item[] = [
  { id: "a", name: "Resistor kit", vendor: "Digikey", qty: 2, ordered: false },
  { id: "b", name: "Servo", vendor: "Mouser", qty: 4, ordered: false },
  { id: "c", name: "USB cable", vendor: "Digikey", qty: 10, ordered: true },
]

const columns: DataColumn<Item>[] = [
  { key: "name", header: "Name", cell: (r) => r.name, priority: "primary" },
  { key: "vendor", header: "Vendor", cell: (r) => r.vendor, priority: "secondary" },
  { key: "qty", header: "Qty", cell: (r) => r.qty, numeric: true },
]

function Picker({ onAct }: { onAct: (ids: string[]) => void }) {
  const [selected, setSelected] = useState<string[]>([])
  return (
    <>
      <DataTable
        rows={items}
        columns={columns}
        getRowId={(r) => r.id}
        selection={{ selected, onChange: setSelected, canSelect: (r) => !r.ordered }}
        groupBy={(r) => r.vendor}
      />
      <SelectionBar count={selected.length} onClear={() => setSelected([])}>
        <button onClick={() => onAct(selected)}>Order</button>
      </SelectionBar>
    </>
  )
}

describe("DataTable", () => {
  it("labels each cell for the phone layout and aligns numbers", () => {
    renderWithUi(<DataTable rows={items} columns={columns} getRowId={(r) => r.id} />)
    const qty = screen.getAllByRole("cell").find((c) => c.textContent === "4")!
    expect(qty).toHaveAttribute("data-label", "Qty")
    expect(screen.getAllByRole("cell").find((c) => c.textContent === "Servo")).toHaveAttribute("data-label", "")
  })

  it("puts style props on the whole block and the rest on the table", () => {
    renderWithUi(<DataTable rows={items} columns={columns} getRowId={(r) => r.id} mt="7" gap="8" css={{ outline: "2px solid" }} aria-label="Parts" />)
    const table = screen.getByRole("table", { name: "Parts" })
    const block = getComputedStyle(table.parentElement!.parentElement!)
    expect(block.marginTop).not.toMatch(/^(0px)?$/)
    expect(block.gap).toBe("32px")
    expect(block.outline).toContain("2px solid")
    expect(getComputedStyle(table).marginTop).toMatch(/^(0px)?$/)
  })

  it.each([
    ["selection", { selection: { selected: [], onChange: () => {} } }],
    ["selection and row actions", { selection: { selected: [], onChange: () => {} }, rowActions: () => [{ value: "edit", label: "Edit", onSelect: () => {} }] }],
  ])("spans group headings across exactly the header's columns, with %s", (_, props) => {
    renderWithUi(<DataTable rows={items} columns={columns} getRowId={(r) => r.id} groupBy={(r) => r.vendor} {...props} />)
    const [header, ...rows] = screen.getAllByRole("row").map((r) => [...r.children].reduce((n, c) => n + (c as HTMLTableCellElement).colSpan, 0))
    expect(rows).toEqual(rows.map(() => header))
  })

  describe("cells with no value", () => {
    interface Part {
      id: string
      name: string | null
      subgroup?: string
      note: string
      qty: number
      spare: boolean
    }
    const parts: Part[] = [
      { id: "a", name: "Servo", subgroup: "Arm", note: "", qty: 0, spare: true },
      { id: "b", name: null, note: "Spare", qty: 3, spare: false },
    ]
    const partColumns: DataColumn<Part>[] = [
      { key: "subgroup", header: "Subgroup", cell: (r) => r.subgroup },
      { key: "name", header: "Name", priority: "primary", cell: (r) => r.name },
      { key: "note", header: "Note", cell: (r) => r.note },
      { key: "qty", header: "Qty", numeric: true, cell: (r) => r.qty },
      { key: "spare", header: "Spare", cell: (r) => r.spare && "Yes" },
    ]
    const bodyRows = () => screen.getAllByRole("row").slice(1)
    const cellsOf = (row: HTMLElement) => within(row).getAllByRole("cell")
    // jsdom applies every @media block whatever its condition, so computed styles show the desktop table.
    // The card is the phone (base) styles: the element's own rules outside any @media or @layer.
    const phone = (el: Element, prop: string) => {
      let value = ""
      for (const sheet of document.styleSheets)
        for (const rule of sheet.cssRules)
          if (rule instanceof CSSStyleRule && el.matches(rule.selectorText) && rule.style.getPropertyValue(prop)) value = rule.style.getPropertyValue(prop)
      return value
    }
    const onCard = (row: HTMLElement) => cellsOf(row).map((c) => phone(c, "display") !== "none")
    // The room kept on a card for the checkbox (start) and the ⋯ button (end), per cell.
    const room = (row: HTMLElement) =>
      cellsOf(row).map((c) => [phone(c, "padding-inline-start") === "var(--chakra-spacing-7)", phone(c, "padding-inline-end") === "var(--chakra-spacing-8)"])

    it("leaves the line out of the card, label included, but keeps the primary line and counts 0 as a value", () => {
      renderWithUi(<DataTable rows={parts} columns={partColumns} getRowId={(r) => r.id} />)
      const [first, second] = bodyRows()
      // Subgroup, Name, Note, Qty, Spare.
      expect(onCard(first!)).toEqual([true, true, false, true, true])
      expect(onCard(second!)).toEqual([false, true, true, true, false])
    })

    it("shows emptyCell in the table's empty cells, primary included, read out as no value; nothing by default", () => {
      const { unmount } = renderWithUi(<DataTable rows={parts} columns={partColumns} getRowId={(r) => r.id} />)
      expect(cellsOf(bodyRows()[1]!).map((c) => c.textContent)).toEqual(["", "", "Spare", "3", ""])
      unmount()
      renderWithUi(<DataTable rows={parts} columns={partColumns} getRowId={(r) => r.id} emptyCell="—" />, { locale: "zh-TW" })
      const cells = cellsOf(bodyRows()[1]!)
      expect(cells.map((c) => c.textContent)).toEqual(["—無資料", "—無資料", "Spare", "3", "—無資料"])
      expect(within(cells[0]!).getByText("—")).toHaveAttribute("aria-hidden", "true")
    })

    it("keeps room for the checkbox and the ⋯ button on the card's first line that shows", () => {
      renderWithUi(
        <DataTable
          rows={parts}
          columns={partColumns}
          getRowId={(r) => r.id}
          selection={{ selected: [], onChange: () => {} }}
          rowActions={() => [{ value: "edit", label: "Edit", onSelect: () => {} }]}
        />,
      )
      const [first, second] = bodyRows()
      // Cells: checkbox, subgroup, name, note, qty, spare, ⋯.
      expect(room(first!).slice(1, 6)).toEqual([[true, true], [false, false], [false, false], [false, false], [false, false]])
      expect(room(second!).slice(1, 6)).toEqual([[false, false], [true, true], [false, false], [false, false], [false, false]])
    })

    it("keeps no room without a checkbox or ⋯ button", () => {
      renderWithUi(<DataTable rows={parts} columns={partColumns} getRowId={(r) => r.id} />)
      expect(bodyRows().flatMap(room).flat()).not.toContain(true)
    })

    it("skips a secondary first column, which a card never shows", () => {
      const columns: DataColumn<Part>[] = [{ key: "note", header: "Note", priority: "secondary", cell: (r) => r.note || "x" }, partColumns[0]!, partColumns[1]!]
      renderWithUi(<DataTable rows={parts.slice(0, 1)} columns={columns} getRowId={(r) => r.id} rowActions={() => [{ value: "edit", label: "Edit", onSelect: () => {} }]} />)
      expect(room(bodyRows()[0]!).slice(0, 3).map(([, end]) => end)).toEqual([false, true, false])
    })

    it("keeps one line on a card that would have none, so the card has room for its controls", () => {
      const blank: Part = { id: "c", name: null, note: "", qty: 0, spare: false }
      // No primary column; Subgroup is secondary, so the first line a card can show is Note's.
      const columns: DataColumn<Part>[] = [{ ...partColumns[0]!, priority: "secondary" }, partColumns[2]!, partColumns[4]!]
      renderWithUi(<DataTable rows={[blank]} columns={columns} getRowId={(r) => r.id} rowActions={() => [{ value: "edit", label: "Edit", onSelect: () => {} }]} />)
      // (Subgroup, being secondary, is hidden by a max-width @media rule, which the phone helper does not read.)
      expect(onCard(bodyRows()[0]!).slice(1, 3)).toEqual([true, false])
      expect(room(bodyRows()[0]!)[1]).toEqual([false, true])
    })
  })

  it("shows the empty state instead of an empty table", () => {
    renderWithUi(<DataTable rows={[]} columns={columns} getRowId={(r) => r.id} empty={<p>No items</p>} />)
    expect(screen.getByText("No items")).toBeInTheDocument()
    expect(screen.queryByRole("table")).not.toBeInTheDocument()
  })

  it("picks rows one by one, by group and all at once, skipping rows that cannot be picked", async () => {
    const onAct = vi.fn()
    const user = userEvent.setup()
    renderWithUi(<Picker onAct={onAct} />)

    // One checkbox for all, one per group with pickable rows, one per pickable row.
    expect(screen.getAllByRole("checkbox", { name: "Select row" })).toHaveLength(2)
    expect(screen.queryByRole("region")).not.toBeInTheDocument()

    await user.click(screen.getAllByRole("checkbox", { name: "Select row" })[0]!)
    expect(screen.getByRole("region", { name: "1 selected" })).toBeInTheDocument()

    await user.click(screen.getAllByRole("checkbox", { name: "Select all" })[0]!)
    await user.click(within(screen.getByRole("region")).getByRole("button", { name: "Order" }))
    expect(onAct).toHaveBeenLastCalledWith(expect.arrayContaining(["a", "b"]))
    expect(onAct.mock.lastCall![0]).not.toContain("c")

    await user.click(screen.getByRole("button", { name: "Clear selection" }))
    expect(screen.queryByRole("region")).not.toBeInTheDocument()
  })

  it("folds a row's actions into one menu", async () => {
    const markUnpurchasable = vi.fn()
    const user = userEvent.setup()
    renderWithUi(
      <DataTable
        rows={items.slice(0, 1)}
        columns={columns}
        getRowId={(r) => r.id}
        rowActions={() => [{ value: "unpurchasable", label: "Mark unpurchasable", danger: true, onSelect: markUnpurchasable }]}
      />,
      { locale: "zh-TW" },
    )
    expect(screen.queryByRole("button", { name: "Mark unpurchasable" })).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "更多動作" }))
    await user.click(await screen.findByRole("menuitem", { name: "Mark unpurchasable" }))
    expect(markUnpurchasable).toHaveBeenCalledOnce()
  })
})

describe("DataTable row clicks", () => {
  const linkColumns = (onCopy: () => void): DataColumn<Item>[] => [
    {
      key: "name",
      header: "Name",
      priority: "primary",
      cell: (r) => (
        <a href={`#${r.id}`}>
          <svg data-testid={`icon-${r.id}`} />
          {r.name}
        </a>
      ),
    },
    { key: "vendor", header: "Vendor", cell: (r) => r.vendor },
    {
      key: "tools",
      header: "Tools",
      cell: (r) => (
        <>
          <button type="button" onClick={onCopy}>
            Copy
          </button>
          <label>
            Note <span>{r.id}</span>
          </label>
          <span role="slider" aria-valuenow={1} aria-label="Level" />
          <span data-row-click-ignore="">Widget</span>
          {r.id === "a" && (
            <Popover.Root>
              <Popover.Trigger asChild>
                <button type="button">Details</button>
              </Popover.Trigger>
              <Portal>
                <Popover.Positioner>
                  <Popover.Content>Popover body</Popover.Content>
                </Popover.Positioner>
              </Portal>
            </Popover.Root>
          )}
        </>
      ),
    },
  ]

  function renderClickable(onRowClick: (row: Item) => void, onCopy = vi.fn(), selected: string[] = []) {
    renderWithUi(
      <DataTable
        rows={items.slice(0, 2)}
        columns={linkColumns(onCopy)}
        getRowId={(r) => r.id}
        selection={{ selected, onChange: () => {} }}
        rowActions={() => [{ value: "edit", label: "Edit", onSelect: () => {} }]}
        onRowClick={onRowClick}
      />,
    )
    return screen.getAllByRole("row").slice(1)
  }

  afterEach(() => window.getSelection()?.removeAllRanges())

  it("clicks the row from anywhere that is not a control of its own", async () => {
    const onRowClick = vi.fn()
    const user = userEvent.setup()
    renderClickable(onRowClick)
    await user.click(screen.getByText("Mouser"))
    expect(onRowClick).toHaveBeenCalledOnce()
    expect(onRowClick.mock.lastCall![0]).toBe(items[1])
  })

  it("leaves links, buttons, labels, widgets, the checkbox, the ⋯ menu and ignored parts to themselves", async () => {
    const onRowClick = vi.fn()
    const onCopy = vi.fn()
    const user = userEvent.setup()
    const [row] = renderClickable(onRowClick, onCopy)
    const inRow = within(row!)
    await user.click(inRow.getByRole("link", { name: "Resistor kit" }))
    await user.click(screen.getByTestId("icon-a"))
    await user.click(inRow.getByRole("button", { name: "Copy" }))
    await user.click(inRow.getByText("Note"))
    await user.click(inRow.getByRole("slider", { name: "Level" }))
    await user.click(inRow.getByRole("checkbox", { name: "Select row" }))
    await user.click(inRow.getByText("Widget"))
    await user.click(inRow.getByRole("button", { name: "More actions" }))
    await user.click(await screen.findByRole("menuitem", { name: "Edit" }))
    expect(onCopy).toHaveBeenCalledOnce()
    expect(onRowClick).not.toHaveBeenCalled()
  })

  it("does not open a row with the click that closes an open menu or popover", async () => {
    const onRowClick = vi.fn()
    const user = userEvent.setup()
    const [first] = renderClickable(onRowClick)
    await user.click(within(first!).getByRole("button", { name: "More actions" }))
    await screen.findByRole("menuitem", { name: "Edit" })
    await user.click(screen.getByText("Mouser"))
    expect(onRowClick).not.toHaveBeenCalled()

    await user.click(within(first!).getByRole("button", { name: "Details" }))
    await user.click(await screen.findByText("Popover body"))
    expect(onRowClick).not.toHaveBeenCalled()

    await user.keyboard("{Escape}")
    await waitFor(() => expect(document.querySelector("[data-part=content][data-state=open]")).toBeNull())
    await user.click(screen.getByText("Mouser"))
    expect(onRowClick).toHaveBeenCalledOnce()
  })

  it("does not open a row when the click ends a drag selecting text, even one that started in another row", async () => {
    const onRowClick = vi.fn()
    const [first, second] = renderClickable(onRowClick)
    const range = document.createRange()
    range.setStart(within(first!).getByText("Digikey").firstChild!, 2)
    range.setEnd(within(second!).getByText("Mouser").firstChild!, 3)
    window.getSelection()!.addRange(range)
    fireEvent.click(within(second!).getByText("Mouser"))
    expect(onRowClick).not.toHaveBeenCalled()
  })

  it("still opens the row when the table sits inside something clickable", async () => {
    const onRowClick = vi.fn()
    const user = userEvent.setup()
    renderWithUi(
      <div role="button" tabIndex={0}>
        <DataTable rows={items} columns={columns} getRowId={(r) => r.id} onRowClick={onRowClick} />
      </div>,
    )
    await user.click(screen.getByText("Servo"))
    expect(onRowClick).toHaveBeenCalledWith(items[1], expect.anything())
  })

  it("keeps rows out of the tab order; the row's link is the way in from a keyboard", () => {
    const rows = renderClickable(vi.fn())
    for (const row of rows) expect(row).not.toHaveAttribute("tabindex")
  })

  it("keeps a picked row tinted under the pointer", () => {
    const [row] = renderClickable(vi.fn(), vi.fn(), ["a"])
    const cls = [...row!.classList]
    const rules = [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules]).flatMap((r) => ("cssRules" in r ? [...(r as CSSGroupingRule).cssRules] : [r]))
    const selectedHover = rules.find((r) => cls.some((c) => r.cssText.includes(`.${c}:`)) && r.cssText.includes(":hover") && r.cssText.includes("[data-selected]"))
    expect(selectedHover?.cssText).toContain("brand-subtle")
  })
})

const sortableColumns: DataColumn<Item>[] = [
  { ...columns[0]!, sortValue: (r) => r.name },
  columns[1]!,
  { ...columns[2]!, sortValue: (r) => (r.qty === 4 ? null : r.qty) },
]
const names = () => screen.getAllByRole("row").slice(1).map((r) => within(r).getAllByRole("cell")[0]!.textContent)

function Sortable({ groupBy }: { groupBy?: (r: Item) => string }) {
  const [by, setBy] = useState<DataSort["by"]>(null)
  return <DataTable rows={items} columns={sortableColumns} getRowId={(r) => r.id} sort={{ by, onChange: setBy }} groupBy={groupBy} />
}

describe("DataTable sorting", () => {
  it("cycles a header ascending, descending, off, and marks the sorted column", async () => {
    const user = userEvent.setup()
    renderWithUi(<Sortable />)
    const header = () => screen.getByRole("columnheader", { name: /Name/ })
    const click = () => user.click(within(header()).getByRole("button"))
    expect(screen.queryByRole("button", { name: "Vendor" })).not.toBeInTheDocument()
    expect(names()).toEqual(["Resistor kit", "Servo", "USB cable"])

    await click()
    expect(header()).toHaveAttribute("aria-sort", "ascending")
    await click()
    expect(header()).toHaveAttribute("aria-sort", "descending")
    expect(names()).toEqual(["USB cable", "Servo", "Resistor kit"])
    await click()
    expect(header()).toHaveAttribute("aria-sort", "none")
    expect(names()).toEqual(["Resistor kit", "Servo", "USB cable"])
  })

  it("puts null last in either direction", async () => {
    const user = userEvent.setup()
    renderWithUi(<Sortable />)
    const qty = () => within(screen.getByRole("columnheader", { name: /Qty/ })).getByRole("button")
    await user.click(qty())
    expect(names()).toEqual(["Resistor kit", "USB cable", "Servo"])
    await user.click(qty())
    expect(names()).toEqual(["USB cable", "Resistor kit", "Servo"])
  })

  it("puts the arrow before a numeric heading, so the heading ends where its numbers end", () => {
    renderWithUi(<Sortable />)
    const button = (name: RegExp) => within(screen.getByRole("columnheader", { name })).getByRole("button")
    expect(button(/Qty/).firstChild?.nodeName).toBe("svg")
    expect(button(/Name/).lastChild?.nodeName).toBe("svg")
  })

  it("sorts within groups and keeps the groups in their order", async () => {
    const user = userEvent.setup()
    renderWithUi(<Sortable groupBy={(r) => r.vendor} />)
    const nameButton = () => within(screen.getByRole("columnheader", { name: /Name/ })).getByRole("button")
    await user.click(nameButton())
    await user.click(nameButton())
    expect(names()).toEqual(["Digikey", "USB cable", "Resistor kit", "Mouser", "Servo"])
  })

  it("offers a sort select for the cards on a phone", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderWithUi(<DataTable rows={items} columns={sortableColumns} getRowId={(r) => r.id} sort={{ by: null, onChange }} />, { locale: "zh-TW" })
    await user.selectOptions(screen.getByRole("combobox", { name: "排序", hidden: true }), "qty")
    expect(onChange).toHaveBeenLastCalledWith({ key: "qty", direction: "asc" })
  })

  // A server that sorts each key one way: name A to Z, qty high to low; vendor sorts both ways with no sortValue.
  const serverColumns: DataColumn<Item>[] = [
    { ...columns[0]!, sortDirections: ["asc"] },
    { ...columns[1]!, sortDirections: ["asc", "desc"] },
    { ...columns[2]!, sortDirections: ["desc"] },
  ]

  function ServerSorted({ onChange }: { onChange?: (by: DataSort["by"]) => void }) {
    const [by, setBy] = useState<DataSort["by"]>({ key: "name", direction: "asc" })
    const change = (next: DataSort["by"]) => (onChange?.(next), setBy(next))
    // The rows come as the server sent them, whatever `by` says.
    return <DataTable rows={[items[2]!, items[0]!, items[1]!]} columns={serverColumns} getRowId={(r) => r.id} sort={{ by, onChange: change, manual: true }} />
  }

  it("shows the rows in the order they came when the sort is manual", async () => {
    const user = userEvent.setup()
    renderWithUi(<ServerSorted />)
    expect(screen.getByRole("columnheader", { name: /Name/ })).toHaveAttribute("aria-sort", "ascending")
    expect(names()).toEqual(["USB cable", "Resistor kit", "Servo"])
    // A column with sortDirections and no sortValue sorts when the sort is manual.
    await user.click(within(screen.getByRole("columnheader", { name: /Vendor/ })).getByRole("button"))
    expect(screen.getByRole("columnheader", { name: /Vendor/ })).toHaveAttribute("aria-sort", "ascending")
    expect(names()).toEqual(["USB cable", "Resistor kit", "Servo"])
  })

  it("goes through only the column's own directions", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderWithUi(<ServerSorted onChange={onChange} />)
    const click = (name: RegExp) => user.click(within(screen.getByRole("columnheader", { name })).getByRole("button"))
    await click(/Qty/)
    expect(onChange).toHaveBeenLastCalledWith({ key: "qty", direction: "desc" })
    await click(/Qty/)
    expect(onChange).toHaveBeenLastCalledWith(null)
    await click(/Name/)
    expect(onChange).toHaveBeenLastCalledWith({ key: "name", direction: "asc" })
    await click(/Name/)
    expect(onChange).toHaveBeenLastCalledWith(null)
  })

  it("does not make a header sortable from sortDirections alone when the table sorts", () => {
    renderWithUi(<DataTable rows={items} columns={serverColumns} getRowId={(r) => r.id} sort={{ by: null, onChange: () => {} }} />)
    expect(within(screen.getByRole("columnheader", { name: /Vendor/ })).queryByRole("button")).not.toBeInTheDocument()
  })

  it("keeps the phone sort select to the column's directions", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderWithUi(<ServerSorted onChange={onChange} />)
    const flip = () => screen.queryByRole("button", { name: /Sort (de|a)scending/, hidden: true })
    // Name sorts one way only: no button to flip it.
    expect(flip()).not.toBeInTheDocument()
    await user.selectOptions(screen.getByRole("combobox", { name: "Sort by", hidden: true }), "qty")
    expect(onChange).toHaveBeenLastCalledWith({ key: "qty", direction: "desc" })
    await user.selectOptions(screen.getByRole("combobox", { name: "Sort by", hidden: true }), "vendor")
    // Vendor sorts both ways, so it keeps the descending order picked before.
    expect(onChange).toHaveBeenLastCalledWith({ key: "vendor", direction: "desc" })
    expect(flip()).toBeInTheDocument()
  })

  it("has no flip button on a phone when the sort is by a column not on show", () => {
    renderWithUi(<DataTable rows={items} columns={serverColumns} getRowId={(r) => r.id} sort={{ by: { key: "param.gone", direction: "asc" }, onChange: () => {}, manual: true }} />)
    expect(screen.getByRole("combobox", { name: "Sort by", hidden: true })).toHaveValue("")
    expect(screen.queryByRole("button", { name: /Sort (de|a)scending/, hidden: true })).not.toBeInTheDocument()
  })

  it("shows an unsorted one-way column's only direction, faintly", () => {
    const { container: arrows } = renderWithUi(
      <>
        <LuArrowDown opacity="0.4" />
        <LuArrowUpDown opacity="0.4" />
      </>,
    )
    const [down, both] = [...arrows.querySelectorAll("svg")].map((s) => s.outerHTML)
    renderWithUi(<DataTable rows={items} columns={serverColumns} getRowId={(r) => r.id} sort={{ by: null, onChange: () => {}, manual: true }} />)
    const arrow = (name: RegExp) => within(screen.getByRole("columnheader", { name })).getByRole("button").querySelector("svg")!.outerHTML
    expect(arrow(/Qty/)).toBe(down)
    expect(arrow(/Vendor/)).toBe(both)
  })
})

const many: Item[] = Array.from({ length: 25 }, (_, i) => ({ id: `r${i + 1}`, name: `Row ${String(i + 1).padStart(2, "0")}`, vendor: "V", qty: i, ordered: false }))

function Paged({ initial = 1, data = many, onPage }: { initial?: number; data?: Item[]; onPage?: (p: number) => void }) {
  const [page, setPage] = useState(initial)
  const [pageSize, setPageSize] = useState(10)
  const [selected, setSelected] = useState<string[]>([])
  const pagination: DataPagination = { page, pageSize, onPageChange: (p) => (onPage?.(p), setPage(p)), onPageSizeChange: setPageSize, pageSizes: [10, 20] }
  return (
    <>
      <DataTable rows={data} columns={columns} getRowId={(r) => r.id} pagination={pagination} selection={{ selected, onChange: setSelected }} />
      <SelectionBar count={selected.length} onClear={() => setSelected([])}>
        <button>Act</button>
      </SelectionBar>
    </>
  )
}

describe("DataTable pagination", () => {
  it("shows one page of rows with the range, and keeps picks across pages", async () => {
    const user = userEvent.setup()
    renderWithUi(<Paged />)
    expect(names()).toHaveLength(10)
    expect(screen.getByText("1–10 / 25")).toBeInTheDocument()

    await user.click(screen.getAllByRole("checkbox", { name: "Select all" })[0]!)
    expect(screen.getByRole("region", { name: "10 selected" })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Next page" }))
    expect(screen.getByText("11–20 / 25")).toBeInTheDocument()
    expect(screen.getByText("Row 11")).toBeInTheDocument()
    expect(screen.queryByText("Row 01")).not.toBeInTheDocument()
    // The header checkbox starts empty here and adds only this page's rows.
    expect(screen.getByRole("region", { name: "10 selected" })).toBeInTheDocument()
    await user.click(screen.getAllByRole("checkbox", { name: "Select all" })[0]!)
    expect(screen.getByRole("region", { name: "20 selected" })).toBeInTheDocument()
  })

  it("goes back to the first page when the rows-per-page changes", async () => {
    const user = userEvent.setup()
    renderWithUi(<Paged initial={3} />)
    await user.selectOptions(screen.getByRole("combobox", { name: "Rows per page" }), "20")
    expect(screen.getByText("1–20 / 25")).toBeInTheDocument()
  })

  it("keeps the rows-per-page select while a smaller size would split the list, and pages groups whole", async () => {
    const user = userEvent.setup()
    function Big() {
      const [pageSize, setPageSize] = useState(10)
      return <DataTable rows={many} columns={columns} getRowId={(r) => r.id} pagination={{ page: 1, pageSize, onPageChange: () => {}, onPageSizeChange: setPageSize, pageSizes: [10, 50] }} />
    }
    renderWithUi(<Big />)
    await user.selectOptions(screen.getByRole("combobox", { name: "Rows per page", hidden: true }), "50")
    expect(screen.getByRole("combobox", { name: "Rows per page", hidden: true })).toHaveValue("50")
    expect(screen.queryByRole("button", { name: "Next page" })).not.toBeInTheDocument()

    const mixed = [items[0]!, items[1]!, items[2]!]
    renderWithUi(<DataTable rows={mixed} columns={columns} getRowId={(r) => r.id} groupBy={(r) => r.vendor} pagination={{ page: 1, pageSize: 2, onPageChange: () => {} }} />)
    // Digikey's two rows come first, so page 1 holds the whole group instead of Digikey, Mouser.
    expect(screen.getByText("USB cable")).toBeInTheDocument()
    expect(screen.queryAllByText("Servo")).toHaveLength(0)
  })

  it("labels a group with all its rows, not just the page's part", () => {
    const label = vi.fn((key: string, rows: Item[]) => `${key} · ${rows.length}`)
    renderWithUi(<DataTable rows={items} columns={columns} getRowId={(r) => r.id} groupBy={(r) => r.vendor} groupLabel={label} pagination={{ page: 1, pageSize: 1, onPageChange: () => {} }} />)
    expect(screen.getByText("Digikey · 2")).toBeInTheDocument()
  })

  it("does not reset the page while rows are still loading", () => {
    const onPage = vi.fn()
    renderWithUi(<DataTable rows={[]} columns={columns} getRowId={(r) => r.id} pagination={{ page: 3, pageSize: 10, onPageChange: onPage }} />)
    expect(onPage).not.toHaveBeenCalled()
  })

  it("hides the pager when everything fits on one page", () => {
    renderWithUi(<Paged data={many.slice(0, 5)} />)
    expect(screen.queryByRole("button", { name: "Next page" })).not.toBeInTheDocument()
  })

  it("draws only the pager when the server pages", () => {
    renderWithUi(<DataTable rows={many.slice(0, 3)} columns={columns} getRowId={(r) => r.id} pagination={{ page: 2, pageSize: 3, count: 134, onPageChange: () => {} }} />)
    expect(names()).toHaveLength(3)
    expect(screen.getByText("4–6 / 134")).toBeInTheDocument()
  })

  it("asks for the last page once when the list shrinks below the current page", () => {
    const onPage = vi.fn()
    const { rerender } = renderWithUi(<Paged initial={3} onPage={onPage} />)
    expect(onPage).not.toHaveBeenCalled()
    rerender(<Paged initial={3} data={many.slice(0, 12)} onPage={onPage} />)
    expect(onPage).toHaveBeenCalledExactlyOnceWith(2)
  })
})

describe("DataTable cursor pagination", () => {
  // A cursor page: `hasNext` given, on the last page too.
  const cursorPage = (over: Partial<DataPagination> = {}): DataPagination => ({ page: 1, pageSize: 10, hasNext: true, onPageChange: () => {}, ...over })

  it("shows the page as it came, with previous and next around the page number and no range", async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    const rows = [...many].reverse()
    renderWithUi(
      <DataTable rows={rows} columns={sortableColumns} getRowId={(r) => r.id} sort={{ by: { key: "name", direction: "asc" }, onChange: () => {} }} pagination={cursorPage({ onPageChange })} />,
    )
    // Not sliced and not sorted: the server sent this page in this order.
    expect(names()).toHaveLength(25)
    expect(names()[0]).toBe("Row 25")
    expect(screen.getByRole("navigation", { name: "Pages" })).toBeInTheDocument()
    expect(screen.getByText("Page 1")).toBeInTheDocument()
    expect(screen.queryByText(/\//)).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Page 2" })).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "Next page" }))
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(2)
  })

  it("steps back from a later page and stops at the last one, without holding the page to a count", async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    renderWithUi(<DataTable rows={items} columns={columns} getRowId={(r) => r.id} pagination={cursorPage({ page: 7, hasNext: false, onPageChange })} />, { locale: "zh-TW" })
    // Three rows on page 7 of a 10-row page size: a numbered pager would ask for page 1.
    expect(screen.getByText("第 7 頁")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "下一頁" })).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "上一頁" }))
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(6)
  })

  it("shows the page count and the total when the server gives one, still without jumping", () => {
    renderWithUi(<DataTable rows={many.slice(0, 10)} columns={columns} getRowId={(r) => r.id} pagination={cursorPage({ page: 2, count: 134 })} />)
    expect(screen.getByText("2 / 14")).toBeInTheDocument()
    expect(screen.getByText("134 in all")).toBeInTheDocument()
    expect(screen.queryByText(/–/)).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Page 3" })).not.toBeInTheDocument()
  })

  it("offers the rows-per-page select, and starts again from the first page with it", async () => {
    const user = userEvent.setup()
    const calls: string[] = []
    renderWithUi(
      <DataTable
        rows={many.slice(0, 10)}
        columns={columns}
        getRowId={(r) => r.id}
        pagination={cursorPage({ page: 3, pageSizes: [10, 25], onPageSizeChange: (n) => calls.push(`size ${n}`), onPageChange: (p) => calls.push(`page ${p}`) })}
      />,
    )
    await user.selectOptions(screen.getByRole("combobox", { name: "Rows per page" }), "25")
    expect(calls).toEqual(["size 25", "page 1"])
  })

  it("waits while a page loads, and shows no pager for a single page", () => {
    const { rerender } = renderWithUi(<DataTable rows={items} columns={columns} getRowId={(r) => r.id} pagination={cursorPage({ page: 2, loading: true })} />)
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled()
    // The page on screen stays while the next one loads; screen readers hear that it is updating.
    expect(screen.getByRole("table")).toHaveAttribute("aria-busy", "true")
    rerender(<DataTable rows={items} columns={columns} getRowId={(r) => r.id} pagination={cursorPage({ page: 2 })} />)
    expect(screen.getByRole("table")).not.toHaveAttribute("aria-busy")
    expect(screen.getByRole("button", { name: "Previous page" })).toBeEnabled()

    renderWithUi(<DataTable rows={items} columns={columns} getRowId={(r) => r.id} pagination={cursorPage({ hasNext: false })} aria-label="Single" />)
    expect(screen.getAllByRole("navigation", { name: "Pages" })).toHaveLength(1)
  })

  it("keeps the pager on an empty page: the way back from a later page, the way on from the first", async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    const { unmount } = renderWithUi(<DataTable rows={[]} columns={columns} getRowId={(r) => r.id} empty={<p>Nothing here</p>} pagination={cursorPage({ page: 2, hasNext: false, onPageChange })} />)
    expect(screen.getByText("Nothing here")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Previous page" }))
    expect(onPageChange).toHaveBeenLastCalledWith(1)
    unmount()

    // A server that filters as it pages can send an empty first page with more after it.
    renderWithUi(<DataTable rows={[]} columns={columns} getRowId={(r) => r.id} empty={<p>None on this page</p>} pagination={cursorPage({ onPageChange })} />)
    expect(screen.getByText("None on this page")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Next page" }))
    expect(onPageChange).toHaveBeenLastCalledWith(2)
  })

  it("shows no pager on an empty, only page", () => {
    renderWithUi(<DataTable rows={[]} columns={columns} getRowId={(r) => r.id} empty={<p>None yet</p>} pagination={cursorPage({ hasNext: false })} />)
    expect(screen.getByText("None yet")).toBeInTheDocument()
    expect(screen.queryByRole("navigation", { name: "Pages" })).not.toBeInTheDocument()
  })

  it("does not ask a cursor for the last page when its page holds fewer rows", () => {
    const onPageChange = vi.fn()
    renderWithUi(<DataTable rows={items} columns={columns} getRowId={(r) => r.id} pagination={cursorPage({ page: 4, pageSize: 2, onPageChange })} />)
    expect(onPageChange).not.toHaveBeenCalled()
  })

  it("keeps a cursor's page when the total shrinks under it, so Previous goes back one page", async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    // On page 14 of 134 rows, 5 are deleted: 129 rows make 13 pages, but this is still the 14th.
    renderWithUi(<DataTable rows={many.slice(0, 4)} columns={columns} getRowId={(r) => r.id} pagination={cursorPage({ page: 14, count: 129, hasNext: false, onPageChange })} />)
    expect(screen.getByText("14 / 14")).toBeInTheDocument()
    expect(onPageChange).not.toHaveBeenCalled()
    await user.click(screen.getByRole("button", { name: "Previous page" }))
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(13)
  })

  it("warns once, in development, when hasNext goes from a boolean to undefined", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    try {
      const table = (hasNext: boolean | undefined) => <DataTable rows={items} columns={columns} getRowId={(r) => r.id} pagination={{ page: 1, pageSize: 10, hasNext, onPageChange: () => {} }} />
      // Numbered from the start: nothing to warn about.
      const { rerender, unmount } = renderWithUi(table(undefined))
      rerender(table(undefined))
      expect(warn).not.toHaveBeenCalled()
      unmount()

      const cursor = renderWithUi(table(true))
      cursor.rerender(table(undefined))
      cursor.rerender(table(false))
      cursor.rerender(table(undefined))
      expect(warn).toHaveBeenCalledOnce()
      expect(warn.mock.calls[0]![0]).toMatch(/hasNext went from a boolean to undefined/)
    } finally {
      warn.mockRestore()
    }
  })
})

describe("DataTable numbered pagination while loading", () => {
  it("lets the numbered pager wait while the server fetches a page", () => {
    renderWithUi(<DataTable rows={many.slice(0, 10)} columns={columns} getRowId={(r) => r.id} pagination={{ page: 2, pageSize: 10, count: 134, loading: true, onPageChange: () => {} }} />)
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Page 3" })).toBeDisabled()
    expect(screen.getByRole("table")).toHaveAttribute("aria-busy", "true")
  })
})

describe("SelectionBar", () => {
  // Where an element is display: none: "phone" under a max-width @media, "wide" under a min-width one.
  // (jsdom applies every @media block whatever its condition, so computed styles cannot tell.)
  const hiddenOn = (el: Element) => {
    const found = new Set<string>()
    const walk = (rules: CSSRuleList, media: string) => {
      for (const rule of rules) {
        if (rule instanceof CSSStyleRule && el.matches(rule.selectorText) && rule.style.getPropertyValue("display") === "none")
          found.add(media.includes("max-width") ? "phone" : media.includes("min-width") ? "wide" : "always")
        else if ("cssRules" in rule) walk(rule.cssRules as CSSRuleList, rule instanceof CSSMediaRule ? rule.media.mediaText : media)
      }
    }
    for (const sheet of document.styleSheets) walk(sheet.cssRules, "")
    return [...found]
  }

  it("is one Clear selection button: its text from sm up, an ✕ below", async () => {
    const onClear = vi.fn()
    const user = userEvent.setup()
    renderWithUi(
      <SelectionBar count={3} onClear={onClear}>
        <button>Promote to global</button>
      </SelectionBar>,
    )
    const region = screen.getByRole("region", { name: "3 selected" })
    const clear = within(region).getByRole("button", { name: "Clear selection" })
    expect(within(region).getAllByRole("button", { name: "Clear selection", hidden: true })).toHaveLength(1)
    expect(hiddenOn(within(clear).getByText("Clear selection"))).toEqual(["phone"])
    expect(hiddenOn(clear.querySelector("svg")!)).toEqual(["wide"])
    expect(clear.querySelector("svg")).toHaveAttribute("aria-hidden", "true")
    await user.click(clear)
    expect(onClear).toHaveBeenCalledOnce()
  })

  it("names the ✕ in a tooltip shown only below sm", async () => {
    const user = userEvent.setup()
    renderWithUi(
      <SelectionBar count={2} onClear={() => {}}>
        <button>Order</button>
      </SelectionBar>,
      { locale: "zh-TW" },
    )
    await user.hover(screen.getByRole("button", { name: "取消選取" }))
    const tip = await screen.findByRole("tooltip", { hidden: true })
    expect(tip).toHaveTextContent("取消選取")
    expect(hiddenOn(tip)).toEqual(["wide"])
  })

  it("never shortens or squeezes the count, so a cut never shows a wrong number", () => {
    renderWithUi(
      <SelectionBar count={1234} onClear={() => {}}>
        <button>Order</button>
      </SelectionBar>,
      { locale: "zh-TW" },
    )
    const style = getComputedStyle(screen.getByText("已選 1234 項"))
    expect(style.whiteSpace).toBe("nowrap")
    expect(style.textOverflow).not.toBe("ellipsis")
    expect(style.overflow).not.toBe("hidden")
    expect(style.flexShrink).toBe("0")
  })
})

describe("FilterBar", () => {
  it("searches, keeps the filters behind one button with their count, and clears them", async () => {
    const onSearch = vi.fn()
    const onClear = vi.fn()
    const user = userEvent.setup()
    renderWithUi(
      <FilterBar search={{ value: "", onChange: onSearch }} activeCount={2} onClear={onClear}>
        <label>
          Status
          <select />
        </label>
      </FilterBar>,
      { locale: "zh-TW" },
    )
    await user.type(screen.getByRole("textbox", { name: "搜尋" }), "s")
    expect(onSearch).toHaveBeenCalledWith("s")
    expect(screen.queryByLabelText("Status")).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /篩選\s*2/ }))
    expect(await screen.findByLabelText("Status")).toBeInTheDocument()
    await user.click(screen.getAllByRole("button", { name: "清除篩選" })[0]!)
    expect(onClear).toHaveBeenCalled()
  })

  it("shows the filter button's badge only while a filter is set", () => {
    const { rerender } = renderWithUi(
      <FilterBar activeCount={0}>
        <select />
      </FilterBar>,
    )
    expect(screen.getByRole("button", { name: "Filter" })).toBeInTheDocument()
    expect(screen.queryByText("0")).not.toBeInTheDocument()
    rerender(
      <FilterBar activeCount={3}>
        <select />
      </FilterBar>,
    )
    expect(screen.getByRole("button", { name: /^Filter\s*3$/ })).toBeInTheDocument()
  })
})

describe("GroupByMenu", () => {
  const options = [
    { value: "vendor", label: "Vendor" },
    { value: "status", label: "Status" },
  ]

  it("shows the current grouping, picks another and removes it with the ✕", async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    const { rerender } = renderWithUi(<GroupByMenu options={options} value={null} onChange={onChange} />)
    expect(screen.getByRole("button", { name: "Group by" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Remove grouping" })).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Group by" }))
    await user.click(await screen.findByRole("menuitemradio", { name: "Status" }))
    expect(onChange).toHaveBeenCalledWith("status")
    rerender(<GroupByMenu options={options} value="vendor" onChange={onChange} />)
    expect(screen.getByRole("button", { name: "Group by: Vendor" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Remove grouping" }))
    expect(onChange).toHaveBeenLastCalledWith(null)
  })

  it("removes the grouping from the menu and keeps focus on the button after the ✕", async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    const { rerender } = renderWithUi(<GroupByMenu options={options} value="vendor" onChange={onChange} />)
    await user.click(screen.getByRole("button", { name: "Group by: Vendor" }))
    await user.click(await screen.findByRole("menuitemradio", { name: "No grouping" }))
    expect(onChange).toHaveBeenLastCalledWith(null)
    rerender(<GroupByMenu options={options} value="vendor" onChange={onChange} />)
    await user.click(screen.getByRole("button", { name: "Remove grouping" }))
    rerender(<GroupByMenu options={options} value={null} onChange={onChange} />)
    expect(screen.getByRole("button", { name: "Group by" })).toHaveFocus()
  })

  it("shows a label with $ patterns as written", () => {
    renderWithUi(<GroupByMenu options={[{ value: "cost", label: "Cost $$" }]} value="cost" onChange={() => {}} />)
    expect(screen.getByRole("button", { name: "Group by: Cost $$" })).toBeInTheDocument()
  })

  it("shows a value that is not an option as not grouped", () => {
    renderWithUi(<GroupByMenu options={options} value="subsystem" onChange={() => {}} />)
    expect(screen.getByRole("button", { name: "Group by" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Remove grouping" })).not.toBeInTheDocument()
  })
})

describe("FilterBar grouping", () => {
  it("puts the group-by menu before the filter button and leaves it out of Clear filters", async () => {
    const onClear = vi.fn()
    const onChange = vi.fn()
    const user = userEvent.setup()
    renderWithUi(
      <FilterBar activeCount={1} onClear={onClear} grouping={{ options: [{ value: "vendor", label: "Vendor" }], value: "vendor", onChange }}>
        <span>field</span>
      </FilterBar>,
    )
    const names = screen.getAllByRole("button").map((b) => b.getAttribute("aria-label") ?? b.textContent)
    const groupAt = names.findIndex((n) => n?.startsWith("Group by"))
    const filterAt = names.findIndex((n) => n?.startsWith("Filter"))
    expect(groupAt).toBeGreaterThanOrEqual(0)
    expect(groupAt).toBeLessThan(filterAt)
    await user.click(screen.getAllByRole("button", { name: "Clear filters" }).at(-1)!)
    expect(onClear).toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe("FactList and Totals", () => {
  it("pairs labels with values", () => {
    renderWithUi(<FactList items={[{ label: "Deadline", value: "11/23 03:34" }]} />)
    expect(screen.getByText("Deadline").tagName).toBe("DT")
    expect(screen.getByText("11/23 03:34").tagName).toBe("DD")
  })

  it("keeps each fact its own height and breaks long values inside their column, in elements too", () => {
    const url = "https://www.revrobotics.com/rev-21-1650-neo-brushless-motor-v1-1/"
    renderWithUi(
      <FactList
        items={[
          { label: "Reference", value: "PO-2026-SPRING-REVROBOTICS-0042" },
          { label: "Product page", value: <HStack><Badge>REV</Badge><a href={url}>{url}</a></HStack> },
          { label: "Status", value: <Badge>Done</Badge> },
        ]}
      />,
    )
    const plain = screen.getByText("PO-2026-SPRING-REVROBOTICS-0042")
    expect(getComputedStyle(plain.closest("dl")!).alignItems).toBe("start")
    expect(getComputedStyle(plain).overflowWrap).toBe("anywhere")
    expect(getComputedStyle(screen.getByRole("link")).overflowWrap).toBe("anywhere")
    expect(getComputedStyle(screen.getByRole("link").parentElement!).overflowWrap).toBe("anywhere")
  })

  it("sets the total apart", () => {
    renderWithUi(
      <Totals
        lines={[
          { label: "Items", value: "145.00 USD" },
          { label: "Estimate", value: "145.00 USD", emphasis: true },
        ]}
      />,
    )
    expect(screen.getByText("Estimate").tagName).toBe("DT")
    expect(screen.getAllByText("145.00 USD")).toHaveLength(2)
    expect(screen.getAllByText("145.00 USD")[0]!.closest("dd")).not.toBeNull()
  })
})
