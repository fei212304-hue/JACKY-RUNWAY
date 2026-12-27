import { describe, expect, it } from "vitest";
import { MEDIA_SLOTS, mediaForIndex } from "../data/media";
import type { GithubRepo } from "./github";
import {
  BUNDLED_SHOWCASE,
  buildBundledShowcase,
  buildLiveLooks,
  buildLiveShowcase,
  categoryCounts,
  deriveCategory,
  selectReposForRunway,
} from "./looks";

function repo(overrides: Partial<GithubRepo> = {}): GithubRepo {
  return {
    id: Math.floor(Math.random() * 1_000_000) + 1,
    name: "demo-project",
    full_name: "student/demo-project",
    description: "A small student project",
    html_url: "https://github.com/student/demo-project",
    homepage: null,
    language: "TypeScript",
    topics: [],
    stargazers_count: 0,
    forks_count: 0,
    open_issues_count: 0,
    created_at: "2026-01-01T00:00:00Z",
    pushed_at: "2026-06-01T00:00:00Z",
    updated_at: "2026-06-01T00:00:00Z",
    default_branch: "main",
    fork: false,
    archived: false,
    size: 100,
    owner: { login: "student", avatar_url: "https://avatars.example/student" },
    ...overrides,
  };
}

describe("bundled GitHub class snapshot", () => {
  it("contains seven curated looks from the captured public repositories", () => {
    expect(BUNDLED_SHOWCASE.source).toBe("snapshot");
    expect(BUNDLED_SHOWCASE.isDemo).toBe(true);
    expect(BUNDLED_SHOWCASE.looks).toHaveLength(7);
    expect(BUNDLED_SHOWCASE.looks.map((look) => look.repoName)).toEqual([
      "CartCompare",
      "data-clean-dashboard",
      "cbec-announcement-miner",
      "did-policy-toolkit",
      "ecom-roi-calculator",
      "a-share-panel-regression",
      "python-data-workbench",
    ]);
    expect(BUNDLED_SHOWCASE.looks.map((look) => look.media.key)).toEqual(MEDIA_SLOTS.map((slot) => slot.key));
    expect(BUNDLED_SHOWCASE.profile.login).toBe("fei212304-hue");
    expect(BUNDLED_SHOWCASE.profile.avatarUrl).toBe("./github-avatar.png");
  });

  it("gives every look four unique, saveable pieces with real editorial content", () => {
    const ids = new Set<string>();
    for (const look of BUNDLED_SHOWCASE.looks) {
      expect(look.pieces).toHaveLength(4);
      expect(new Set(look.pieces.map((piece) => piece.slug)).size).toBe(4);
      expect(look.pieces.map((piece) => piece.kind)).toContain("NOTE");
      for (const piece of look.pieces) {
        expect(piece.title.length).toBeGreaterThan(2);
        expect(piece.description.length).toBeGreaterThan(20);
        expect(ids.has(piece.id)).toBe(false);
        ids.add(piece.id);
      }
      expect(look.pieces.some((piece) => piece.href?.startsWith("https://github.com/"))).toBe(true);
    }
    expect(ids.size).toBe(28);
  });

  it("keeps the snapshot deterministic between calls", () => {
    const again = buildBundledShowcase();
    expect(again.looks.map((look) => look.id)).toEqual(BUNDLED_SHOWCASE.looks.map((look) => look.id));
    expect(again.looks[0].pieces.map((piece) => piece.id)).toEqual(
      BUNDLED_SHOWCASE.looks[0].pieces.map((piece) => piece.id),
    );
  });

  it("does not invent stats: real zero counts remain zero", () => {
    const cart = BUNDLED_SHOWCASE.looks[0];
    expect(cart.language).toBe("Python");
    expect(cart.stars).toBe(0);
    expect(cart.forks).toBe(0);
    expect(cart.fullName).toBe("fei212304-hue/CartCompare");
  });

  it("binds the uploaded look to a local three-view turntable and keeps legacy stock slots for the others", () => {
    for (const [index, look] of BUNDLED_SHOWCASE.looks.entries()) {
      const slot = `look-${String(index + 1).padStart(2, "0")}`;
      expect(look.media.key).toBe(slot);
      expect(look.media.galleryUrl).toBe(`./media/${slot}/gallery.jpg`);
      expect(look.media.pieceImages).toEqual([
        `./media/${slot}/piece-01.jpg`,
        `./media/${slot}/piece-02.jpg`,
        `./media/${slot}/piece-03.jpg`,
        `./media/${slot}/piece-04.jpg`,
      ]);
      if (index === 0) {
        // The first Look is the user's uploaded front / side / back set.
        expect(look.media.videoUrl).toBeUndefined();
        expect(look.media.credit.source).toBe("用户上传");
        expect(look.media.turntable?.cycleMs).toBe(6200);
        expect(look.media.turntable?.views.map((view) => view.id)).toEqual([
          "front",
          "side",
          "back",
          "side-right",
        ]);
        expect(look.media.turntable?.views.map((view) => view.width)).toEqual([377, 204, 311, 204]);
        expect(look.media.turntable?.views.map((view) => view.src)).toEqual([
          "./media/look-01/turntable/front.webp",
          "./media/look-01/turntable/side.webp",
          "./media/look-01/turntable/back.webp",
          "./media/look-01/turntable/side-right.webp",
        ]);
      } else {
        // Inactive stock placeholders stay in the data only until more uploaded sets arrive.
        expect(look.media.videoUrl).toBe(`./media/${slot}/video.mp4`);
        expect(look.media.clipStartMs).toBeGreaterThanOrEqual(0);
        expect(look.media.credit.source).toBe("Pexels");
        expect(look.media.credit.url).toMatch(/^https:\/\/www\.pexels\.com\/video\//);
      }
    }
    expect(BUNDLED_SHOWCASE.looks[1].media.clipStartMs).toBe(1800);
    expect(BUNDLED_SHOWCASE.looks[1].media.normalPlaybackRate).toBeUndefined();
  });

  it("hands out fresh media objects so live data never mutates the shared slots", () => {
    const a = mediaForIndex(1);
    const b = mediaForIndex(1);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.credit).not.toBe(b.credit);
    expect(a.pieceImages).not.toBe(b.pieceImages);
    const t1 = mediaForIndex(0);
    const t2 = mediaForIndex(0);
    expect(t1.turntable).not.toBe(t2.turntable);
    expect(t1.turntable?.views).not.toBe(t2.turntable?.views);
    expect(t1.turntable?.views[0]).not.toBe(t2.turntable?.views[0]);
    expect(t1.turntable?.views[0].src).toBe("./media/look-01/turntable/front.webp");
    expect(mediaForIndex(8).key).toBe("look-02");
    expect(mediaForIndex(-1).key).toBe("look-07");
  });
});

describe("category filters", () => {
  it("counts every bundled category", () => {
    expect(categoryCounts(BUNDLED_SHOWCASE.looks)).toEqual({
      ALL: 7,
      WEB: 1,
      DATA: 2,
      RESEARCH: 2,
      GROWTH: 1,
      TOOLS: 1,
    });
  });

  it("never places a look in a category that has zero count", () => {
    const counts = categoryCounts(buildLiveLooks([repo({ description: "a tiny Go CLI", language: "Go" })]));
    expect(counts.TOOLS).toBe(1);
    expect(counts.WEB).toBe(0);
    expect(counts.GROWTH).toBe(0);
  });
});

describe("deriveCategory", () => {
  it("recognises commerce and growth wording", () => {
    expect(deriveCategory(repo({ name: "shop-roi", description: "电商保本 ROI 测算器", language: "Python" }))).toBe("GROWTH");
  });
  it("recognises research wording", () => {
    expect(deriveCategory(repo({ name: "did-policy-toolkit", description: "政策 DID 实证分析工具包", topics: ["econometrics"] }))).toBe("RESEARCH");
  });
  it("recognises data and dashboard wording", () => {
    expect(deriveCategory(repo({ name: "data-clean-dashboard", description: "上传 Excel/CSV 自动清洗与统计看板", language: "HTML" }))).toBe("DATA");
  });
  it("recognises web projects by keywords or browser language", () => {
    expect(deriveCategory(repo({ name: "portfolio-site", description: "Personal website", language: "TypeScript" }))).toBe("WEB");
    expect(deriveCategory(repo({ name: "tiny-ui", description: "a small component", language: "Vue" }))).toBe("WEB");
  });
  it("falls back to TOOLS for anything else", () => {
    expect(deriveCategory(repo({ name: "notes-cli", description: "a terminal helper", language: "Go" }))).toBe("TOOLS");
  });
});

describe("live GitHub → Look mapping", () => {
  it("filters forks, archived and empty repositories", () => {
    const repos = [
      repo({ id: 1, name: "kept", stargazers_count: 2 }),
      repo({ id: 2, name: "forked", fork: true, stargazers_count: 999 }),
      repo({ id: 3, name: "archived", archived: true }),
      repo({ id: 4, name: "empty", size: 0 }),
      repo({ id: 5, name: "kept-recent", stargazers_count: 2, pushed_at: "2026-12-01T00:00:00Z" }),
    ];
    const picked = selectReposForRunway(repos);
    expect(picked.map((item) => item.name)).toEqual(["kept-recent", "kept"]);
  });

  it("sorts by stars first and most recent push second, then caps the runway", () => {
    const repos = [
      repo({ id: 10, name: "low-old", stargazers_count: 1, pushed_at: "2025-01-01T00:00:00Z" }),
      repo({ id: 11, name: "star", stargazers_count: 50, pushed_at: "2024-01-01T00:00:00Z" }),
      repo({ id: 12, name: "low-new", stargazers_count: 1, pushed_at: "2026-01-01T00:00:00Z" }),
      repo({ id: 13, name: "mid", stargazers_count: 5, pushed_at: "2026-02-01T00:00:00Z" }),
    ];
    expect(selectReposForRunway(repos).map((item) => item.name)).toEqual(["star", "mid", "low-new", "low-old"]);
    expect(selectReposForRunway(repos, 2).map((item) => item.name)).toEqual(["star", "mid"]);
  });

  it("creates four polished pieces even for an uncurated repository", () => {
    const looks = buildLiveLooks([
      repo({
        id: 42,
        name: "campus-tool",
        full_name: "lin/campus-tool",
        description: "校园二手书交换工具",
        html_url: "https://github.com/lin/campus-tool",
        homepage: "https://lin.github.io/campus-tool/",
        language: "TypeScript",
        topics: ["react", "campus"],
        stargazers_count: 8,
        forks_count: 2,
        owner: { login: "lin", avatar_url: "https://avatars.example/lin" },
      }),
    ]);
    expect(looks).toHaveLength(1);
    const look = looks[0];
    expect(look.id).toBe("42");
    expect(look.repoName).toBe("campus-tool");
    expect(look.media.key).toBe("look-01");
    expect(look.media.videoUrl).toBeUndefined();
    expect(look.media.turntable?.views).toHaveLength(4);
    expect(look.media.turntable?.views[0].src).toBe("./media/look-01/turntable/front.webp");
    expect(look.pieces.map((piece) => piece.kind)).toEqual(["SOURCE", "README", "DEMO", "NOTE"]);
    expect(look.pieces[0].description).toContain("★ 8");
    expect(look.pieces[2].href).toBe("https://lin.github.io/campus-tool/");
    expect(look.pieces[2].title).toContain("项目主页");
    expect(look.pieces[3].title).toContain("#react");
    expect(look.owner).toBe("lin");
    expect(look.ownerAvatar).toBe("https://avatars.example/lin");
  });

  it("turns missing homepage into a local runbook, not a broken demo link", () => {
    const [look] = buildLiveLooks([
      repo({ id: 43, name: "no-demo", homepage: null, language: "Python", description: "CLI only" }),
    ]);
    expect(look.homepage).toBe("");
    expect(look.pieces[2].kind).toBe("RUN");
    expect(look.pieces[2].href).toBe("https://github.com/student/demo-project#readme");
    expect(look.pieces[2].title).toContain("本地运行");
  });

  it("ignores non-http homepage values and gives a fallback tagline for empty descriptions", () => {
    const [look] = buildLiveLooks([
      repo({ id: 44, name: "quiet", description: null, homepage: "javascript:alert(1)", language: null, topics: [] }),
    ]);
    expect(look.homepage).toBe("");
    expect(look.pieces[2].kind).toBe("RUN");
    expect(look.pieces[2].href).toContain("https://github.com/");
    expect(look.description).toContain("还没有填写简介");
    expect(look.language).toBe("Other");
    expect(look.tagline.length).toBeGreaterThan(2);
  });

  it("cycles the seven runway-footage slots by position", () => {
    const looks = buildLiveLooks(Array.from({ length: 9 }, (_, i) => repo({ id: 100 + i, name: `project-${i}`, pushed_at: `2026-01-${String(i + 1).padStart(2, "0")}T00:00:00Z` })), 9);
    expect(looks).toHaveLength(9);
    expect(looks.map((look) => look.media.key)).toEqual([
      ...MEDIA_SLOTS.map((slot) => slot.key),
      "look-01",
      "look-02",
    ]);
    expect(looks.map((look) => look.index)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it("builds a live showcase with mapped profile fields", () => {
    const user = {
      login: "octocat",
      name: "The Octocat",
      avatar_url: "https://avatars.example/octocat",
      html_url: "https://github.com/octocat",
      public_repos: 8,
    };
    const live = buildLiveShowcase(user, [repo({ id: 101 })], "2026-12-25T09:00:00.000Z");
    expect(live.source).toBe("github");
    expect(live.isDemo).toBe(false);
    expect(live.profile).toEqual({
      login: "octocat",
      name: "The Octocat",
      avatarUrl: "https://avatars.example/octocat",
      htmlUrl: "https://github.com/octocat",
      publicRepos: 8,
    });
    expect(live.loadedAt).toBe("2026-12-25T09:00:00.000Z");
    expect(live.looks).toHaveLength(1);
  });

  it("keeps the curated editorial layer for the demo account on a live refresh", () => {
    const live = buildLiveShowcase(
      {
        login: "Fei212304-hue",
        name: null,
        avatar_url: "https://avatars.example/fei",
        html_url: "https://github.com/fei212304-hue",
        public_repos: 8,
      },
      [
        repo({
          id: 201,
          name: "data-clean-dashboard",
          full_name: "fei212304-hue/data-clean-dashboard",
          html_url: "https://github.com/fei212304-hue/data-clean-dashboard",
        }),
        repo({
          id: 202,
          name: "CartCompare",
          full_name: "fei212304-hue/CartCompare",
          html_url: "https://github.com/fei212304-hue/CartCompare",
          stargazers_count: 12,
          forks_count: 3,
        }),
      ],
      "2026-12-26T12:00:00.000Z",
    );
    expect(live.isDemo).toBe(true);
    expect(live.source).toBe("github");
    // Curated order first, then live stats inside the hand-written pieces.
    expect(live.looks.map((look) => look.repoName)).toEqual(["CartCompare", "data-clean-dashboard"]);
    expect(live.looks[0].category).toBe("WEB");
    expect(live.looks[0].media.key).toBe("look-01");
    expect(live.looks[0].tagline).toBe("把「到手价」算成一笔明白账");
    expect(live.looks[0].pieces[0].title).toBe("CartCompare 全栈源码");
    expect(live.looks[0].stars).toBe(12);
    expect(live.looks[0].forks).toBe(3);
    expect(live.looks[0].pieces[0].id).toBe("202:source");
    expect(live.looks[1].category).toBe("DATA");
    expect(live.looks[1].pieces).toHaveLength(4);
  });
});
