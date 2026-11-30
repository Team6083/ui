import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { renderWithUi } from "../test-utils.js"
import { InfoTip, type InfoTipStatus } from "./toggle-tip.js"

// The palette a button was given, as the theme resolves it.
const paletteOf = (el: HTMLElement) => getComputedStyle(el).getPropertyValue("--chakra-colors-color-palette-fg").trim()
const themeColor = (palette: string) => getComputedStyle(document.documentElement).getPropertyValue(`--chakra-colors-${palette}-fg`).trim()
const iconOf = (el: HTMLElement) => el.querySelector("svg")!.innerHTML

describe("InfoTip", () => {
  it("is a gray ⓘ labeled in the app's locale by default, and opens its content on click", async () => {
    const user = userEvent.setup()
    renderWithUi(<InfoTip content="Set by the batch owner." />, { locale: "zh-TW" })
    const button = screen.getByRole("button", { name: "更多資訊" })
    expect(paletteOf(button)).toBe(themeColor("gray"))
    await user.click(button)
    expect(await screen.findByText("Set by the batch owner.")).toBeVisible()
  })

  it("gives each status its own icon, color and label", () => {
    renderWithUi(
      <>
        <InfoTip content="neutral" />
        <InfoTip status="warning" content="details" />
        <InfoTip status="error" content="details" />
      </>,
    )
    const info = screen.getByRole("button", { name: "More info" })
    const warning = screen.getByRole("button", { name: "Show warning" })
    const error = screen.getByRole("button", { name: "Show error" })
    expect([info, warning, error].map(paletteOf)).toEqual(["gray", "orange", "red"].map(themeColor))
    expect(themeColor("orange")).not.toBe("")
    expect(new Set([info, warning, error].map(iconOf)).size).toBe(3)
  })

  it("lets buttonProps override the label and the color", () => {
    renderWithUi(<InfoTip status="warning" content="details" buttonProps={{ "aria-label": "3 of 5 received, show warning", colorPalette: "blue" }} />)
    expect(paletteOf(screen.getByRole("button", { name: "3 of 5 received, show warning" }))).toBe(themeColor("blue"))
  })

  it("falls back to info for a status it does not know, instead of failing to render", () => {
    renderWithUi(<InfoTip status={"success" as InfoTipStatus} content="details" />)
    expect(screen.getByRole("button", { name: "More info" })).toBeInTheDocument()
  })
})
