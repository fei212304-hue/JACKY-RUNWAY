import type { TurntableLook } from "./looks";
import { getTurntableFrame } from "../lib/turntable";

export function TurntableModel({ look, elapsedMs }: { look: TurntableLook; elapsedMs: number }) {
  const frame = getTurntableFrame(
    elapsedMs,
    look.views.map((view) => view.width),
  );
  const shadowWidth = ((frame.targetWidth * 0.68 + 22) / 720) * 100;
  return (
    <div className="jr-turntable" aria-hidden="true">
      <div className="jr-tt-ambient" />
      <div className="jr-tt-shadow" style={{ width: `${shadowWidth}%`, opacity: 0.4 + frame.transition * 0.08 }} />
      {look.views.map((view, index) => {
        const current = index === frame.currentView;
        const incoming = index === frame.incomingView && frame.incomingOpacity > 0;
        const opacity = current ? frame.currentOpacity : incoming ? frame.incomingOpacity : 0;
        const scaleX = current ? frame.currentScaleX : incoming ? frame.incomingScaleX : 1;
        return (
          <img
            key={view.id}
            className={`jr-tt-view jr-tt-${view.id} ${current ? "is-current" : ""}`}
            src={view.src}
            width={720}
            height={960}
            alt=""
            draggable={false}
            decoding="async"
            style={{ opacity, transform: `translateX(-50%) scaleX(${scaleX})` }}
          />
        );
      })}
    </div>
  );
}
