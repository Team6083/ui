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
});
