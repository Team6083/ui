import { createSystem, defaultConfig, defineConfig } from "@chakra-ui/react"
import {
  cardAnatomy,
  checkboxAnatomy,
  checkboxCardAnatomy,
  colorPickerAnatomy,
  comboboxAnatomy,
  datePickerAnatomy,
  dialogAnatomy,
  drawerAnatomy,
  numberInputAnatomy,
  pinInputAnatomy,
  radioCardAnatomy,
  radioGroupAnatomy,
  ratingGroupAnatomy,
  segmentGroupAnatomy,
  selectAnatomy,
  switchAnatomy,
  tableAnatomy,
  tagAnatomy,
  tagsInputAnatomy,
} from "@chakra-ui/react/anatomy"

// Team theme on top of Chakra's defaults. Anything not defined here stays
// Chakra's default; only override a token once the team has decided on it.
// Fonts are the system's: no web font to load, nothing to add to font-src.

// `brand` is the primary color: use colorPalette="brand" for the app's own
// emphasis (today, the current user, primary actions) instead of naming a hue.
// The team has no brand color yet, so it points at Chakra's blue; changing
// BRAND_HUE (or replacing the scale with real values) re-colors every app.
const BRAND_HUE = "blue"
const SHADES = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"] as const

const ref = (shade: string) => `{colors.${BRAND_HUE}.${shade}}`
const modes = (light: string, dark: string) => ({ value: { _light: light, _dark: dark } })

// Chakra's font stack without the Inter it starts with, which showed only on
// devices that happen to have Inter installed.
const SYSTEM_FONTS = '-apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol"'

// Read-only fields. Chakra gives a read-only field no look of its own, so it
// passed for an editable one until someone typed into it. Here a read-only
// value keeps full-strength text, to read and copy, unlike disabled's fade:
// - a field with a box (input, select, picker…) gets a muted fill. The subtle
//   variant is filled already, so it trades its fill for a plain border instead.
// - a choice (checkbox, radio, switch, card) is filled muted gray, a checked
//   one a step darker with its mark in the text color, never the palette's.
// - buttons that would change the value (steppers, clear, open, remove a tag)
//   are hidden. The focus ring stays: keyboard users still tab onto the field.
// Slider and NativeSelect are left alone: Slider marks no read-only state to
// style, and a native <select> ignores readonly, so it would only look locked.
const READ_ONLY_BOX = { _readOnly: { bg: "bg.muted", cursor: "default" } }
const READ_ONLY_SUBTLE_BOX = { _readOnly: { bg: "transparent", borderColor: "border" } }
// Checked styles nest under _readOnly, so they outrank each variant's own.
const checked = (style: object) => ({ _checked: style, _indeterminate: style })
const MARK = { bg: "bg.muted", borderColor: "border.emphasized", cursor: "default", ...checked({ bg: "bg.emphasized", borderColor: "border.emphasized", color: "fg" }) }
const READ_ONLY_MARK = { _readOnly: MARK }
const READ_ONLY_CARD = {
  _readOnly: { bg: "bg.muted", cursor: "default", ...checked({ bg: "bg.muted", color: "fg", borderColor: "fg.subtle", boxShadowColor: "fg.subtle" }) },
}
const READ_ONLY_SWITCH = { _readOnly: { bg: "bg.muted", cursor: "default", ...checked({ bg: "fg.subtle" }) } }
const READ_ONLY_CURSOR = { _readOnly: { cursor: "default" } }
const HIDDEN_WHEN_READ_ONLY = { "[data-readonly] &": { display: "none" } }

/** A field whose `slot` is its box, plus the parts to hide when it is read-only. */
function readOnlyBox(slots: string[], slot: string, hidden: string[] = [], extra: Record<string, object> = {}) {
  return {
    slots,
    base: { [slot]: READ_ONLY_BOX, ...Object.fromEntries(hidden.map((part) => [part, HIDDEN_WHEN_READ_ONLY])), ...extra },
    variants: { variant: { subtle: { [slot]: READ_ONLY_SUBTLE_BOX } } },
  }
}

// Chakra leaves these small icon buttons with the arrow cursor; every other button gets the pointer.
const ICON_BUTTON = { cursor: "button", _disabled: { cursor: "disabled" } }

/** `recipe` with the pointer cursor added to its icon buttons, next to whatever else they are styled with. */
function withIconButtons<R extends { base: Record<string, object> }>(recipe: R, parts: string[]): R {
  return { ...recipe, base: { ...recipe.base, ...Object.fromEntries(parts.map((part) => [part, { ...recipe.base[part], ...ICON_BUTTON }])) } }
}

// Table rows paint nothing, so a table takes the surface it is on: Chakra's `line` variant gives them
// the page's `bg`, a black block in a dark card or dialog. A sticky header has to stay opaque, so each
// surface names its color for it; without one it is the page's. An app's own surface can set it too.
// The outline variant's header is muted, and stays so. `& tr`, not Chakra's `& :where(tr)`: it has to
// outrank the row's own background.
const surface = (color: string) => ({ "--table-header-bg": `colors.${color}` })
const TABLE = {
  slots: tableAnatomy.keys(),
  variants: {
    variant: { line: { row: { bg: "transparent" } }, outline: { header: surface("bg.muted") } },
    stickyHeader: { true: { header: { "& tr": { bg: "var(--table-header-bg, {colors.bg})" } } } },
  },
}

const config = defineConfig({
  theme: {
    recipes: {
      input: { base: READ_ONLY_BOX, variants: { variant: { subtle: READ_ONLY_SUBTLE_BOX } } },
      textarea: { base: READ_ONLY_BOX, variants: { variant: { subtle: READ_ONLY_SUBTLE_BOX } } },
    },
    slotRecipes: {
      table: TABLE,
      card: {
        slots: cardAnatomy.keys(),
        variants: { variant: { elevated: { root: surface("bg.panel") }, outline: { root: surface("bg.panel") }, subtle: { root: surface("bg.muted") } } },
      },
      dialog: { slots: dialogAnatomy.keys(), base: { content: surface("bg.panel") } },
      drawer: { slots: drawerAnatomy.keys(), base: { content: surface("bg.panel") } },
      // Number and pin inputs copy Chakra's input recipe, so they need their own.
      // A number input marks only its input read-only, so the steppers look for it.
      numberInput: readOnlyBox(numberInputAnatomy.keys(), "input", [], {
        control: { "[data-scope=number-input]:has([data-part=input][readonly]) &": { display: "none" } },
      }),
      pinInput: readOnlyBox(pinInputAnatomy.keys(), "input"),
      select: withIconButtons(readOnlyBox(selectAnatomy.keys(), "trigger", ["indicator", "clearTrigger"]), ["clearTrigger"]),
      combobox: withIconButtons(readOnlyBox(comboboxAnatomy.keys(), "input", ["trigger", "clearTrigger"]), ["trigger", "clearTrigger"]),
      // A tag keeps a white chip with a border, so it still reads as a tag on the muted fill.
      tagsInput: readOnlyBox(tagsInputAnatomy.keys(), "control", ["itemDeleteTrigger", "clearTrigger"], {
        itemPreview: { "[data-readonly] &": { bg: "bg", borderWidth: "1px" } },
      }),
      datePicker: withIconButtons(readOnlyBox(datePickerAnatomy.keys(), "input", ["trigger", "clearTrigger"]), ["trigger", "clearTrigger"]),
      tag: { slots: tagAnatomy.keys(), base: { closeTrigger: ICON_BUTTON } },
      colorPicker: readOnlyBox(colorPickerAnatomy.keys(), "channelInput"),
      checkbox: { slots: checkboxAnatomy.keys(), base: { root: READ_ONLY_CURSOR, control: READ_ONLY_MARK } },
      radioGroup: { slots: radioGroupAnatomy.keys(), base: { item: READ_ONLY_CURSOR, itemControl: READ_ONLY_MARK } },
      switch: { slots: switchAnatomy.keys(), base: { root: READ_ONLY_CURSOR, control: READ_ONLY_SWITCH } },
      // A card's check or radio mark is not marked read-only itself, so it looks to the card.
      checkboxCard: { slots: checkboxCardAnatomy.keys(), base: { root: READ_ONLY_CARD, indicator: { "[data-readonly] &": MARK } } },
      radioCard: { slots: radioCardAnatomy.keys(), base: { item: READ_ONLY_CARD, itemIndicator: { "[data-readonly] &": MARK } } },
      // Segments and stars already show their value plainly: they only stop looking clickable.
      segmentGroup: { slots: segmentGroupAnatomy.keys(), base: { item: READ_ONLY_CURSOR } },
      ratingGroup: { slots: ratingGroupAnatomy.keys(), base: { item: READ_ONLY_CURSOR } },
    },
    tokens: {
      fonts: { heading: { value: SYSTEM_FONTS }, body: { value: SYSTEM_FONTS } },
      colors: {
        brand: Object.fromEntries(SHADES.map((s) => [s, { value: ref(s) }])),
      },
    },
    semanticTokens: {
      colors: {
        // The slots every colorPalette needs, mirroring Chakra's own palettes.
        brand: {
          contrast: modes("white", "white"),
          fg: modes("{colors.brand.700}", "{colors.brand.300}"),
          subtle: modes("{colors.brand.100}", "{colors.brand.900}"),
          muted: modes("{colors.brand.200}", "{colors.brand.800}"),
          emphasized: modes("{colors.brand.300}", "{colors.brand.700}"),
          solid: modes("{colors.brand.600}", "{colors.brand.600}"),
          focusRing: modes("{colors.brand.500}", "{colors.brand.500}"),
          border: modes("{colors.brand.500}", "{colors.brand.400}"),
        },
        // Chakra's own shades here are under 4.5:1 (WCAG AA) for text: status
        // text on a light page, and white on a green or a light mode orange fill.
        // The dark mode values that pass are Chakra's, repeated.
        fg: {
          error: modes("{colors.red.700}", "{colors.red.400}"),
          warning: modes("{colors.orange.700}", "{colors.orange.300}"),
          success: modes("{colors.green.700}", "{colors.green.300}"),
        },
        green: { solid: modes("{colors.green.700}", "{colors.green.700}") },
        orange: { solid: modes("{colors.orange.700}", "{colors.orange.500}") },
      },
    },
  },
})

export const system = createSystem(defaultConfig, config)
