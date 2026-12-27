import { isPieceKind } from "./looks";
import type { BagItem, Look, Piece } from "./types";

export const BAG_STORAGE_KEY = "open-runway:bag:v1";

export type BagStorage = Pick<Storage, "getItem" | "setItem">;

export function bagItemFromPiece(look: Look, piece: Piece, savedAt = Date.now()): BagItem {
  return {
    id: piece.id,
    lookId: look.id,
    lookTitle: look.title,
    repoName: look.repoName,
    repoUrl: look.htmlUrl,
    kind: piece.kind,
    kicker: piece.kicker,
    title: piece.title,
    description: piece.description,
    href: piece.href,
    savedAt,
  };
}

export function isBagItem(value: unknown): value is BagItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<BagItem>;
  return (
    typeof item.id === "string" &&
    typeof item.lookId === "string" &&
    typeof item.repoName === "string" &&
    typeof item.title === "string" &&
    typeof item.description === "string" &&
    isPieceKind(item.kind) &&
    typeof item.savedAt === "number" &&
    Number.isFinite(item.savedAt)
  );
}

export function readBag(storage: BagStorage | null | undefined): BagItem[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(BAG_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isBagItem);
  } catch {
    return [];
  }
}

export function writeBag(storage: BagStorage | null | undefined, items: BagItem[]): void {
  if (!storage) return;
  try {
    storage.setItem(BAG_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Private mode or quota exceeded: the in-memory bag still works.
  }
}

/** Adds the piece, or removes it if already saved. Returns a new array. */
export function toggleBagItem(items: BagItem[], item: BagItem): BagItem[] {
  if (items.some((existing) => existing.id === item.id)) {
    return items.filter((existing) => existing.id !== item.id);
  }
  return [...items, item];
}

export function isPieceSaved(items: BagItem[], pieceId: string): boolean {
  return items.some((item) => item.id === pieceId);
}

export function savedCountForLook(items: BagItem[], lookId: string): number {
  return items.filter((item) => item.lookId === lookId).length;
}

/** Add all four pieces of a look, skipping anything already in the bag. */
export function addWholeLook(items: BagItem[], look: Look, now = Date.now()): BagItem[] {
  const saved = new Set(items.map((item) => item.id));
  const additions = look.pieces
    .filter((piece) => !saved.has(piece.id))
    .map((piece, index) => bagItemFromPiece(look, piece, now + index));
  return additions.length ? [...items, ...additions] : items;
}

/** Plain-text study list that can be pasted into Notion, Obsidian or an issue. */
export function buildStudyListMarkdown(items: BagItem[]): string {
  if (items.length === 0) return "";
  const byRepo = new Map<string, BagItem[]>();
  for (const item of items) {
    const key = item.repoName || item.lookTitle;
    const existing = byRepo.get(key) ?? [];
    existing.push(item);
    byRepo.set(key, existing);
  }

  const lines: string[] = [
    "# 我的学习灵感 · OPEN RUNWAY",
    "",
    `共 ${items.length} 件灵感，来自 ${byRepo.size} 个开源项目。`,
    "",
  ];
  for (const [repo, group] of byRepo) {
    lines.push(`## ${repo}`);
    const repoUrl = group[0]?.repoUrl;
    if (repoUrl) lines.push(`仓库：${repoUrl}`);
    lines.push("");
    for (const item of group) {
      lines.push(`- [${item.kind}] ${item.title}`);
      lines.push(`  ${item.description.replace(/\s+/g, " ").trim()}`);
      if (item.href) lines.push(`  链接：${item.href}`);
    }
    lines.push("");
  }
  lines.push("—— 由 Open Runway · 开源秀场生成");
  return lines.join("\n");
}

export function sanitizeBagForStorage(items: BagItem[]): BagItem[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (!isBagItem(item) || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}
