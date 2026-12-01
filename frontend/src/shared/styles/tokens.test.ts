import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Story tests read colours from the palette tokens (paletteColour), so no story fails when a palette value changes.
// This test is the one place that pins the Figma values. Source: docs/design-tokens.md, first colour table.
const FIGMA_PALETTE = {
  "--palette-grey-100": "#F5F5F7",
  "--palette-grey-200": "#E2E2E4",
  "--palette-grey-300": "#C4C4C6",
  "--palette-grey-400": "#AEAEAE",
  "--palette-grey-500": "#626262",
  "--palette-grey-600": "#454545",
  "--palette-grey-700": "#2E2E2E",
  "--palette-red": "#C63031",
  "--palette-red-light": "#E9B0B0",
  "--palette-red-dark": "#631818",
  "--palette-green": "#66BB6A",
  "--palette-green-dark": "#335D35",
  "--palette-yellow": "#FFB800",
  "--palette-yellow-dark": "#7F5C00",
  "--palette-blue": "#29B6F6",
  "--palette-blue-dark": "#145B7B",
};

// Tests run from the frontend folder.
const tokensCss = readFileSync(resolve("src/shared/styles/tokens.css"), "utf8");
const designTokensDoc = readFileSync(resolve("../docs/design-tokens.md"), "utf8").toUpperCase();

function paletteValue(token: string) {
  return tokensCss.match(new RegExp(`${token}:\\s*(#[0-9a-fA-F]{6})\\s*;`))?.[1];
}

describe("palette tokens", () => {
  it.each(Object.entries(FIGMA_PALETTE))("%s is %s, the Figma value", (token, hex) => {
    expect(paletteValue(token)?.toUpperCase()).toBe(hex);
  });

  it.each(Object.values(FIGMA_PALETTE))("%s is listed in docs/design-tokens.md", (hex) => {
    expect(designTokensDoc).toContain(hex);
  });
});
