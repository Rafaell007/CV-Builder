import { useTranslations } from "next-intl";
import { LevelItem } from "@/shared/components";
import { PROFICIENCY_LEVELS } from "../../../languages.constants";
import type { UserLanguageItem } from "../../../languages.types";
import { useProficiencyLabel } from "../../../useProficiencyLabel";

export interface LanguageItemProps {
  language: UserLanguageItem;
  /** Selection mode: a press chooses the language (and a second press takes the choice back). */
  selecting: boolean;
  selected: boolean;
  /**
   * A press outside the selection mode: opens the Update language modal. Without it (and without `onToggle`) the item
   * is read-only: plain text, not a button, so a press does nothing.
   */
  onOpen?: ((language: UserLanguageItem) => void) | undefined;
  /** A press in the selection mode, with the id of the user-language link. */
  onToggle?: ((id: string) => void) | undefined;
}

/**
 * One language (`LevelItem`): the bar and `English — C1`. The level is visible text, unlike a skill: a read-only viewer
 * cannot open the Update modal, and two levels can have a bar of the same colour. An unknown level (a new backend
 * value) shows an empty grey bar, not a broken page.
 */
export function LanguageItem({
  language,
  selecting,
  selected,
  onOpen,
  onToggle,
}: LanguageItemProps) {
  const t = useTranslations("languages");
  const proficiencyLabel = useProficiencyLabel();
  const level = PROFICIENCY_LEVELS.find((item) => item.level === language.proficiency);

  return (
    <LevelItem
      percent={level?.percent ?? 0}
      tone={level?.tone ?? "neutral"}
      selecting={selecting}
      selected={selected}
      onPress={
        onOpen && onToggle
          ? () => (selecting ? onToggle(language.id) : onOpen(language))
          : undefined
      }
    >
      {t("item", { name: language.name, level: proficiencyLabel(language.proficiency) })}
    </LevelItem>
  );
}
