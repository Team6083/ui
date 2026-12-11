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
});
