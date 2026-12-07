import { SKELETON_ROW_COUNT, SKELETON_TEXT_COLUMNS } from "./pageSkeleton.constants";
import styles from "./PageSkeleton.module.css";

export interface PageSkeletonProps {
  /** Accessible name of the placeholder, translated by the caller. */
  label: string;
  /** Number of rows under the table header. */
  rows?: number;
}

const TEXT_COLUMNS = Array.from({ length: SKELETON_TEXT_COLUMNS }, (_, index) => index);

/**
 * What a list page looks like before its data and code arrive: the header, the toolbar with the search field, the
 * table header and the rows, in the places and sizes of the real page, so nothing moves when the page replaces it.
 * It is drawn after the Employees list; the other list pages have the same frame.
 */
export function PageSkeleton({ label, rows = SKELETON_ROW_COUNT }: PageSkeletonProps) {
  return (
    <div className={styles.skeleton} role="status" aria-busy="true" aria-label={label}>
      <div className={styles.header}>
        <span className={`${styles.block} ${styles.title}`} />
      </div>
      <div className={styles.toolbar}>
        <span className={`${styles.block} ${styles.search}`} />
      </div>
      <div className={`${styles.line} ${styles.headRow}`}>
        <span className={styles.cell} />
        {TEXT_COLUMNS.map((column) => (
          <span key={column} className={styles.cell}>
            <span className={`${styles.block} ${styles.bar}`} />
          </span>
        ))}
        <span className={styles.cell} />
      </div>
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className={`${styles.line} ${styles.row}`}>
          <span className={styles.cell}>
            <span className={`${styles.block} ${styles.avatar}`} />
          </span>
          {TEXT_COLUMNS.map((column) => (
            <span key={column} className={styles.cell}>
              <span className={`${styles.block} ${styles.bar}`} />
            </span>
          ))}
          <span className={styles.cell} />
        </div>
      ))}
    </div>
  );
}
