import { MASTERY_LEVELS } from "../skills.constants";
import type { UserSkillMastery } from "../skills.types";

/**
 * Reads the value of the Skill mastery field (a plain string from the Select) as a level of a user skill. Returns
 * `undefined` for anything else, also for `NONE`: the backend refuses "No mastery" for the skills of a user.
 */
export function toUserSkillMastery(value: string): UserSkillMastery | undefined {
  const match = MASTERY_LEVELS.find(({ level }) => level === value);
  if (match === undefined || match.level === "NONE") return undefined;
  return match.level;
}
