import type { ContinentId } from "./outlines";

/** Five colours per continent, spread across its facets like folded paper. */
export type Palette = readonly [string, string, string, string, string];

/** Scene-only colours. WebGL can't read CSS variables, so they live here. */
export const PALETTES: Record<ContinentId, Palette> = {
  africa: ["#7a1f3d", "#c8342f", "#f08a24", "#f7c948", "#a32a52"],
  southAmerica: ["#0b3f4a", "#0f7f86", "#2fb5a5", "#0b5f5b", "#8fd6b4"],
  northAmerica: ["#2b3a8f", "#5b5bd6", "#8d7be8", "#e58fb3", "#3f4fb5"],
  eurasia: ["#8a3b12", "#e0662f", "#f6a15b", "#d13f5a", "#f3c26b"],
  australia: ["#b3341f", "#ef6b3a", "#1d8a8a", "#f2b441", "#7a2350"],
};

export interface Placement {
  id: ContinentId;
  /** Centre, where -1…1 spans the scene's width / height. */
  x: number;
  y: number;
  /** Depth in scene units; nearer shapes drift more with the cursor. */
  z?: number;
  /** Height as a fraction of the scene's shorter side. */
  size: number;
  /** Resting rotation in radians. */
  tilt: readonly [number, number, number];
}

export interface SceneLayout {
  wide: ReadonlyArray<Placement>;
  /** Used when the scene is taller than it is wide (phones). */
  tall: ReadonlyArray<Placement>;
  /** Flight paths between placements, by index into the active list. */
  routes: ReadonlyArray<readonly [number, number]>;
}

export type SceneName = "home" | "howItWorks" | "about" | "contact" | "auth";

export const LAYOUTS: Record<SceneName, SceneLayout> = {
  home: {
    wide: [
      { id: "africa", x: 0.98, y: -0.52, z: 0.5, size: 0.8, tilt: [-0.25, -0.42, 0.08] },
      { id: "southAmerica", x: -0.98, y: 0.04, z: 0.2, size: 0.68, tilt: [-0.15, 0.5, -0.06] },
      { id: "australia", x: 0.66, y: 0.52, z: -0.6, size: 0.26, tilt: [0.3, -0.35, -0.08] },
      { id: "northAmerica", x: -0.4, y: 0.8, z: -0.8, size: 0.32, tilt: [0.35, 0.3, 0.05] },
      { id: "eurasia", x: -0.52, y: -0.76, z: -0.2, size: 0.32, tilt: [-0.45, 0.25, 0.04] },
    ],
    tall: [
      { id: "africa", x: 0.72, y: -0.72, z: 0.2, size: 0.78, tilt: [-0.25, -0.42, 0.08] },
      { id: "southAmerica", x: -0.86, y: 0.56, size: 0.62, tilt: [-0.15, 0.5, -0.06] },
      { id: "australia", x: 0.74, y: 0.66, z: -0.6, size: 0.34, tilt: [0.3, -0.35, -0.08] },
      { id: "northAmerica", x: 0.05, y: 0.84, z: -0.8, size: 0.24, tilt: [0.35, 0.3, 0.05] },
      { id: "eurasia", x: -0.6, y: -0.74, z: -0.2, size: 0.34, tilt: [-0.45, 0.25, 0.04] },
    ],
    routes: [[1, 0], [4, 2], [3, 0]],
  },
  howItWorks: {
    wide: [
      { id: "eurasia", x: 1, y: 0.05, z: 0.2, size: 0.6, tilt: [-0.3, -0.4, 0.05] },
      { id: "australia", x: -0.96, y: -0.3, size: 0.56, tilt: [-0.2, 0.5, 0.06] },
    ],
    tall: [
      { id: "eurasia", x: 0.6, y: 0.62, size: 0.42, tilt: [-0.3, -0.4, 0.05] },
      { id: "australia", x: -0.8, y: -0.8, size: 0.36, tilt: [-0.2, 0.5, 0.06] },
    ],
    routes: [[1, 0]],
  },
  about: {
    wide: [
      { id: "northAmerica", x: -0.92, y: -0.15, z: 0.2, size: 0.66, tilt: [-0.2, 0.45, 0.04] },
      { id: "africa", x: 0.92, y: 0.1, size: 0.6, tilt: [0.1, -0.5, 0.06] },
    ],
    tall: [
      { id: "northAmerica", x: -0.6, y: 0.68, size: 0.46, tilt: [-0.2, 0.45, 0.04] },
      { id: "africa", x: 0.76, y: -0.72, size: 0.5, tilt: [0.1, -0.5, 0.06] },
    ],
    routes: [[0, 1]],
  },
  contact: {
    wide: [
      { id: "southAmerica", x: 0.9, y: 0.06, z: 0.2, size: 0.62, tilt: [-0.15, -0.5, 0.08] },
      { id: "eurasia", x: -0.98, y: -0.4, size: 0.48, tilt: [-0.35, 0.4, 0.04] },
    ],
    tall: [
      { id: "southAmerica", x: 0.8, y: 0.74, size: 0.4, tilt: [-0.15, -0.5, 0.08] },
      { id: "eurasia", x: -0.7, y: -0.88, size: 0.3, tilt: [-0.35, 0.4, 0.04] },
    ],
    routes: [[1, 0]],
  },
  auth: {
    wide: [
      { id: "southAmerica", x: -0.98, y: 0.3, size: 0.54, tilt: [-0.15, 0.5, -0.06] },
      { id: "africa", x: 1, y: -0.35, z: 0.2, size: 0.62, tilt: [-0.2, -0.45, 0.08] },
      { id: "australia", x: -0.56, y: -0.84, z: -0.4, size: 0.24, tilt: [-0.35, 0.3, 0.05] },
      { id: "northAmerica", x: 0.62, y: 0.88, z: -0.6, size: 0.26, tilt: [0.35, -0.3, 0.05] },
    ],
    tall: [
      { id: "southAmerica", x: 0.84, y: 0.78, size: 0.44, tilt: [-0.15, -0.5, 0.08] },
      { id: "africa", x: -0.8, y: -0.84, size: 0.5, tilt: [-0.2, 0.45, 0.08] },
    ],
    routes: [[0, 1]],
  },
};

