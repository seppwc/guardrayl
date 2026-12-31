import React from "react";
import { CUBE_CELLS, GuardraylCubeMark } from "../logo";
import { quicksand } from "../typefaces/brand-fonts";
import styles from "./brand-guidelines.module.css";

const LIGHTEST_CELL_OPACITY = 0.3;
const LAST_CELL_ROW = Math.max(...CUBE_CELLS.map(({ row }) => row));

/** The cube in the text color, with facets that differ only in opacity. */
function SingleColorMark() {
  return (
    <svg viewBox="6 0 170 174" fill="currentColor" aria-hidden="true">
      {CUBE_CELLS.map(({ outline, row }) => (
        <path
          key={outline}
          d={outline}
          opacity={LIGHTEST_CELL_OPACITY + (1 - LIGHTEST_CELL_OPACITY) * (row / LAST_CELL_ROW)}
        />
      ))}
    </svg>
  );
}

interface GuardraylLogoProps {
  /** Unique on the page, because each full-color mark defines its own gradient. */
  gradientId: string;
  singleColor?: boolean;
}

export function GuardraylLogo({ gradientId, singleColor = false }: GuardraylLogoProps) {
  return (
    <span className={`${styles.logo} ${quicksand.className}`}>
      {singleColor ? <SingleColorMark /> : <GuardraylCubeMark gradientId={gradientId} outlined />}
      Guardrayl
    </span>
  );
}
