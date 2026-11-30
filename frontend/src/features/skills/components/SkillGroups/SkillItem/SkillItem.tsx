import { useTranslations } from "next-intl";
import { LevelItem } from "@/shared/components";
import { MASTERY_LEVELS } from "../../../skills.constants";
import type { SkillListItem } from "../../../skills.types";
import { useMasteryLabel } from "../../../useMasteryLabel";
import styles from "./SkillItem.module.css";

export interface SkillItemProps<TSkill extends SkillListItem> {
  skill: TSkill;
  /** Selection mode: a press chooses the skill (and a second press takes the choice back). */
  selecting: boolean;
  selected: boolean;
  /**
   * A press outside the selection mode: opens the Update skill modal. Without it (and without `onToggle`) the item is
   * read-only: plain text, not a button, so a press does nothing (user skills AC-6).
   */
  onOpen?: ((skill: TSkill) => void) | undefined;
  /** A press in the selection mode, with the id of the link (user skill or CV skill). */
  onToggle?: ((id: string) => void) | undefined;
}

/**
 * One skill (`LevelItem`): the bar, the name, and the level in words for screen readers. The level `NONE` (No mastery)
 * is not in `MASTERY_LEVELS` on purpose: it shows the empty grey bar. An unknown level (a new backend value) looks the
 * same, not a broken page.
 */
export function SkillItem<TSkill extends SkillListItem>({
  skill,
  selecting,
  selected,
  onOpen,
  onToggle,
}: SkillItemProps<TSkill>) {
  const t = useTranslations("skills");
  const masteryLabel = useMasteryLabel();
  const level = MASTERY_LEVELS.find((item) => item.level === skill.mastery);

  return (
    <LevelItem
      percent={level?.percent ?? 0}
      tone={level?.tone ?? "neutral"}
      selecting={selecting}
      selected={selected}
      onPress={
        onOpen && onToggle ? () => (selecting ? onToggle(skill.id) : onOpen(skill)) : undefined
      }
    >
      {skill.name}
      {/* The space keeps the name and the level apart in the accessible name ("TypeScript Mastery: Advanced"). */}{" "}
      <span className={styles.hidden}>
        {t("masteryLevel", { level: masteryLabel(skill.mastery) })}
      </span>
    </LevelItem>
  );
}
