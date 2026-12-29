import { useEffect, useRef, useState, type RefObject } from "react";
import type { TurntableLook } from "./looks";
import { TurntableModel } from "./TurntableModel";
import { VIDEO_FALLBACK_MS, type StageLayer } from "./timeline";

export interface VideoProbe {
  /** null while metadata is being probed, true when all four films are usable, false → turntable fallback. */
  ready: boolean | null;
  durations: number[];
}

/**
 * Probe ./videos/look-0X.webm before the show starts. When every look has a
 * playable film the stage runs in video mode; otherwise it keeps the built-in
 * turntable fallback so the page never breaks on missing assets.
 */
export function useLookVideos(looks: TurntableLook[]): VideoProbe {
  const key = looks.map((look) => look.videoUrl).join("|");
  const [probe, setProbe] = useState<VideoProbe>({ ready: null, durations: [] });

  useEffect(() => {
    let cancelled = false;
    const durations: number[] = [];
    const timers: number[] = [];
    let pending = looks.length;
    let failed = false;

    const finish = () => {
      if (cancelled) return;
      setProbe(failed ? { ready: false, durations: [] } : { ready: true, durations: durations.slice() });
    };

    looks.forEach((look, index) => {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.muted = true;
      let settled = false;
      const settle = (ok: boolean, durationMs = VIDEO_FALLBACK_MS) => {
        if (settled) return;
        settled = true;
        if (ok) durations[index] = durationMs;
        else failed = true;
        video.removeAttribute("src");
        pending -= 1;
        if (pending === 0) finish();
      };
      video.addEventListener(
        "loadedmetadata",
        () => {
          const ms = Number.isFinite(video.duration) && video.duration > 0 ? Math.round(video.duration * 1000) : VIDEO_FALLBACK_MS;
          settle(true, ms);
        },
        { once: true },
      );
      video.addEventListener("error", () => settle(false), { once: true });
      timers.push(window.setTimeout(() => settle(false), 5000));
      video.src = look.videoUrl;
    });

    return () => {
      cancelled = true;
      timers.forEach((timer) => window.clearTimeout(timer));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return probe;
}

export interface LayerProps {
  look: TurntableLook;
  layer: StageLayer;
  isCurrent: boolean;
  paused: boolean;
  rate: number;
  onOpen: (lookId: string) => void;
  stagePointer?: React.HTMLAttributes<HTMLElement>;
}

/**
 * Playback is kept in lock-step with the shared runway clock. The effect is
 * intentionally re-evaluated on every frame render, but only writes to the
 * element when play state, rate or a coarse seek actually changed.
 */
function useVideoSync(ref: RefObject<HTMLVideoElement | null>, layer: StageLayer, paused: boolean, rate: number) {
  const lastRate = useRef(1);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (paused) {
      if (!video.paused) video.pause();
      return;
    }
    if (video.paused) void video.play().catch(() => undefined);
    const nextRate = Math.min(2, Math.max(0.25, rate));
    if (Math.abs(lastRate.current - nextRate) > 0.02) {
      lastRate.current = nextRate;
      video.playbackRate = nextRate;
    }
    const target = layer.ageMs / 1000;
    const duration = video.duration;
    if (video.readyState >= 1 && Number.isFinite(duration) && duration > 0 && target < duration - 0.05 && Math.abs(video.currentTime - target) > 0.3) {
      try {
        video.currentTime = target;
      } catch {
        /* seeking before enough data is available — next frame will retry */
      }
    }
  });
}

/** One AI walk film. Two of these overlap during the handoff; each has its own generation key. */
export function VideoLayer({ look, layer, isCurrent, paused, rate, onOpen, stagePointer }: LayerProps) {
  const ref = useRef<HTMLVideoElement>(null);
  useVideoSync(ref, layer, paused, rate);

  return (
    <div className={`jr-vlayer ${isCurrent ? "is-current" : "is-leaving"}`} style={{ opacity: layer.opacity, zIndex: layer.zIndex }}>
      <button
        type="button"
        className="jr-vhit"
        disabled={!isCurrent}
        tabIndex={isCurrent ? 0 : -1}
        aria-hidden={!isCurrent}
        aria-label={isCurrent ? `Freeze ${look.title} and see its four pieces` : undefined}
        onClick={isCurrent ? () => onOpen(look.id) : undefined}
        {...(isCurrent ? stagePointer : {})}
      >
        {/* Still shown underneath the film while it buffers or seeks: the video
            element paints transparent until it has a frame, so the poster fills
            the gap instead of leaving an empty white stage. */}
        {layer.ageMs >= 1000 ? <img className="jr-vposter" src={look.videoPosterUrl} alt="" aria-hidden="true" draggable={false} fetchPriority="high" decoding="sync" /> : null}
        <video ref={ref} className="jr-video" src={look.videoUrl} muted playsInline preload="auto" disablePictureInPicture />
      </button>
    </div>
  );
}

/** Fallback stage: the four-view turntable, sliding like the reference relay. */
export function TurntableLayer({ look, layer, isCurrent, onOpen, stagePointer }: LayerProps) {
  return (
    <div
      className={`jr-layer ${isCurrent ? "is-current" : "is-leaving"}`}
      style={{
        transform: `translate(-50%, -50%) translateX(${layer.x}%)`,
        opacity: layer.opacity,
        zIndex: layer.zIndex,
      }}
    >
      <button
        type="button"
        className="jr-hit"
        disabled={!isCurrent}
        tabIndex={isCurrent ? 0 : -1}
        aria-hidden={!isCurrent}
        aria-label={isCurrent ? `Freeze ${look.title} and see its four pieces` : undefined}
        onClick={isCurrent ? () => onOpen(look.id) : undefined}
        {...(isCurrent ? stagePointer : {})}
      >
        <TurntableModel look={look} elapsedMs={layer.ageMs} />
      </button>
    </div>
  );
}
