import { useEffect, useRef, useState } from "react";
import type { Look } from "../lib/types";
import type { RunwayLayer } from "../lib/runway-engine";

interface RunwayFootageProps {
  look: Look;
  layer: RunwayLayer;
  paused: boolean;
  rate: number;
}

/**
 * One real <video> layer on the stage.
 *
 * Like the tutorial's double-buffer rule, the element is born with a fresh
 * React key per relay cycle, never receives a poster on the runway, and stays
 * invisible until it has decoded a real frame at the correct starting point.
 * Pausing is a real video.pause(); resuming continues that same frame.
 */
export function RunwayFootage({ look, layer, paused, rate }: RunwayFootageProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const initialAgeRef = useRef(layer.ageMs);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const baseRate = look.media.normalPlaybackRate ?? 1;

  // Mount-only preparation: seek to clipStart + the age at which this cycle mounted.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let cancelled = false;
    let fallbackTimer = 0;

    video.muted = true;
    const markReady = () => {
      if (!cancelled) setReady(true);
    };
    const markFailed = () => {
      if (!cancelled) setFailed(true);
    };

    const seekToInitialFrame = () => {
      if (cancelled) return;
      const target = ((look.media.clipStartMs ?? 0) + initialAgeRef.current * baseRate) / 1000;
      const safeTarget = Math.max(0, Math.min(target, Math.max(0, (video.duration || 60) - 0.06)));
      const reveal = () => {
        if (!cancelled) window.clearTimeout(fallbackTimer);
        markReady();
      };
      video.addEventListener("error", markFailed);

      const seekToTarget = () => {
        if (cancelled) return;
        if (safeTarget <= 0.01) {
          reveal();
          return;
        }
        video.addEventListener("seeked", reveal, { once: true });
        try {
          // Chromium/Edge only honours a seek once enough of the clip is buffered.
          // Setting it at loadedmetadata/loadeddata silently resolves to 0 and
          // plays from the start; wait for canplaythrough (HAVE_ENOUGH_DATA).
          video.currentTime = safeTarget;
        } catch {
          markFailed();
          return;
        }
        // Some browsers skip 'seeked' for a tiny/fractional seek; do not hang forever.
        fallbackTimer = window.setTimeout(reveal, 1_200);
      };

      if (video.readyState >= 4) seekToTarget();
      else video.addEventListener("canplaythrough", seekToTarget, { once: true });
    };

    if (video.readyState >= 1) seekToInitialFrame();
    else video.addEventListener("loadedmetadata", seekToInitialFrame, { once: true });

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      video.removeEventListener("error", markFailed);
      video.removeEventListener("loadedmetadata", seekToInitialFrame);
    };
    // Only on mount: later ageMs updates come from the engine and the video plays naturally.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Real pause/resume. Manual pause, an open drawer, or a hand-off freeze all land here.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !ready || failed) return;
    if (paused || document.hidden) {
      video.pause();
      return;
    }
    if (video.ended) return;
    const attempt = video.play();
    if (attempt) attempt.catch(() => {});
  }, [ready, paused, failed]);

  // The same smoothed rate that advances the virtual clock also drives the footage.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !ready || failed) return;
    video.playbackRate = Math.min(4, Math.max(0.25, rate * baseRate));
  }, [ready, rate, failed, baseRate]);

  // Background tabs pause rAF; also pause the clip so it never runs ahead.
  useEffect(() => {
    const onVisibility = () => {
      const video = videoRef.current;
      if (!video || !ready || failed) return;
      if (document.hidden) video.pause();
      else if (!pausedRef.current) {
        const attempt = video.play();
        if (attempt) attempt.catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [ready, failed]);

  if (failed) {
    return <img className="runway-footage is-fallback" src={look.media.galleryUrl} alt="" draggable={false} />;
  }

  return (
    <video
      ref={videoRef}
      className={`runway-footage ${ready ? "is-ready" : ""}`}
      src={look.media.videoUrl ?? ""}
      muted
      playsInline
      preload="auto"
      controls={false}
      disablePictureInPicture
      tabIndex={-1}
      aria-hidden="true"
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}
