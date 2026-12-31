import React from "react";
import { GuardraylCubeMark } from "../logo";
import { jetBrainsMono, quicksand } from "../typefaces/brand-fonts";
import styles from "./brand-guidelines.module.css";

export function BrandInUse() {
  return (
    <div className={styles.examples}>
      <figure className={styles.wideExample}>
        <div className={`${styles.socialCard} ${quicksand.className}`}>
          <GuardraylCubeMark gradientId="brand-social-card" outlined />
          <p>Guardrayl</p>
          <p className={styles.socialCardLine}>Strict boundaries. Explicit ports.</p>
        </div>
        <figcaption>Social card</figcaption>
      </figure>
      <figure>
        <div className={`${styles.terminal} ${jetBrainsMono.className}`}>
          <p>$ guardrayl check</p>
          <p>
            <span className={styles.terminalFile}>billing/domain/invoice.ts</span>
            <br />A domain file can’t read the clock.
            <br />
            <strong>fix:</strong> pass the time in as an argument.
          </p>
          <p>1 problem in 1 file</p>
        </div>
        <figcaption>Terminal</figcaption>
      </figure>
      <figure>
        <div className={`${styles.browser} ${quicksand.className}`}>
          <p className={styles.browserTab}>
            <GuardraylCubeMark gradientId="brand-browser-tab" outlined />
            Guardrayl docs
          </p>
          <p className={styles.browserPage}>Your first context</p>
        </div>
        <figcaption>Browser tab</figcaption>
      </figure>
    </div>
  );
}
