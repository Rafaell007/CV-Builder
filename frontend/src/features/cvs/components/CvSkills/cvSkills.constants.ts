import type { CvSkillMastery } from "./cvSkills.types";

/**
 * The level "No mastery": a value of the backend `Mastery` enum, so the page stores and shows it like any level. It is
 * not in `MASTERY_LEVELS` (`@/features/skills`) because its bar is empty and grey. "" (nothing chosen yet) is not a
 * level and Radix Select does not allow it as an option value, so "No mastery" needs this value to show as chosen.
 * Only CV skills have it: the backend refuses `NONE` for the skills of a user.
 */
export const NO_MASTERY: CvSkillMastery = "NONE";
