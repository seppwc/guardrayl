import { app } from "@guardrayl/core";

export const minimalApp = app({ contexts: new URL("./contexts", import.meta.url) });
