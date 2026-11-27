import { useTranslations } from "next-intl";
import type { SkillListItem } from "../../../skills.types";
import { useMasteryLabel } from "../../../useMasteryLabel";
import { MasteryBar } from "./MasteryBar";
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
 * One skill: the bar, the name, and the level in words for screen readers. When it can be changed it is a button, so
 * the keyboard works, and in the selection mode it exposes its chosen state with `aria-pressed`.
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
  const content = (
    <>
      <MasteryBar level={skill.mastery} selected={selected} />
      <span className={styles.name}>{skill.name}</span>
      {/* The space keeps the name and the level apart in the accessible name ("TypeScript Mastery: Advanced"). */}{" "}
      <span className={styles.hidden}>
        {t("masteryLevel", { level: masteryLabel(skill.mastery) })}
      </span>
    </>
  );

  if (!onOpen || !onToggle) return <div className={styles.item}>{content}</div>;

  return (
    <button
      type="button"
      className={`${styles.item} ${styles.action} ${selected ? styles.selected : ""}`}
      aria-pressed={selecting ? selected : undefined}
      onClick={() => (selecting ? onToggle(skill.id) : onOpen(skill))}
    >
      {content}
    </button>
  );
}
