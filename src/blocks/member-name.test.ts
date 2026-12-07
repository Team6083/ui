import { memberDisplayName } from "./member-avatar.js"

describe("memberDisplayName", () => {
  it("puts the family name first for Chinese, Japanese and Korean, without spaces", () => {
    expect(memberDisplayName({ given_name: "怡君", family_name: "林" })).toBe("林怡君")
    expect(memberDisplayName({ given_name: "さくら", family_name: "山田" })).toBe("山田さくら")
    expect(memberDisplayName({ given_name: "민준", family_name: "김" })).toBe("김민준")
  })

  it("puts the given name first for other names, with spaces", () => {
    expect(memberDisplayName({ given_name: "Ada", middle_name: "King", family_name: "Lovelace" })).toBe("Ada King Lovelace")
  })

  it("follows name_order_preference when it is set", () => {
    expect(memberDisplayName({ given_name: "Kenn", family_name: "Huang", name_order_preference: "family_given" })).toBe("Huang Kenn")
    expect(memberDisplayName({ given_name: "怡君", family_name: "林", name_order_preference: "given_family" })).toBe("怡君林")
  })

  it("keeps spaces when only some parts are CJK", () => {
    expect(memberDisplayName({ given_name: "Kenn", family_name: "黃" })).toBe("黃 Kenn")
  })

  it("uses the nickname only when preferred and present", () => {
    expect(memberDisplayName({ given_name: "怡君", family_name: "林", nickname: "小林", name_preference: "nickname" })).toBe("小林")
    expect(memberDisplayName({ given_name: "怡君", family_name: "林", nickname: "小林" })).toBe("林怡君")
    expect(memberDisplayName({ given_name: "怡君", family_name: "林", name_preference: "nickname" })).toBe("林怡君")
  })

  it("falls back to name, then nickname, without name parts", () => {
    expect(memberDisplayName({ name: "林怡君" })).toBe("林怡君")
    expect(memberDisplayName({ nickname: "小林" })).toBe("小林")
    expect(memberDisplayName({})).toBe("")
  })
})
