import type { GithubBundle } from "./github";

const PREFIX = "open-runway:github-cache:v1:";
export const GITHUB_CACHE_TTL_MS = 10 * 60 * 1000;

interface CacheRecord {
  savedAt: number;
  bundle: GithubBundle;
}

export function readGithubCache(
  storage: Pick<Storage, "getItem"> | null | undefined,
  username: string,
  now = Date.now(),
): GithubBundle | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(PREFIX + username.toLowerCase());
    if (!raw) return null;
    const record = JSON.parse(raw) as CacheRecord;
    if (!record || typeof record.savedAt !== "number") return null;
    if (now - record.savedAt > GITHUB_CACHE_TTL_MS || record.savedAt > now + 60_000) return null;
    if (!record.bundle?.user || !Array.isArray(record.bundle.repos)) return null;
    return record.bundle;
  } catch {
    return null;
  }
}

export function writeGithubCache(
  storage: Pick<Storage, "setItem"> | null | undefined,
  username: string,
  bundle: GithubBundle,
  now = Date.now(),
): void {
  if (!storage) return;
  try {
    const record: CacheRecord = { savedAt: now, bundle };
    storage.setItem(PREFIX + username.toLowerCase(), JSON.stringify(record));
  } catch {
    // Storage can be unavailable in private mode. Network fetch was still fine.
  }
}

export function clearGithubCache(
  storage: Pick<Storage, "removeItem" | "key" | "length"> | null | undefined,
): void {
  if (!storage) return;
  try {
    const doomed: string[] = [];
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key?.startsWith(PREFIX)) doomed.push(key);
    }
    for (const key of doomed) storage.removeItem(key);
  } catch {
    // Ignore storage access failures.
  }
}
