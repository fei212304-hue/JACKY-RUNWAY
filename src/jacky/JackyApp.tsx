import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  CATEGORY_LABEL,
  FILTERS,
  LOOKS,
  countForFilter,
  findProduct,
  formatPrice,
  lookTotal,
  looksForFilter,
  type Filter,
  type Product,
  type TurntableLook,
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
import { SLOW_RATE, START_AGE_MS } from "./relay";
import { useJackyClock } from "./useJackyClock";
import { TurntableModel } from "./TurntableModel";

const pad2 = (n: number) => String(n).padStart(2, "0");
const titleCase = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();
type Drawer = { kind: "edit"; lookId: string } | { kind: "cart" } | null;

const CloseIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
);
const ArrowUpRight = ({ size = 13 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 12.5l9-9M5 3.5h7.5V11" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const ChevronLeft = () => (<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12 4l-6 6 6 6" /></svg>);
const ChevronRight = () => (<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 4l6 6-6 6" /></svg>);
const PlayIcon = () => (<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4.5l8 5.5-8 5.5z" fill="currentColor" stroke="none" /></svg>);
const PauseIcon = () => (<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4.5v11M13 4.5v11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>);
const SlidersIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M10 14v6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
);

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
  const videoRef = useRef<HTMLVideoElement>(null);

  const filtered = useMemo(() => looksForFilter(LOOKS, filter), [filter]);
  const effectivePaused = paused || drawer !== null || view !== "runway";
  const { frame, jumpTo } = useJackyClock(filtered.length, filter, effectivePaused, slow && drawer === null);
  const currentLook = filtered[frame.currentIndex] ?? filtered[0];
  const editLook = drawer?.kind === "edit" ? LOOKS.find((look) => look.id === drawer.lookId) ?? null : null;
  const isSolo = filtered.length === 1 && !localFilm;
  const visibleLayers = isSolo ? frame.layers.filter((layer) => layer.zIndex === 2) : frame.layers;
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
    return () => {
      window.clearTimeout(timer);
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
    setLocalFilm((previous) => { if (previous) URL.revokeObjectURL(previous.url); return { url: URL.createObjectURL(file), name: file.name }; });
    setView("runway"); setDrawer(null); setSlow(false); setCursor(null);
  };
  const selectedSize = (piece: Product) => sizes[piece.id] ?? piece.sizes[0];
  const alreadyAdded = (lookId: string, piece: Product, size: string) => cart.some((line) => line.lookId === lookId && line.pieceId === piece.id && line.size === size);
  const addPiece = (lookId: string, piece: Product) => {
    const size = selectedSize(piece);
    if (alreadyAdded(lookId, piece, size)) return;
    setCart((previous) => addLine(previous, lookId, piece.id, size));
  };
  const stagePointer = {
    onPointerEnter: (event: React.PointerEvent) => {
      if (event.pointerType === "touch") return;
      setSlow(true); setCursor({ x: event.clientX, y: event.clientY });
    },
    onPointerMove: (event: React.PointerEvent) => {
      if (event.pointerType === "touch") return;
      if (!slow) setSlow(true);
      setCursor({ x: event.clientX, y: event.clientY });
    },
    onPointerLeave: () => { setSlow(false); setCursor(null); },
  };

  return (
    <div className="jr-app">
      <header className="jr-header">
        <nav className="jr-nav" aria-label="Primary views">
          <button type="button" className={`jr-nav-link ${view === "runway" ? "is-active" : ""}`} onClick={() => chooseView("runway")}>RUNWAY</button>
          <button type="button" className={`jr-nav-link ${view === "lookbook" ? "is-active" : ""}`} onClick={() => chooseView("lookbook")}>LOOKBOOK</button>
        </nav>
        <button type="button" className="jr-brand" onClick={() => chooseView("runway")} aria-label="JACKY RUNWAY — home">
          <span className="jr-brand-name">JACKY RUNWAY</span><span className="jr-brand-dot">.</span><span className="jr-brand-season">SS 2026</span>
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
          <div className="jr-studio-title"><span>VIDEO STUDIO</span><small>WHITE-BALANCE CALIBRATION</small></div>
          <p className="jr-studio-copy">Tune the film that meets the white page. The runway is calibrated for #FFFFFF.</p>
          <label className="jr-range-label"><span>BRIGHTNESS</span><output>{brightness.toFixed(2)}</output><input type="range" min="0.90" max="1.20" step="0.01" value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} /></label>
          <label className="jr-range-label"><span>CONTRAST</span><output>{contrast.toFixed(2)}</output><input type="range" min="0.90" max="1.20" step="0.01" value={contrast} onChange={(e) => setContrast(Number(e.target.value))} /></label>
          <div className="jr-studio-row"><span>BLEND · MULTIPLY</span><button type="button" onClick={() => { setBrightness(1.04); setContrast(1.04); }}>RESET 1.04</button></div>
          <label className="jr-film-drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pickFilm(e.dataTransfer.files[0]); }}>
            <span>{localFilm ? "REPLACE LOCAL FILM" : "DROP A LOCAL FILM TO PREVIEW"}</span>
            <small>MP4 or WebM · stays on this device</small>
            <input type="file" accept="video/mp4,video/webm,video/*" onChange={(e) => { pickFilm(e.target.files?.[0]); e.currentTarget.value = ""; }} />
          </label>
          {localFilm && <button type="button" className="jr-film-remove" onClick={() => { URL.revokeObjectURL(localFilm.url); setLocalFilm(null); }}>REMOVE LOCAL PREVIEW · {localFilm.name}</button>}
        </aside>
      )}

      {view === "runway" && currentLook ? (
        <main className="jr-runway">
          <div className="jr-intro">
            <p className="jr-eyebrow">SEASON 2026</p>
            <h1 className="jr-display"><span>Motion to</span><em>Wardrobe.</em></h1>
            <p className="jr-hint">Hover to slow down, click the look<br />to freeze and shop its pieces.</p>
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
            ) : visibleLayers.map((layer) => {
              const look = filtered[layer.index];
              if (!look) return null;
              const isCurrent = layer.zIndex === 2;
              return (
                <div
                  key={isSolo ? "solo-turn" : layer.cycle}
                  className={`jr-layer ${isCurrent ? "is-current" : "is-leaving"}`}
                  style={isSolo ? { transform: "translate(-50%, -50%)", opacity: 1, zIndex: 2 } : { transform: `translate(-50%, -50%) translateX(${layer.x}%)`, opacity: layer.opacity, zIndex: layer.zIndex }}
                >
                  <button
                    type="button"
                    className="jr-hit"
                    disabled={!isCurrent}
                    tabIndex={isCurrent ? 0 : -1}
                    aria-hidden={!isCurrent}
                    aria-label={isCurrent ? `Freeze ${look.title} and see its four pieces` : undefined}
                    onClick={isCurrent ? () => openEdit(look.id) : undefined}
                    {...(isCurrent ? stagePointer : {})}
                  >
                    <TurntableModel look={look} elapsedMs={isSolo ? frame.elapsedMs + START_AGE_MS : layer.ageMs} />
                  </button>
                </div>
              );
            })}
            <p className="jr-stage-caption" aria-hidden="true">THE CONTINUOUS RUNWAY <i /> LOOK {pad2(filtered.length === 1 ? currentLook.index : frame.currentIndex + 1)} / {pad2(filtered.length)}</p>
          </div>

          <div className="jr-current">
            <div className="jr-current-index">{pad2(currentLook.index)}</div>
            <h2 className="jr-look-title">{currentLook.title}</h2>
            <p className="jr-meta"><span>{titleCase(currentLook.category)}</span><i>·</i><span>4 pieces</span><i>·</i><strong>{formatPrice(lookTotal(currentLook))}</strong></p>
            <button type="button" className="jr-pill jr-see" onClick={() => openEdit(currentLook.id)}>SEE THE PIECES <ArrowUpRight /></button>
          </div>
        </main>
      ) : view === "lookbook" ? (
        <Lookbook onOpen={openEdit} />
      ) : null}

      {view === "runway" && (
        <footer className="jr-bottom">
          <div className="jr-pagination">
            <div className="jr-count"><span>{pad2(frame.currentIndex + 1)}</span><i>/</i><span>{pad2(filtered.length)}</span></div>
            <div className="jr-progress" role="progressbar" aria-label="Runway progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(((frame.currentIndex + frame.currentProgress) / filtered.length) * 100)}>
              <span style={{ width: `${Math.max(1.5, ((frame.currentIndex + frame.currentProgress) / filtered.length) * 100)}%` }} />
            </div>
          </div>
          <div className="jr-filters" role="group" aria-label="Filter looks by category">
            {FILTERS.map((item) => {
              const available = countForFilter(LOOKS, item) > 0;
              return (
                <button key={item} type="button" className={`jr-filter-pill ${filter === item ? "is-active" : ""}`} disabled={!available} aria-pressed={filter === item} onClick={() => chooseFilter(item)}>
                  {item}{available && <small>{String(countForFilter(LOOKS, item)).padStart(2, "0")}</small>}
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
              <div><span className="jr-drawer-eyebrow">THE EDIT</span><span className="jr-drawer-lookno">LOOK {pad2(editLook.index)} / {pad2(LOOKS.length)}</span></div>
              <button type="button" className="jr-close" data-autofocus onClick={() => setDrawer(null)} aria-label="Close THE EDIT"><CloseIcon /></button>
            </header>
            <div className="jr-drawer-scroll">
              <p className="jr-drawer-category">{editLook.category} <i>·</i> FOUR PIECES</p>
              <h2 id="jr-edit-title" className="jr-drawer-title">{editLook.title}</h2>
              <p className="jr-drawer-note">{editLook.note}</p>
              <div className="jr-pieces">
                {editLook.pieces.map((piece, index) => {
                  const selected = selectedSize(piece);
                  const added = alreadyAdded(editLook.id, piece, selected);
                  return (
                    <article className="jr-piece" key={piece.id}>
                      <div className="jr-piece-thumb"><img src={piece.thumbnail} width={80} height={100} alt={piece.name} /></div>
                      <div className="jr-piece-info">
                        <p className="jr-piece-kicker"><span>{pad2(index + 1)}</span>{piece.kind}</p>
                        <h3 className="jr-piece-name">{piece.name}</h3>
                        <p className="jr-piece-desc">{piece.description}</p>
                        <div className="jr-sizes" aria-label={`${piece.name} size`}>
                          {piece.sizes.length > 1 ? piece.sizes.map((size) => <button key={size} type="button" className={`jr-size ${selected === size ? "is-selected" : ""}`} aria-pressed={selected === size} onClick={() => setSizes((prev) => ({ ...prev, [piece.id]: size }))}>{size}</button>) : <span className="jr-one-size">ONE SIZE</span>}
                        </div>
                        <div className="jr-piece-buy"><span className="jr-price">{formatPrice(piece.price)}</span><button type="button" className={`jr-add ${added ? "is-added" : ""}`} disabled={added} onClick={() => addPiece(editLook.id, piece)}>{added ? "ADDED" : "+ ADD"}</button></div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
            <footer className="jr-drawer-foot">
              <div className="jr-total-row"><span>THE WHOLE LOOK</span><strong>{formatPrice(lookTotal(editLook))}</strong></div>
              <button type="button" className="jr-add-whole" onClick={() => setCart((previous) => addWholeLook(previous, editLook, sizes))}>
                {editLook.pieces.every((piece) => alreadyAdded(editLook.id, piece, selectedSize(piece))) ? "✓  ADDED TO CART" : "ADD THE WHOLE LOOK"} <ArrowUpRight size={14} />
              </button>
            </footer>
          </aside>
        </div>
      )}

      {drawer?.kind === "cart" && (
        <div className="jr-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setDrawer(null); }}>
          <aside className="jr-drawer jr-cart-drawer" role="dialog" aria-modal="true" aria-labelledby="jr-cart-title">
            <header className="jr-drawer-head">
              <div><span className="jr-drawer-eyebrow" id="jr-cart-title">SHOPPING BAG</span><span className="jr-drawer-lookno">{pad2(bagCount)} {bagCount === 1 ? "PIECE" : "PIECES"}</span></div>
              <button type="button" className="jr-close" data-autofocus onClick={() => setDrawer(null)} aria-label="Close shopping bag"><CloseIcon /></button>
            </header>
            <div className="jr-drawer-scroll">
              {cart.length === 0 ? (
                <div className="jr-empty"><p className="jr-empty-mark">0</p><h2>Your bag is quiet.</h2><p>Walk the runway, freeze a look, and add the pieces you want to remember.</p><button type="button" className="jr-pill" onClick={() => setDrawer(null)}>RETURN TO THE RUNWAY</button></div>
              ) : cart.map((line) => {
                const found = findProduct(line.lookId, line.pieceId);
                if (!found) return null;
                return (
                  <article className="jr-cart-line" key={line.key}>
                    <div className="jr-piece-thumb"><img src={found.piece.thumbnail} width={80} height={100} alt={found.piece.name} /></div>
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
                <div className="jr-total-row"><span>SUBTOTAL</span><strong>{formatPrice(cartTotal(cart))}</strong></div>
                <button type="button" className="jr-add-whole" onClick={() => setToast("This is a runway demonstration — no payment is collected.")}>PROCEED TO CHECKOUT <ArrowUpRight size={14} /></button>
                <p className="jr-cart-note">Demo storefront · prices in CNY · no payment or stock is processed.</p>
              </footer>
            )}
          </aside>
        </div>
      )}

      {toast && <div className="jr-toast" role="status">{toast}</div>}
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
            <figure><img src={look.posterUrl} alt={`${look.title}: front, back and side couture references`} /></figure>
            <div className="jr-lookbook-meta">
              <span className="jr-lookbook-num">{pad2(look.index)}</span>
              <div><h2>{look.title}</h2><p>{titleCase(look.category)} <i>·</i> 4 pieces <i>·</i> {formatPrice(lookTotal(look))}</p></div>
              <span className="jr-lookbook-arrow"><ArrowUpRight size={17} /></span>
            </div>
          </button>
        ))}
      </section>
    </main>
  );
}
