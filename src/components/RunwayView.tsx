import { useEffect, useMemo, useRef, useState } from "react";
import { useRunwayClock } from "../hooks/useRunwayClock";
import { categoryCounts, RUNWAY_DURATION_MS } from "../lib/looks";
import {
  CATEGORY_META,
  CATEGORY_ORDER,
  type Category,
  type Look,
} from "../lib/types";
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from "./Icons";
import { RunwayFootage } from "./RunwayFootage";
import { TurntableLook } from "./TurntableLook";
import { getTurntableFrame } from "../lib/turntable";

type CategoryFilter = Category | "ALL";

interface RunwayViewProps {
  looks: Look[];
  activeCategory: CategoryFilter;
  onCategory: (category: CategoryFilter) => void;
  paused: boolean;
  onTogglePaused: () => void;
  onOpenLook: (lookId: string) => void;
  autoPausedBySystem: boolean;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function Editorial({
  look,
  total,
  position,
  onOpen,
}: {
  look: Look;
  total: number;
  /** Position inside the filtered runway queue (not the repo's global Look number). */
  position: number;
  onOpen: () => void;
}) {
  return (
    <aside className="editorial">
      <div className="editorial-top">
        <p className="eyebrow">
          <span>SEASON 2026</span>
          <span className="eyebrow-rule" />
          <span>OPEN SOURCE</span>
        </p>
        <h1 className="editorial-display">
          <span>Commits</span>
          <em>to couture.</em>
        </h1>
        <p className="editorial-deck">把课堂里的 GitHub 作品，送上高定秀场。</p>
        <p className="editorial-hint">
          <span className="hint-en">
            Hover to slow down. Click a look to freeze the runway and explore its pieces.
          </span>
          <span className="hint-zh">悬停减速 · 点击定格 · 收下灵感</span>
        </p>
      </div>

      <div className="editorial-look">
        <div className="look-meta-top">
          <span className="look-number">
            LOOK {pad2(position + 1)} <span className="look-of">/ {pad2(total)}</span>
          </span>
          <span className="meta-rule" />
          <span className="look-category" title={CATEGORY_META[look.category].zh}>
            {look.category}
          </span>
        </div>
        <h2 className={`look-title ${look.title.length > 17 ? "is-long" : ""}`}>{look.title}</h2>
        <p className="look-tagline">{look.tagline}</p>
        <div className="look-stats">
          <span>{look.language}</span>
          <span className="dot">·</span>
          <span>{look.pieces.length} PIECES</span>
          <span className="dot">·</span>
          <span>可收藏</span>
        </div>
        <button type="button" className="see-pieces" onClick={onOpen}>
          <span>SEE THE PIECES</span>
          <ArrowUpRight size={15} />
        </button>
      </div>
    </aside>
  );
}

function RunwayStage({
  looks,
  frame,
  paused,
  rate,
  onSlowChange,
  onOpenLook,
}: {
  looks: Look[];
  frame: ReturnType<typeof useRunwayClock>["frame"];
  paused: boolean;
  rate: number;
  onSlowChange: (slow: boolean) => void;
  onOpenLook: (lookId: string) => void;
}) {
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const solo = looks.length === 1;
  const layers = solo ? frame.layers.filter((layer) => layer.zIndex === 2) : frame.layers;
  const soloLook = solo ? looks[0] : null;
  const soloTurn =
    soloLook?.media.turntable
      ? getTurntableFrame(
          frame.elapsedMs,
          soloLook.media.turntable.views.map((view) => view.width),
        )
      : null;

  return (
    <section className="runway-stage" aria-label="连续走秀舞台">
      <div className="stage-layers">
        {layers.map((layer) => {
          const look = looks[layer.index];
          if (!look) return null;
          const isCurrent = layer.zIndex === 2;
          const hasTurntable = Boolean(look.media.turntable);
          return (
            <div
              // In solo-turntable mode keep one persistent React node across
              // the relay cycle so the image layers never remount mid-turn.
              key={solo ? "solo-turntable" : layer.cycle}
              className={`look-layer ${isCurrent ? "is-current" : "is-leaving"} ${solo ? "is-solo" : ""} ${hasTurntable ? "is-turntable" : ""}`}
              style={
                solo
                  ? { transform: "translate(-50%, -50%)", opacity: 1, zIndex: 2 }
                  : {
                      transform: `translate(-50%, -50%) translate(${layer.x}%, ${layer.y}%) scale(${layer.scale})`,
                      opacity: layer.opacity,
                      zIndex: layer.zIndex,
                    }
              }
              aria-hidden={!isCurrent}
            >
              {/* Keep the same element type while a look turns from current to
                  leaving: changing <button> to <div> would remount (and reset)
                  the outgoing video, which is exactly the flash we must avoid. */}
              <button
                type="button"
                className={`look-hit ${isCurrent ? "" : "is-static"}`}
                disabled={!isCurrent}
                tabIndex={isCurrent ? 0 : -1}
                aria-hidden={!isCurrent}
                aria-label={
                  isCurrent ? `定格走秀并查看 ${look.title} 的四件学习单品` : undefined
                }
                onClick={
                  isCurrent
                    ? () => {
                        onSlowChange(false);
                        setCursor(null);
                        onOpenLook(look.id);
                      }
                    : undefined
                }
                onPointerEnter={
                  isCurrent
                    ? (event) => {
                        if (event.pointerType === "touch") return;
                        onSlowChange(true);
                        setCursor({ x: event.clientX, y: event.clientY });
                      }
                    : undefined
                }
                onPointerMove={
                  isCurrent
                    ? (event) => {
                        if (event.pointerType === "touch") return;
                        if (!cursor) onSlowChange(true);
                        setCursor({ x: event.clientX, y: event.clientY });
                      }
                    : undefined
                }
                onPointerLeave={
                  isCurrent
                    ? () => {
                        onSlowChange(false);
                        setCursor(null);
                      }
                    : undefined
                }
              >
                {look.media.turntable ? (
                  <TurntableLook look={look} elapsedMs={solo ? frame.elapsedMs : layer.ageMs} />
                ) : (
                  <RunwayFootage look={look} layer={layer} paused={paused} rate={rate} />
                )}
              </button>
            </div>
          );
        })}
      </div>

      {cursor && (
        <div
          className="freeze-cursor"
          style={{ left: cursor.x + 18, top: cursor.y + 22 }}
          aria-hidden="true"
        >
          <span className="freeze-dot" />
          FREEZE &amp; EXPLORE
        </div>
      )}

      <p className="stage-caption" aria-hidden="true">
        <span>{solo && soloLook?.media.turntable ? "FIG. 01 · 360° TURNTABLE" : `FIG. ${pad2(frame.currentIndex + 1)}`}</span>
        <span>
          {soloLook?.media.turntable && soloTurn
            ? soloLook.media.turntable.views[soloTurn.dominantView].label
            : "RUNWAY FILM · PEXELS PLACEHOLDER FOOTAGE"}
        </span>
      </p>

    </section>
  );
}

interface BottomBarProps {
  counts: Record<CategoryFilter, number>;
  active: CategoryFilter;
  onCategory: (category: CategoryFilter) => void;
  currentIndex: number;
  total: number;
  progress: number;
  paused: boolean;
  onTogglePaused: () => void;
  onPrev: () => void;
  onNext: () => void;
}

function BottomBar({
  counts,
  active,
  onCategory,
  currentIndex,
  total,
  progress,
  paused,
  onTogglePaused,
  onPrev,
  onNext,
}: BottomBarProps) {
  return (
    <footer className="bottom-bar">
      <div className="pagination">
        <span className="pagination-count">
          {pad2(currentIndex + 1)} <i>/</i> {pad2(total)}
        </span>
        <div
          className="progress-track"
          role="progressbar"
          aria-label="本季走秀进度"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
        >
          <span style={{ width: `${Math.max(1, progress * 100)}%` }} />
        </div>
      </div>

      <div className="filters" role="group" aria-label="按作品方向筛选">
        {(["ALL", ...CATEGORY_ORDER] as CategoryFilter[]).map((category) => {
          const count = counts[category] ?? 0;
          const disabled = count === 0;
          const title = category === "ALL" ? "全部作品" : CATEGORY_META[category].zh;
          return (
            <button
              key={category}
              type="button"
              className={`filter-pill ${active === category ? "is-active" : ""}`}
              aria-pressed={active === category}
              disabled={disabled}
              title={disabled ? `${title} · 暂无作品` : title}
              onClick={() => onCategory(category)}
            >
              {category}
              <span className="filter-count" aria-hidden="true">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="transport" role="group" aria-label="走秀播控">
        <button type="button" className="transport-btn" onClick={onPrev} aria-label="上一个作品（左方向键）" title="上一个作品 ←">
          <ArrowLeft size={18} />
        </button>
        <button
          type="button"
          className="transport-btn transport-main"
          onClick={onTogglePaused}
          aria-label={paused ? "继续走秀（空格）" : "暂停走秀（空格）"}
          title={paused ? "继续走秀 Space" : "暂停走秀 Space"}
        >
          {paused ? <Play size={15} /> : <Pause size={15} />}
        </button>
        <button type="button" className="transport-btn" onClick={onNext} aria-label="下一个作品（右方向键）" title="下一个作品 →">
          <ArrowRight size={18} />
        </button>
      </div>
    </footer>
  );
}

export function RunwayView({
  looks,
  activeCategory,
  onCategory,
  paused,
  onTogglePaused,
  onOpenLook,
  autoPausedBySystem,
}: RunwayViewProps) {
  const filtered = useMemo(
    () => (activeCategory === "ALL" ? looks : looks.filter((look) => look.category === activeCategory)),
    [looks, activeCategory],
  );
  const counts = useMemo(() => categoryCounts(looks), [looks]);
  const sequenceKey = filtered.map((look) => look.id).join("|");
  const [slow, setSlow] = useState(false);
  const { frame, jumpTo, rate } = useRunwayClock({
    count: filtered.length,
    sequenceKey,
    paused,
    slow,
    durationMs: RUNWAY_DURATION_MS,
  });
  const currentLook = filtered[frame.currentIndex] ?? filtered[0];
  const indexRef = useRef(frame.currentIndex);
  indexRef.current = frame.currentIndex;

  useEffect(() => {
    setSlow(false);
  }, [sequenceKey]);

  // Warm the HTTP cache with the next clip. A hidden <video> for the same URL
  // conflicts with the incoming real <video> in Chromium (the new element can
  // stay in networkState=LOADING), so warm bytes through fetch() instead.
  useEffect(() => {
    const current = filtered[frame.currentIndex];
    const next = filtered[(frame.currentIndex + 1) % filtered.length];
    if (!next || !next.media.videoUrl || next.media.turntable || next.media.videoUrl === current?.media.videoUrl) return;
    const controller = new AbortController();
    fetch(next.media.videoUrl, { signal: controller.signal, cache: "force-cache" })
      .then((response) => (response.ok ? response.arrayBuffer() : null))
      .catch(() => {
        // Prefetch is an optimisation only: the real <video> loads on its own.
      });
    return () => controller.abort();
  }, [filtered, frame.currentIndex]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          "input, textarea, select, button, a, [contenteditable='true'], [role='dialog']",
        )
      ) {
        return;
      }
      if (document.querySelector("[aria-modal='true']")) return;
      if (event.code === "Space") {
        event.preventDefault();
        onTogglePaused();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        jumpTo((indexRef.current - 1 + filtered.length) % filtered.length);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        jumpTo((indexRef.current + 1) % filtered.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [filtered.length, jumpTo, onTogglePaused]);

  if (!currentLook) return null;
  const progress =
    filtered.length === 1 && currentLook.media.turntable
      ? getTurntableFrame(
          frame.elapsedMs,
          currentLook.media.turntable.views.map((view) => view.width),
        ).progress
      : (frame.currentIndex + frame.currentProgress) / filtered.length;

  return (
    <div className="runway-view">
      <Editorial
        look={currentLook}
        total={filtered.length}
        position={frame.currentIndex}
        onOpen={() => onOpenLook(currentLook.id)}
      />
      <RunwayStage
        looks={filtered}
        frame={frame}
        paused={paused}
        rate={rate}
        onSlowChange={setSlow}
        onOpenLook={onOpenLook}
      />
      <BottomBar
        counts={counts}
        active={activeCategory}
        onCategory={onCategory}
        currentIndex={frame.currentIndex}
        total={filtered.length}
        progress={progress}
        paused={paused}
        onTogglePaused={onTogglePaused}
        onPrev={() => jumpTo((frame.currentIndex - 1 + filtered.length) % filtered.length)}
        onNext={() => jumpTo((frame.currentIndex + 1) % filtered.length)}
      />
      {paused && autoPausedBySystem && (
        <p className="calm-note" role="status">
          已按系统「减少动态效果」偏好暂停 · 按空格或
          <button type="button" onClick={onTogglePaused}>
            开始播放
          </button>
        </p>
      )}
    </div>
  );
}
