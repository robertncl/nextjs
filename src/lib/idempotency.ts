// Runs an action at most once per key, so a retried or repeated request (a
// double-click, a flaky network) can't charge a card twice. A request that
// arrives while the first is still running gets the same result. Results that
// `keep` rejects (a declined card, invalid fields) are forgotten, so the
// shopper can fix the problem and try again with the same key.

const MAX_KEYS = 1000;

const results = ((globalThis as { __petStoreIdempotency?: Map<string, Promise<unknown>> }).__petStoreIdempotency ??=
  new Map());

// Keys come from the browser: a UUID it generated for this checkout attempt.
export function isIdempotencyKey(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function once<T>(key: string, run: () => Promise<T>, keep: (result: T) => boolean): Promise<T> {
  const existing = results.get(key);
  if (existing) return existing as Promise<T>;

  const result = run().then(
    (value) => {
      if (!keep(value)) results.delete(key);
      return value;
    },
    (error: unknown) => {
      results.delete(key);
      throw error;
    },
  );
  results.set(key, result);
  if (results.size > MAX_KEYS) results.delete(results.keys().next().value!);
  return result;
}
