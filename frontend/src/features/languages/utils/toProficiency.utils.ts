import { PROFICIENCY_LEVELS } from "../languages.constants";
import type { LanguageProficiency } from "../languages.types";

/** Reads the value of the Language proficiency field (a plain string from the Select) as a level. Returns `undefined` for anything else. */
export function toProficiency(value: string): LanguageProficiency | undefined {
  return PROFICIENCY_LEVELS.find(({ level }) => level === value)?.level;
}
