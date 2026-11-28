import styles from "./workbench.module.css";

export function PartModel({ kind, active = false, flipped = false }: { kind: string; active?: boolean; flipped?: boolean }) {
  if (kind === "hc08" || kind === "hc00") {
    return <span className={styles.dipModel} data-flipped={flipped} aria-hidden="true"><span>{kind.toUpperCase()}</span></span>;
  }
  const shape = kind.startsWith("resistor") ? "resistor" : kind.startsWith("led") ? "led" : kind;
  return (
    <span className={styles.partModel} data-shape={shape} data-kind={kind} data-active={active} data-flipped={flipped} aria-hidden="true">
      <span className={styles.partLead} />
      <span className={styles.partCase}>
        <i /><i /><i />
      </span>
      <span className={styles.partLead} />
    </span>
  );
}
