import styles from "./Loader.module.css";

export interface LoaderProps {
  /** Accessible name of the loader, translated by the caller. */
  label: string;
}

/** The Figma loader: a ring with an arc of the primary colour that turns. The caller places it. */
export function Loader({ label }: LoaderProps) {
  return (
    <span role="status" aria-label={label} className={styles.loader}>
      <svg className={styles.ring} viewBox="0 0 80 80" aria-hidden="true" focusable="false">
        <circle className={styles.track} cx="40" cy="40" r="36" />
        {/* A circle starts at 3 o'clock; the turn puts the start of the arc at 12 o'clock. */}
        <circle className={styles.arc} cx="40" cy="40" r="36" transform="rotate(-90 40 40)" />
      </svg>
    </span>
  );
}
