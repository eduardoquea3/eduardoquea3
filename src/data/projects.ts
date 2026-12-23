import type { ModelName } from "../three/models";
import type { Palette } from "../three/models/types";
import { technologies as t, type Technology } from "./technologies";

export interface Project {
  name: string;
  description: string;
  href: string;
  glyph: string;
  coverClass: string;
  model: ModelName;
  palette: Palette;
  stack: Technology[];
}

export const projects: Project[] = [
  {
    name: "Nexus Studio",
    description:
      "Gestor de bases de datos de escritorio para conectarse a PostgreSQL, MySQL y SQLite, explorar sus objetos, revisar los datos y ejecutar SQL.",
    href: "https://github.com/eduardoquea3/nexus-studio",
    glyph: "⌘",
    coverClass: "bg-lime",
    model: "database",
    palette: { body: "#1c2b3e", detail: "#d95d42", accent: "#f3f0e8" },
    stack: [t.tauri, t.react, t.rust, t.postgresql, t.mysql, t.sqlite],
  },
  {
    name: "Tempo",
    description: "Temporizador Pomodoro de escritorio desarrollado con React y TypeScript, con Tauri para la experiencia nativa.",
    href: "https://github.com/eduardoquea3/tempo",
    glyph: "◷",
    coverClass: "bg-[#d95d42]",
    model: "timer",
    palette: { body: "#1c2b3e", detail: "#f3f0e8", accent: "#68a9ff" },
    stack: [t.tauri, t.react, t.typescript],
  },
];
