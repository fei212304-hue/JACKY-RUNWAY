import { useEffect, type FormEvent } from "react";
import type { Showcase } from "../lib/types";
import { ArrowUpRight, Close, External, Loader, Refresh } from "./Icons";

export interface SyncStatus {
  phase: "idle" | "loading" | "success" | "error";
  message: string;
}

interface MakerStudioProps {
  open: boolean;
  onClose: () => void;
  input: string;
  onInput: (value: string) => void;
  onSubmit: (raw: string) => void;
  onReset: () => void;
  status: SyncStatus;
  showcase: Showcase;
}

function formatSavedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const two = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}.${two(date.getMonth() + 1)}.${two(date.getDate())} ${two(date.getHours())}:${two(date.getMinutes())}`;
}

export function MakerStudio({
  open,
  onClose,
  input,
  onInput,
  onSubmit,
  onReset,
  status,
  showcase,
}: MakerStudioProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  const loading = status.phase === "loading";

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!loading) onSubmit(input);
  };

  return (
    <section
      id="maker-studio"
      className="maker-studio"
      role="dialog"
      aria-modal="false"
      aria-labelledby="maker-studio-title"
    >
      <header className="studio-head">
        <p className="drawer-kicker">
          MAKER STUDIO <span className="drawer-kicker-dot">·</span> GITHUB SYNC
        </p>
        <button type="button" className="studio-close" onClick={onClose} aria-label="收起 Maker Studio">
          <Close size={18} />
        </button>
      </header>

      <h2 id="maker-studio-title" className="studio-title">
        把你的 GitHub，
        <br />
        <em>变成下一季秀场。</em>
      </h2>
      <p className="studio-copy">
        输入一个公开的 GitHub 用户名。浏览器会直接读取此人的公开资料与非 Fork 仓库，把最近的编程作品排成一套套 Look。
      </p>

      <form className="studio-form" onSubmit={handleSubmit}>
        <label htmlFor="github-username">GITHUB USERNAME</label>
        <div className="studio-input-row">
          <span className="studio-prefix" aria-hidden="true">
            github.com/
          </span>
          <input
            id="github-username"
            name="github-username"
            type="text"
            value={input}
            onChange={(event) => onInput(event.target.value)}
            placeholder="fei212304-hue"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            disabled={loading}
            maxLength={120}
            autoFocus
          />
        </div>
        <button type="submit" className="studio-submit" disabled={loading || !input.trim()}>
          {loading ? <Loader size={16} /> : <Refresh size={15} />}
          {loading ? "LOADING RUNWAY…" : "LOAD RUNWAY"}
          {!loading && <ArrowUpRight size={14} />}
        </button>
      </form>

      {status.phase !== "idle" && status.message && (
        <p
          className={`studio-status is-${status.phase}`}
          role={status.phase === "error" ? "alert" : "status"}
          aria-live="polite"
        >
          <span className="status-dot" aria-hidden="true" />
          {status.message}
        </p>
      )}

      <dl className="studio-current">
        <div>
          <dt>正在浏览</dt>
          <dd>
            {showcase.source === "snapshot" ? "内置公开快照" : "GitHub 实时数据"} · @{showcase.profile.login}
          </dd>
        </div>
        <div>
          <dt>数据时间</dt>
          <dd>{formatSavedAt(showcase.loadedAt)}</dd>
        </div>
      </dl>

      <ul className="studio-privacy">
        <li>只读公开资料与公开仓库，不需要登录，也不需要 Token。</li>
        <li>请求由你的浏览器直接发往 api.github.com，不经过本站服务器。</li>
        <li>GitHub 匿名接口有频率限制；结果在当前浏览器缓存 10 分钟。</li>
      </ul>

      <footer className="studio-foot">
        <button type="button" className="studio-secondary" onClick={onReset} disabled={loading}>
          回到内置演示快照
        </button>
        <a href={showcase.profile.htmlUrl} target="_blank" rel="noreferrer noopener" className="studio-profile-link">
          <External size={13} /> @{showcase.profile.login}
        </a>
      </footer>
    </section>
  );
}
