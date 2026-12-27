import snapshot from "../data/github-snapshot.json";
import { CURATED_LOOKS, CURATED_ORDER, type CuratedPiece } from "../data/curated";
import { mediaForIndex } from "../data/media";
import { DEMO_USERNAME, MAX_LIVE_LOOKS, type GithubRepo, type GithubUser } from "./github";
import type {
  Category,
  Look,
  Piece,
  PieceKind,
  Showcase,
  ShowcaseProfile,
} from "./types";

export const RUNWAY_DURATION_MS = 10_500;
export const MEDIA_SLOT_COUNT = 7;

function validHttpUrl(value: string | null | undefined): string {
  if (!value) return "";
  const trimmed = value.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : "";
}

function readmeUrl(repoUrl: string): string {
  return `${repoUrl.replace(/\/$/, "")}#readme`;
}

function makeCuratedPiece(repo: GithubRepo, piece: CuratedPiece, prefix: string): Piece {
  let href: string | undefined;
  if (piece.link === "repo") href = repo.html_url;
  if (piece.link === "readme") href = readmeUrl(repo.html_url);
  if (piece.link === "homepage") href = validHttpUrl(repo.homepage) || repo.html_url;
  return {
    id: `${prefix}:${piece.slug}`,
    slug: piece.slug,
    kind: piece.kind,
    kicker: piece.kicker,
    title: piece.title,
    description: piece.description,
    href,
    linkLabel: href ? piece.linkLabel ?? "打开链接" : undefined,
  };
}

function shortText(text: string, max = 76): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  return `${flat.slice(0, max - 1).trimEnd()}…`;
}

const GROWTH_WORDS = [
  "ecom",
  "e-commerce",
  "ecommerce",
  "shop",
  "pricing",
  "price",
  "roi",
  "marketing",
  "growth",
  "retail",
  "commerce",
  "电商",
  "营销",
  "到手价",
  "保本",
];
const RESEARCH_WORDS = [
  "research",
  "paper",
  "thesis",
  "policy",
  "did",
  "econometric",
  "regression",
  "panel",
  "survey",
  "questionnaire",
  "announcement",
  "text-mining",
  "stata",
  "论文",
  "研究",
  "实证",
  "政策",
  "问卷",
];
const DATA_WORDS = [
  "data",
  "dashboard",
  "analytics",
  "analysis",
  "excel",
  "csv",
  "statistic",
  "visualization",
  "dataset",
  "machine-learning",
  "machine learning",
  "deep-learning",
  "llm",
  "pandas",
  "数据",
  "统计",
  "清洗",
  "可视化",
  "看板",
];
const WEB_WORDS = [
  "web",
  "frontend",
  "front-end",
  "backend",
  "back-end",
  "website",
  "webapp",
  "vue",
  "react",
  "svelte",
  "angular",
  "html",
  "css",
  "typescript",
  "javascript",
  "前端",
  "网站",
  "网页",
];

/** A deliberately transparent heuristic: students can see where a filter comes from. */
export function deriveCategory(repo: Pick<GithubRepo, "name" | "description" | "topics" | "language">): Category {
  const haystack = [
    repo.name,
    repo.description ?? "",
    (repo.topics ?? []).join(" "),
    repo.language ?? "",
  ]
    .join(" ")
    .toLowerCase();
  const has = (words: string[]) => words.some((word) => haystack.includes(word));

  if (has(GROWTH_WORDS)) return "GROWTH";
  if (has(RESEARCH_WORDS)) return "RESEARCH";
  if (has(DATA_WORDS)) return "DATA";
  if (has(WEB_WORDS) || ["html", "css", "vue", "svelte"].includes((repo.language ?? "").toLowerCase())) {
    return "WEB";
  }
  return "TOOLS";
}

function genericPieces(repo: GithubRepo, prefix: string): Piece[] {
  const language = repo.language?.trim() || "开源";
  const stars = repo.stargazers_count ?? 0;
  const forks = repo.forks_count ?? 0;
  const topics = (repo.topics ?? []).filter(Boolean);
  const homepage = validHttpUrl(repo.homepage);
  const description = repo.description?.trim();

  const source: Piece = {
    id: `${prefix}:source`,
    slug: "source",
    kind: "SOURCE",
    kicker: "THE SOURCE · 01",
    title: `${repo.name} 源码`,
    description: `${language} · ★ ${stars} · Fork ${forks}。先读 README，再决定从哪个文件开始读。`,
    href: repo.html_url,
    linkLabel: "查看 GitHub 仓库",
  };
  const docs: Piece = {
    id: `${prefix}:readme`,
    slug: "readme",
    kind: "README",
    kicker: "THE GUIDE · 02",
    title: "先读项目 README",
    description: description
      ? shortText(description, 95)
      : "仓库的入口、目录结构与使用方式都写在 README；先确认它解决什么问题。",
    href: readmeUrl(repo.html_url),
    linkLabel: "阅读 README",
  };
  const run: Piece = homepage
    ? {
        id: `${prefix}:demo`,
        slug: "demo",
        kind: "DEMO",
        kicker: "THE DEMO · 03",
        title: "打开作者配置的项目主页",
        description: `在线体验地址：${homepage.replace(/^https?:\/\//i, "").replace(/\/$/, "")}`,
        href: homepage,
        linkLabel: "打开在线演示",
      }
    : {
        id: `${prefix}:runbook`,
        slug: "runbook",
        kind: "RUN",
        kicker: "THE RUNBOOK · 03",
        title: "复制仓库，在本地运行",
        description: `作者暂未配置公开演示。克隆 ${repo.name} 后，按 README 的快速开始步骤安装并运行。`,
        href: readmeUrl(repo.html_url),
        linkLabel: "查看运行说明",
      };
  const note: Piece = {
    id: `${prefix}:takeaway`,
    slug: "takeaway",
    kind: "NOTE",
    kicker: "THE TAKEAWAY · 04",
    title: topics.length
      ? `沿着 ${topics
          .slice(0, 2)
          .map((topic) => `#${topic}`)
          .join(" ")} 找灵感`
      : `从一份 ${language} 作品里带走方法`,
    description: `看看它如何组织文件、写说明与提交记录；读完后，把一个能放进自己作业里的做法记进灵感袋。`,
  };
  return [source, docs, run, note];
}

function profileFromUser(user: GithubUser | ShowcaseProfile): ShowcaseProfile {
  if ("avatar_url" in user) {
    return {
      login: user.login,
      name: user.name,
      avatarUrl: user.avatar_url,
      htmlUrl: user.html_url,
      publicRepos: user.public_repos,
    };
  }
  return user;
}

function makeDynamicLook(repo: GithubRepo, index: number, prefix = String(repo.id)): Look {
  const description = repo.description?.trim() || "";
  const category = deriveCategory(repo);
  return {
    id: prefix,
    index,
    repoName: repo.name,
    fullName: repo.full_name,
    title: repo.name,
    tagline: description ? shortText(description, 62) : `${repo.language ?? "开源"} 作品 · 把代码送上秀场`,
    description: description || "这个仓库还没有填写简介，点开源码和 README 自己发现它。",
    category,
    media: mediaForIndex(index),
    language: repo.language?.trim() || "Other",
    topics: (repo.topics ?? []).slice(0, 8),
    stars: repo.stargazers_count ?? 0,
    forks: repo.forks_count ?? 0,
    openIssues: repo.open_issues_count ?? 0,
    createdAt: repo.created_at,
    pushedAt: repo.pushed_at,
    updatedAt: repo.updated_at,
    htmlUrl: repo.html_url,
    homepage: validHttpUrl(repo.homepage),
    defaultBranch: repo.default_branch || "main",
    owner: repo.owner?.login ?? repo.full_name.split("/")[0] ?? "github",
    ownerAvatar: repo.owner?.avatar_url ?? "",
    pieces: genericPieces(repo, prefix),
  };
}

/** Add the hand-written editorial layer when a repo has a curated entry. */
function makeCuratedLook(repo: GithubRepo, index: number): Look {
  const base = makeDynamicLook(repo, index);
  const curated = CURATED_LOOKS[repo.name];
  if (!curated) return base;
  const prefix = String(repo.id);
  return {
    ...base,
    category: curated.category,
    tagline: curated.tagline,
    pieces: curated.pieces.map((piece) => makeCuratedPiece(repo, piece, prefix)),
  };
}

function isShowcaseCandidate(repo: GithubRepo): boolean {
  return Boolean(repo && !repo.fork && !repo.archived && repo.size > 0 && repo.name?.trim());
}

/** Sort: stars first, then most recently pushed; keep the runway manageable. */
export function selectReposForRunway(repos: GithubRepo[], limit = MAX_LIVE_LOOKS): GithubRepo[] {
  return repos
    .filter(isShowcaseCandidate)
    .slice()
    .sort((a, b) => {
      const stars = (b.stargazers_count ?? 0) - (a.stargazers_count ?? 0);
      if (stars !== 0) return stars;
      return Date.parse(b.pushed_at || "") - Date.parse(a.pushed_at || "");
    })
    .slice(0, Math.max(1, limit));
}

/**
 * Map public GitHub data to the stage model. No network calls happen here.
 *
 * `curateDemo` is used only for the public class account captured in the
 * bundled snapshot: its seven well-known repositories keep their editorial
 * titles, category and four hand-written pieces while stats stay live.
 */
export function buildLiveLooks(
  repos: GithubRepo[],
  limit = MAX_LIVE_LOOKS,
  curateDemo = false,
): Look[] {
  const selected = selectReposForRunway(repos, limit);
  let ordered = selected;
  if (curateDemo) {
    const remaining = new Map(selected.map((repo) => [repo.name, repo]));
    const curatedFirst: GithubRepo[] = [];
    for (const name of CURATED_ORDER) {
      const repo = remaining.get(name);
      if (repo) {
        curatedFirst.push(repo);
        remaining.delete(name);
      }
    }
    for (const repo of selected) {
      if (remaining.has(repo.name)) curatedFirst.push(repo);
    }
    ordered = curatedFirst.slice(0, limit);
  }
  return ordered.map((repo, index) => (curateDemo ? makeCuratedLook(repo, index) : makeDynamicLook(repo, index)));
}

export function buildLiveShowcase(
  user: GithubUser,
  repos: GithubRepo[],
  now: Date | string = new Date(),
): Showcase {
  const isDemo = user.login.toLowerCase() === DEMO_USERNAME.toLowerCase();
  // The demo account keeps its editorial layer even on a live refresh, so a
  // visitor who clicks "load" sees the same couture quality with fresh stats.
  const looks = buildLiveLooks(repos, MAX_LIVE_LOOKS, isDemo);
  return {
    source: "github",
    profile: profileFromUser(user),
    looks,
    loadedAt: typeof now === "string" ? now : now.toISOString(),
    isDemo,
  };
}

/**
 * The bundled demo uses a captured snapshot so it opens instantly and works
 * offline. Curated pieces add editorial context; raw numbers stay from GitHub.
 */
export function buildBundledShowcase(): Showcase {
  const repoByName = new Map(snapshot.repos.map((repo) => [repo.name, repo as unknown as GithubRepo]));
  const looks: Look[] = [];

  for (const name of CURATED_ORDER) {
    const repo = repoByName.get(name);
    if (!repo) continue;
    const index = looks.length;
    looks.push(makeCuratedLook(repo, index));
  }

  return {
    source: "snapshot",
    profile: {
      login: snapshot.profile.login,
      name: snapshot.profile.name,
      avatarUrl: "./github-avatar.png",
      htmlUrl: snapshot.profile.html_url,
      publicRepos: snapshot.profile.public_repos,
    },
    looks,
    loadedAt: snapshot.capturedAt,
    isDemo: true,
  };
}

export const BUNDLED_SHOWCASE: Showcase = buildBundledShowcase();

export function categoryCounts(looks: Look[]): Record<Category | "ALL", number> {
  const counts: Record<Category | "ALL", number> = {
    ALL: looks.length,
    WEB: 0,
    DATA: 0,
    RESEARCH: 0,
    GROWTH: 0,
    TOOLS: 0,
  };
  for (const look of looks) counts[look.category] += 1;
  return counts;
}

const PIECE_KINDS: PieceKind[] = ["SOURCE", "README", "DEMO", "RUN", "DATA", "OUTPUT", "NOTE"];

export function isPieceKind(value: unknown): value is PieceKind {
  return typeof value === "string" && (PIECE_KINDS as string[]).includes(value);
}
