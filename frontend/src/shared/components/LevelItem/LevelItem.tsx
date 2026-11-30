import type { ReactNode } from "react";
import { LevelBar, type LevelTone } from "./LevelBar";
import styles from "./LevelItem.module.css";

export interface LevelItemProps {
  /** How much of the bar is filled, 0 to 100. */
  percent: number;
  /** The colour of the bar. */
  tone: LevelTone;
  /** Selection mode: a press chooses the item, so the button exposes its chosen state. */
  selecting: boolean;
  selected: boolean;
  /** Without it the item is read-only: plain text, not a button, so a press does nothing. */
  onPress?: (() => void) | undefined;
  /** The name and the level in words. The bar is hidden from screen readers, so the level must be in this text. */
  children: ReactNode;
}

/**
 * One item of a list with levels (a skill, a language): the bar and the text. When it can be changed it is a button,
 * so the keyboard works, and in the selection mode it exposes its chosen state with `aria-pressed`.
 */
export function LevelItem({
  percent,
  tone,
  selecting,
  selected,
  onPress,
  children,
}: LevelItemProps) {
  const content = (
    <>
      <LevelBar percent={percent} tone={tone} selected={selected} />
      <span className={styles.text}>{children}</span>
    </>
  );

  if (!onPress) return <div className={styles.item}>{content}</div>;

  return (
    <button
      type="button"
      className={`${styles.item} ${styles.action} ${selected ? styles.selected : ""}`}
      aria-pressed={selecting ? selected : undefined}
      onClick={onPress}
    >
      {content}
    </button>
  );
}
