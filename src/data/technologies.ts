import type { SceneName } from "../three/scenes";

export interface Technology {
  name: string;
  kind: string;
  icon: string;
  /** Outlines dark logos so they stay visible on the dark background. */
  outlined?: boolean;
}

export interface TechnologyCategory {
  name: string;
  summary: string;
  scene: SceneName;
  items: Technology[];
}

const svgl = (file: string) => `https://svgl.app/library/${file}.svg`;

export const technologies = {
  javascript: { name: "JavaScript", kind: "Lenguaje", icon: svgl("javascript") },
  typescript: { name: "TypeScript", kind: "Lenguaje", icon: svgl("typescript") },
  react: { name: "React", kind: "Librería UI", icon: svgl("react_dark") },
  nextjs: { name: "Next.js", kind: "Framework", icon: svgl("nextjs_icon_dark") },
  astro: { name: "Astro", kind: "Framework", icon: svgl("astro-icon-dark") },
  python: { name: "Python", kind: "Lenguaje", icon: svgl("python") },
  csharp: { name: "C#", kind: "Lenguaje", icon: svgl("csharp") },
  java: { name: "Java", kind: "Lenguaje", icon: svgl("java") },
  fastapi: { name: "FastAPI", kind: "Framework", icon: svgl("fastapi") },
  nestjs: { name: "NestJS", kind: "Framework", icon: svgl("nestjs") },
  mysql: { name: "MySQL", kind: "Relacional", icon: svgl("mysql-icon-dark") },
  postgresql: { name: "PostgreSQL", kind: "Relacional", icon: svgl("postgresql") },
  sqlite: { name: "SQLite", kind: "Relacional", icon: "/icons/sqlite.svg" },
  sqlserver: { name: "MS SQL Server", kind: "Relacional", icon: svgl("sql-server") },
  mongodb: { name: "MongoDB", kind: "NoSQL", icon: svgl("mongodb-icon-dark") },
  prisma: { name: "Prisma", kind: "ORM", icon: svgl("prisma") },
  drizzle: { name: "Drizzle", kind: "ORM", icon: svgl("drizzle-orm_dark") },
  typeorm: { name: "TypeORM", kind: "ORM", icon: svgl("typeorm") },
  sqlmodel: { name: "SQLModel", kind: "ORM", icon: "/icons/sqlmodel.svg" },
  sqlalchemy: { name: "SQLAlchemy", kind: "ORM", icon: "/icons/sqlalchemy.svg", outlined: true },
  claudeCode: { name: "Claude Code", kind: "IA", icon: svgl("claude-ai-icon") },
  opencode: { name: "OpenCode", kind: "IA", icon: svgl("opencode-dark") },
  codex: { name: "Codex", kind: "IA", icon: svgl("codex_dark") },
  docker: { name: "Docker", kind: "Contenedores", icon: svgl("docker") },
  podman: { name: "Podman", kind: "Contenedores", icon: "/icons/podman.svg" },
  git: { name: "Git", kind: "Control de versiones", icon: svgl("git") },
  aws: { name: "AWS", kind: "Nube", icon: svgl("aws_dark") },
  tauri: { name: "Tauri", kind: "Framework", icon: svgl("tauri") },
  rust: { name: "Rust", kind: "Lenguaje", icon: svgl("rust_dark") },
} satisfies Record<string, Technology>;

const t = technologies;

export const technologyCategories: TechnologyCategory[] = [
  {
    name: "Frontend",
    summary: "Interfaces claras y rápidas que se adaptan a computadoras, laptops y celulares.",
    scene: "frontend",
    items: [t.javascript, t.typescript, t.react, t.nextjs, t.astro],
  },
  {
    name: "Backend",
    summary: "Servicios y APIs que reciben cada solicitud, la procesan y devuelven una respuesta.",
    scene: "backend",
    items: [t.python, t.csharp, t.java, t.fastapi, t.nestjs],
  },
  {
    name: "Datos",
    summary: "Bases de datos y ORMs: cada dato en su lugar y fácil de encontrar.",
    scene: "data",
    items: [
      t.mysql,
      t.postgresql,
      t.sqlite,
      t.sqlserver,
      t.mongodb,
      t.prisma,
      t.drizzle,
      t.typeorm,
      t.sqlmodel,
      t.sqlalchemy,
    ],
  },
  {
    name: "Inteligencia artificial",
    summary: "Herramientas para prototipar e iterar más rápido, sin perder de vista la calidad.",
    scene: "ai",
    items: [t.claudeCode, t.opencode, t.codex],
  },
  {
    name: "DevOps",
    summary: "Del código a la nube: empaquetar, versionar y desplegar.",
    scene: "devops",
    items: [t.docker, t.podman, t.git, t.aws],
  },
];
