import React, { useEffect, useState } from "react";
import { jetBrainsMono, quicksand } from "../typefaces/brand-fonts";
import styles from "./brand-guidelines.module.css";

const COPY_NOTICE_IN_MILLISECONDS = 1800;

interface BrandColor {
  name: string;
  hex: string;
  use: string;
  textHex: string;
}

const BRAND_COLORS: readonly BrandColor[] = [
  { name: "Fuchsia", hex: "#FF2BE6", use: "Large shapes, accents", textHex: "#240420" },
  { name: "Plum", hex: "#3A0A33", use: "Text, covers, cards", textHex: "#FFFFFF" },
  { name: "Deep plum", hex: "#240420", use: "Dark theme, code in the light theme", textHex: "#FFFFFF" },
  { name: "Ink", hex: "#120C12", use: "Code in the dark theme", textHex: "#FFFFFF" },
  { name: "Berry", hex: "#B0158F", use: "Links, small accents", textHex: "#FFFFFF" },
  { name: "Blush", hex: "#FFE3FA", use: "Soft backgrounds", textHex: "#3A0A33" },
  { name: "White", hex: "#FFFFFF", use: "Main background", textHex: "#3A0A33" },
];

type CopyResult = { hex: string; succeeded: boolean };

export function BrandPalette() {
  const [copyResult, setCopyResult] = useState<CopyResult | null>(null);

  useEffect(() => {
    if (!copyResult) return;
    const timer = setTimeout(() => setCopyResult(null), COPY_NOTICE_IN_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [copyResult]);

  async function copyHex(hex: string) {
    try {
      await navigator.clipboard.writeText(hex);
      setCopyResult({ hex, succeeded: true });
    } catch {
      // Browsers refuse without permission or HTTPS. The code stays visible to copy by hand.
      setCopyResult({ hex, succeeded: false });
    }
  }

  return (
    <>
      <div className={`${styles.palette} ${quicksand.className}`}>
        {BRAND_COLORS.map(({ name, hex, use, textHex }) => (
          <button
            key={hex}
            type="button"
            style={{ background: hex, color: textHex }}
            onClick={() => copyHex(hex)}
          >
            <strong>{name}</strong>
            <span className={jetBrainsMono.className}>{hex}</span>
            <span>{use}</span>
          </button>
        ))}
      </div>
      <p className={styles.copyNotice} role="status">
        {copyResult && describeCopy(copyResult)}
      </p>
    </>
  );
}

function describeCopy({ hex, succeeded }: CopyResult): string {
  return succeeded ? `Copied ${hex}` : `Your browser did not allow copying ${hex}`;
}
