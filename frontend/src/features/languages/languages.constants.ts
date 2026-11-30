import type { LevelTone } from "@/shared/components";
import type { LanguageProficiency } from "./languages.types";

/**
 * The proficiency levels from the lowest to the highest, with how the bar shows them. The levels come from the backend
 * (the `Proficiency` enum). Figma draws only B2 (60 %, green) and a full red bar; the other values are our decision.
 */
export const PROFICIENCY_LEVELS: ReadonlyArray<{
  level: LanguageProficiency;
  percent: number;
  tone: LevelTone;
}> = [
  { level: "A1", percent: 15, tone: "neutral" },
  { level: "A2", percent: 30, tone: "info" },
  { level: "B1", percent: 45, tone: "success" },
  { level: "B2", percent: 60, tone: "success" },
  { level: "C1", percent: 75, tone: "warning" },
  { level: "C2", percent: 90, tone: "warning" },
  { level: "NATIVE", percent: 100, tone: "error" },
];
