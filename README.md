# JACKY RUNWAY · Motion to Wardrobe · SS 2026

> **RUNWAY TO WARDROBE** — 极简高奢杂志 Lookbook × 即时互动走秀电商。
> 按项目书《JACKY_RUNWAY_AI连续走秀电商网页实战教程》的 UI 结构、交互规范与品牌文案复刻：
> 纯白无影棚里的四段 AI 连续走秀片，悬停减速、点击定格、打开 THE EDIT 选购整套造型。

`React 19` · `Vite 7` · `TypeScript` · 4 Looks · 16 件商品 · 4 段 12s 走秀片 · 无后端 · 本地购物车

![JACKY RUNWAY 首屏：SEASON 2026 / Motion to Wardrobe. / 金色礼服与团扇](docs/screenshot-runway.png)

### 在线预览

**https://fei212304-hue.github.io/JACKY-RUNWAY/** — 由 GitHub Actions 的 `Deploy to GitHub Pages` 工作流在每次 push 到 `main` 时自动构建并发布。

### 本地运行

```bash
npm install
npm run dev       # http://127.0.0.1:5173
npm run build     # tsc --noEmit && vite build
npm start         # 生产构建预览，默认 http://127.0.0.1:4173，PORT 可覆盖
npm test          # 34 项测试通过（2 个测试文件）
npm run capture   # 用本机 Edge/Chrome 重拍 docs/ 下 8 张截图
```

---

## 一、对照项目书实现了什么

| 项目书要求 | 本实现 |
| --- | --- |
| 全站 `#FFFFFF` 纯白、无渐变无重卡片、极细 hairline，大面积留白把焦点给中央模特 | ✅ 纯白画布；视效只保留人物接触阴影与轻量蒙版 |
| 高对比衬线体 + 极简无衬线体；黑色胶囊按钮；`cubic-bezier(0.22, 1, 0.36, 1)` 无弹跳缓动 | ✅ 系统 Bodoni/Didot 衬线栈 + Helvetica Neue 无衬线栈，无外链字体 |
| 顶部固定导航：左 `RUNWAY / LOOKBOOK`，中 `JACKY RUNWAY.` + `SS 2026`，右 `CART` 数量 + 校准入口 | ✅ 当前视图有下划线；CART 角标实时；右上滑杆打开 VIDEO STUDIO |
| 左侧编辑栏：`SEASON 2026` / `Motion to Wardrobe.` / Hover 引导；下方实时当前 Look 编号、名称、分类、件数、合计、`SEE THE PIECES` | ✅ 实时跟随当前 Look；不遮挡舞台人物 |
| 中央连续秀场：双层绝对定位重叠，`HANDOFF_RATIO = 0.75`，旧层左出、新层右进，四套循环 | ✅ 四段真实 12s 走秀片，交接在各自时长的 75%（9s）发生；同时最多两层，旧层在最后一次淡出前保持不透明 |
| 悬停热区：平滑降到 0.6×，显示跟随鼠标的 `FREEZE & SHOP`；移出恢复 1.0 | ✅ 实测悬停瞬时倍速 `0.6`，移出回到 `1.0`；`FREEZE & SHOP` 跟随指针 |
| 点击模特 / `SEE THE PIECES`：立即定格，右侧约 420px 纯白 `THE EDIT` 抽屉 | ✅ 420px 右滑白面板；时钟冻结，关闭后从同一帧继续 |
| THE EDIT：顶部 Look 信息；中部滚动 4 件独立商品，统一 80×100 4:5 框、选尺码、`+ ADD` → `ADDED`；底部吸底 `ADD THE WHOLE LOOK` + 合计 | ✅ 4 套 × 4 件共 16 件；`object-fit: contain` 不裁剪；服装/鞋选码，配饰 `ONE SIZE`；同款同码去重、不同码独立行；整套只补缺失项 |
| CART / THE BAG：数量增减、移除、合计、`localStorage`，不虚构支付或库存 | ✅ `jacky-runway-cart-v1` 持久化并消毒损坏数据；`−/+` 1–9、数量归零移除、小计动态计算、刷新恢复；Checkout 明示 demo |
| 底部：左 `01 / 04` + 进度条，中分类胶囊 `ALL / OUTERWEAR / EVENING / TAILORING / CASUAL`，右暂停 + 前后切换 | ✅ 空分类 `CASUAL` 自动禁用；筛选后计数与层数随之变化；暂停/上一套/下一套真实控制舞台时钟 |
| LOOKBOOK：四套 Look 网格，点击打开对应商品面板 | ✅ 2×2 大画幅三视图海报，移动端单列 |
| VIDEO STUDIO：默认收起白底校准面板、白底融合、本地视频拖入试片 | ✅ brightness / contrast 默认 1.04，实时作用于舞台，RESET 还原；可拖入本地 MP4/WebM 原地预览（Object URL，不上传），400MB 上限 |
| 键盘与动效可达性：Esc 关闭、焦点管理、`prefers-reduced-motion` | ✅ Esc 关闭抽屉/Studio；抽屉内 Tab 焦点循环，打开聚焦关闭按钮、关闭归还触发按钮；减少动态效果时初始暂停、用户按 Play 才开始 |
| 手机端重排且不横向溢出 | ✅ 390×844 与 320×640 均 `scrollWidth === innerWidth`；两行顶栏 + 内嵌圆角抽屉 |

---

## 二、12 秒走秀片与素材流水线

舞台默认模式是**视频模式**：四段 1280×720 / 24fps / 12.00s 的 VP9 WebM（各 0.88–1.32 MB），由项目书提示词生成的 4 段 5s AI 走秀素材后期而成。

每段片严格按项目书时间轴（与 `src/jacky/timeline.ts` 的常量一致）：

```text
0.0–0.5s   空镜（纯白无影棚）
0.5–3.5s   人物从右侧入场
3.5–7.5s   舞台中央转身
7.5–11.5s  从左离场
11.5–12.0s 空镜
```

后期步骤：自适应白化（背景推至纯白）→ 60fps 运动补偿补帧 → 逐帧追踪人物水平中心并平移到目标轨迹 → VP9 编码。网页侧：

- **真实时长驱动**：`useLookVideos` 探测四段视频的 `duration`，`getStageFrame` 用各自真实时长计算交接与退场，不写死常量。
- **双层 `<video>`**：`VideoLayer` 由 `key={cycle}` 隔离代次，旧层继续播放自己的时间轴，绝不 `reset/load` 已上屏的层；`muted playsInline preload="auto"`，由共享时钟同步 `currentTime` 与 `playbackRate`（悬停 0.6×）。
- **白底融合**：`mix-blend-mode: multiply` 挂在 `.jr-vlayer` 上，两层叠在一起真正相乘，白色背景自然消失。
- **首帧兜底**：每段片另配一张取自本片的 1280×720 静帧 `public/videos/look-0X-poster.webp`，垫在 `<video>` 下方；视频在缓冲/寻帧期间不 paint 任何像素时显示静帧，冷缓存下舞台也不会空白。
- **转台回退**：任意一段视频探测失败时自动改用 `TurntableModel`（四套三视图透明 WebP 的 360° 剪影转台，11s 生命周期），缺少视频文件也不会白屏。
- **16 张商品图**：按项目书提示词重新生成后统一为 800×1000（4:5）白底 WebP，放入 80×100 商品框。

---

## 三、四套 Look 与 16 件单品

| # | Look | 类别 | 四件单品（价格） | 整套合计 |
| --- | --- | --- | --- | --- |
| 01 | **A gilded gesture** | EVENING | The gold floral ensemble ¥7,000 · The floral statement fan ¥980 · The red beaded jewellery set ¥1,200 · The crimson embroidered slipper ¥1,800 | **¥10,980** |
| 02 | **Emerald in the air** | OUTERWEAR | The emerald draped ensemble ¥4,800 · The narrow-frame sunglasses ¥980 · The amber tassel charm ¥980 · The black leather slip-on ¥1,800 | **¥8,560** |
| 03 | **The scarlet hour** | EVENING | The scarlet lacquer gown ¥6,980 · The opera gloves ¥790 · The lacquer lantern ¥980 · The lacquer hairpin set ¥920 | **¥9,670** |
| 04 | **A study in ink** | TAILORING | The ink jacquard suit ¥5,880 · The smoke-lens sunglasses ¥680 · The jade cloud brooch ¥820 · The cognac leather satchel ¥1,280 | **¥8,660** |

- 合计全部由 `pieces.reduce` 动态计算；价格为演示 CNY，不接库存、支付或物流。
- 商品图与商品名、描述均为按项目书气质的 AI 生成/编辑命名，非原作者的 SKU。

---

## 四、实际画面（均由 `npm run capture` 从当前生产构建重拍）

### 1 · 首屏与交接

![首屏：A gilded gesture 站在纯白舞台中央，左侧 SEASON 2026 / Motion to Wardrobe.](docs/screenshot-runway.png)

![交接瞬间：金色礼服向左离场淡出，翡翠绿长袍从右侧入场，左栏已切到 02 Emerald in the air / ¥8,560](docs/screenshot-handoff.png)

- 开场即预卷到第 3s，第一帧就是人物到位后的舞台。
- 当前片走完 75%（9s）时，左栏与 `02 / 04` 立即切到下一套；新片以 `cycle` 新层从 0s 开始，旧片继续走到 12s，在最后 22% 淡出后卸载。
- 旧层在前 78% 保持不透明（`opacity: 1`），不会在交接中途提前变淡。
- 筛选到单套时只保留一层并固定居中；分类筛选后 `startTimeForLook` 让目标 Look 从预卷位置直接上台。

### 2 · THE EDIT 与 THE BAG

| 默认状态 | 选码加入 + 整套加入 |
| --- | --- |
| ![THE EDIT：Emerald in the air 四件商品、尺码与 ADD 按钮](docs/screenshot-edit-drawer.png) | ![ADDED 状态与整套加入反馈](docs/screenshot-edit-added.png) |

![THE BAG：四件商品、数量增减、移除与实时小计](docs/screenshot-cart.png)

- 点击舞台任意时刻立即定格；抽屉 420px 从头到尾纯白。
- 每件商品：80×100 缩略图 + 类别 kicker + 名称 + 描述 + 尺码胶囊 + 单价 + 右侧 `+ ADD`；选中尺码后变 `ADDED` 并禁用。
- 整套加入只补齐未加入的条目，重复点击幂等；CART 角标为所有行数量之和。

### 3 · LOOKBOOK、VIDEO STUDIO 与手机端

![LOOKBOOK：四套 Look 的 2×2 海报网格](docs/screenshot-lookbook.png)

![VIDEO STUDIO：Brightness / Contrast 滑杆、RESET 与本地影片拖放](docs/screenshot-studio.png)

![手机 390×844 首屏](docs/screenshot-mobile.png)

---

## 五、实现细节

```text
src/
├── main.tsx                    # React 入口
├── App.tsx                     # 仅渲染 JackyApp
├── styles.css                  # 纯白编辑/秀场/购物设计系统
└── jacky/
    ├── JackyApp.tsx            # Header / Runway / Bottom bar / THE EDIT / THE BAG / VIDEO STUDIO / LOOKBOOK
    ├── RunwayStage.tsx         # useLookVideos 探测 + VideoLayer 双层视频 + TurntableLayer 回退
    ├── timeline.ts             # 视频/转台共用的 75% 交接时间线引擎
    ├── useJackyClock.ts        # rAF 时钟、悬停平滑减速、jumpTo
    ├── looks.ts                # 4 Looks × 4 products、视频/海报/缩略图路径
    ├── cart.ts                 # 购物车 reducer helpers + localStorage sanitize
    ├── relay.ts                # 转台回退的滑动/淡出运动曲线
    ├── TurntableModel.tsx      # 四视图剪影转台（回退模式）
    └── jacky.test.ts           # 23 项数据/购物车/时间线/时钟测试
src/lib/
    ├── turntable.ts            # 转台状态机（回退模式）
    └── turntable.test.ts       # 11 项转台测试
scripts/
    ├── build_jacky_assets.py   # 上传三视图 → 透明视图/海报素材
    ├── capture.mjs             # README 8 张截图（从 dist 起静态服务 + headless Chrome）
    └── serve.mjs               # 零依赖静态服务器（支持 Range，视频可 seek）
public/
    ├── videos/                 # look-0X.webm（12s）+ look-0X-poster.webp
    ├── jacky/looks/            # 每套 front/side/back/side-alt + lookbook poster
    ├── jacky/products/         # 16 张 800×1000 商品图
    ├── og-cover.jpg / robots.txt / sitemap.xml
uploads/jacky-runway/           # 最初的四张 1204×904 三视图（LOOKBOOK 与回退转台使用）
docs/                           # 8 张 README 截图
```

- **时间线**：`getStageFrame(elapsedMs, durationsMs, options)` 先定位当前占有左栏的 Look，再决定是否带上前一层（`prevAge = ratio × prevDuration + age < prevDuration`）；视频层 `slide: false` 不外移，靠片内人物走位完成出入场；转台层 `slide: true` 沿用 `motionFor()` 的滑入滑出。
- **时钟**：`useJackyClock(count, sequenceKey, paused, slow, durationsMs, timeline)` 以 rAF 推进，`slow` 时以 τ≈140ms 平滑趋近 0.6×；序列切换（筛选/视频→转台）时按目标 Look 重新定位。
- **可达性**：`aria-live` 播报当前 Look；抽屉与 Studio 均响应 Esc；`jr-drawer` 内 Tab 循环不外泄。

---

## 六、质量验收

- `npm test`：2 个文件、34 项全部通过（`jacky.test.ts` 23 项 + `turntable.test.ts` 11 项）。
- `npm run build`：`tsc --noEmit` 无错误；38 个模块，产物 JS 约 253 KB（gzip 79.5 KB）、CSS 约 24 KB（gzip 6.0 KB）。
- GitHub Actions `Deploy to GitHub Pages`：构建 + 测试 + 部署成功，线上资源与本地构建哈希一致。
- 线上回归（无头 Chrome，1440×900）：视频模式生效、`duration=12`、`mix-blend-mode: multiply`、运行 8s 后进入双层交接（旧层 `look-01` 淡出中、新层 `look-02` 已起播）、控制台 0 错误、0 资源加载失败、无横向溢出。
- 本地回归：悬停倍速 0.6×、点击定格并打开 THE EDIT（四件商品图 `naturalWidth=800`）、移动端 390 与 320 宽度无溢出且抽屉可用。
- 弱网回归（约 180 KB/s + 120ms 延迟）：视频缓冲期间显示静帧海报，起播后无空白闪烁。

---

## 七、如何替换 / 更新素材

- **换走秀片**：替换 `public/videos/look-0X.webm`（建议 12s、1280×720、H.264/VP9 均可解码），并把同目录 `look-0X-poster.webp` 换成取自成片的静帧。时长可以不同，时间线按每段真实时长自动计算 75% 交接。
- **只想要转台模式**：删除 `public/videos/*.webm` 即自动回退到四视图转台，无需改代码。
- **换三视图**：把新的拼图放入 `uploads/jacky-runway/` 后运行 `python scripts/build_jacky_assets.py`，并在 `src/jacky/looks.ts` 更新剪影宽度。
- **改商品/价格/尺码**：`src/jacky/looks.ts` 的 `name / kind / description / price / sizes / thumbnail`，合计自动重算。
- **改文案与品牌**：`index.html` 的 title/OG/meta、`src/jacky/JackyApp.tsx` 的页头与引导文案、`public/favicon.svg`。
- **重拍截图**：`npm run build && npm run capture`；脚本会按视频播放时间点自动等待首屏与交接帧。

---

## 八、已知边界

1. **视频规格**：走秀片为 1280×720 / 24fps（项目书目标 1080P），底层素材每段 5s，12s 成片由逐帧平移构图得到入场/离场轨迹，并非 12 秒连续实拍行走；Look 04 有轻微滑步感。
2. **AI 素材**：4 段视频与 16 张商品图均为按项目书提示词生成的 AI 素材，不是原作者原片或原始商品图；细看人物手部、鞋履细节仍有 AI 痕迹。
3. **商品信息**：商品名、描述、价格为演示与编辑命名，不接真实库存/支付/物流。
4. **购物车**：仅当前浏览器 `localStorage`，无登录与后端；隐私模式配额异常时降级为内存购物车。
5. **回退模式观感**：转台回退是剪影宽度插值 + 短交叉溶解的纸偶式转体，观感弱于视频模式，仅作缺片兜底。
6. **版权**：品牌命名、版式与交互为对项目书的致敬复刻，原品牌归原作者；公开使用请替换为自有品牌与素材。

---

## 九、许可与素材来源

- 代码与设计实现：MIT（保留原项目 [LICENSE](LICENSE)）。
- 参考：[JACKY_RUNWAY_AI连续走秀电商网页实战教程](https://my.feishu.cn/docx/SGWDd1PAJo7brZxZmK8cuzaanWg)（仅作产品与 UI 规格参考，未复制其受版权保护的图片或正文）。
- 人物素材：`uploads/jacky-runway/` 中的四张用户上传三视图（LOOKBOOK 与回退转台使用）；视频与商品图为本项目 AI 生成。
- 依赖：React、Vite、TypeScript、Vitest（开发/测试）；Playwright-core 仅用于截图与回归脚本；Pillow + NumPy 仅用于离线素材处理，不进入网页运行依赖。
