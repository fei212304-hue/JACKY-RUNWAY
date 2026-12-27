import type { Category, PieceKind } from "../lib/types";

export interface CuratedPiece {
  slug: string;
  kind: PieceKind;
  kicker: string;
  title: string;
  description: string;
  /** Filled with the real repository URL when a Look is built. */
  link?: "repo" | "readme" | "homepage";
  linkLabel?: string;
}

export interface CuratedLook {
  category: Category;
  /** One-line editorial subtitle for the runway column. */
  tagline: string;
  pieces: CuratedPiece[];
}

/**
 * Editorial layer for the bundled class snapshot (@fei212304-hue).
 * Every factual claim below comes from the public repository metadata or README
 * captured on 2026-12-25. GitHub data itself lives in github-snapshot.json.
 */
export const CURATED_LOOKS: Record<string, CuratedLook> = {
  CartCompare: {
    category: "WEB",
    tagline: "把「到手价」算成一笔明白账",
    pieces: [
      {
        slug: "source",
        kind: "SOURCE",
        kicker: "THE SOURCE · 01",
        title: "CartCompare 全栈源码",
        description: "Vue 3 + TypeScript 前端，Django REST Framework 后端；前后端分目录维护，前端类型检查与生产构建均已通过。",
        link: "repo",
        linkLabel: "查看 GitHub 仓库",
      },
      {
        slug: "readme",
        kind: "README",
        kicker: "THE GUIDE · 02",
        title: "用两个终端，把它跑起来",
        description: "README 给出 Windows 下完整启动命令：先起 Django API，再运行 Vite；另附后端、前端与 43 项纯业务逻辑测试的验证方式。",
        link: "readme",
        linkLabel: "阅读 README",
      },
      {
        slug: "runbook",
        kind: "RUN",
        kicker: "THE RUNBOOK · 03",
        title: "本地运行 · 暂无公开演示",
        description: "项目需要前后端两个进程配合。先克隆仓库按 README 启动，再从粘贴商品链接、确认规格与售价开始体验。",
        link: "repo",
        linkLabel: "获取运行说明",
      },
      {
        slug: "takeaway",
        kind: "NOTE",
        kicker: "THE TAKEAWAY · 04",
        title: "钱，要用 Decimal 算",
        description: "金额用 Python Decimal 计算、接口统一输出两位小数字符串；同时明确区分链接解析、用户确认价与授权数据。",
      },
    ],
  },
  "data-clean-dashboard": {
    category: "DATA",
    tagline: "把脏表格洗成一张会说话的看板",
    pieces: [
      {
        slug: "source",
        kind: "SOURCE",
        kicker: "THE SOURCE · 01",
        title: "单文件离线看板生成器",
        description: "一个约 5.2 MB 的 dashboard-web.html，内嵌表格解析与图表库；双击打开、断网也能用。",
        link: "repo",
        linkLabel: "查看 GitHub 仓库",
      },
      {
        slug: "demo",
        kind: "DEMO",
        kicker: "THE DEMO · 02",
        title: "上传 Excel / CSV，直接生成看板",
        description: "在浏览器本地自动识别字段并完成清洗与描述统计，数据不会上传到任何服务器；可导出高清 PNG 与清洗后的数据。",
        link: "homepage",
        linkLabel: "打开在线演示",
      },
      {
        slug: "report",
        kind: "OUTPUT",
        kicker: "THE OUTPUT · 03",
        title: "可复核的数据清洗全流程报告",
        description: "1010 行 × 17 列的清洗结果，附缺失值统计、异常值清单、操作记录与 8 张图表——处理过程完整透明。",
        link: "readme",
        linkLabel: "查看报告说明",
      },
      {
        slug: "takeaway",
        kind: "NOTE",
        kicker: "THE TAKEAWAY · 04",
        title: "自动清洗，也要解释清楚",
        description: "重复行只留首次；数值缺失用该列中位数；主指标按 IQR 1.5× 法则识别异常值。最后记得写明：教学模拟数据不构成真实商业洞察。",
      },
    ],
  },
  "cbec-announcement-miner": {
    category: "RESEARCH",
    tagline: "从公告文本里，挖出一个可复现的研究变量",
    pieces: [
      {
        slug: "source",
        kind: "SOURCE",
        kicker: "THE SOURCE · 01",
        title: "五步可复现文本挖掘管线",
        description: "抓公告目录 → 分层筛选 → 下载并转文本 → 两档文本判定 → 并入公司-年度面板；每一步都可断点续跑。",
        link: "repo",
        linkLabel: "查看 GitHub 仓库",
      },
      {
        slug: "demo",
        kind: "RUN",
        kicker: "THE DEMO · 02",
        title: "两秒离线验证方法",
        description: "运行 python demo.py，用 example/ 里的 18 篇真实公告跑通第 4、5 步，并自动比对预存结果。",
        link: "readme",
        linkLabel: "查看快速开始",
      },
      {
        slug: "data",
        kind: "DATA",
        kicker: "THE DATA · 03",
        title: "18 篇公告 + 45 家公司的小样本",
        description: "示例数据让你不联网也能验证方法。全量实测覆盖 2007–2024 年、约 2.5 万篇公告与 2367 家公司，完整运行约 25 分钟。",
        link: "readme",
        linkLabel: "了解数据与实测",
      },
      {
        slug: "takeaway",
        kind: "NOTE",
        kicker: "THE TAKEAWAY · 04",
        title: "把「是否开展」写成 0 / 1",
        description: "首次在业务类公告中正面披露跨境电商业务的年份，记为首次披露年份；当年及以后 CBEC = 1，并区分严格 / 宽松两档口径。",
      },
    ],
  },
  "did-policy-toolkit": {
    category: "RESEARCH",
    tagline: "把政策冲击，做成一张可复用的 DID 工作流",
    pieces: [
      {
        slug: "source",
        kind: "SOURCE",
        kicker: "THE SOURCE · 01",
        title: "Python + Stata 双实现",
        description: "数据合并、政策虚拟变量、事件研究、口径诊断、异质性检验、三线表导出等 7 个模块；可变参数集中在 src/config.py。",
        link: "repo",
        linkLabel: "查看 GitHub 仓库",
      },
      {
        slug: "demo",
        kind: "DEMO",
        kicker: "THE DEMO · 02",
        title: "打开工具包在线展示页",
        description: "GitHub Pages 上的项目展示与说明，先看全貌，再决定从哪一个研究环节开始读代码。",
        link: "homepage",
        linkLabel: "打开在线展示页",
      },
      {
        slug: "docs",
        kind: "README",
        kicker: "THE GUIDE · 03",
        title: "DID 实证的 6 个坑与验证方法",
        description: "换数据、换被解释变量只需改配置，不用改功能源码；文档还把从平行趋势到口径诊断的易错点写成了可检查的步骤。",
        link: "readme",
        linkLabel: "阅读 README",
      },
      {
        slug: "takeaway",
        kind: "NOTE",
        kicker: "THE TAKEAWAY · 04",
        title: "先做口径诊断，再谈显著性",
        description: "用 7 种被解释变量口径做敏感性矩阵，挑经济含义最干净的口径，而不是挑最显著的那一个。",
      },
    ],
  },
  "ecom-roi-calculator": {
    category: "GROWTH",
    tagline: "把到手价、实收与保本 ROI 一次算清",
    pieces: [
      {
        slug: "source",
        kind: "SOURCE",
        kicker: "THE SOURCE · 01",
        title: "离线网页 + Python 命令行",
        description: "零第三方依赖：Python 只用标准库，网页端是可直接双击的 index.html；两边使用同一套计算口径。",
        link: "repo",
        linkLabel: "查看 GitHub 仓库",
      },
      {
        slug: "demo",
        kind: "DEMO",
        kicker: "THE DEMO · 02",
        title: "打开保本 ROI 计算器",
        description: "改价格、成本、优惠与退货率就自动重算：买家到手价、商家实收、单均期望贡献与保本 ROI。可打印或存为 PDF。",
        link: "homepage",
        linkLabel: "打开在线演示",
      },
      {
        slug: "docs",
        kind: "README",
        kicker: "THE GUIDE · 03",
        title: "把平台费率写成可审计规则",
        description: "淘宝 / 拼多多的费率规则存在带生效日期与官方来源的 TOML 文件里；平台改规则只改数据，不用重写计算逻辑。",
        link: "readme",
        linkLabel: "阅读规则与假设",
      },
      {
        slug: "takeaway",
        kind: "NOTE",
        kicker: "THE TAKEAWAY · 04",
        title: "保本 ROI 要算上退货损失",
        description: "把退货率、仅退款率折成单均期望贡献：天猫女装示例从只看成交单的 1.68，变成计入售后后的 2.26。",
      },
    ],
  },
  "a-share-panel-regression": {
    category: "DATA",
    tagline: "从 Stata 面板，走到毕业论文级三线表",
    pieces: [
      {
        slug: "source",
        kind: "SOURCE",
        kicker: "THE SOURCE · 01",
        title: "五步分步脚本 · 中文注释",
        description: "读取 .dta → 描述统计 → 缺失值与相关性 → 双向固定效应回归 → 输出 Word 三线表，每一步都讲清原理。",
        link: "repo",
        linkLabel: "查看 GitHub 仓库",
      },
      {
        slug: "runbook",
        kind: "RUN",
        kicker: "THE RUNBOOK · 02",
        title: "从 00_环境准备.py 开始",
        description: "工具面向零编程基础的同学：先检查环境，再按编号依次运行脚本；换研究问题只要改数据路径和变量。",
        link: "readme",
        linkLabel: "查看运行步骤",
      },
      {
        slug: "output",
        kind: "OUTPUT",
        kicker: "THE OUTPUT · 03",
        title: "国标三线表，一次生成",
        description: "5 个模型并列、两级表头、显著性星号与标准误同格；宋体 + Times New Roman，表注、样本量与 R² 行齐全。",
        link: "readme",
        linkLabel: "查看三线表示例",
      },
      {
        slug: "takeaway",
        kind: "NOTE",
        kicker: "THE TAKEAWAY · 04",
        title: "把不同固定效应并排比较",
        description: "混合 OLS、仅年份 FE、仅企业 FE、双向 FE、换被解释变量共 5 列一起呈现；进阶思考：面板结论也要讨论稳健性。",
      },
    ],
  },
  "python-data-workbench": {
    category: "TOOLS",
    tagline: "给本科生的一间可复现 Python 数据分析工作台",
    pieces: [
      {
        slug: "source",
        kind: "SOURCE",
        kicker: "THE SOURCE · 01",
        title: "项目内 .venv + 锁定依赖",
        description: "把库装进项目自己的虚拟环境，用 requirements.txt 锁定版本；不污染系统 Python，换机器照着重建。",
        link: "repo",
        linkLabel: "查看 GitHub 仓库",
      },
      {
        slug: "demo",
        kind: "DATA",
        kicker: "THE DEMO · 02",
        title: "上证指数与问卷分析示例",
        description: "联网即可跑的单指数、多指数对比；问卷描述统计与信效度脚本需要你提供本地 Excel / CSV 数据。",
        link: "readme",
        linkLabel: "查看示例说明",
      },
      {
        slug: "docs",
        kind: "README",
        kicker: "THE GUIDE · 03",
        title: "Windows 踩坑记录与复现笔记",
        description: "四种运行方式、装了哪些库、新手必踩的坑、环境自检与换机重装步骤，都写在一份可搜索的 README 里。",
        link: "readme",
        linkLabel: "阅读 README",
      },
      {
        slug: "takeaway",
        kind: "NOTE",
        kicker: "THE TAKEAWAY · 04",
        title: "把排错过程沉淀成技能文档",
        description: "环境问题不只解决一次：把现象、原因、命令与验证方式写下来，下一次遇到时它就是可复用的工具。",
      },
    ],
  },
};

/** Editorial order for the bundled demonstration. */
export const CURATED_ORDER = [
  "CartCompare",
  "data-clean-dashboard",
  "cbec-announcement-miner",
  "did-policy-toolkit",
  "ecom-roi-calculator",
  "a-share-panel-regression",
  "python-data-workbench",
] as const;
