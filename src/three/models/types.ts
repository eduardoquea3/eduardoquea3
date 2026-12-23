import type { Object3D } from "three";

export interface Palette {
  body: string;
  detail: string;
  accent: string;
}

export interface Model {
  object: Object3D;
  /** Poses the model between its resting state (0) and its open state (1). */
  setOpen(value: number): void;
  /** Ambient motion. Skipped when the visitor prefers reduced motion. */
  update?(delta: number, time: number): void;
}

export const defaultPalette: Palette = { body: "#34506f", detail: "#f3f0e8", accent: "#68a9ff" };
