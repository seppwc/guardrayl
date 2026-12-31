import React from "react";
import { GuardraylCubeMark } from "../logo";
import { quicksand } from "../typefaces/brand-fonts";
import styles from "./brand-guidelines.module.css";

export function BrandCover() {
  return (
    <div className={`${styles.cover} ${quicksand.className}`}>
      <GuardraylCubeMark gradientId="brand-cover-shade" className={styles.coverMark} outlined />
      <p className={styles.coverName}>Guardrayl</p>
      <p className={styles.coverLine}>
        The Node.js backend framework that keeps every part of your app inside its lines.
      </p>
    </div>
  );
}
