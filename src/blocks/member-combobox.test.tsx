import { Field } from "@chakra-ui/react"
import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { renderWithUi } from "../test-utils.js"
import { MemberCombobox, memberLabel, memberMatches, type ComboboxMember } from "./member-combobox.js"

const lin: ComboboxMember = {
  id: "7f3a9c21-0b4e-4d2a-9e61-5c8d2f1a0b37",
  given_name: "怡君",
  family_name: "林",
  username: "yijun",
  email: "yijun.lin@example.org",
  keywords: ["B11205033"],
}
const ada: ComboboxMember = {
  id: "c41d0e88-2a7b-4f19-8c3e-6b5a9d2e7f04",
  given_name: "Ada",
  family_name: "Lovelace",
  nickname: "Countess",
  username: "ada",
  email: "ada@math.example.org",
}

describe("memberMatches", () => {
  it.each([
    ["怡君", lin],
    ["林怡", lin],
    ["LOVE", ada],
    ["countess", ada],
    ["lovelace ada", ada],
    ["jun", lin],
    ["yijun.l", lin],
    ["math", null],
    ["ada@math", ada],
    ["example.org", null],
    ["7f3a", lin],
    ["0b4e", null],
    ["1205", lin],
  ])("%s", (query, expected) => {
    const found = [lin, ada].filter((member) => memberMatches(member, query))
    expect(found).toEqual(expected ? [expected] : [])
  })

  it("matches every member when nothing is typed", () => {
    expect([lin, ada].filter((member) => memberMatches(member, "  "))).toEqual([lin, ada])
    expect([lin, ada].filter((member) => memberMatches(member, ""))).toEqual([lin, ada])
  })

  it("ignores accents", () => {
    expect(memberMatches({ id: "1", name: "José Núñez" }, "nunez")).toBe(true)
  })
})

describe("memberLabel", () => {
  it("falls back from name to username to email, and to the id only when nothing else exists", () => {
    expect(memberLabel({ id: "1", given_name: "Ada", username: "ada" })).toBe("Ada")
    expect(memberLabel({ id: "1", username: "ada", email: "ada@example.org" })).toBe("ada")
    expect(memberLabel({ id: "1", email: "ada@example.org" })).toBe("ada@example.org")
    expect(memberLabel({ id: "1" })).toBe("1")
  })
})

describe("MemberCombobox", () => {
  it("filters by what is typed and shows the username and email", async () => {
    const user = userEvent.setup()
    renderWithUi(<MemberCombobox members={[lin, ada]} />)
    await user.click(screen.getByRole("combobox"))
    // Typed key by key, jsdom drops a character once the list changes, Chakra's own examples included.
    await user.paste("b112")
    const options = await screen.findAllByRole("option")
    expect(options).toHaveLength(1)
    expect(options[0]).toHaveTextContent("林怡君")
    expect(options[0]).toHaveTextContent("yijun · yijun.lin@example.org")
  })

  it("submits the picked id under its name", async () => {
    const user = userEvent.setup()
    const { container } = renderWithUi(
      <form>
        <MemberCombobox members={[lin, ada]} name="userId" />
      </form>,
    )
    await user.type(screen.getByRole("combobox"), "ada")
    await user.click(await screen.findByRole("option", { name: /Ada Lovelace/ }))
    const form = container.querySelector("form")!
    expect(new FormData(form).getAll("userId")).toEqual([ada.id])
    expect(screen.getByRole("combobox")).toHaveValue("Ada Lovelace")
  })

  it("picks several as removable tags", async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    const { container } = renderWithUi(
      <form>
        <MemberCombobox members={[lin, ada]} name="ids" multiple defaultValue={[lin.id, ada.id]} onValueChange={onValueChange} />
      </form>,
    )
    expect(new FormData(container.querySelector("form")!).getAll("ids")).toEqual([lin.id, ada.id])
    await user.click(screen.getByRole("button", { name: "Remove 林怡君" }))
    expect(onValueChange).toHaveBeenLastCalledWith(expect.objectContaining({ value: [ada.id] }))
    expect(screen.queryByRole("button", { name: "Remove 林怡君" })).not.toBeInTheDocument()
  })

  it("is only required until something is picked when picking several", () => {
    renderWithUi(<MemberCombobox members={[lin, ada]} multiple required defaultValue={[lin.id]} />)
    expect(screen.getByRole("combobox")).not.toBeRequired()
  })

  it.each([
    ["readOnly", <MemberCombobox key="a" members={[lin, ada]} multiple readOnly defaultValue={[lin.id]} />],
    [
      "a read-only Field",
      <Field.Root key="b" readOnly>
        <MemberCombobox members={[lin, ada]} multiple defaultValue={[lin.id]} />
      </Field.Root>,
    ],
  ])("keeps picked members but not their remove button with %s", (_, ui) => {
    renderWithUi(ui)
    expect(screen.getAllByText("林怡君").length).toBeGreaterThan(0)
    expect(screen.queryByRole("button", { name: "Remove 林怡君" })).not.toBeInTheDocument()
  })

  it("speaks the app's language", async () => {
    const user = userEvent.setup()
    renderWithUi(<MemberCombobox members={[lin]} />, { locale: "zh-TW" })
    const input = screen.getByPlaceholderText("搜尋成員")
    await user.type(input, "zzz")
    expect(await screen.findByText("找不到符合的成員")).toBeInTheDocument()
  })
})
