"use client";

import { useTranslations } from "next-intl";
import type { LanguageProficiency } from "./languages.types";

/** The name of a proficiency level. The codes (A1 to C2) are the same in every language; only `NATIVE` is translated. */
export function useProficiencyLabel(): (level: LanguageProficiency) => string {
  const t = useTranslations("languages");
  return (level) => (level === "NATIVE" ? t("native") : level);
}
