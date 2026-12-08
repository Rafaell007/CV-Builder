import styles from "./CvPreviewSkeleton.module.css";

export interface CvPreviewSkeletonProps {
  /** Accessible name of the loading state, translated by the caller. */
  label: string;
}

// Widths of the grey bars, in percent of the column. They only suggest text lines, so the values are not exact.
const SHORT = 40;
const MEDIUM = 70;
const FULL = 100;

function Bars({ widths, tall = false }: { widths: number[]; tall?: boolean }) {
  return widths.map((width, index) => (
    <span
      key={index}
      className={`${styles.bar} ${tall ? styles.tall : ""}`}
      style={{ width: `${width}%` }}
    />
  ));
}

function Block({ title, lines }: { title: number; lines: number[] }) {
  return (
    <div className={styles.block}>
      <Bars widths={[title]} tall />
      <Bars widths={lines} />
    </div>
  );
}

/**
 * The loading state of the Preview tab: grey pulsing bars in the places of the CV sections (name and position, the
 * two columns, the projects and the skills table), so the page does not jump when the document arrives. It reuses
 * the layout classes of the document. Representational: no data, only the accessible name.
 */
export function CvPreviewSkeleton({ label }: CvPreviewSkeletonProps) {
  return (
    <div className={styles.skeleton} role="status" aria-busy="true" aria-label={label}>
      <div className={styles.header}>
        <Bars widths={[45]} tall />
        <Bars widths={[25]} />
      </div>
      <div className={styles.overview}>
        <div className={styles.aside}>
          <Block title={SHORT} lines={[MEDIUM, MEDIUM]} />
          <Block title={SHORT} lines={[MEDIUM, SHORT]} />
          <Block title={SHORT} lines={[MEDIUM, MEDIUM, SHORT]} />
        </div>
        <div className={styles.main}>
          <Block title={SHORT} lines={[FULL, FULL, MEDIUM]} />
          <Block title={SHORT} lines={[FULL, MEDIUM]} />
        </div>
      </div>
      <div className={styles.section}>
        <Bars widths={[SHORT]} tall />
        <Block title={MEDIUM} lines={[FULL, FULL, MEDIUM]} />
        <Block title={MEDIUM} lines={[FULL, FULL, SHORT]} />
      </div>
      <div className={styles.section}>
        <Bars widths={[SHORT]} tall />
        <div className={styles.table}>
          <Bars widths={[FULL, FULL, FULL, FULL]} />
        </div>
      </div>
    </div>
  );
}
