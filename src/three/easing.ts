import { MathUtils } from "three";

export const clamp01 = (value: number) => MathUtils.clamp(value, 0, 1);

/** Progress from 0 to 1 of a step that starts at `start` and lasts `duration`. */
export const progress = (time: number, start: number, duration: number) => clamp01((time - start) / duration);

export const smooth = (value: number) => MathUtils.smootherstep(value, 0, 1);

export const easeIn = (value: number) => value ** 3;

export const easeOut = (value: number) => 1 - (1 - value) ** 3;

export const burstOut = (value: number) => (value >= 1 ? 1 : 1 - 2 ** (-9 * value));

/** Overshoots slightly before settling, for elements that pop into place. */
export const backOut = (value: number) => 1 + 2.7 * (value - 1) ** 3 + 1.7 * (value - 1) ** 2;

/** Rises and falls once while value goes from 0 to 1. */
export const arc = (value: number) => Math.sin(clamp01(value) * Math.PI);

/** Scale that never reaches zero, which would make normals degenerate. */
export const visibleScale = (value: number) => Math.max(value, 0.0001);
