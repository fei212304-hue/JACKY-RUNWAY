# JACKY RUNWAY · Motion to Wardrobe · SS 2026

> **RUNWAY TO WARDROBE** — 极简高奢杂志 Lookbook × 即时互动走秀电商。
> 按飞书教程《JACKY_RUNWAY_AI连续走秀电商网页实战教程》的 UI 结构、交互规范和品牌文案重建，使用你上传的四套三视图作为全部视觉素材。

`React 19` · `Vite 7` · `TypeScript` · 4 Looks · 16 件商品 · 纯白无影棚 · 无后端 · 本地持久化购物车

![JACKY RUNWAY 首屏：SEASON 2026 / Motion to Wardrobe. / 金色织锦礼服与团扇](docs/screenshot-runway.png)

### 立即预览

**http://127.0.0.1:4188** — 刷新后标题应为 `JACKY RUNWAY · Motion to Wardrobe — SS 2026`

```bash
npm install
npm run dev       # http://127.0.0.1:5173
npm run build     # tsc --noEmit && vite build
npm start         # 生产构建预览，默认 http://127.0.0.1:4173，PORT 可覆盖
npm test          # 105 项测试通过（含 JACKY RUNWAY 新增 18 项）
npm run capture   # 用本机 Edge/Chrome 重拍 docs 截图
```

---

## 一、对照飞书教程实现了什么

| 教程要求 | 本实现 |
| --- | --- |
| 全站严格 `#FFFFFF` 纯白、无渐变无重卡片，大面积留白把焦点给中央模特 | ✅ 纯白画布、极细 hairline；所有视效只是人物接触阴影与轻量蒙版 |
| 高对比衬线体 + 极简无衬线体；黑色胶囊按钮；`cubic-bezier(0.22,1,0.36,1)` 无弹跳缓动 | ✅ 全部落地；字体为系统 Bodoni/Didot 衬线栈 + Helvetica Neue 无衬线栈，无外链字体 |
| 顶部固定导航：左 `RUNWAY / LOOKBOOK`，中 `JACKY RUNWAY.` + `SS 2026`，右 `CART` 数量 + 校准入口 | ✅ 当前视图下划线；CART 实时件数；右上滑杆打开 VIDEO STUDIO |
| 左侧编辑栏：上 `SEASON 2026` / `Motion to Wardrobe.` / 原文 Hover 引导；下实时当前 Look 编号、名称、分类、单品数、合计、`SEE THE PIECES` | ✅ 逐字复刻指南原文；实时跟随当前 Look；不遮挡中央模特 |
| 中央连续秀场：双层绝对定位重叠，`HANDOFF_RATIO = 0.75`，旧层左出、新层右进，四套循环 | ✅ 11s 生命周期、8.25s 交接、2.75s 退场窗口；同时最多两层：旧层向左滑出，新层从右侧入场；代次隔离不闪回 |
| 悬停热区：平滑降到 0.6×，显示跟随鼠标的 `FREEZE & SHOP`；移出恢复 1.0 | ✅ 实测 800ms 进度增加 2.47%（正常）→ 1.42%（悬停），正好约 0.58×；标签跟随鼠标 |
| 点击模特 / SEE THE PIECES：立即定格、右侧约 420px 纯白 `THE EDIT` 抽屉 | ✅ 432px 右滑白面板；所有图层的相位和透明度冻结；关闭后从同一帧继续 |
| THE EDIT：顶部 Look 信息；中部滚动 4 件独立商品，统一 80×100px 4:5 框、选尺码、`+ ADD`→`ADDED`；底部吸底 `ADD THE WHOLE LOOK` + 合计 | ✅ 4 套 × 4 件共 16 件；图片 `object-fit: contain` 不裁剪不拉伸；服装/鞋选码，配饰 ONE SIZE；同款同码去重、不同码独立行；整套只补缺失项 |
| CART：数量增减、移除、合计、`localStorage`，不虚构支付或库存接口 | ✅ CART 角标实时；−/+ 1–9、数量减到 0 自动移除、Remove、实时小计；刷新后恢复；Checkout 明示 demo，不接支付 |
| 底部：左 `01 / 04` + 细进度条，中分类胶囊 `ALL / OUTERWEAR / EVENING / TAILORING / CASUAL`（空分类禁用、选中黑底白字），右暂停 + 前后切换 | ✅ 四项全部存在；CASUAL 无商品自动禁用；计数随筛选变化；暂停/继续与前后切换真实控制时钟 |
| LOOKBOOK：四套 Look 网格，点击任意 Look 打开对应商品面板 | ✅ 2×2 大画幅三视图杂志网格，移动端单列；点击卡片打开对应 THE EDIT |
| VIDEO STUDIO：默认收起白底校准面板、白底融合、本地视频拖入试片 | ✅ 滑杆 brightness / contrast 默认 1.04，实时作用舞台，RESET 1.04；可拖入本地 MP4/WebM 在当前页面预览（Object URL，不上传服务器） |
| 支持 Esc 关闭面板、焦点管理、减少动态效果 | ✅ Esc 关抽屉/Studio；抽屉打开聚焦关闭按钮、关闭归还触发按钮；`prefers-reduced-motion` 初始暂停，用户按 Play 才开始 |
| 手机端重排且不横向溢出 | ✅ 390×844 与 360×780 均无溢出；顶部三组不相撞，分类胶囊单行，图片与三个播控居底 |
| 构建交付 | ✅ `tsc --noEmit`、Vite 生产构建、105 项测试通过；`npm run capture` 0 browser errors |

> **视觉素材说明（重要）**：原教程最终形态是 4 段 AI 生成的连续视频（模特从右侧走入 → 转身 → 从左侧走出）。你这次上传的是 4 张静态三视图，而不是 4 段视频；我没有调用 AI 视频生成，也没有拿外部路人视频冒充。因此舞台动作采用**由你四张三视图抠像得到的 360° 透明转台动图**作为素材层；接力节奏、双层同屏、编栏接管、滤镜、减速、定格、抽屉、购物与其它 UI 按教程完整实现。即：**网页框架与交互按教程复刻，视频运动层是四套真实三视图驱动的纸偶式转体，而非真实走秀视频。** 后续如提供 4 段真正的走秀视频，可直接替换舞台素材层，外围布局/购物/控制不需要改。

---

## 二、四套 Look 与 16 件单品

你上传的四张 1204×904 拼图分别包含正面/背面/侧面；已逐张用连通区域分离为三张透明视图，归一化为 `720×960`、脚底基线 925、统一高度 850。每个 Look 转台顺序：**正面 → 侧面 → 背面 → 镜像侧面 → 正面**（6.2 秒一轮，随页面主时钟运行）。

| # | Look | 类别 | 四件独立单品（主服 + 3 件配饰/鞋履） | 整套合计 |
| --- | --- | --- | --- | --- |
| 01 | **Gilded in Bloom** | EVENING | Gilded Peony Gown ¥6,880 · Peony Phoenix Fan ¥980 · Vermilion Bead Strand ¥660 · Crimson Embroidered Slipper ¥440 | **¥8,960** |
| 02 | **Emerald in the Air** | OUTERWEAR | Emerald Silk Robe ¥1,880 · Amber Prayer Beads ¥388 · Onyx Shutter Sunglasses ¥168 · Obsidian Leather Boot ¥124 | **¥2,560** |
| 03 | **Crimson Nocturne** | EVENING | Scarlet Lacquer Gown ¥5,980 · Palace Lantern Bag ¥880 · Opera Gloves in Noir ¥460 · Cinnabar Hairpin Set ¥520 | **¥7,840** |
| 04 | **A Study in Ink** | TAILORING | Obsidian Jacquard Suit ¥4,880 · Peacock Silk Cravat ¥520 · Jade Cloud Brooch ¥780 · Cognac Leather Satchel ¥1,280 | **¥7,460** |

- 16 张商品缩略图全部由对应 Look 原图裁出：主服为透明底正面全身，配件为主视觉的真实局部（团扇、珠链、云锦绣鞋、琥珀念珠、墨镜、皮鞋、宫灯、丝绒手套、朱砂发簪、孔雀蓝领巾、玉石胸针、复古公文包…）。统一 `160×200` WebP，放入 `80×100` 的 4:5 白框，`object-fit: contain`。
- 价格为**演示价格**，但总计全部是 `pieces.reduce` 动态计算；不连接库存、支付或物流系统。
- 商品名为与教程气质一致的英文编辑命名；四套中文原型严格对应：金色织锦礼服与团扇、翡翠绿真丝长袍与串珠、红色漆皮立领礼服与灯笼、黑色暗纹西装与复古公文包。

### 四套原图 → 透明转台图层

原始四张上传图保留在 [uploads/jacky-runway](uploads/jacky-runway)：
`look-01.png`（金）· `look-02.png`（绿）· `look-03.png`（红）· `look-04.png`（黑）。

构建脚本：[scripts/build_jacky_assets.py](scripts/build_jacky_assets.py)（Pillow + NumPy，本地运行）：

1. 阈值 `min(R,G,B) < 238` 找前景，8 邻域连通分量恰好分离出前/背/侧三个人物（不会把相互挨近的拖尾、团扇错误裹进相邻视图）。
2. 各视图独立 RGBA 抠像、按统一人物高度缩放、底部对齐到同一基线、水平居中到同一轴线。
3. 输出 `public/jacky/looks/look-XX/{front,side,back,side-alt,poster}.webp` 与 `public/jacky/products/look-XX/piece-01…04.webp`。
4. 每套自然剪影宽度写入 [src/jacky/looks.ts](src/jacky/looks.ts)：`look-01 [434,377,340]`、`look-02 [361,401,335]`、`look-03 [398,354,405]`、`look-04 [309,281,294]`。

---

## 三、实际画面

### 1 · 前走后进的真实接力瞬间

![金色礼服背面从左侧退场，翡翠绿长袍从右侧入场；左侧编辑栏已切换为 02 Emerald in the Air / Outerwear / 4 pieces / ¥2,560](docs/screenshot-handoff.png)

- 开场 0ms 实际已处于 Look 01 生命周期 6200ms（一个完整转台循环处，正面站定），所以无需等待就有一张完整大片。
- 再经过 2050ms 到达 75% 交接点：`currentIndex` 从 0 变 1，左侧信息立即是 **02 / Emerald in the Air / Outerwear / 4 pieces / ¥2,560**；上一位金色礼服仍在台上，绿色长袍从右侧淡入。
- 旧层向左缓出并加速，2.75s 窗口结束前淡到 0 后从 DOM 回收；第四套后循环回第一套。全程最多两层。
- 新层以独立 React key/cycle 创建：旧层继续保留自己的 Turntable 相位和位置，绝不把旧层 `currentTime=0` 或重挂成新素材，因此不会闪回首帧或出现封面顶替。
- 筛选只剩一套时改走单人持久节点，始终居中、动画连续，不会出现“两个一模一样的自己”。

### 2 · THE EDIT 定格购物抽屉

| 默认状态 | 选码加入 + 整套加入后 |
| --- | --- |
| ![THE EDIT：Emerald in the Air，四件商品、尺码、价格与 ADD](docs/screenshot-edit-drawer.png) | ![ADDED 状态、整套加入反馈](docs/screenshot-edit-added.png) |

- 点击舞台任意时刻立即定格（包括转体中间相位）；抽屉宽 432px，从头到尾纯白。
- 顶部 `THE EDIT · LOOK 02 / 04`、类别、衬线大标题、短句；中部四件滚动列表；底部固定 `THE WHOLE LOOK`、总价、黑色 `ADD THE WHOLE LOOK` 胶囊。
- 每件：80×100 缩略图 + 序号/类别 kicker + 名称 + 描述 + 尺码胶囊 + 单价 + 右侧 `+ ADD` 按钮。全部为真实可点击状态。
- 选中尺码后加购按钮变 `ADDED`；同品同码禁用防重复，不同尺码独立购物车行；整套只补齐未加入的条目，重复点击幂等。

### 3 · 购物车

![SHOPPING BAG：Emerald in the Air 四件商品，小计 ¥2,560，数量增减和移除](docs/screenshot-cart.png)

- CART 角标 = 所有行数量之和；顶部标题 `SHOPPING BAG 04 PIECES`。
- 每行缩略图、所属 Look、尺码、名称、单价、`− n +` 数量胶囊、Remove。
- 小计动态计算；更新数量即时重算角标与小计。
- `localStorage` key `jacky-runway-cart-v1`；刷新后商品、尺码、数量恢复；损坏/旧数据自动消毒（不存在的 id、非法尺码丢弃、qty 钳制 1–9、重复 key 去重）。
- `PROCEED TO CHECKOUT` 点击仅显示 demo 提示，不打开支付、不虚构库存或订单。

### 4 · LOOKBOOK 四套画册

![LOOKBOOK：Four studies in contemporary ceremony. 2×2 四套三视图海报](docs/screenshot-lookbook.png)

- 顶部 `THE LOOKBOOK · SS 2026`，大衬线标题 + 右侧导语，2×2 白底大画幅。
- 每张卡片使用该套原始三视图作为海报；hover 图片轻微推近（1.022×，0.9s 无弹跳缓动），右下箭头描边圆。
- 卡片信息：编号、标题、类别、4 pieces、套价。点击打开同一套 THE EDIT。

### 5 · VIDEO STUDIO 白底校准

![VIDEO STUDIO：Brightness/Contrast 滑杆、RESET 1.04、本地影片拖放](docs/screenshot-studio.png)

- 右上滑杆图标打开/关闭；默认收起；纯白小面板带极细描边与柔和投影。
- Brightness / Contrast 默认 `1.04 / 1.04`，拖动即时改舞台 `filter: brightness() contrast()`，Reset 还原。
- 支持拖入或选择本地 MP4/WebM，以 `muted loop playsInline` 在舞台原地预览，不上传；悬停仍减速，暂停/继续仍响应。移除本地影片回到内置转台。
- 保留参考的 `mix-blend-mode: multiply` 做白底电影融合（本地视频）。

### 6 · 手机端

![手机 390×844：完整 JACKY RUNWAY 首屏](docs/screenshot-mobile.png)

- 390×844、360×780、1024×768、1440×900、1920×1080 全部 `scrollWidth === innerWidth`。
- 顶栏移动端：`RUNWAY LOOKBOOK` / 居中 `JACKY RUNWAY.` / 右侧 `CART 0` + 校准图标，三者不相撞。
- 转台 `height:min(46svh,394px)` 居中，Intro、当前 Look 信息与底部控件顺序流式重排；四个商品行与结账区在移动端抽屉内滚动且底部按钮吸底。
- 手机 390 宽度下分类胶囊单行完整显示，CASUAL 置灰；三个播控键居中右侧与计数/进度同排。

---

## 四、实现细节

### 目录（当前实际入口）

```text
src/
├── main.tsx                 # React entry（保持原项目）
├── App.tsx                  # 仅渲染 JackyApp
├── styles.css               # JACKY RUNWAY 全新纯白编辑/秀场/购物设计系统
└── jacky/
    ├── JackyApp.tsx          # Header / Runway / Bottom bar / THE EDIT / CART / Studio / Lookbook
    ├── TurntableModel.tsx    # 4 透明层实时剪影转台
    ├── looks.ts              # 4 Looks × 4 products、分类、套价、路径
    ├── cart.ts               # 纯购物车 reducer helpers + localStorage sanitize
    ├── relay.ts              # 双层接力纯函数时间线
    ├── useJackyClock.ts       # rAF 虚拟时钟 + 悬停平滑减速
    └── jacky.test.ts         # 新增 18 项数据/购物车/接力测试
scripts/
├── build_jacky_assets.py    # 四张三视图 → 36 个本地 WebP 素材
├── capture.mjs              # 最终 8 张 README 截图
└── serve.mjs                # 原有零依赖静态服务器（支持 Range，保留）
public/jacky/
├── looks/look-01…04/         # front/side/back/side-alt 透明 WebP + poster
└── products/look-01…04/      # piece-01…04.webp（160×200）
uploads/jacky-runway/         # 用户上传的四张原始三视图（不参与构建压缩）
docs/                         # 8 张最终截图
```

> 旧的校园 GitHub 作品集原型源码/测试仍留在 `src/components`、`src/lib` 等目录作为历史资产，但**当前 `App.tsx` 只导入 `jacky/JackyApp`，Vite 构建产物不包含旧 UI**；旧素材目录已从 `public` 清除，不再加载 Pexels 视频或旧用户自拍样例。保留旧纯函数测试是可选的回归资产，不影响 JACKY RUNWAY 页面。

### 双层接力算法（`src/jacky/relay.ts`）

```ts
LOOK_DURATION_MS = 11000
HANDOFF_RATIO = 0.75 → HANDOFF_MS = 8250，退出窗口 2750ms
START_AGE_MS = 6200     // 开场即 Look 01 的正面，且刚好满一个转台周期

getRelayFrame(elapsed, count) → {
  elapsedMs, currentIndex, currentAgeMs, currentProgress,
  layers: [{ index, cycle, ageMs, progress, phase, x, opacity, zIndex }]
}
```

- `motionFor(progress)`：生命周期前 75% 沿 `ENTRY_X=34 → HANDOFF_X=0` 缓缓向左漂移；前 5.5% 淡入；后 25% 沿 `0 → EXIT_X=-40` 以 easeInOutCubic 加速左移，最后 32% 窗口淡出。
- 每次 `getRelayFrame` 最多返回 2 层：若当前 Look 年龄 `< 2750ms`，加入上一代 `previousAge=8250+age`；两层按 zIndex 旧下新上。
- `timeForLook(i,count) = i × 8250`：手动上/下及分类切换后总让目标 Look 从自己正面开始，不继承上一套的半程相位。
- `advanceRelayClock` 以 τ=140ms 指数平滑趋近慢速 0.6 / 常速 1.0，帧间隔封顶120ms 防切后台跳帧。
- 单套筛选：UI 只画 `zIndex=2` 当前层并水平固定居中，相位用全局 elapsed+START_AGE 连续，避免同款重影。
- 实际页面没有任何 `<video>` 标签，除非用户主动拖入本地影片。

### 透明转台状态机（沿用并扩展前一轮的 `src/lib/turntable.ts`）

6.2 秒周期：Front 1.0s → 转体0.8s → Side0.5s → 转体0.8s → Back1.0s → 转体0.8s → Side alt0.5s → 转体0.8s。转体时两视图共同缩放到同一投影宽度（如 front→side 377→204），像素只在中间 8% 的极短窗口交叉溶解，其余是干净单个人物轮廓连续变化。所有 view 已透明底抠像，页面只用自然接触阴影，无矩形背景。

---

## 五、质量验收

### 自动测试：6 files · 105 tests passed

```text
✓ src/jacky/jacky.test.ts      18 tests  （新增：4 looks/16 products、分类节奏、动态总价、路径映射、购物车去重/整套补齐/数量/价格/损坏恢复、11s 时序、75%交接、旧层退出、最多两层、循环、jumpTo、单套过滤、平滑减速）
✓ src/lib/turntable.test.ts    11 tests  （转体轮廓插值、短溶入窗口、透明度守恒、中点对称）
✓ src/lib/runway-engine.test.ts 19 tests
✓ src/lib/github.test.ts       26 tests
✓ src/lib/looks.test.ts        21 tests
✓ src/lib/bag.test.ts          10 tests
```

`npm run build`：`tsc --noEmit` 无错误；Vite 7 生产构建成功（36 modules；JS gzip 约 78KB、CSS gzip 约 6KB）。

### 真实无头 Edge 回归（全部通过）

- **首屏**：标题 `Gilded in Bloom`、计数 `01/04`、CART `0`、4 张透明图 naturalWidth720/naturalHeight960；`<video>` 数量0；1440×900 无横向溢出；编辑信息块 x52–372 与转台 x499–1010 无重叠。
- **悬浮减速**：在同一800ms区间测底部进度 2.47%（正常）→ 1.42%（悬停）≈0.58×；`FREEZE & SHOP` 跟随光标可见；移出后恢复。
- **暂停/继续**：点击 `.jr-play` 后400ms内进度宽度与 transform 完全不变；再点继续变化。aria-label 正确切换 Play/Pause。
- **交接**：约2.05s 首次交接，DOM 两层：旧 `is-leaving` x≈负、opacity1；新 `is-current` x≈+31%、opacity 达1；两个视图同时完整可见，下方/左侧信息与计数已切换 Look02。约4.8s 后旧层移除只剩一层；四轮循环无空窗，层数始终1–2。
- **冻结 & 抽屉**：从移动中的舞台点击后底部进度和 transform 静止；`.jr-edit` 432px 右贴边；四行商品，缩略图全部160×200，焦点落关闭按钮；Esc 关闭后进度继续、焦点还回触发按钮。
- **尺码与加购**：选 M → `+ ADD` → 按钮变 `ADDED` 且 disabled，角标1；切 L →按钮恢复 `+ ADD` →再加角标2；`ADD THE WHOLE LOOK` 只补缺 →角标5、按钮变 `✓ ADDED TO CART`、再点幂等；选回/整单后抽屉保持冻结。
- **CART**：Look01 整套4件小计 ¥8,960；第一行数量 +1 →角标5、小计 ¥15,840；刷新后角标仍5、5行与数量2恢复；Remove 删除首行后角标3。Cart 打开时舞台同样冻结。
- **筛选**：OUTERWEAR → Emerald 单人 `01/01` 一层居中；EVENING → Gilded+Crimson `01/02`，Next → Crimson `02/02`；ALL → `01/04`；CASUAL disabled；无空列表。
- **LOOKBOOK**：4 张海报全部1204×904加载，卡片点击开对应 THE EDIT，Esc 返回。
- **VIDEO STUDIO**：打开/关闭可见；Brightness fill 1.12 → `.jr-stage` style 实时 `brightness(1.12)`；Reset → `brightness(1.04)`；Esc 收起。
- **响应式**：1920/1440/1024/390/360 都 `scrollWidth===innerWidth`；header 三个区域无重叠；手机字号/播控/缩略图布局正常。
- **减少动态效果**：`prefers-reduced-motion: reduce` 下初始进度不变、aria-label=`Play the runway`；点击后进度开始变化。
- **整轮浏览器错误0**；`npm run capture` 最终一轮 8 张截图全部生成并记录 zero browser errors。

---

## 六、如何替换／更新素材

- **换三视图**：将新的1204×904拼图或三张独立透明 PNG 放入 `uploads/jacky-runway/` 对应命名；按 `scripts/build_jacky_assets.py` 修改图尺寸/裁切坐标后 `python scripts/build_jacky_assets.py`。如果只有三张分开的透明 PNG，可直接覆盖 `public/jacky/looks/look-XX/{front,side,back}.webp`，并在 `src/jacky/looks.ts` 更新剪影宽度。
- **换真实走秀视频**：教程原方案是 `public/videos/look-01.webm` 等四个双层 `<video>`；当前舞台组件 `TurntableModel` 可替换为视频层，`relay.ts` 的层状态/timeForLook/悬停暂停逻辑可直接复用；VIDEO STUDIO 的本地影片预览已经演示了 `<video>` 的播放/暂停/倍速接线。
- **改品牌**：`index.html` title/meta、`src/jacky/JackyApp.tsx` 中 `JACKY RUNWAY` 文案、`public/favicon.svg`。
- **改商品/价格/尺码**：`src/jacky/looks.ts` 每个产品对象的 `name / kind / description / price / sizes / thumbnail`。合计自动重算，无需另改 UI。
- **调接力节奏**：`src/jacky/relay.ts` 中 `LOOK_DURATION_MS / HANDOFF_RATIO / START_AGE_MS / ENTRY_X / EXIT_X`；测试 `jacky.test.ts` 的常量断言相应更新。

---

## 七、已知边界

1. **没有真实 AI 走秀视频**：舞台上四位是四张静态三视图驱动的透明转台，转体是剪影宽度插值 + 极短溶入，不是神经元生成的行走视频；如果以“视频里真人自然迈步”为标准，这一层不等同教程成果。UI、接力、电商交互与教程一致。
2. 两位男模与两位女模是**同一张参考图里的不同角色**，不存在跨 Look 的同一个人连续转身；每个 Look 单独三视图归一化，侧面另一侧为水平镜像，背部花纹不会完全真实呈现背面的另一侧（素材只有一张侧图）。
3. 部分商品缩略图是从三视图局部裁出的商品细节，不是单独的商业产品白底摄影；例如手套、鞋履等局部清晰度受原上传图分辨率（1204×904 拼图）限制。
4. 价格为演示 CNY，16 件商品设置与命名是本实现按教程“1主服+3配饰/鞋履”思路配置；不是原教程作者的 SKU 或真实可下单商品。
5. 购物车只在当前浏览器 localStorage，无登录、无后端、无支付/库存接口；剪贴板/隐私模式配额异常时降级为内存购物车。
6. 原飞书文档是外链第三方内容，仅作为产品/UI规格参考，本项目未复制其受版权保护的图片或完整教程正文；四张模特素材由你提供。

---

## 八、许可与素材来源

- 代码与设计实现：MIT（保留原项目 [LICENSE](LICENSE)）。
- 视觉规格参考：[JACKY_RUNWAY_AI连续走秀电商网页实战教程](https://my.feishu.cn/docx/SGWDd1PAJo7brZxZmK8cuzaanWg) · 品牌命名/版式/交互均按该教程公开页面所示内容致敬复刻；原品牌归原作者所有，若要商用发布请替换你自己的品牌名与素材。
- 四套人物/服装三视图：**你本次上传的素材**（原始在 `uploads/jacky-runway/`），仅本地加工与本地项目使用；本项目未上传至任何第三方。若要公开推送，请确认你有权发布这些图片。
- 旧版原型源码、部分依赖测试文件仅作历史保留，不参与当前页面渲染。
- 依赖：React、Vite、TypeScript、Vitest（开发/测试）；Pillow + NumPy 仅用于离线素材处理，不进入网页运行依赖。

> **你打开 http://127.0.0.1:4188 看到的应当是 JACKY RUNWAY，而不是之前的 OPEN RUNWAY。** 第一屏 `SEASON 2026 · Motion to Wardrobe.`，金衣模特正面；2秒后金色从左侧退后，绿色男模从右侧入画，左侧文案变为 `02 Emerald in the Air · Outerwear · 4 pieces · ¥2,560`。
