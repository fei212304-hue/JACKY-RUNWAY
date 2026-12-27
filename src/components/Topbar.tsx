import type { ShowcaseProfile } from "../lib/types";
import { Bag, Sliders } from "./Icons";

export type ViewMode = "runway" | "gallery";

interface TopbarProps {
  view: ViewMode;
  onView: (view: ViewMode) => void;
  profile: ShowcaseProfile;
  bagCount: number;
  onOpenBag: () => void;
  studioOpen: boolean;
  onToggleStudio: () => void;
}

export function Topbar({
  view,
  onView,
  profile,
  bagCount,
  onOpenBag,
  studioOpen,
  onToggleStudio,
}: TopbarProps) {
  return (
    <header className="topbar">
      <nav className="top-nav" aria-label="浏览方式">
        <button
          type="button"
          className={`nav-link ${view === "runway" ? "is-active" : ""}`}
          onClick={() => onView("runway")}
          aria-current={view === "runway" ? "page" : undefined}
        >
          RUNWAY
        </button>
        <button
          type="button"
          className={`nav-link ${view === "gallery" ? "is-active" : ""}`}
          onClick={() => onView("gallery")}
          aria-current={view === "gallery" ? "page" : undefined}
        >
          GALLERY
        </button>
      </nav>

      <button
        type="button"
        className="wordmark"
        onClick={() => onView("runway")}
        aria-label="OPEN RUNWAY · 回到连续走秀"
      >
        <span>OPEN RUNWAY</span>
        <sup>WINTER 2026</sup>
      </button>

      <div className="top-actions">
        <a
          className="gh-chip"
          href={profile.htmlUrl}
          target="_blank"
          rel="noreferrer noopener"
          title={`@${profile.login} 的 GitHub 主页`}
          aria-label={`打开 @${profile.login} 的 GitHub 主页`}
        >
          <img src={profile.avatarUrl} alt="" width={24} height={24} />
          <span>@{profile.login}</span>
        </a>
        <button
          type="button"
          className="studio-toggle"
          aria-controls="maker-studio"
          aria-expanded={studioOpen}
          onClick={onToggleStudio}
          title="Maker Studio · 把 GitHub 仓库变成走秀作品"
        >
          <Sliders size={16} />
          <span className="studio-label">MAKER STUDIO</span>
        </button>
        <button
          type="button"
          className="bag-button"
          onClick={onOpenBag}
          aria-haspopup="dialog"
          aria-label={`打开灵感袋，已有 ${bagCount} 件`}
        >
          <Bag size={17} />
          <span className="bag-label">BAG</span>
          <span className="bag-count" aria-hidden="true">
            {String(bagCount).padStart(2, "0")}
          </span>
        </button>
      </div>
    </header>
  );
}
