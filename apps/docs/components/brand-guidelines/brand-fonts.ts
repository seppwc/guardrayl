import { JetBrains_Mono, Quicksand } from "next/font/google";

/** For the wordmark, headlines, and text. The build downloads it, so readers load it from this site. */
export const quicksand = Quicksand({ subsets: ["latin"], weight: ["500", "600"] });

/** For code, commands, and file paths. */
export const jetBrainsMono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "600"] });
