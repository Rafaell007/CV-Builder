import { describe, expect, it } from "vitest";
import { parseResponsibilities } from "./cvProjectResponsibilities.utils";

describe("parseResponsibilities", () => {
  it("splits at commas and gives each item a capital first letter and lower case for the rest", () => {
    expect(parseResponsibilities("assuring quality, MaKiNg UP for a deV, team leader")).toEqual([
      "Assuring quality",
      "Making up for a dev",
      "Team leader",
    ]);
  });

  it("skips empty items and items without two letters or digits", () => {
    expect(parseResponsibilities("b, Qf, qa, :, :;., . team leader")).toEqual([
      "Qf",
      "Qa",
      "Team leader",
    ]);
  });

  it("splits at dots and at line breaks", () => {
    expect(parseResponsibilities("Code reviews. Mentoring\r\nHiring")).toEqual([
      "Code reviews",
      "Mentoring",
      "Hiring",
    ]);
  });

  it("keeps a dot inside a word or a number", () => {
    expect(parseResponsibilities("Node.js migration, API v2.0")).toEqual([
      "Node.js migration",
      "Api v2.0",
    ]);
  });

  it("makes one space of any white space inside an item", () => {
    expect(parseResponsibilities("  code   review \t of  PRs ")).toEqual(["Code review of prs"]);
  });

  it("gives an empty list for an empty text", () => {
    expect(parseResponsibilities("")).toEqual([]);
    expect(parseResponsibilities(" , . ;")).toEqual([]);
  });

  it("makes a capital of the first letter that is not a letter first, like a digit", () => {
    expect(parseResponsibilities("3 teams, żółta kartka")).toEqual(["3 teams", "Żółta kartka"]);
  });
});
