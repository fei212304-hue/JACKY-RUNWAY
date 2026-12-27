import { CATEGORY_META, type Look } from "../lib/types";
import { ArrowUpRight } from "./Icons";

interface GalleryProps {
  looks: Look[];
  onOpenLook: (lookId: string) => void;
  sourceLabel: string;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function Gallery({ looks, onOpenLook, sourceLabel }: GalleryProps) {
  return (
    <div className="gallery">
      <header className="gallery-intro">
        <p className="eyebrow">
          <span>THE LOOKBOOK</span>
          <span className="eyebrow-rule" />
          <span>{pad2(looks.length)} {looks.length === 1 ? "LOOK" : "LOOKS"} · {sourceLabel}</span>
        </p>
        <div className="gallery-heading-row">
          <h1 className="gallery-title">
            Student code,
            <br />
            <em>styled as couture.</em>
          </h1>
          <p className="gallery-deck">
            每一份公开仓库都是一套造型，拆开来是四件可以带走的学习灵感。
            <br />
            点开任意一套，阅读源码背后的方法、取舍与判断。
          </p>
        </div>
      </header>

      <section className={`gallery-grid ${looks.length === 1 ? "is-single" : ""}`} aria-label="全部走秀作品">
        {looks.map((look, position) => {
          const year = look.pushedAt ? new Date(look.pushedAt).getFullYear() : "";
          return (
            <article className="gallery-card" key={look.id}>
              <button
                type="button"
                className="gallery-card-hit"
                onClick={() => onOpenLook(look.id)}
                aria-label={`打开 ${look.title} 的作品拆解`}
              >
                <div className="gallery-art">
                  <img
                    className="gallery-image"
                    src={look.media.galleryUrl}
                    alt={`${look.title} 对应的正面、侧面、背面三视图`}
                    loading="lazy"
                    draggable={false}
                  />
                  <span className="gallery-view-tag">
                    VIEW THE PIECES <ArrowUpRight size={12} />
                  </span>
                </div>
                <div className="gallery-card-meta">
                  <span>LOOK {pad2(position + 1)}</span>
                  <span>{look.category} · {CATEGORY_META[look.category].zh}</span>
                </div>
                <span className="gallery-card-title">{look.title}</span>
                <span className="gallery-card-tagline">{look.tagline}</span>
                <span className="gallery-card-foot">
                  <span>{look.language}</span>
                  <span className="dot">·</span>
                  <span>{look.pieces.length} PIECES</span>
                  <span className="gallery-foot-right">
                    {Number.isFinite(year) && year ? `UPDATED ${year}` : "PUBLIC REPO"}
                  </span>
                </span>
              </button>
            </article>
          );
        })}
      </section>

      <footer className="gallery-footer">
        <span>OPEN RUNWAY · 开源秀场</span>
        <span className="gallery-footer-line" />
        <span>学生开源作品秀 · 数据来自 GitHub 公开信息 · 三视图由本人上传，转台动画由本项目生成</span>
      </footer>
    </div>
  );
}
