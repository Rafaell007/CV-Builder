import { useId, type ReactNode } from "react";
import styles from "./LevelGroup.module.css";

export interface LevelGroupProps {
  /** The heading above the items; it also names the region for screen readers. */
  title: string;
  /** The `<li>` elements, each with one `LevelItem`. */
  children: ReactNode;
}

/** A heading with its items below, in columns (a skill category, the languages of a user). */
export function LevelGroup({ title, children }: LevelGroupProps) {
  const headingId = useId();

  return (
    <section className={styles.group} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.title}>
        {title}
      </h2>
      <ul className={styles.items}>{children}</ul>
    </section>
  );
}
