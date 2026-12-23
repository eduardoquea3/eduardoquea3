import { createDatabase } from "./database";
import { createTimer } from "./timer";
import type { Model, Palette } from "./types";

export const models = {
  database: createDatabase,
  timer: createTimer,
} satisfies Record<string, (palette: Palette) => Model>;

export type ModelName = keyof typeof models;
