import styles from "./LevelBar.module.css";

/** The colour of the bar (a theme token, so Light and Dark both work). Figma: grey, blue, green, yellow, red. */
export type LevelTone = "neutral" | "info" | "success" | "warning" | "error";

export interface LevelBarProps {
  /** How much of the bar is filled, 0 to 100. */
  percent: number;
  tone: LevelTone;
  /** The item is chosen in the selection mode: the whole bar turns one grey (Figma, REMOVE SKILLS frames). */
  selected?: boolean;
}

/** The bar left of an item name. It only draws: the item writes the level in words, so the bar is hidden from screen readers. */
export function LevelBar({ percent, tone, selected = false }: LevelBarProps) {
  return (
    <span
      className={`${styles.bar} ${styles[tone]} ${selected ? styles.selected : ""}`}
      aria-hidden="true"
    >
      <span className={styles.fill} style={{ width: `${percent}%` }} />
    </span>
  );
}
