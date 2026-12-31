import { app } from "guardrayl";

export const minimalApp = app({ contexts: new URL("./contexts", import.meta.url) });
