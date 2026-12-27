import { describe, expect, it } from "vitest";
import {
  BAG_STORAGE_KEY,
  addWholeLook,
  bagItemFromPiece,
  buildStudyListMarkdown,
  isBagItem,
  isPieceSaved,
  readBag,
  savedCountForLook,
  toggleBagItem,
  writeBag,
} from "./bag";
import { readGithubCache, writeGithubCache } from "./github-cache";
import { BUNDLED_SHOWCASE } from "./looks";
import type { BagItem } from "./types";

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    map,
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
    removeItem(key: string) {
      map.delete(key);
    },
    key(index: number) {
      return [...map.keys()][index] ?? null;
    },
    get length() {
      return map.size;
    },
  };
}

const look = BUNDLED_SHOWCASE.looks[0];
const freshItem = (index = 0, savedAt = 1000): BagItem => bagItemFromPiece(look, look.pieces[index], savedAt);

describe("learning bag", () => {
  it("toggles a piece in and out without mutating the previous array", () => {
    const start: BagItem[] = [];
    const added = toggleBagItem(start, freshItem());
    expect(start).toHaveLength(0);
    expect(added).toHaveLength(1);
    expect(isPieceSaved(added, look.pieces[0].id)).toBe(true);
    const removed = toggleBagItem(added, freshItem());
    expect(removed).toHaveLength(0);
  });

  it("adds all four pieces, keeps the origin and saves timestamps in order", () => {
    const added = addWholeLook([], look, 5_000);
    expect(added.map((item) => item.kind)).toEqual(["SOURCE", "README", "RUN", "NOTE"]);
    expect(added.map((item) => item.savedAt)).toEqual([5_000, 5_001, 5_002, 5_003]);
    expect(savedCountForLook(added, look.id)).toBe(4);
    expect(added.find((item) => item.kind === "NOTE")?.href).toBeUndefined();
    expect(added[0].repoUrl).toBe("https://github.com/fei212304-hue/CartCompare");
  });

  it("is idempotent when saving the whole look again or after partial saves", () => {
    const one = toggleBagItem([], freshItem(1));
    const filled = addWholeLook(one, look, 9_000);
    expect(filled).toHaveLength(4);
    expect(filled.find((item) => item.id === one[0].id)?.savedAt).toBe(one[0].savedAt);
    const again = addWholeLook(filled, look, 12_000);
    expect(again).toBe(filled);
    expect(again).toHaveLength(4);
  });

  it("round-trips through storage and tolerates corrupt or foreign data", () => {
    const storage = memoryStorage();
    const items = addWholeLook([], look, 42);
    writeBag(storage, items);
    expect(readBag(storage)).toEqual(items);
    storage.setItem(BAG_STORAGE_KEY, "{broken");
    expect(readBag(storage)).toEqual([]);
    storage.setItem(BAG_STORAGE_KEY, JSON.stringify([{ id: "x" }, { ...items[0] }, { ...items[0] }]));
    expect(readBag(storage)).toHaveLength(2);
    expect(isBagItem({ id: "x" })).toBe(false);
    expect(isBagItem(null)).toBe(false);
  });

  it("works with null storage (private mode) at every boundary", () => {
    expect(readBag(null)).toEqual([]);
    expect(() => writeBag(null, [freshItem()])).not.toThrow();
    expect(writeBag({ setItem() { throw new Error("quota"); } } as unknown as Storage, [freshItem()])).toBeUndefined();
  });

  it("builds a grouped Markdown study list with counts, descriptions and links", () => {
    const items = addWholeLook([], look, 100);
    const markdown = buildStudyListMarkdown(items);
    expect(markdown).toContain("# 我的学习灵感 · OPEN RUNWAY");
    expect(markdown).toContain("共 4 件灵感，来自 1 个开源项目。");
    expect(markdown).toContain("## CartCompare");
    expect(markdown).toContain("仓库：https://github.com/fei212304-hue/CartCompare");
    expect(markdown).toContain("- [SOURCE] CartCompare 全栈源码");
    expect(markdown).toContain("- [NOTE] 钱，要用 Decimal 算");
    expect(markdown).toContain("链接：https://github.com/fei212304-hue/CartCompare");
    expect(markdown).toMatch(/链接：https:\/\/github\.com\/fei212304-hue\/CartCompare#readme/);
    expect(markdown.split("## ").length - 1).toBe(1);
    expect(buildStudyListMarkdown([])).toBe("");
  });

  it("groups a multi-repo bag without losing items", () => {
    const second = BUNDLED_SHOWCASE.looks[1];
    const items = [...addWholeLook([], look, 100), ...addWholeLook([], second, 200)];
    const md = buildStudyListMarkdown(items);
    expect(md).toContain("共 8 件灵感，来自 2 个开源项目。");
    expect(md).toContain("## data-clean-dashboard");
    expect(md).toContain("- [DEMO] 上传 Excel / CSV，直接生成看板");
  });
});

describe("GitHub cache (10-minute localStorage memo)", () => {
  const bundle = { user: { login: "octocat" }, repos: [] } as unknown as Parameters<typeof writeGithubCache>[2];

  it("writes and reads a fresh bundle case-insensitively", () => {
    const storage = memoryStorage();
    writeGithubCache(storage, "OctoCat", bundle, 10_000);
    expect(readGithubCache(storage, "octocat", 10_000 + 60_000)).toEqual(bundle);
    expect(readGithubCache(storage, "OCTOCAT", 10_000 + 10 * 60_000)).toEqual(bundle);
    // A small clock-skew tolerance (60s) accepts a slightly earlier "now".
    expect(readGithubCache(storage, "octocat", 9_000)).toEqual(bundle);
  });

  it("expires after ten minutes and ignores timestamps in the future", () => {
    const storage = memoryStorage();
    writeGithubCache(storage, "octocat", bundle, 10_000);
    expect(readGithubCache(storage, "octocat", 10_000 + 10 * 60_000 + 1)).toBeNull();
    const futureWrite = memoryStorage();
    writeGithubCache(futureWrite, "octocat", bundle, 1_000_000);
    expect(readGithubCache(futureWrite, "octocat", 0)).toBeNull();
  });

  it("returns null for missing, corrupt or unavailable storage", () => {
    const storage = memoryStorage();
    expect(readGithubCache(storage, "octocat")).toBeNull();
    storage.setItem("open-runway:github-cache:v1:octocat", "{not json");
    expect(readGithubCache(storage, "octocat")).toBeNull();
    expect(readGithubCache(null, "octocat")).toBeNull();
    expect(() => writeGithubCache({ setItem() { throw new Error("quota"); } }, "octocat", bundle)).not.toThrow();
  });
});
