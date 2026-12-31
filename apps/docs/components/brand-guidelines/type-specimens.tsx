import React from "react";
import { jetBrainsMono, quicksand } from "../typefaces/brand-fonts";
import styles from "./brand-guidelines.module.css";

export function TypeSpecimens() {
  return (
    <div className={styles.specimens}>
      <div className={quicksand.className}>
        <p className={styles.letters}>Aa Gg Yy</p>
        <p className={styles.typefaceName}>Quicksand</p>
        <p>Headlines at 600. Body text and the wordmark at 500.</p>
      </div>
      <div className={jetBrainsMono.className}>
        <p className={styles.letters}>{"{ } =>"}</p>
        <p className={styles.typefaceName}>JetBrains Mono</p>
        <p>Code at 400. One line to point at, at 600.</p>
      </div>
    </div>
  );
}
