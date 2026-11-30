import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { renderWithUi } from "../test-utils.js"
import { InfoTip } from "./toggle-tip.js"

// The palette a button was given, as the theme resolves it.
const paletteOf = (el: HTMLElement) => getComputedStyle(el).getPropertyValue("--chakra-colors-color-palette-fg").trim()
const themeColor = (palette: string) => getComputedStyle(document.documentElement).getPropertyValue(`--chakra-colors-${palette}-fg`).trim()

describe("InfoTip", () => {
  it("is a gray ⓘ labeled in the app's locale by default, and opens its content on click", async () => {
    const user = userEvent.setup()
    renderWithUi(<InfoTip content="Set by the batch owner." />, { locale: "zh-TW" })
    const button = screen.getByRole("button", { name: "說明" })
    expect(button).toHaveAttribute("data-scope", "popover")
    expect(paletteOf(button)).toBe(themeColor("gray"))
    await user.click(button)
    expect(await screen.findByText("Set by the batch owner.")).toBeVisible()
  })

  it.each([
    ["warning", "Warning", "orange"],
    ["error", "Error", "red"],
  ] as const)("takes the %s tone's icon, color and label", (tone, label, palette) => {
    renderWithUi(
      <>
        <InfoTip content="neutral" />
        <InfoTip tone={tone} content="details" />
      </>,
    )
    const neutral = screen.getByRole("button", { name: "More info" })
    const toned = screen.getByRole("button", { name: label })
    expect(paletteOf(toned)).toBe(themeColor(palette))
    expect(themeColor(palette)).not.toBe("")
    expect(toned.querySelector("svg")!.innerHTML).not.toBe(neutral.querySelector("svg")!.innerHTML)
  })

  it("lets buttonProps override the label", () => {
    renderWithUi(<InfoTip tone="warning" content="details" buttonProps={{ "aria-label": "3 of 5 received" }} />)
    expect(screen.getByRole("button", { name: "3 of 5 received" })).toBeInTheDocument()
  })
})
