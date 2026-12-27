import { getTurntableFrame } from "../lib/turntable";
import type { Look } from "../lib/types";

interface TurntableLookProps {
  look: Look;
  /** Virtual clock in ms. Hover-slow and pause are handled by the runway clock. */
  elapsedMs: number;
}

/**
 * One clean model turning on the spot: FRONT → SIDE → BACK → other SIDE → loop.
 *
 * All four layers share one transparent 720×960 coordinate system, the same
 * baseline and the same centre axis. The outgoing/current views are scaled
 * horizontally toward one projected silhouette width while the turn is in
 * progress, so the body narrows/widens like a paper doll turning instead of
 * sliding a whole unrelated video across the stage. Only one model is visible
 * (plus at most a single mid-turn dissolve frame).
 */
export function TurntableLook({ look, elapsedMs }: TurntableLookProps) {
  const turntable = look.media.turntable;
  if (!turntable) return null;
  const frame = getTurntableFrame(
    elapsedMs,
    turntable.views.map((view) => view.width),
  );
  const shadowWidthPct = ((frame.targetWidth * 0.68 + 22) / 720) * 100;

  return (
    <div className="turntable" aria-hidden="true">
      <div className="turntable-ambient" />
      <div
        className="turntable-shadow"
        style={{ width: `${shadowWidthPct}%`, opacity: 0.42 + frame.transition * 0.08 }}
      />
      {turntable.views.map((view, index) => {
        const isCurrent = index === frame.currentView;
        const isIncoming = index === frame.incomingView && frame.incomingOpacity > 0;
        const opacity = isCurrent
          ? frame.currentOpacity
          : isIncoming
            ? frame.incomingOpacity
            : 0;
        const scaleX = isCurrent
          ? frame.currentScaleX
          : isIncoming
            ? frame.incomingScaleX
            : 1;
        return (
          <img
            key={view.id}
            className={`turntable-view view-${view.id} ${isCurrent ? "is-current" : ""}`}
            src={view.src}
            alt=""
            width={720}
            height={960}
            draggable={false}
            decoding="async"
            style={{
              opacity,
              transform: `translateX(-50%) scaleX(${scaleX})`,
            }}
          />
        );
      })}
    </div>
  );
}
