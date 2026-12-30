import clsx from "clsx";
import type { ReactNode } from "react";
import type { Category, Picture } from "@/lib/tools";

const DARK = "#2a2d3a";
const STEEL = "#aeb6c2";

// Decorative: every place that shows a drawing also shows the tool's name.
export const PICTURES: Record<
  Picture,
  { label: string; background: string; drawing: ReactNode }
> = {
  drill: {
    label: "Drill",
    background: "#bfe6ee",
    drawing: (
      <>
        <rect x="14" y="51" width="34" height="5" rx="2" fill={STEEL} />
        <path d="M42 47l22-8v29l-22-8z" fill={DARK} />
        <rect x="60" y="33" width="92" height="41" rx="13" fill="#1f7a8c" />
        <rect
          x="74"
          y="41"
          width="50"
          height="6"
          rx="3"
          fill="#fff"
          opacity=".45"
        />
        <rect x="138" y="39" width="20" height="29" rx="7" fill={DARK} />
        <path d="M103 70h34l7 45h-34z" fill="#1f7a8c" />
        <path d="M96 74h11l4 19h-8c-5 0-7-9-7-19z" fill="#f05d3b" />
        <rect x="96" y="112" width="60" height="23" rx="6" fill={DARK} />
        <rect x="104" y="119" width="22" height="5" rx="2" fill="#ffd84d" />
      </>
    ),
  },
  washer: {
    label: "Pressure washer",
    background: "#cbdcff",
    drawing: (
      <>
        <path
          d="M126 66c40-30 56 20 32 42s-10 28 18 24"
          fill="none"
          stroke={DARK}
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M74 42V16h42v26"
          fill="none"
          stroke={DARK}
          strokeWidth="8"
          strokeLinejoin="round"
        />
        <rect x="58" y="38" width="74" height="84" rx="16" fill="#ffc531" />
        <rect x="70" y="52" width="50" height="24" rx="7" fill={DARK} />
        <circle cx="83" cy="64" r="6" fill="#fff" />
        <rect x="96" y="60" width="17" height="8" rx="4" fill="#f05d3b" />
        <rect x="70" y="88" width="50" height="6" rx="3" fill="#d99a00" />
        <rect x="70" y="100" width="50" height="6" rx="3" fill="#d99a00" />
        <circle cx="66" cy="124" r="15" fill={DARK} />
        <circle cx="66" cy="124" r="6" fill={STEEL} />
        <circle cx="124" cy="124" r="15" fill={DARK} />
        <circle cx="124" cy="124" r="6" fill={STEEL} />
        <path
          d="M14 104l34-54"
          stroke={DARK}
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M40 62l12 8"
          stroke="#f05d3b"
          strokeWidth="9"
          strokeLinecap="round"
        />
      </>
    ),
  },
  tent: {
    label: "Tent",
    background: "#cfeccb",
    drawing: (
      <>
        <path
          d="M100 24L12 128M100 24l88 104"
          stroke={DARK}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path d="M100 26l72 100H28z" fill="#f0653f" />
        <path d="M100 26l72 100h-34z" fill="#c9472a" />
        <path d="M100 56l30 70H70z" fill={DARK} />
        <path d="M100 56L70 126h-8l24-60z" fill="#ffd9a8" />
        <path d="M100 56l30 70h8l-24-60z" fill="#ffd9a8" />
        <ellipse cx="100" cy="129" rx="92" ry="6" fill="#4c9a5b" />
      </>
    ),
  },
  mixer: {
    label: "Mixer",
    background: "#ffd3dc",
    drawing: (
      <>
        <rect x="44" y="121" width="116" height="13" rx="6" fill="#d94a6a" />
        <path d="M118 52h32l6 72h-38z" fill="#d94a6a" />
        <rect x="40" y="26" width="114" height="40" rx="20" fill="#ef6a87" />
        <rect
          x="58"
          y="35"
          width="56"
          height="6"
          rx="3"
          fill="#fff"
          opacity=".5"
        />
        <circle cx="134" cy="46" r="8" fill="#fff" />
        <path d="M76 64v26" stroke={DARK} strokeWidth="6" />
        <path d="M42 78h70c0 30-13 43-35 43s-35-13-35-43z" fill="#e9eef4" />
        <path d="M96 78h16c0 30-13 43-35 43 14-6 19-20 19-43z" fill={STEEL} />
        <rect x="38" y="74" width="78" height="7" rx="3" fill="#fff" />
      </>
    ),
  },
  ladder: {
    label: "Ladder",
    background: "#d6e8ff",
    drawing: (
      <>
        <path
          d="M104 18l42 116M120 18l42 116"
          stroke="#b87512"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M92 18L50 134M112 18L98 134"
          stroke="#f0a020"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M84 42h24M76 64h29M68 86h34M60 108h40"
          stroke={DARK}
          strokeWidth="7"
          strokeLinecap="round"
        />
        <rect x="84" y="10" width="42" height="13" rx="5" fill="#f05d3b" />
      </>
    ),
  },
  spade: {
    label: "Spade and fork",
    background: "#e8dcc8",
    drawing: (
      <>
        <path d="M66 20v64" stroke="#c98644" strokeWidth="9" />
        <path d="M52 14h28v12H52z" fill={DARK} />
        <path
          d="M46 80h40v22c0 20-12 30-20 38-8-8-20-18-20-38z"
          fill="#5a7bd8"
        />
        <path d="M66 82v50" stroke="#3d59ab" strokeWidth="4" />
        <path d="M136 20v60" stroke="#c98644" strokeWidth="9" />
        <path d="M122 14h28v12h-28z" fill={DARK} />
        <path
          d="M114 134V84h44v50M136 80v54"
          fill="none"
          stroke="#4d9a5c"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  saw: {
    label: "Saw",
    background: "#ffd9b8",
    drawing: (
      <>
        <circle cx="92" cy="84" r="46" fill={STEEL} />
        <circle
          cx="92"
          cy="84"
          r="46"
          fill="none"
          stroke="#76808f"
          strokeWidth="7"
          strokeDasharray="6 5"
        />
        <circle cx="92" cy="84" r="9" fill={DARK} />
        <path d="M40 82a52 52 0 01104 0z" fill="#2f9e6e" />
        <path
          d="M104 36h38c20 0 28 12 28 26v18h-22V66c0-7-4-9-10-9h-34z"
          fill={DARK}
        />
        <rect x="96" y="62" width="52" height="28" rx="9" fill="#25805a" />
        <rect
          x="106"
          y="70"
          width="26"
          height="6"
          rx="3"
          fill="#fff"
          opacity=".5"
        />
        <rect x="26" y="96" width="152" height="9" rx="4" fill={DARK} />
      </>
    ),
  },
  stove: {
    label: "Stove",
    background: "#dcd3ff",
    drawing: (
      <>
        <rect x="26" y="96" width="148" height="32" rx="9" fill="#3f8fd2" />
        <circle cx="58" cy="112" r="8" fill="#fff" />
        <circle cx="142" cy="112" r="8" fill="#fff" />
        <path
          d="M44 96h48M112 96h44"
          stroke={DARK}
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M56 92c-6-9 5-11 4-20 8 6 9 14 6 20zM72 92c-6-8 4-10 3-17 8 5 8 12 5 17z"
          fill="#ff8a2a"
        />
        <path
          d="M106 52h56v28c0 8-5 12-12 12h-32c-7 0-12-4-12-12z"
          fill="#f05d3b"
        />
        <rect x="100" y="46" width="68" height="9" rx="4" fill={DARK} />
        <path
          d="M168 62h20"
          stroke={DARK}
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M124 38c-5-7 5-9 0-17M142 38c-5-7 5-9 0-17"
          stroke="#fff"
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
        />
      </>
    ),
  },
  hammer: {
    label: "Hammer",
    background: "#ffe3c4",
    drawing: (
      <>
        <path d="M92 54h20l6 78c0 6-3 9-8 9H94c-5 0-8-3-8-9z" fill="#e08a3c" />
        <path d="M89 98h26l3 34c0 6-3 9-8 9H94c-5 0-8-3-8-9z" fill={DARK} />
        <path d="M60 22h66v36H60c-4 0-6-3-6-7V29c0-4 2-7 6-7z" fill="#76808f" />
        <path d="M124 24c22 0 36 10 44 32-14-10-26-10-44-6z" fill="#76808f" />
        <rect x="42" y="18" width="18" height="44" rx="5" fill={DARK} />
        <rect
          x="66"
          y="29"
          width="50"
          height="6"
          rx="3"
          fill="#fff"
          opacity=".45"
        />
      </>
    ),
  },
  wrench: {
    label: "Wrench",
    background: "#ffd6d3",
    drawing: (
      <>
        <path
          d="M76 52l60 58"
          stroke="#d94a4a"
          strokeWidth="26"
          strokeLinecap="round"
        />
        <circle cx="68" cy="44" r="29" fill="#d94a4a" />
        <path
          d="M68 44L34 32 56 4z"
          fill="#ffd6d3"
          stroke="#ffd6d3"
          strokeWidth="10"
          strokeLinejoin="round"
        />
        <circle cx="136" cy="110" r="6" fill="#fff" />
        <path
          d="M88 63l34 33"
          stroke="#fff"
          strokeWidth="5"
          opacity=".45"
          strokeLinecap="round"
        />
      </>
    ),
  },
  sander: {
    label: "Sander",
    background: "#e4d8fb",
    drawing: (
      <>
        <path
          d="M128 60c30 0 44 8 46 30"
          fill="none"
          stroke={DARK}
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path d="M56 88V58c0-20 16-32 40-32s40 12 40 32v30z" fill="#7a55c7" />
        <path d="M66 46c4-10 14-14 30-14s26 4 30 14z" fill={DARK} />
        <rect
          x="72"
          y="60"
          width="48"
          height="7"
          rx="3"
          fill="#fff"
          opacity=".5"
        />
        <rect x="48" y="86" width="96" height="16" rx="7" fill={DARK} />
        <rect x="42" y="104" width="108" height="11" rx="4" fill="#e0a04b" />
        <path
          d="M52 121h88"
          stroke="#e0a04b"
          strokeWidth="4"
          strokeDasharray="3 9"
          strokeLinecap="round"
        />
      </>
    ),
  },
  strimmer: {
    label: "Trimmer",
    background: "#d5efcb",
    drawing: (
      <>
        <path
          d="M150 34L62 112"
          stroke={DARK}
          strokeWidth="7"
          strokeLinecap="round"
        />
        <rect x="128" y="14" width="50" height="34" rx="11" fill="#f05d3b" />
        <rect
          x="138"
          y="23"
          width="26"
          height="6"
          rx="3"
          fill="#fff"
          opacity=".5"
        />
        <path
          d="M112 68l-16-22"
          stroke={DARK}
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M84 46h22"
          stroke={DARK}
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path d="M34 116c2-20 18-30 40-26l10 26z" fill="#ffc531" />
        <rect x="48" y="114" width="26" height="11" rx="5" fill={DARK} />
        <path d="M20 126h82" stroke="#f05d3b" strokeWidth="3" />
        <path
          d="M14 138l5-14 5 14M32 138l4-10 5 10M92 138l5-12 5 12M112 138l5-18 6 18M134 138l5-14 5 14"
          fill="#4c9a5b"
        />
      </>
    ),
  },
  barrow: {
    label: "Wheelbarrow",
    background: "#ffe9a8",
    drawing: (
      <>
        <path
          d="M182 50l-52 12"
          stroke="#c98644"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M130 92l18 40M52 96l70 10"
          stroke={DARK}
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path d="M34 44h112l-22 54H66z" fill="#3b9b6d" />
        <path d="M34 44h112l-3 9H38z" fill="#27764f" />
        <path d="M58 44c4-16 18-20 28-12 10-14 32-8 36 12z" fill="#8a5a36" />
        <circle cx="52" cy="116" r="20" fill={DARK} />
        <circle cx="52" cy="116" r="8" fill={STEEL} />
      </>
    ),
  },
  shears: {
    label: "Shears",
    background: "#d3e9f7",
    drawing: (
      <>
        <path
          d="M94 78L36 14c-6 16 0 34 12 46l40 34zM106 78l58-64c6 16 0 34-12 46l-40 34z"
          fill={STEEL}
        />
        <path
          d="M92 82l-34 52M108 82l34 52"
          stroke="#e2574c"
          strokeWidth="13"
          strokeLinecap="round"
        />
        <circle cx="100" cy="80" r="9" fill={DARK} />
      </>
    ),
  },
  pasta: {
    label: "Pasta machine",
    background: "#ffe9a8",
    drawing: (
      <>
        <path
          d="M146 52h22v26"
          fill="none"
          stroke={DARK}
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <circle cx="168" cy="82" r="8" fill="#d94a4a" />
        <path d="M50 36h100v56H50z" fill="#c3ccd8" />
        <path d="M42 24h116l-8 16H50z" fill="#8e99a8" />
        <rect x="60" y="50" width="80" height="11" rx="5" fill={DARK} />
        <rect x="60" y="68" width="80" height="11" rx="5" fill={DARK} />
        <path
          d="M68 90c0 18-8 20-8 40M80 90c0 18-5 22-5 42M92 90v43M104 90v43M116 90c0 18 5 22 5 42M128 90c0 18 8 20 8 40"
          stroke="#f0b429"
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
        />
      </>
    ),
  },
  toolbox: {
    label: "Toolbox",
    background: "#d9f0e6",
    drawing: (
      <>
        <path
          d="M72 48V30h56v18"
          fill="none"
          stroke={DARK}
          strokeWidth="9"
          strokeLinejoin="round"
        />
        <rect x="24" y="46" width="152" height="82" rx="11" fill="#e2574c" />
        <path
          d="M24 76h152v-19c0-6-5-11-11-11H35c-6 0-11 5-11 11z"
          fill="#c23f35"
        />
        <rect x="24" y="74" width="152" height="6" fill={DARK} />
        <rect x="54" y="66" width="18" height="24" rx="4" fill="#ffd84d" />
        <rect x="128" y="66" width="18" height="24" rx="4" fill="#ffd84d" />
      </>
    ),
  },
};

// Signed-out visitors only get a tool's name and category, so the public page
// uses one drawing per category.
export const CATEGORY_PICTURE: Record<Category, Picture> = {
  power_tools: "drill",
  hand_tools: "hammer",
  garden: "spade",
  kitchen: "mixer",
  camping: "tent",
  other: "toolbox",
};

type PictureProps = {
  of: Picture;
  className?: string;
};

export function Drawing({ of, className = "size-full" }: PictureProps) {
  return (
    <svg className={className} viewBox="0 0 200 150" aria-hidden="true">
      {PICTURES[of].drawing}
    </svg>
  );
}

export function ToolPicture({ of, className }: PictureProps) {
  return (
    <div
      className={clsx("overflow-hidden", className)}
      style={{ background: PICTURES[of].background }}
    >
      <Drawing of={of} />
    </div>
  );
}
