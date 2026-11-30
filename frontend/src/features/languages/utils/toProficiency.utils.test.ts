import { describe, expect, it } from "vitest";
import { toProficiency } from "./toProficiency.utils";

describe("toProficiency", () => {
  it.each(["A1", "A2", "B1", "B2", "C1", "C2", "NATIVE"] as const)(
    "reads %s as a level",
    (level) => {
      expect(toProficiency(level)).toBe(level);
    },
  );

  it.each(["", "b2", "Native", "D1"])("refuses %o", (value) => {
    expect(toProficiency(value)).toBeUndefined();
  });
});
