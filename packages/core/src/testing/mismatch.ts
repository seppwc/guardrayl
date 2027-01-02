import { isDeepEqual } from "../schema/data-equality";

export function formatValue(value: unknown): string {
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function describeMismatch(label: string, expected: unknown, actual: unknown): string | null {
  return isDeepEqual(actual, expected)
    ? null
    : `expected ${label} ${formatValue(expected)}, but got ${formatValue(actual)}`;
}

/** Returns why `outcome` is not the error that an example expects, or `null`. */
export function checkExpectedError(
  expected: { readonly error: string; readonly data?: unknown },
  outcome: { readonly ok: true; readonly data: unknown } | { readonly ok: false; readonly error: string; readonly data?: unknown },
): string | null {
  if (outcome.ok) {
    return `expected error "${expected.error}", but succeeded with ${formatValue(outcome.data)}`;
  }
  if (outcome.error !== expected.error) {
    return `expected error "${expected.error}", but got "${outcome.error}"`;
  }
  return expected.data === undefined
    ? null
    : describeMismatch(`error "${expected.error}" with data`, expected.data, outcome.data);
}
