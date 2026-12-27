import { useRef, useState } from "react";
import { useModalA11y } from "../hooks/useModalA11y";
import { buildStudyListMarkdown } from "../lib/bag";
import type { BagItem } from "../lib/types";
import { ArrowUpRight, Bag, Close, Copy, Check, Trash } from "./Icons";

interface BagDrawerProps {
  items: BagItem[];
  onClose: () => void;
  onRemove: (itemId: string) => void;
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path when clipboard permission is unavailable.
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

export function BagDrawer({ items, onClose, onRemove }: BagDrawerProps) {
  const dialogRef = useRef<HTMLElement>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  useModalA11y(dialogRef, onClose);
  const sorted = [...items].sort((a, b) => b.savedAt - a.savedAt);

  const handleCopy = async () => {
    const ok = await copyText(buildStudyListMarkdown(sorted));
    setCopyState(ok ? "copied" : "failed");
    window.setTimeout(() => setCopyState("idle"), 2600);
  };

  return (
    <div className="overlay-layer">
      <div className="scrim" aria-hidden="true" onClick={onClose} />
      <aside
        className="drawer bag-drawer"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bag-drawer-title"
      >
        <header className="drawer-head">
          <div>
            <p className="drawer-kicker">
              YOUR BAG <span className="drawer-kicker-dot">·</span> 灵感袋
            </p>
            <p className="drawer-subkicker">收下想回头再读的源码、演示与方法</p>
          </div>
          <button
            type="button"
            className="drawer-close"
            onClick={onClose}
            aria-label="关闭灵感袋"
            data-autofocus
          >
            <Close size={22} />
          </button>
        </header>

        <div className="drawer-scroll bag-scroll">
          {sorted.length === 0 ? (
            <div className="bag-empty">
              <span className="bag-empty-mark" aria-hidden="true">
                <Bag size={44} />
              </span>
              <p className="bag-empty-kicker">NOTHING SAVED YET</p>
              <h2 id="bag-drawer-title">你的灵感袋还是空的。</h2>
              <p>
                点击舞台上的任意 Look，在 <strong>THE PIECES</strong> 里把想学的源码、在线演示或方法收藏进来。
              </p>
              <button type="button" className="bag-empty-cta" onClick={onClose}>
                回到走秀 <ArrowUpRight size={14} />
              </button>
            </div>
          ) : (
            <>
              <div className="bag-summary">
                <span className="bag-summary-count">{String(sorted.length).padStart(2, "0")}</span>
                <div>
                  <h2 id="bag-drawer-title">收下的学习灵感</h2>
                  <p>只保存在当前浏览器里，不上传，也不会产生订单。</p>
                </div>
              </div>
              <ul className="bag-list">
                {sorted.map((item) => (
                  <li key={item.id} className="bag-item">
                    <div className="bag-item-head">
                      <span className="bag-item-kind">{item.kind}</span>
                      <span className="bag-item-repo">{item.repoName}</span>
                      <button
                        type="button"
                        className="bag-remove"
                        onClick={() => onRemove(item.id)}
                        aria-label={`从灵感袋移除：${item.title}`}
                        title="移除这一件"
                      >
                        <Trash size={16} />
                      </button>
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                    <div className="bag-item-links">
                      {item.href && (
                        <a href={item.href} target="_blank" rel="noreferrer noopener">
                          打开链接 <ArrowUpRight size={12} />
                        </a>
                      )}
                      <a href={item.repoUrl} target="_blank" rel="noreferrer noopener">
                        GitHub 仓库 <ArrowUpRight size={12} />
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {sorted.length > 0 && (
          <footer className="drawer-foot bag-foot">
            <button
              type="button"
              className={`copy-list-button ${copyState === "copied" ? "is-copied" : ""}`}
              onClick={handleCopy}
            >
              {copyState === "copied" ? <Check size={16} /> : <Copy size={16} />}
              {copyState === "copied"
                ? "已复制 · 粘贴到你的学习笔记"
                : copyState === "failed"
                  ? "复制失败 · 请检查剪贴板权限"
                  : "复制为 Markdown 学习清单"}
            </button>
            <p className="bag-foot-note">BAG 数量 {String(sorted.length).padStart(2, "0")} · 数据仅存于 localStorage</p>
          </footer>
        )}
      </aside>
    </div>
  );
}
