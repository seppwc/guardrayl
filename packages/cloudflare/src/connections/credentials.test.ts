import { describe, expect, it } from "vitest";
import { readCredentials } from "./credentials";

const ROOM_URL = "https://game.example/rooms/abc";

describe("readCredentials", () => {
  it("keeps the cookie of a page of the app itself", () => {
    const request = new Request(ROOM_URL, {
      headers: { origin: "https://game.example", cookie: "session=1" },
    });

    expect(readCredentials(request, undefined)).toEqual({
      accepted: true,
      headers: { cookie: "session=1" },
    });
  });

  it.each([{ origins: "*" as const }, { origins: ["https://friend.example"] }])(
    "accepts a site that cors allows with $origins, but not its cookies",
    (cors) => {
      const request = new Request(ROOM_URL, {
        headers: { origin: "https://friend.example", cookie: "session=1" },
      });

      expect(readCredentials(request, cors)).toEqual({ accepted: true, headers: {} });
    },
  );

  it.each(["https://evil.example", "http://game.example", "null"])("refuses %s", (origin) => {
    const request = new Request(ROOM_URL, { headers: { origin } });

    expect(readCredentials(request, { origins: ["https://friend.example"] })).toEqual({
      accepted: false,
      status: 403,
    });
  });

  it("refuses credentials that would not fit in what Cloudflare keeps", () => {
    const request = new Request(ROOM_URL, { headers: { cookie: "x".repeat(8_193) } });

    expect(readCredentials(request, undefined)).toEqual({ accepted: false, status: 431 });
  });
});
