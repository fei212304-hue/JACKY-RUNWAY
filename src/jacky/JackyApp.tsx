import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  FILTERS,
  FOOTER_NOTE,
  LOOKS,
  countForFilter,
  findProduct,
  formatPrice,
  lookTotal,
  looksForFilter,
  type Filter,
  type Product,
} from "./looks";
import {
  addLine,
  addWholeLook,
  cartCount,
  cartTotal,
  changeQty,
  readCart,
  removeLine,
  writeCart,
  type CartLine,
} from "./cart";
import { SLOW_RATE } from "./relay";
import {
  TURNTABLE_DURATION_MS,
  TURNTABLE_START_AGE_MS,
  VIDEO_FALLBACK_MS,
  VIDEO_START_AGE_MS,
} from "./timeline";
import { useJackyClock } from "./useJackyClock";
import { TurntableLayer, VideoLayer, useLookVideos } from "./RunwayStage";

const pad2 = (n: number) => String(n).padStart(2, "0");
type Drawer = { kind: "edit"; lookId: string } | { kind: "cart" } | null;

const CloseIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
);
const ArrowUpRight = ({ size = 13 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 12.5l9-9M5 3.5h7.5V11" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const PlusIcon = ({ size = 11 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>
);
const ChevronLeft = () => (<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12 4.5l-5.5 5.5L12 15.5" /></svg>);
const ChevronRight = () => (<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 4.5L13.5 10 8 15.5" /></svg>);
const PlayIcon = () => (<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.4l7.4 4.6L3 10.6z" fill="currentColor" stroke="none" /></svg>);
const PauseIcon = () => (<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.6 1.5v9M8.4 1.5v9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>);
const SlidersIcon = () => (
  <svg viewBox="0 0 18 14" fill="none" aria-hidden="true">
    <path d="M1 2.5h7M11 2.5h6M1 7h3M7 7h10M1 11.5h8M12 11.5h5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
    <circle cx="9.5" cy="2.5" r="1.4" fill="currentColor" /><circle cx="5.5" cy="7" r="1.4" fill="currentColor" /><circle cx="10.5" cy="11.5" r="1.4" fill="currentColor" />
  </svg>
);
const ResetIcon = () => (
  <svg viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M2.5 7a4.5 4.5 0 1 0 1.4-3.3M2.5 2.2v2.6h2.6" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const DownloadIcon = () => (
  <svg viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M7 1.6v8M3.6 6.4L7 9.8l3.4-3.4M2 12.2h10" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => (typeof window !== "undefined" ? window.matchMedia(query).matches : false));
  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setMatches(media.matches);
    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

export default function JackyApp() {
  const [view, setView] = useState<"runway" | "lookbook">("runway");
  const [filter, setFilter] = useState<Filter>("ALL");
  const [paused, setPaused] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [slow, setSlow] = useState(false);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const [drawer, setDrawer] = useState<Drawer>(null);
  const [cart, setCart] = useState<CartLine[]>(() => readCart());
  const [sizes, setSizes] = useState<Record<string, string>>({});
  const [studioOpen, setStudioOpen] = useState(false);
  const [brightness, setBrightness] = useState(1.04);
  const [contrast, setContrast] = useState(1.04);
  const [localFilm, setLocalFilm] = useState<{ url: string; name: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const canHover = useMediaQuery("(hover: hover)");
  const probe = useLookVideos(LOOKS);
  const videoMode = probe.ready === true;

  const filtered = useMemo(() => looksForFilter(LOOKS, filter), [filter]);
  const durations = useMemo(
    () =>
      filtered.map((look) => {
        if (!videoMode) return TURNTABLE_DURATION_MS;
        const position = LOOKS.findIndex((entry) => entry.id === look.id);
        return probe.durations[position] ?? VIDEO_FALLBACK_MS;
      }),
    [filtered, videoMode, probe.durations],
  );
  const timeline = useMemo(
    () => ({ startAgeMs: videoMode ? VIDEO_START_AGE_MS : TURNTABLE_START_AGE_MS, slide: !videoMode }),
    [videoMode],
  );
  const sequenceKey = `${filter}:${videoMode ? "video" : "turntable"}:${probe.ready === null ? "probing" : "settled"}`;
  const effectivePaused = paused || drawer !== null || view !== "runway";
  const { frame, jumpTo, rate } = useJackyClock(filtered.length, sequenceKey, effectivePaused, slow && drawer === null, durations, timeline);
  const currentLook = filtered[frame.currentIndex] ?? filtered[0];
  const editLook = drawer?.kind === "edit" ? LOOKS.find((look) => look.id === drawer.lookId) ?? null : null;
  const bagCount = cartCount(cart);

  useEffect(() => writeCart(cart), [cart]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (drawer) { setDrawer(null); event.preventDefault(); }
      else if (studioOpen) setStudioOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawer, studioOpen]);
  useEffect(() => {
    if (!drawer) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.classList.add("jr-locked");
    const timer = window.setTimeout(() => {
      document.querySelector<HTMLElement>(".jr-drawer [data-autofocus]")?.focus({ preventScroll: true });
    }, 30);
    const onTab = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const dialog = document.querySelector<HTMLElement>(".jr-drawer");
      if (!dialog) return;
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'),
      ).filter((node) => node.getClientRects().length > 0);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !dialog.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onTab);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", onTab);
      document.body.classList.remove("jr-locked");
      previous?.focus({ preventScroll: true });
    };
  }, [drawer]);
  useEffect(() => () => { if (localFilm) URL.revokeObjectURL(localFilm.url); }, [localFilm]);
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !localFilm) return;
    video.playbackRate = slow ? SLOW_RATE : 1;
    if (effectivePaused) video.pause();
    else void video.play().catch(() => undefined);
  }, [localFilm, effectivePaused, slow, view]);

  const openEdit = (lookId: string) => {
    setSlow(false); setCursor(null); setDrawer({ kind: "edit", lookId });
  };
  const openCart = () => { setSlow(false); setCursor(null); setStudioOpen(false); setDrawer({ kind: "cart" }); };
  const chooseView = (next: "runway" | "lookbook") => { setView(next); setDrawer(null); setSlow(false); setCursor(null); };
  const chooseFilter = (next: Filter) => {
    if (countForFilter(LOOKS, next) === 0) return;
    setFilter(next); setSlow(false); setCursor(null);
  };
  const step = (delta: number) => {
    if (filtered.length < 2) jumpTo(0);
    else jumpTo((frame.currentIndex + delta + filtered.length) % filtered.length);
  };
  const pickFilm = (file: File | undefined | null) => {
    if (!file || !file.type.startsWith("video/")) { setToast("Please choose a local MP4 or WebM film."); return; }
    if (file.size > 400 * 1024 * 1024) { setToast("That film is over 400 MB — please use a shorter clip."); return; }
    setLocalFilm((previous) => { if (previous) URL.revokeObjectURL(previous.url); return { url: URL.createObjectURL(file), name: file.name }; });
    setView("runway"); setDrawer(null); setSlow(false); setCursor(null);
  };
  const selectedSize = (piece: Product) => sizes[piece.id] ?? piece.sizes[0];
  const alreadyAdded = (lookId: string, piece: Product, size: string) => cart.some((line) => line.lookId === lookId && line.pieceId === piece.id && line.size === size);
  const addPiece = (lookId: string, piece: Product) => {
    const size = selectedSize(piece);
    if (alreadyAdded(lookId, piece, size)) return;
    setCart((previous) => addLine(previous, lookId, piece.id, size));
    setAnnouncement(`${piece.name}, size ${size}, added to your bag. ${bagCount + 1} ${bagCount + 1 === 1 ? "piece" : "pieces"} in total.`);
  };
  const stagePointer = {
    onPointerEnter: (event: React.PointerEvent<HTMLElement>) => {
      if (event.pointerType === "touch") return;
      setSlow(true); setCursor({ x: event.clientX, y: event.clientY });
    },
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
      if (event.pointerType === "touch") return;
      if (!slow) setSlow(true);
      setCursor({ x: event.clientX, y: event.clientY });
    },
    onPointerLeave: () => { setSlow(false); setCursor(null); },
  };
  const sliderFill = (value: number) => `${Math.min(100, Math.max(0, ((value - 0.9) / 0.3) * 100)).toFixed(1)}%`;

  return (
    <div className="jr-app">
      <header className="jr-header">
        <nav className="jr-nav" aria-label="Primary views">
          <button type="button" className={`jr-nav-link ${view === "runway" ? "is-active" : ""}`} onClick={() => chooseView("runway")}>RUNWAY</button>
          <button type="button" className={`jr-nav-link ${view === "lookbook" ? "is-active" : ""}`} onClick={() => chooseView("lookbook")}>LOOKBOOK</button>
        </nav>
        <button type="button" className="jr-brand" onClick={() => chooseView("runway")} aria-label="JACKY RUNWAY — home">
          <span className="jr-brand-name">JACKY RUNWAY</span>
          <span className="jr-brand-season">SS 2026</span>
        </button>
        <div className="jr-header-actions">
          <button type="button" className="jr-cart-button" onClick={openCart} aria-label={`Open cart, ${bagCount} ${bagCount === 1 ? "item" : "items"}`}>
            CART<span className="jr-cart-badge" aria-hidden="true">{bagCount}</span>
          </button>
          <button type="button" className={`jr-studio-toggle ${studioOpen ? "is-active" : ""}`} aria-label="White-balance calibration — Video Studio" aria-expanded={studioOpen} onClick={() => setStudioOpen((v) => !v)}>
            <SlidersIcon />
          </button>
        </div>
      </header>

      {studioOpen && (
        <aside className="jr-studio" aria-label="Video Studio — white balance calibration">
          <p className="jr-studio-title">VIDEO STUDIO</p>
          <label className="jr-range">
            <span>Brightness</span>
            <output>{brightness.toFixed(2)}</output>
            <input type="range" min="0.90" max="1.20" step="0.01" value={brightness} style={{ "--jr-fill": sliderFill(brightness) } as CSSProperties} onChange={(e) => setBrightness(Number(e.target.value))} />
          </label>
          <label className="jr-range">
            <span>Contrast</span>
            <output>{contrast.toFixed(2)}</output>
            <input type="range" min="0.90" max="1.20" step="0.01" value={contrast} style={{ "--jr-fill": sliderFill(contrast) } as CSSProperties} onChange={(e) => setContrast(Number(e.target.value))} />
          </label>
          <button type="button" className="jr-studio-reset" onClick={() => { setBrightness(1.04); setContrast(1.04); }}><ResetIcon />Reset calibration</button>
          <label className="jr-studio-cta">
            <DownloadIcon />PREVIEW LOCAL VIDEO
            <input type="file" accept="video/mp4,video/webm,video/*" onChange={(e) => { pickFilm(e.target.files?.[0]); e.currentTarget.value = ""; }} />
          </label>
          {localFilm && (
            <button type="button" className="jr-film-remove" onClick={() => { URL.revokeObjectURL(localFilm.url); setLocalFilm(null); }}>Remove local film · {localFilm.name}</button>
          )}
          <p className="jr-studio-note">Or drop a film onto the runway. Applies to the current look. Stays on your device.</p>
        </aside>
      )}

      {view === "runway" && currentLook ? (
        <main
          className="jr-runway"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); pickFilm(e.dataTransfer.files[0]); }}
        >
          <div className="jr-intro">
            <p className="jr-eyebrow">SEASON 2026</p>
            <h1 className="jr-display"><span>Motion to</span><span>Wardrobe.</span></h1>
            <p className="jr-hint">{canHover ? "Hover to slow down, click the look to freeze and shop its pieces." : "Tap the look to freeze and shop its pieces."}</p>
          </div>

          <div className="jr-stage" style={{ filter: `brightness(${brightness}) contrast(${contrast})` } as CSSProperties}>
            {localFilm ? (
              <button
                type="button"
                className="jr-hit jr-local-hit"
                aria-label={`Local film ${localFilm.name} — click to freeze and shop this look`}
                onClick={() => openEdit(currentLook.id)}
                {...stagePointer}
              >
                <video ref={videoRef} className="jr-local-film" src={localFilm.url} muted loop playsInline preload="auto" />
              </button>
            ) : probe.ready === null ? (
              // Probing the four films: show the first look's still so the stage is never empty.
              <div className="jr-vstage-still" aria-hidden="true">
                <img className="jr-vposter" src={currentLook.videoPosterUrl} alt="" draggable={false} fetchPriority="high" decoding="sync" />
              </div>
            ) : frame.layers.map((layer) => {
              const look = filtered[layer.index];
              if (!look) return null;
              const isCurrent = layer.zIndex === 2;
              const shared = { look, layer, isCurrent, paused: effectivePaused, rate, onOpen: openEdit, stagePointer: isCurrent ? stagePointer : undefined };
              return videoMode ? <VideoLayer key={layer.cycle} {...shared} /> : <TurntableLayer key={layer.cycle} {...shared} />;
            })}
            <p className="jr-stage-caption" aria-hidden="true"><b />THE CONTINUOUS RUNWAY<i />SS / 26</p>
          </div>

          <div className="jr-current">
            <div className="jr-current-index">{pad2(currentLook.index)}</div>
            <h2 className="jr-look-title">{currentLook.title}</h2>
            <p className="jr-meta"><span>{currentLook.category.toLowerCase()}</span><i>·</i><span>{currentLook.pieces.length} pieces</span><i>·</i><strong>{formatPrice(lookTotal(currentLook))}</strong></p>
            <button type="button" className="jr-pill jr-see" onClick={() => openEdit(currentLook.id)}>SEE THE PIECES<PlusIcon /></button>
          </div>
        </main>
      ) : view === "lookbook" ? (
        <Lookbook onOpen={openEdit} />
      ) : null}

      {view === "runway" && (
        <footer className="jr-bottom">
          <div className="jr-pagination">
            <div className="jr-count"><span>{pad2(frame.currentIndex + 1)}</span><i>/</i><span>{pad2(filtered.length)}</span></div>
            <div className="jr-progress" role="progressbar" aria-label="Runway progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(frame.overallProgress * 100)}>
              <span style={{ width: `${Math.max(2, frame.overallProgress * 100)}%` }} />
            </div>
          </div>
          <div className="jr-filters" role="group" aria-label="Filter looks by category">
            {FILTERS.map((item) => {
              const available = countForFilter(LOOKS, item) > 0;
              return (
                <button key={item} type="button" className={`jr-filter-pill ${filter === item ? "is-active" : ""}`} disabled={!available} aria-pressed={filter === item} onClick={() => chooseFilter(item)}>
                  {item}
                </button>
              );
            })}
          </div>
          <div className="jr-transport">
            <button type="button" className="jr-step" aria-label="Previous look" onClick={() => step(-1)}><ChevronLeft /></button>
            <button type="button" className="jr-play" aria-label={paused ? "Play the runway" : "Pause the runway"} aria-pressed={paused} onClick={() => setPaused((v) => !v)}>{paused ? <PlayIcon /> : <PauseIcon />}</button>
            <button type="button" className="jr-step" aria-label="Next look" onClick={() => step(1)}><ChevronRight /></button>
          </div>
        </footer>
      )}

      {cursor && slow && drawer === null && view === "runway" && (
        <div className="jr-freeze-cursor" style={{ left: cursor.x + 18, top: cursor.y + 22 }}><span />FREEZE &amp; SHOP</div>
      )}

      {editLook && (
        <div className="jr-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setDrawer(null); }}>
          <aside className="jr-drawer jr-edit" role="dialog" aria-modal="true" aria-labelledby="jr-edit-title">
            <header className="jr-drawer-head">
              <div className="jr-drawer-top">
                <span className="jr-drawer-eyebrow">THE EDIT</span>
                <button type="button" className="jr-close" data-autofocus onClick={() => setDrawer(null)} aria-label="Close THE EDIT"><CloseIcon /></button>
              </div>
              <p className="jr-drawer-lookno">LOOK {pad2(editLook.index)} · {editLook.category}</p>
              <h2 id="jr-edit-title" className="jr-drawer-title">{editLook.title}</h2>
              <p className="jr-drawer-note">{editLook.note}</p>
            </header>
            <div className="jr-drawer-scroll">
              <div className="jr-pieces">
                {editLook.pieces.map((piece) => {
                  const selected = selectedSize(piece);
                  const added = alreadyAdded(editLook.id, piece, selected);
                  return (
                    <article className="jr-piece" key={piece.id}>
                      <div className="jr-piece-thumb"><img src={piece.thumbnail} width={80} height={100} loading="lazy" decoding="async" alt={piece.name} /></div>
                      <div className="jr-piece-info">
                        <p className="jr-piece-kicker">{piece.kind}</p>
                        <h3 className="jr-piece-name">{piece.name}</h3>
                        <p className="jr-piece-desc">{piece.description}</p>
                        <label className="jr-size-field">
                          <span className="jr-size-label">SIZE</span>
                          <select
                            className="jr-size-select"
                            aria-label={`${piece.name} size`}
                            value={selected}
                            onChange={(e) => setSizes((prev) => ({ ...prev, [piece.id]: e.target.value }))}
                          >
                            {piece.sizes.map((size) => <option key={size} value={size}>{size}</option>)}
                          </select>
                        </label>
                        <p className="jr-price">{formatPrice(piece.price)}</p>
                      </div>
                      <button
                        type="button"
                        className={`jr-add ${added ? "is-added" : ""}`}
                        disabled={added}
                        aria-label={added ? `${piece.name} added to bag` : `Add ${piece.name}, size ${selected} to bag`}
                        onClick={() => addPiece(editLook.id, piece)}
                      >
                        {added ? "ADDED" : "+ ADD"}
                      </button>
                    </article>
                  );
                })}
              </div>
            </div>
            <footer className="jr-drawer-foot">
              <button
                type="button"
                className="jr-add-whole"
                onClick={() => {
                  const next = addWholeLook(cart, editLook, sizes);
                  setCart(next);
                  setAnnouncement(`The whole look added. ${cartCount(next)} ${cartCount(next) === 1 ? "piece" : "pieces"} in your bag.`);
                }}
              >
                {editLook.pieces.every((piece) => alreadyAdded(editLook.id, piece, selectedSize(piece))) ? "✓ ADDED TO CART" : "ADD THE WHOLE LOOK"} · {formatPrice(lookTotal(editLook))}
              </button>
              <p className="jr-foot-note">{FOOTER_NOTE}<br />A collection to make your own.</p>
            </footer>
          </aside>
        </div>
      )}

      {drawer?.kind === "cart" && (
        <div className="jr-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setDrawer(null); }}>
          <aside className="jr-drawer jr-cart-drawer" role="dialog" aria-modal="true" aria-labelledby="jr-cart-title">
            <header className="jr-drawer-head">
              <div className="jr-drawer-top">
                <span className="jr-drawer-eyebrow" id="jr-cart-title">THE BAG</span>
                <button type="button" className="jr-close" data-autofocus onClick={() => setDrawer(null)} aria-label="Close shopping bag"><CloseIcon /></button>
              </div>
              <p className="jr-drawer-lookno">{pad2(bagCount)} {bagCount === 1 ? "PIECE" : "PIECES"} SELECTED</p>
              <h2 className="jr-drawer-title">Your selection.</h2>
            </header>
            <div className="jr-drawer-scroll">
              {cart.length === 0 ? (
                <div className="jr-empty"><p className="jr-empty-mark">0</p><h3>Your bag is quiet.</h3><p>Walk the runway, freeze a look, and add the pieces you want to remember.</p><button type="button" className="jr-pill" onClick={() => setDrawer(null)}>RETURN TO THE RUNWAY</button></div>
              ) : cart.map((line) => {
                const found = findProduct(line.lookId, line.pieceId);
                if (!found) return null;
                return (
                  <article className="jr-cart-line" key={line.key}>
                    <div className="jr-piece-thumb"><img src={found.piece.thumbnail} width={80} height={100} loading="lazy" decoding="async" alt={found.piece.name} /></div>
                    <div className="jr-cart-info">
                      <p className="jr-piece-kicker">{found.look.title} <span>·</span> {line.size}</p>
                      <h3 className="jr-piece-name">{found.piece.name}</h3>
                      <p className="jr-cart-unit">{formatPrice(found.piece.price)}</p>
                      <div className="jr-qty"><button type="button" aria-label={`Decrease ${found.piece.name} quantity`} onClick={() => setCart((prev) => changeQty(prev, line.key, -1))}>−</button><span>{line.qty}</span><button type="button" aria-label={`Increase ${found.piece.name} quantity`} onClick={() => setCart((prev) => changeQty(prev, line.key, 1))}>+</button></div>
                    </div>
                    <button type="button" className="jr-remove" aria-label={`Remove ${found.piece.name}`} onClick={() => setCart((prev) => removeLine(prev, line.key))}>Remove</button>
                  </article>
                );
              })}
            </div>
            {cart.length > 0 && (
              <footer className="jr-drawer-foot">
                <button type="button" className="jr-add-whole" onClick={() => setToast("This is a runway demonstration — no payment is collected.")}>PROCEED TO CHECKOUT · {formatPrice(cartTotal(cart))}</button>
                <p className="jr-foot-note">Demo storefront · prices in CNY<br />No payment or stock is processed.</p>
              </footer>
            )}
          </aside>
        </div>
      )}

      {toast && <div className="jr-toast" role="status">{toast}</div>}
      <div className="jr-sr" role="status" aria-live="polite">{announcement}</div>
    </div>
  );
}

function Lookbook({ onOpen }: { onOpen: (id: string) => void }) {
  return (
    <main className="jr-lookbook">
      <header className="jr-lookbook-head">
        <p className="jr-eyebrow">THE LOOKBOOK <i>·</i> SS 2026</p>
        <h1>Four studies in <em>contemporary ceremony.</em></h1>
        <p className="jr-lookbook-lead">Gold leaf, emerald silk, lacquered scarlet and midnight jacquard. Each look is a complete wardrobe — the garment first, then the objects that finish it.</p>
      </header>
      <section className="jr-lookbook-grid" aria-label="The four looks">
        {LOOKS.map((look) => (
          <button type="button" className="jr-lookbook-card" key={look.id} onClick={() => onOpen(look.id)} aria-label={`Open ${look.title} — four pieces`}>
            <figure><img src={look.posterUrl} width={1204} height={904} loading="lazy" decoding="async" alt={`${look.title}: front, back and side couture references`} /></figure>
            <div className="jr-lookbook-meta">
              <span className="jr-lookbook-num">{pad2(look.index)}</span>
              <div><h2>{look.title}</h2><p>{look.category.toLowerCase()} <i>·</i> {look.pieces.length} pieces <i>·</i> {formatPrice(lookTotal(look))}</p></div>
              <span className="jr-lookbook-arrow"><ArrowUpRight size={15} /></span>
            </div>
          </button>
        ))}
      </section>
    </main>
  );
}
