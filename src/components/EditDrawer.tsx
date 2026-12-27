import { useRef } from "react";
import { useModalA11y } from "../hooks/useModalA11y";
import { isPieceSaved } from "../lib/bag";
import {
  CATEGORY_META,
  type BagItem,
  type Look,
  type Piece,
} from "../lib/types";
import { ArrowUpRight, Check, Close, External, Plus } from "./Icons";

interface EditDrawerProps {
  look: Look;
  bag: BagItem[];
  onClose: () => void;
  onTogglePiece: (look: Look, piece: Piece) => void;
  onSaveWholeLook: (look: Look) => void;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return `${date.getUTCFullYear()}.${pad2(date.getUTCMonth() + 1)}.${pad2(date.getUTCDate())}`;
}

export function EditDrawer({
  look,
  bag,
  onClose,
  onTogglePiece,
  onSaveWholeLook,
}: EditDrawerProps) {
  const dialogRef = useRef<HTMLElement>(null);
  useModalA11y(dialogRef, onClose);

  const savedCount = look.pieces.filter((piece) => isPieceSaved(bag, piece.id)).length;
  const allSaved = savedCount === look.pieces.length;
  const titleId = `edit-drawer-title-${look.id}`;

  return (
    <div className="overlay-layer">
      <div className="scrim" aria-hidden="true" onClick={onClose} />
      <aside
        className="drawer edit-drawer"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className="drawer-head">
          <div>
            <p className="drawer-kicker">
              THE PIECES <span className="drawer-kicker-dot">·</span> LOOK {pad2(look.index + 1)}
            </p>
            <p className="drawer-subkicker">
              {look.category} · {CATEGORY_META[look.category].zh}
            </p>
          </div>
          <button
            type="button"
            className="drawer-close"
            onClick={onClose}
            aria-label="关闭作品拆解"
            data-autofocus
          >
            <Close size={22} />
          </button>
        </header>

        <div className="drawer-scroll">
          <div className="edit-hero">
            <p className="edit-overline">
              @{look.owner} <span>/</span> {look.repoName}
            </p>
            <h2 id={titleId} className="edit-title">
              {look.title}
            </h2>
            <p className="edit-tagline">{look.tagline}</p>
            <p className="edit-description">{look.description}</p>
          </div>

          <dl className="edit-facts">
            <div>
              <dt>LANGUAGE</dt>
              <dd>{look.language}</dd>
            </div>
            <div>
              <dt>STARS</dt>
              <dd>{look.stars}</dd>
            </div>
            <div>
              <dt>FORKS</dt>
              <dd>{look.forks}</dd>
            </div>
            <div>
              <dt>UPDATED</dt>
              <dd>{formatDate(look.pushedAt || look.updatedAt)}</dd>
            </div>
          </dl>

          <div className="pieces-heading">
            <h3>
              {pad2(look.pieces.length)} PIECES
              <span>把一套造型拆成四件可独立收藏的学习单品</span>
            </h3>
            <span className="pieces-note">SAVE ≠ 购买 · 只收藏到本地</span>
          </div>

          <ol className="piece-list">
            {look.pieces.map((piece, index) => {
              const saved = isPieceSaved(bag, piece.id);
              return (
                <li
                  key={piece.id}
                  className={`piece-card ${saved ? "is-saved" : ""}`}
                >
                  <div className="piece-tile" aria-hidden="true">
                    <img
                      src={look.media.pieceImages[index]}
                      alt=""
                      loading="lazy"
                      draggable={false}
                    />
                    <span className="piece-tile-number">{pad2(index + 1)}</span>
                  </div>

                  <div className="piece-body">
                    <p className="piece-kicker">{piece.kicker}</p>
                    <h4 className="piece-title">{piece.title}</h4>
                    <p className="piece-description">{piece.description}</p>
                    <div className="piece-actions">
                      {piece.href ? (
                        <a
                          className="piece-link"
                          href={piece.href}
                          target="_blank"
                          rel="noreferrer noopener"
                        >
                          {piece.linkLabel ?? "打开链接"}
                          <ArrowUpRight size={13} />
                        </a>
                      ) : (
                        <span className="piece-link is-note">
                          <External size={13} /> 一条可以带走的学习提示
                        </span>
                      )}
                      <button
                        type="button"
                        className={`save-button ${saved ? "is-saved" : ""}`}
                        aria-pressed={saved}
                        aria-label={saved ? `从灵感袋移除：${piece.title}` : `收藏到灵感袋：${piece.title}`}
                        onClick={() => onTogglePiece(look, piece)}
                      >
                        {saved ? <Check size={13} /> : <Plus size={13} />}
                        {saved ? "SAVED" : "SAVE"}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          <a
            className="edit-repo-link"
            href={look.htmlUrl}
            target="_blank"
            rel="noreferrer noopener"
          >
            <span>
              <span className="edit-repo-kicker">OPEN ON GITHUB</span>
              <span className="edit-repo-url">{look.fullName}</span>
            </span>
            <ArrowUpRight size={18} />
          </a>
        </div>

        <footer className="drawer-foot">
          <div className="whole-look-copy">
            <span className="whole-look-kicker">THE WHOLE LOOK</span>
            <strong>
              {savedCount} / {look.pieces.length} 件已收藏
            </strong>
          </div>
          <button
            type="button"
            className="save-whole-button"
            onClick={() => onSaveWholeLook(look)}
            disabled={allSaved}
          >
            {allSaved ? <Check size={16} /> : <Plus size={16} />}
            {allSaved ? "整套灵感已收入 BAG" : "SAVE THE WHOLE LOOK"}
          </button>
        </footer>
      </aside>
    </div>
  );
}
