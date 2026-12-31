import React from "react";
import { jetBrainsMono, quicksand } from "./brand-fonts";

/** Makes the brand typefaces available to every stylesheet, as `--font-text` and `--font-code`. */
export function SiteTypefaces() {
  return (
    <style jsx global>{`
      :root {
        --font-text: ${quicksand.style.fontFamily};
        --font-code: ${jetBrainsMono.style.fontFamily};
      }
    `}</style>
  );
}
