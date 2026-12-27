export const CATEGORY_ORDER = ["WEB", "DATA", "RESEARCH", "GROWTH", "TOOLS"] as const;

export type Category = (typeof CATEGORY_ORDER)[number];

export const CATEGORY_META: Record<Category, { label: string; zh: string }> = {
  WEB: { label: "WEB", zh: "前端与全栈" },
  DATA: { label: "DATA", zh: "数据与可视化" },
  RESEARCH: { label: "RESEARCH", zh: "研究与实证" },
  GROWTH: { label: "GROWTH", zh: "电商与增长" },
  TOOLS: { label: "TOOLS", zh: "工具与工作流" },
};

export type PieceKind =
  | "SOURCE"
  | "README"
  | "DEMO"
  | "RUN"
  | "DATA"
  | "OUTPUT"
  | "NOTE";

export interface Piece {
  /** Stable across reloads: `${repoId}:${slug}`. */
  id: string;
  slug: string;
  kind: PieceKind;
  /** Short editorial label printed above the piece title. */
  kicker: string;
  title: string;
  description: string;
  href?: string;
  linkLabel?: string;
}

export interface LookMedia {
  /** Folder name inside public/media, e.g. "look-01". */
  key: string;
  /** Local MP4 used on the stage. Loaded only from ./media, never a remote hotlink. */
  videoUrl?: string;
  /** Landscape editorial still for the Lookbook / Gallery. Never used as a stage poster. */
  galleryUrl: string;
  /** Four portrait crops used as the shopping-style thumbnails of THE PIECES. */
  pieceImages: [string, string, string, string];
  /** Where the clip starts when a look enters the stage (ms). */
  clipStartMs?: number;
  /** Base footage speed (default 1). A slower lead film keeps its model in full-body view. */
  normalPlaybackRate?: number;
  /** When present, the stage renders this clean photo turntable instead of video. */
  turntable?: TurntableMedia;
  /** Source of the placeholder footage for transparent attribution. */
  credit: {
    source: string;
    url: string;
    author?: string;
  };
}

export interface TurntableView {
  id: "front" | "side" | "back" | "side-right";
  label: string;
  src: string;
  /** Natural silhouette width in the normalized 720 × 960 transparent frame. */
  width: number;
}

export interface TurntableMedia {
  cycleMs: number;
  /** Exact 4-view order: front → left side → back → right side. */
  views: TurntableView[];
}

export interface Look {
  /** GitHub's numeric repository id as a string; "demo:..." for synthetic data. */
  id: string;
  /** Position inside the current runway queue. Assigned by the builder. */
  index: number;
  repoName: string;
  fullName: string;
  title: string;
  tagline: string;
  description: string;
  category: Category;
  media: LookMedia;
  language: string;
  topics: string[];
  stars: number;
  forks: number;
  openIssues: number;
  createdAt: string;
  pushedAt: string;
  updatedAt: string;
  htmlUrl: string;
  homepage: string;
  defaultBranch: string;
  owner: string;
  ownerAvatar: string;
  pieces: Piece[];
}

export interface ShowcaseProfile {
  login: string;
  name: string | null;
  avatarUrl: string;
  htmlUrl: string;
  publicRepos: number;
}

export interface Showcase {
  source: "snapshot" | "github";
  profile: ShowcaseProfile;
  looks: Look[];
  /** Server-provided clock when the data was fetched, iso string. */
  loadedAt: string;
  /** True when the snapshot was used, or the user is viewing the bundled class. */
  isDemo: boolean;
}

export interface BagItem {
  /** Equals piece.id when saved; one saved copy per piece. */
  id: string;
  lookId: string;
  lookTitle: string;
  repoName: string;
  repoUrl: string;
  kind: PieceKind;
  kicker: string;
  title: string;
  description: string;
  href?: string;
  savedAt: number;
}
