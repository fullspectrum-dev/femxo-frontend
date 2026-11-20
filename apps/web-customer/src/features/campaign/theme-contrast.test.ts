import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { CAMPAIGN_THEMES } from "@femxo/shared/contracts";

// Every campaign preset's text pairs pass WCAG AA (4.5:1) in light and dark, read straight from the tokens file.
const css = readFileSync(resolve(__dirname, "../../../../../packages/ui/src/tokens.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** The value a variable has in the block with exactly this selector (its own declarations only), or undefined. */
function declared(selector: string, name: string): string | undefined {
  for (const block of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (block[1]!.trim() !== selector) continue;
    const m = new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`).exec(block[2]!);
    if (m) return m[1];
  }
  return undefined;
}
/** The value in force for a theme in a mode, following the same cascade the browser uses. */
function value(theme: string, dark: boolean, name: string): string {
  const own = `[data-campaign="${theme}"]`;
  // Specificity: .dark [data-campaign] > [data-campaign] (on the element) > .dark on <html> > @theme.
  const found = (dark ? declared(`.dark ${own}`, name) : undefined) ?? declared(own, name) ?? (dark ? declared(".dark", name) : undefined) ?? declared("@theme", name);
  if (!found) throw new Error(`${name} has no value for ${theme} (${dark ? "dark" : "light"})`);
  return found;
}

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

describe("campaign theme colours", () => {
  for (const theme of CAMPAIGN_THEMES) {
    for (const dark of [false, true]) {
      it(`${theme} (${dark ? "dark" : "light"}) passes AA for the block and the strip`, () => {
        expect(contrast(value(theme, dark, "--color-on-campaign"), value(theme, dark, "--color-campaign"))).toBeGreaterThanOrEqual(4.5);
        expect(contrast(value(theme, dark, "--color-on-campaign-soft"), value(theme, dark, "--color-campaign-soft"))).toBeGreaterThanOrEqual(4.5);
      });
    }
  }

  it("has a preset for every theme the API may send (everyday is the base)", () => {
    for (const theme of CAMPAIGN_THEMES.filter((t) => t !== "everyday")) {
      expect(declared(`[data-campaign="${theme}"]`, "--color-campaign"), theme).toBeDefined();
    }
  });
});
