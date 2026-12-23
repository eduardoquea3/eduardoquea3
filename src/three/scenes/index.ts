import { createAi } from "./ai";
import { createBackend } from "./backend";
import { createData } from "./data";
import { createDevops } from "./devops";
import { createFrontend } from "./frontend";
import type { Diorama } from "./types";

export const scenes = {
  frontend: createFrontend,
  backend: createBackend,
  data: createData,
  ai: createAi,
  devops: createDevops,
} satisfies Record<string, () => Diorama>;

export type SceneName = keyof typeof scenes;
