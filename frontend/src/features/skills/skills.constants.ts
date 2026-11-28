import type { SkillMastery } from "./skills.types";

/** The backend `reason` of a `FORBIDDEN` answer when the email of the signed-in user is not verified yet (D16). */
export const EMAIL_NOT_VERIFIED_REASON = "EMAIL_NOT_VERIFIED";

/** The colour of the bar (a theme token, so Light and Dark both work). Figma: grey, blue, green, yellow, red. */
export type MasteryTone = "neutral" | "info" | "success" | "warning" | "error";

/**
 * The mastery levels from the lowest to the highest, with how the bar shows them. The levels come from the backend
 * (the `Mastery` enum); the fill is the level's place in this list, so the bar grows with the level. `NONE` (No mastery,
 * CV skills only) is not here on purpose: its bar is empty and grey.
 */
export const MASTERY_LEVELS: ReadonlyArray<{
  level: SkillMastery;
  percent: number;
  tone: MasteryTone;
}> = [
  { level: "BEGINNER", percent: 20, tone: "neutral" },
  { level: "ELEMENTARY", percent: 40, tone: "info" },
  { level: "INTERMEDIATE", percent: 60, tone: "success" },
  { level: "ADVANCED", percent: 80, tone: "warning" },
  { level: "EXPERT", percent: 100, tone: "error" },
];
