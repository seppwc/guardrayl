import { app } from "@onacea/core";

export const minimalApp = app({ contexts: new URL("./contexts", import.meta.url) });
