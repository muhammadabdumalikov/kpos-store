// Answers of the store API kept in this server's memory. proxy.ts runs before
// every page, where Next's data cache does not work, and must not make a page
// wait: what is known is given at once and read again behind the shopper's back.

type Kept<T> = { at: number; value: T };

/** A failed first read is not tried again for this long, so a slow API does not slow every page. */
const FAILED_MS = 10_000;

export function remember<T>(
  load: (key: string) => Promise<T>,
  { fresh, stale, wait, max }: {
    /** How long an answer is given without asking again. */
    fresh: number | ((value: T) => number);
    /** How old an answer may be and still be given, while a new one is read. */
    stale: number;
    /** The longest a page waits for an answer it does not have. */
    wait: number;
    /** How many answers are kept. */
    max: number;
  },
): (key: string) => Promise<T> {
  const kept = new Map<string, Kept<T>>();
  const failed = new Map<string, number>();
  const reading = new Map<string, Promise<T>>();

  const put = <V>(map: Map<string, V>, key: string, value: V) => {
    map.delete(key);
    map.set(key, value);
    if (map.size > max) map.delete(map.keys().next().value!);
  };
  const read = (key: string): Promise<T> => {
    const now = reading.get(key);
    if (now) return now;
    let timer: ReturnType<typeof setTimeout>;
    const late = new Promise<never>((_, no) => (timer = setTimeout(() => no(new Error("no answer in time")), wait)));
    const next = Promise.race([load(key), late])
      .then((value) => {
        put(kept, key, { at: Date.now(), value });
        failed.delete(key);
        return value;
      })
      .catch((e) => {
        put(failed, key, Date.now());
        throw e;
      })
      .finally(() => {
        clearTimeout(timer);
        reading.delete(key);
      });
    reading.set(key, next);
    return next;
  };

  return async (key) => {
    const hit = kept.get(key);
    const age = hit ? Date.now() - hit.at : Infinity;
    if (hit && age < (typeof fresh === "function" ? fresh(hit.value) : fresh)) return hit.value;
    const resting = Date.now() - (failed.get(key) ?? -Infinity) < FAILED_MS;
    if (resting) {
      if (hit) return hit.value;
      throw new Error("not read a moment ago");
    }
    const next = read(key);
    if (!hit) return next;
    const orKept = next.catch(() => hit.value);
    return age < stale ? hit.value : orKept;
  };
}
