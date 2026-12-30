import type { ReactNode } from "react";

export type SceneArt = "peaks" | "coast" | "dunes" | "city" | "forest" | "island" | "temple" | "aurora";

interface Art {
  sky: readonly [string, string];
  sun?: readonly [x: number, y: number, r: number, color: string];
  land: ReactNode;
}

/** Simple layered landscapes, drawn on a 300 × 400 canvas. */
const ART: Record<SceneArt, Art> = {
  temple: {
    sky: ["#f7b9a1", "#fbe3c8"],
    sun: [210, 120, 44, "#e5533d"],
    land: (
      <>
        <path d="M0 250 Q70 190 150 235 T300 215 V400 H0Z" fill="#d98a86" />
        <path d="M58 218 Q150 236 242 218 L236 236 H64Z M74 250 H226 V262 H74Z M88 236 H104 V400 H88Z M196 236 H212 V400 H196Z" fill="#a82a2a" />
        <path d="M0 345 Q150 300 300 350 V400 H0Z" fill="#5a2338" />
      </>
    ),
  },
  peaks: {
    sky: ["#6fb7c9", "#e6efd9"],
    sun: [80, 90, 26, "#fff4c9"],
    land: (
      <>
        <path d="M0 260 L70 150 L120 215 L190 100 L300 265 V400 H0Z" fill="#4d7f92" />
        <path d="M190 100 L222 148 L198 140 L184 156 L166 140Z M70 150 L88 174 L70 170 L56 172Z" fill="#fff" />
        <path d="M0 300 L90 235 L170 300 L240 250 L300 295 V400 H0Z" fill="#2f6a5c" />
        <path d="M0 345 Q120 310 300 350 V400 H0Z" fill="#c9a23f" />
      </>
    ),
  },
  city: {
    sky: ["#f3c26b", "#fbe9cf"],
    sun: [228, 90, 30, "#fff"],
    land: (
      <>
        <path d="M0 230 H50 V200 H95 V240 H140 V190 L165 170 L190 190 V230 H240 V205 H300 V400 H0Z" fill="#e79a6c" />
        <path d="M0 290 L35 262 L70 290 V275 L110 248 L150 275 V300 L190 270 L230 300 V280 L265 256 L300 280 V400 H0Z" fill="#c2491f" />
        <path d="M20 310 h16 v24 h-16z M85 300 h16 v24 h-16z M118 300 h16 v24 h-16z M182 320 h16 v24 h-16z M250 305 h16 v24 h-16z" fill="#fbe9cf" />
        <path d="M0 370 H300 V400 H0Z" fill="#0f7f86" />
      </>
    ),
  },
  dunes: {
    sky: ["#3d2a5c", "#ef8a5a"],
    sun: [110, 170, 34, "#ffe0a3"],
    land: (
      <>
        <path d="M0 250 Q90 190 170 240 T300 220 V400 H0Z" fill="#d9713a" />
        <path d="M0 310 Q110 230 190 290 Q240 325 300 280 V400 H0Z" fill="#b34c26" />
        <path d="M0 360 Q130 280 300 370 V400 H0Z" fill="#6e2720" />
      </>
    ),
  },
  forest: {
    sky: ["#c5d8d3", "#f2f0e2"],
    land: (
      <>
        <path d="M0 220 L80 150 L110 175 L150 130 L215 190 L300 165 V400 H0Z" fill="#7da39c" />
        <path d="M0 270 Q150 235 300 275 V400 H0Z" fill="#3f7f86" />
        <path d="M0 400 V290 L20 240 L40 290 L62 225 L88 300 L110 260 L130 400Z M180 400 L200 270 L222 310 L246 230 L270 300 L285 255 L300 290 V400Z" fill="#143f38" />
        <path d="M0 372 Q150 345 300 375 V400 H0Z" fill="#0b2a26" />
      </>
    ),
  },
  aurora: {
    sky: ["#101c3d", "#1f4a63"],
    land: (
      <>
        <path d="M-20 140 Q80 40 160 120 T320 70 V120 Q230 190 150 170 T-20 220Z" fill="#46d6a0" opacity=".55" />
        <path d="M-20 90 Q100 20 180 80 T320 30 V60 Q220 130 150 115 T-20 150Z" fill="#8d7be8" opacity=".5" />
        <path d="M0 290 L70 245 L130 285 L200 230 L300 290 V400 H0Z" fill="#0c1a2c" />
        <path d="M0 330 Q150 310 300 335 V400 H0Z" fill="#2c6f86" />
        <path d="M205 300 L217 262 L230 304Z M236 310 L246 276 L258 312Z" fill="#070f1b" />
      </>
    ),
  },
  island: {
    sky: ["#9fd3cf", "#f4efd8"],
    sun: [70, 100, 24, "#f6a15b"],
    land: (
      <>
        <path d="M150 280 Q155 170 195 165 Q235 170 240 280Z M20 280 Q30 200 60 198 Q92 205 96 280Z" fill="#6fa58d" />
        <path d="M0 275 H300 V400 H0Z" fill="#1d8a8a" />
        <path d="M205 300 Q215 205 260 200 Q310 210 320 300Z" fill="#2c6b52" />
        <path d="M70 335 Q105 352 145 335 L138 350 H78Z" fill="#5a2317" />
        <path d="M104 332 V270 Q140 295 136 330Z M100 332 V282 Q80 300 78 328Z" fill="#d9502f" />
      </>
    ),
  },
  coast: {
    sky: ["#8ecbe6", "#fdf0d5"],
    sun: [230, 80, 24, "#fff"],
    land: (
      <>
        <path d="M0 220 H300 V400 H0Z" fill="#1f7fa8" />
        <path d="M0 130 Q60 140 95 200 Q120 250 175 275 Q205 300 190 340 L150 400 H0Z" fill="#7c9a4e" />
        <path d="M20 215h30v32h-30z M55 238h28v30h-28z M92 262h26v28h-26z" fill="#fbe3c8" />
        <path d="M28 255h32v34h-32z M66 276h28v30h-28z M104 298h30v30h-30z" fill="#f08a6b" />
        <path d="M190 340 Q240 330 262 360 L240 400 H150Z" fill="#f2d9a2" />
      </>
    ),
  },
};

export function PhotoArt({ art }: { art: SceneArt }) {
  const { sky, sun, land } = ART[art];
  const id = `sky-${art}`;
  return (
    <svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset=".75" stopColor={sky[1]} />
        </linearGradient>
      </defs>
      <rect width="300" height="400" fill={`url(#${id})`} />
      {sun && <circle cx={sun[0]} cy={sun[1]} r={sun[2]} fill={sun[3]} />}
      {land}
    </svg>
  );
}
