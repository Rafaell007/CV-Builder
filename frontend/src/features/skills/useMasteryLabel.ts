"use client";

import { useTranslations } from "next-intl";
import type { SkillMastery } from "./skills.types";

/** The translated name of a mastery level ("Advanced"). The levels come from the backend; the texts come from `skills.mastery`. */
export function useMasteryLabel(): (level: SkillMastery) => string {
  const t = useTranslations("skills.mastery");
  return (level) => t(level);
}
