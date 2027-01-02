import { describe, expect, it } from "vitest";
import { err, failure, isErr, isFailure, isOk, ok } from "./result";

describe("Result", () => {
  it("recognizes genuine ok() instances via isOk() and rejects forged objects", () => {
    const genuine = ok(42);
    const forged = { ok: true, value: 42 };

    expect(isOk(genuine)).toBe(true);
    expect(isOk(forged)).toBe(false);
    expect(isErr(genuine)).toBe(false);
  });

  it("recognizes genuine err() instances via isErr() and rejects forged objects", () => {
    const genuine = err(failure("notFound", { id: "ord_1" }));
    const forged = { ok: false, error: { name: "notFound", data: { id: "ord_1" } } };

    expect(isErr(genuine)).toBe(true);
    expect(isErr(forged)).toBe(false);
    expect(isOk(genuine)).toBe(false);
  });

  it("recognizes only the error of a failed result via isFailure()", () => {
    const result = err(failure("notFound", { id: "ord_1" }));
    const forged = { name: "notFound", data: { id: "ord_1" } };

    expect(isFailure(result.error)).toBe(true);
    expect(isFailure(result)).toBe(false);
    expect(isFailure(forged)).toBe(false);
  });

  it("produces plain JSON-serializable objects without extra runtime properties", () => {
    const success = ok({ count: 1 });
    const failed = err(failure("invalid", { reason: "empty" }));

    expect(Object.keys(success)).toEqual(["ok", "value"]);
    expect(Object.keys(failed)).toEqual(["ok", "error"]);
    expect(JSON.parse(JSON.stringify(success))).toEqual({ ok: true, value: { count: 1 } });
    expect(JSON.parse(JSON.stringify(failed))).toEqual({
      ok: false,
      error: { name: "invalid", data: { reason: "empty" } },
    });
  });
});
