import { system } from "./theme.js";


describe("theme", () => {
  const css = JSON.stringify(system.getTokenCss());

  it("gives brand every slot a colorPalette needs", () => {
    for (const slot of ["contrast", "fg", "subtle", "muted", "emphasized", "solid", "focus-ring", "border"]) {
      expect(css).toContain(`"--chakra-colors-brand-${slot}":`);
    }
  });

  it("gives brand the full shade scale", () => {
    for (const shade of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]) {
      expect(css).toContain(`"--chakra-colors-brand-${shade}":`);
    }
  });

  it("uses the system's fonts, without Inter", () => {
    for (const font of ["heading", "body"]) {
      const stack = String(system.token(`fonts.${font}`));
      expect(stack).toMatch(/^-apple-system/);
      expect(stack).not.toContain("Inter");
    }
  });

  // Follows a color token to its hex value in one mode.
  const hexOf = (name: string, mode: "_light" | "_dark"): string => {
    const token = system.tokens.getByName(`colors.${name}`);
    const value = String(token?.extensions.conditions?.[mode] ?? token?.originalValue ?? name);
    const ref = /^\{colors\.(.+)\}$/.exec(value)?.[1] ?? (value === "white" || value === "black" ? value : undefined);
    return ref && ref !== name ? hexOf(ref, mode) : value;
  };
  const luminance = (hex: string) => {
    const digits = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join("") : hex.slice(1);
    const [r, g, b] = [0, 2, 4].map((i) => {
      const c = parseInt(digits.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const contrast = (a: string, b: string) => {
    const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
    return (light! + 0.05) / (dark! + 0.05);
  };

  it.each([
    ["fg.error", ["bg", "bg.panel", "bg.error"]],
    ["fg.warning", ["bg", "bg.panel", "bg.warning"]],
    ["fg.success", ["bg", "bg.panel", "bg.success"]],
    ["green.contrast", ["green.solid"]],
    ["orange.contrast", ["orange.solid"]],
    ["red.contrast", ["red.solid"]],
    ["brand.contrast", ["brand.solid"]],
  ])("keeps %s readable (4.5:1) in both color modes", (text, grounds) => {
    for (const mode of ["_light", "_dark"] as const) {
      for (const ground of grounds) {
        expect(contrast(hexOf(text, mode), hexOf(ground, mode)), `${text} on ${ground}, ${mode}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("gives Chakra's small icon buttons the pointer like every other button", () => {
    const slots = { combobox: ["trigger", "clearTrigger"], select: ["clearTrigger"], tag: ["closeTrigger"], datePicker: ["trigger", "clearTrigger"] };
    for (const [recipe, names] of Object.entries(slots)) {
      const base = system.getSlotRecipe(recipe)?.base as Record<string, { cursor?: string }>;
      for (const name of names) expect(base[name]?.cursor, `${recipe}.${name}`).toBe("button");
    }
  });

  it.each(["input", "textarea"])("gives a read-only %s a muted fill and keeps Chakra's own styles", (name) => {
    const recipe = system.getRecipe(name);
    expect(recipe?.base?._readOnly).toMatchObject({ bg: "bg.muted" });
    expect(recipe?.base?._disabled).toBeDefined();
    expect(recipe?.variants?.variant?.subtle?._readOnly).toMatchObject({ bg: "transparent", borderColor: "border" });
    expect(recipe?.variants?.variant?.subtle?.bg).toBe("bg.muted");
  });

  // [recipe, part that shows the read-only look, parts hidden when read-only]
  it.each([
    ["numberInput", "input", ["control"]],
    ["pinInput", "input", []],
    ["select", "trigger", ["indicator", "clearTrigger"]],
    ["combobox", "input", ["trigger", "clearTrigger"]],
    ["tagsInput", "control", ["itemDeleteTrigger", "clearTrigger"]],
    ["datePicker", "input", ["trigger", "clearTrigger"]],
    ["colorPicker", "channelInput", []],
    ["checkbox", "control", []],
    ["radioGroup", "itemControl", []],
    ["switch", "control", []],
    ["checkboxCard", "root", []],
    ["radioCard", "item", []],
    ["radioCard", "itemIndicator", []],
    ["checkboxCard", "indicator", []],
    ["segmentGroup", "item", []],
    ["ratingGroup", "item", []],
  ] as const)("styles a read-only %s on its %s and keeps Chakra's own styles", (name, part, hidden) => {
    const recipe = system.getSlotRecipe(name);
    for (const slot of [part, ...hidden]) expect(recipe?.slots).toContain(slot);
    expect(recipe?.base?.[part]?._readOnly ?? recipe?.base?.[part]?.["[data-readonly] &"]).toBeDefined();
    for (const slot of hidden) expect(JSON.stringify(recipe?.base?.[slot])).toContain('"display":"none"');
    // Merged onto Chakra's recipe, not replacing it.
    expect(Object.keys(recipe?.base?.[part] ?? {}).length).toBeGreaterThan(1);
  });

  it("leaves table rows without a background and keeps Chakra's table styles", () => {
    const table = system.getSlotRecipe("table");
    const line = table?.variants?.variant?.line;
    expect(line?.row).toMatchObject({ bg: "transparent" });
    expect(line?.cell).toMatchObject({ borderBottomWidth: "1px" });
    expect(table?.base?.row).toMatchObject({ _selected: { bg: "colorPalette.subtle" } });
  });

  it("keeps a sticky table header opaque, in the color of its surface", () => {
    const header = system.getSlotRecipe("table")?.variants?.stickyHeader?.true?.header as Record<string, object>;
    expect(header["& :where(tr)"]).toMatchObject({ position: "sticky" });
    // Not inside :where(), so it outranks the row's transparent background.
    expect(header["& tr"]).toMatchObject({ bg: "var(--table-header-bg, {colors.bg})" });
    expect(system.getSlotRecipe("table")?.variants?.variant?.outline?.header).toMatchObject({ "--table-header-bg": "colors.bg.muted", bg: "bg.muted" });
    for (const name of ["dialog", "drawer"]) {
      expect(system.getSlotRecipe(name)?.base?.content).toMatchObject({ "--table-header-bg": "colors.bg.panel", bg: "bg.panel" });
    }
    const card = system.getSlotRecipe("card")?.variants?.variant;
    for (const variant of ["elevated", "outline", "subtle"]) {
      const root = card?.[variant]?.root as Record<string, string>;
      expect(root["--table-header-bg"]).toBe(`colors.${root.bg}`);
    }
  });
});
