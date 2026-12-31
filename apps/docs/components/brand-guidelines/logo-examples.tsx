import React from "react";
import { useRouter } from "next/router";
import { GuardraylCubeMark } from "../logo";
import styles from "./brand-guidelines.module.css";
import { GuardraylLogo } from "./guardrayl-logo";

const MARK_SIZES_IN_PIXELS = [96, 48, 32, 16] as const;

export function LogoVersions() {
  return (
    <div className={styles.versions}>
      <div className={styles.onWhite}>
        <GuardraylLogo gradientId="brand-logo-on-white" />
      </div>
      <div className={styles.onPlum}>
        <GuardraylLogo gradientId="brand-logo-on-plum" />
      </div>
      <div className={styles.onBlush}>
        <GuardraylLogo gradientId="brand-logo-on-blush" />
      </div>
      <div className={styles.onFuchsia}>
        <GuardraylLogo gradientId="brand-logo-on-fuchsia" singleColor />
      </div>
    </div>
  );
}

/** The icon of this site is the mark on its own, so it is also the file to download. */
export function MarkDownload() {
  const { basePath } = useRouter();

  return (
    <a className={styles.download} href={`${basePath}/favicon.svg`} download="guardrayl-mark.svg">
      Download the mark as SVG
    </a>
  );
}

export function ClearSpace() {
  return (
    <figure className={styles.clearSpace}>
      <div className={styles.clearSpaceMargin}>
        <GuardraylCubeMark gradientId="brand-clear-space" outlined />
      </div>
      <figcaption>The dashed line is one facet away from the mark on every side.</figcaption>
    </figure>
  );
}

export function MarkSizes() {
  return (
    <div className={styles.sizes}>
      {MARK_SIZES_IN_PIXELS.map((size) => (
        <div key={size}>
          <span style={{ width: size, height: size }}>
            <GuardraylCubeMark gradientId={`brand-mark-${size}`} outlined />
          </span>
          {size} px
        </div>
      ))}
    </div>
  );
}
