import { describe, expect, it } from "vitest";
import { toUserSkillMastery } from "./toUserSkillMastery.utils";

describe("toUserSkillMastery", () => {
  it.each(["BEGINNER", "ELEMENTARY", "INTERMEDIATE", "ADVANCED", "EXPERT"] as const)(
    "reads %s as a level",
    (level) => {
      expect(toUserSkillMastery(level)).toBe(level);
    },
  );

  it.each(["NONE", "", "expert", "MASTER"])("refuses %o", (value) => {
    expect(toUserSkillMastery(value)).toBeUndefined();
  });
});
