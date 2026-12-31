import localFont from "next/font/local";

/** For the wordmark, headlines, and text. */
export const quicksand = localFont({ src: "./fonts/quicksand.woff2", weight: "300 700" });

/** For code, commands, and file paths. The fallbacks draw arrows and file trees, which it lacks. */
export const jetBrainsMono = localFont({
  src: "./fonts/jetbrains-mono.woff2",
  weight: "100 800",
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
  adjustFontFallback: false,
});
