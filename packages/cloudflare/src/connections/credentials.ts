import type { App } from "guardrayl";
import type { CredentialHeaders } from "./connection";

/** Leaves space in the 16 KB that Cloudflare keeps for a connection. */
const MAX_CREDENTIALS_LENGTH = 8_192;

const FORBIDDEN = 403;
const HEADERS_TOO_LARGE = 431;

export type Credentials =
  | { readonly accepted: true; readonly headers: CredentialHeaders }
  | { readonly accepted: false; readonly status: number };

function isAllowedOrigin(origin: string, cors: App["cors"]): boolean {
  return cors !== undefined && (cors.origins === "*" || cors.origins.includes(origin));
}

/**
 * Reads who wants to connect. Browsers let every site open a WebSocket and send the cookies of
 * the app along, so another site needs `cors`, and its cookies are ignored.
 */
export function readCredentials({ url, headers }: Request, cors: App["cors"]): Credentials {
  const origin = headers.get("origin");
  const isOwnSite = origin === null || origin === new URL(url).origin;
  if (!isOwnSite && !isAllowedOrigin(origin, cors)) {
    return { accepted: false, status: FORBIDDEN };
  }
  const authorization = headers.get("authorization") ?? undefined;
  const cookie = (isOwnSite && headers.get("cookie")) || undefined;
  if ((authorization?.length ?? 0) + (cookie?.length ?? 0) > MAX_CREDENTIALS_LENGTH) {
    return { accepted: false, status: HEADERS_TOO_LARGE };
  }
  return {
    accepted: true,
    headers: { ...(authorization && { authorization }), ...(cookie && { cookie }) },
  };
}
