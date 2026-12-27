import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 18, ...props }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    focusable: "false" as const,
    ...props,
  };
}

export const ArrowUpRight = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M7 17 17 7M8 7h9v9" />
  </svg>
);

export const ArrowLeft = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="m14.5 6-6 6 6 6" />
  </svg>
);

export const ArrowRight = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="m9.5 6 6 6-6 6" />
  </svg>
);

export const Plus = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const Check = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="m5 12.5 4.3 4.3L19 7" />
  </svg>
);

export const Close = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="m6 6 12 12M18 6 6 18" />
  </svg>
);

export const Play = (p: IconProps) => (
  <svg {...base(p)} fill="currentColor" stroke="none">
    <path d="M8.2 5.4v13.2c0 .8.9 1.3 1.6.9l10-6.6a1 1 0 0 0 0-1.7l-10-6.6c-.7-.4-1.6.1-1.6.8z" />
  </svg>
);

export const Pause = (p: IconProps) => (
  <svg {...base(p)} fill="currentColor" stroke="none">
    <rect x="6.5" y="5" width="4.2" height="14" rx="1.1" />
    <rect x="13.3" y="5" width="4.2" height="14" rx="1.1" />
  </svg>
);

export const Sliders = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 7h7M15 7h5M4 17h3M11 17h9M4 12h2M10 12h10" />
    <circle cx="13" cy="7" r="2" />
    <circle cx="9" cy="17" r="2" />
    <circle cx="7" cy="12" r="2" />
  </svg>
);

export const Bag = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M5 8.5h14l-1 11.5H6L5 8.5z" />
    <path d="M9 9V6.5a3 3 0 0 1 6 0V9" />
  </svg>
);

export const External = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M13 5h6v6M19 5l-8 8" />
    <path d="M18 14v3.5A1.5 1.5 0 0 1 16.5 19h-9A1.5 1.5 0 0 1 6 17.5v-9A1.5 1.5 0 0 1 7.5 7H11" />
  </svg>
);

export const Trash = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4.5 7h15M9.5 7V5h5v2M6.5 7l1 12h9l1-12M10 10.5v5M14 10.5v5" />
  </svg>
);

export const Refresh = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M20 11a8 8 0 0 0-14-5L4 8M4 4v4h4M4 13a8 8 0 0 0 14 5l2-2M20 20v-4h-4" />
  </svg>
);

export const Copy = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="8" y="8" width="11" height="12" rx="2" />
    <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2" />
  </svg>
);

export const Loader = (p: IconProps) => (
  <svg {...base(p)} className="spin">
    <path d="M12 3a9 9 0 1 0 9 9" />
  </svg>
);
