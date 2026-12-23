import * as THREE from "three";

type ScreenView = "interface" | "logic" | "data";

const WIDTH = 1024;
const HEIGHT = 640;
const CHARACTERS_PER_SECOND = 55;
const LINE_HEIGHT = 50;
const READING_SECONDS = 4;
const FADE_SECONDS = 0.7;

const color = {
  page: "#0d1420",
  panel: "#1c2b3e",
  line: "#29364a",
  ink: "#f3f0e8",
  muted: "#8b9284",
  accent: "#68a9ff",
  coral: "#d95d42",
};

type Token = [text: string, fill: string];

const logicCode: Token[][] = [
  [['@app', color.coral], ['.get("/projects")', color.ink]],
  [["async def ", color.accent], ["list_projects", color.ink], ["(db: Session):", color.muted]],
  [["    query = ", color.ink], ["select", color.accent], ["(Project)", color.ink]],
  [["    rows = db.exec(query).all()", color.ink]],
  [["    return ", color.accent], ["rows", color.ink]],
  [],
  [["# 200 OK", color.muted]],
];

const dataQuery: Token[][] = [
  [["SELECT ", color.accent], ["name, stack", color.ink]],
  [["FROM ", color.accent], ["projects;", color.ink]],
];

const dataRows = [
  ["name", "stack"],
  ["Nexus Studio", "Tauri · React · Rust"],
  ["Tempo", "Tauri · React · TypeScript"],
];

const codeLength = (lines: Token[][]) => lines.flat().reduce((total, [text]) => total + text.length, 0);

const views: Record<ScreenView, { title: string; length: number }> = {
  interface: { title: "portfolio.tsx", length: 70 },
  logic: { title: "main.py", length: codeLength(logicCode) },
  data: { title: "projects.sql", length: codeLength(dataQuery) + 30 },
};

const order: ScreenView[] = ["interface", "logic", "data"];

function drawCode(context: CanvasRenderingContext2D, lines: Token[][], characters: number, top: number) {
  context.font = '500 31px "DM Mono", monospace';
  let remaining = characters;
  lines.forEach((tokens, row) => {
    let x = 56;
    tokens.forEach(([text, fill]) => {
      const visible = text.slice(0, Math.max(0, remaining));
      remaining -= text.length;
      context.fillStyle = fill;
      context.fillText(visible, x, top + row * LINE_HEIGHT);
      x += context.measureText(visible).width;
    });
  });
}

function drawInterface(context: CanvasRenderingContext2D, characters: number) {
  // Each block fades in after the previous one, as if the page were being built.
  const block = (order: number, draw: () => void) => {
    context.globalAlpha = THREE.MathUtils.clamp((characters - order * 10) / 10, 0, 1);
    draw();
  };
  const rect = (fill: string, x: number, y: number, width: number, height: number) => {
    context.fillStyle = fill;
    context.fillRect(x, y, width, height);
  };
  block(0, () => {
    context.font = '700 34px "Space Grotesk", sans-serif';
    context.fillStyle = color.ink;
    context.fillText("EQH.", 56, 138);
    [0, 1, 2].forEach((index) => rect(color.line, 690 + index * 98, 122, 76, 12));
  });
  block(1, () => {
    context.font = '600 84px "Space Grotesk", sans-serif';
    context.fillStyle = color.ink;
    context.fillText("Full Stack", 54, 258);
  });
  block(2, () => {
    context.fillStyle = color.accent;
    context.fillText("Developer.", 54, 340);
  });
  block(3, () => rect(color.accent, 700, 212, 268, 128));
  block(4, () => rect(color.panel, 56, 400, 286, 180));
  block(5, () => rect(color.coral, 369, 400, 286, 180));
  block(6, () => rect(color.panel, 682, 400, 286, 180));
  context.globalAlpha = 1;
}

function drawData(context: CanvasRenderingContext2D, characters: number) {
  drawCode(context, dataQuery, characters, 146);
  const shownRows = Math.floor((characters - codeLength(dataQuery)) / 10);
  dataRows.slice(0, Math.max(0, shownRows)).forEach(([name, stack], row) => {
    const top = 268 + row * 84;
    context.fillStyle = row === 0 ? color.line : color.panel;
    context.fillRect(56, top, 912, 74);
    context.fillStyle = row === 0 ? color.accent : color.ink;
    context.font = '500 28px "DM Mono", monospace';
    context.fillText(name, 84, top + 47);
    context.fillText(stack, 420, top + 47);
  });
}

/** The laptop display: a 2D canvas used as a texture. It types each view, waits, and fades to the next one. */
export function createScreen(still: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  let view: ScreenView = "interface";
  let characters = 0;
  let waited = 0;

  const draw = () => {
    context.fillStyle = color.page;
    context.fillRect(0, 0, WIDTH, HEIGHT);
    context.fillStyle = color.panel;
    context.fillRect(0, 0, WIDTH, 64);
    [color.coral, color.accent, color.muted].forEach((fill, index) => {
      context.fillStyle = fill;
      context.beginPath();
      context.arc(42 + index * 34, 32, 10, 0, Math.PI * 2);
      context.fill();
    });
    context.font = '500 24px "DM Mono", monospace';
    context.fillStyle = color.muted;
    context.fillText(views[view].title, 160, 40);

    if (view === "interface") drawInterface(context, characters);
    if (view === "logic") drawCode(context, logicCode, characters, 146);
    if (view === "data") drawData(context, characters);
    const fade = THREE.MathUtils.smootherstep(waited - READING_SECONDS, 0, FADE_SECONDS);
    context.globalAlpha = fade;
    context.fillStyle = color.page;
    context.fillRect(0, 64, WIDTH, HEIGHT - 64);
    context.fillStyle = color.panel;
    context.fillRect(130, 0, WIDTH - 130, 64);
    context.globalAlpha = 1;
    texture.needsUpdate = true;
  };

  const show = (next: ScreenView) => {
    view = next;
    characters = still ? views[view].length : 0;
    waited = 0;
    draw();
  };
  show(view);
  // Canvas text does not repaint by itself once the web fonts arrive.
  void Promise.all(['500 31px "DM Mono"', '600 84px "Space Grotesk"'].map((font) => document.fonts.load(font)))
    .then(draw)
    .catch(() => {});

  return {
    texture,
    /** Advances the typing. Returns whether something was typed. */
    update(delta: number) {
      if (characters >= views[view].length) {
        if (still) return false;
        waited += delta;
        if (waited >= READING_SECONDS + FADE_SECONDS) show(order[(order.indexOf(view) + 1) % order.length]);
        else if (waited > READING_SECONDS) draw();
        return false;
      }
      characters = Math.min(characters + delta * CHARACTERS_PER_SECOND, views[view].length);
      draw();
      return true;
    },
  };
}
