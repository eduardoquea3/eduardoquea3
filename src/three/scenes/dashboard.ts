/** A small responsive web page, painted on the canvas of each device in the frontend scene. */

export type Device = "desktop" | "laptop" | "phone";

export interface DashboardState {
  /** Selected tab: 0, 1 or 2. */
  tab: number;
  /** Chart values from 0 to 1. */
  values: number[];
  /** 0 is the light theme, 1 the dark one. */
  dark: number;
  /** Visitor's pointer in canvas pixels, only on the device in use. */
  pointer: { x: number; y: number; press: number } | null;
}

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const tabs = ["Día", "Semana", "Mes"];
const accent = "#3b82f6";

const mix = (light: number[], dark: number[], amount: number) =>
  `rgb(${light.map((channel, index) => Math.round(channel + (dark[index] - channel) * amount)).join(" ")})`;

/** Where the tabs live at each screen size. The pointer needs the same numbers. */
export function tabArea(device: Device, width: number, height: number): Rect {
  if (device === "phone") return { x: width * 0.06, y: height * 0.105, width: width * 0.88, height: height * 0.058 };
  const tabWidth = device === "desktop" ? 0.32 : 0.4;
  return { x: width * (0.965 - tabWidth), y: height * 0.045, width: width * tabWidth, height: height * 0.085 };
}

export function drawDashboard(context: CanvasRenderingContext2D, device: Device, state: DashboardState) {
  const { width: w, height: h } = context.canvas;
  const { dark, values, tab, pointer } = state;
  const page = mix([240, 244, 249], [15, 23, 36], dark);
  const card = mix([255, 255, 255], [27, 40, 58], dark);
  const line = mix([221, 228, 237], [45, 62, 86], dark);
  const text = mix([23, 34, 51], [240, 244, 250], dark);
  const soft = mix([198, 209, 222], [72, 92, 120], dark);
  const unit = device === "phone" ? w / 24 : h / 40;

  const fill = (color: string, { x, y, width, height }: Rect, radius = unit * 0.7) => {
    context.fillStyle = color;
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
    context.fill();
  };
  const label = (value: string, x: number, y: number, size: number, color = text, weight = 600) => {
    context.font = `${weight} ${size}px "DM Sans", sans-serif`;
    context.fillStyle = color;
    context.fillText(value, x, y);
  };
  const panel = (rect: Rect, title: string): Rect => {
    fill(card, rect);
    label(title, rect.x + unit * 1.3, rect.y + unit * 2.4, unit * 1.35);
    return {
      x: rect.x + unit * 1.3,
      y: rect.y + unit * 3.8,
      width: rect.width - unit * 2.6,
      height: rect.height - unit * 5.1,
    };
  };

  const chart = (rect: Rect) => {
    const { x, y, width, height } = panel(rect, "Actividad");
    context.strokeStyle = line;
    context.lineWidth = Math.max(1, unit * 0.1);
    for (let row = 0; row <= 3; row++) {
      context.beginPath();
      context.moveTo(x, y + (height * row) / 3);
      context.lineTo(x + width, y + (height * row) / 3);
      context.stroke();
    }
    const points = values.map((value, index) => [x + (width * index) / (values.length - 1), y + height * (1 - value)]);
    const trace = () => {
      context.beginPath();
      context.moveTo(points[0][0], points[0][1]);
      points.slice(1).forEach(([px, py], index) => {
        const [fromX, fromY] = points[index];
        const middle = (fromX + px) / 2;
        context.bezierCurveTo(middle, fromY, middle, py, px, py);
      });
    };
    trace();
    context.lineTo(x + width, y + height);
    context.lineTo(x, y + height);
    context.fillStyle = "rgb(59 130 246 / .16)";
    context.fill();
    trace();
    context.strokeStyle = accent;
    context.lineWidth = unit * 0.32;
    context.stroke();
  };
  const bars = (rect: Rect) => {
    const { x, y, width, height } = panel(rect, "Usuarios");
    const step = width / 6;
    for (let index = 0; index < 6; index++) {
      const size = Math.max(unit * 0.3, height * values[(index * 2 + 1) % values.length]);
      fill(index === 4 ? accent : soft, { x: x + step * index + step * 0.18, y: y + height - size, width: step * 0.64, height: size }, unit * 0.3);
    }
  };
  const ring = (rect: Rect) => {
    const { x, y, width, height } = panel(rect, "Objetivo");
    const radius = Math.min(width, height) / 2 - unit * 0.4;
    context.lineWidth = unit * 1.1;
    context.lineCap = "round";
    [1, 0.25 + values[5] * 0.7].forEach((amount, index) => {
      context.strokeStyle = index ? accent : line;
      context.beginPath();
      context.arc(x + width / 2, y + height / 2, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * amount);
      context.stroke();
    });
    context.lineCap = "butt";
  };
  const list = (rect: Rect, rows: number) => {
    const { x, y, width, height } = panel(rect, "Recientes");
    const step = height / rows;
    for (let index = 0; index < rows; index++) {
      const middle = y + step * (index + 0.5);
      const size = Math.min(step * 0.62, unit * 2);
      fill(index === tab ? accent : soft, { x, y: middle - size / 2, width: size, height: size }, size / 2);
      fill(soft, { x: x + size * 1.5, y: middle - unit * 0.3, width: (width - size * 1.5) * (0.45 + values[index + 2] * 0.5), height: unit * 0.6 }, unit * 0.3);
    }
  };

  context.fillStyle = page;
  context.fillRect(0, 0, w, h);

  if (device === "phone") {
    const x = w * 0.06;
    const width = w * 0.88;
    label("Panel", x, h * 0.07, unit * 1.9, text, 700);
    for (let index = 0; index < 3; index++) fill(text, { x: w * 0.86, y: h * (0.048 + index * 0.0095), width: w * 0.08, height: unit * 0.22 }, 1);
    chart({ x, y: h * 0.185, width, height: h * 0.275 });
    bars({ x, y: h * 0.475, width, height: h * 0.2 });
    list({ x, y: h * 0.69, width, height: h * 0.2 }, 3);
    fill(card, { x: 0, y: h * 0.91, width: w, height: h * 0.09 }, 0);
    for (let index = 0; index < 4; index++) {
      const size = unit * 1.5;
      fill(index === 0 ? accent : soft, { x: w * (0.125 + index * 0.25) - size / 2, y: h * 0.945 - size / 2, width: size, height: size }, unit * 0.4);
    }
  } else {
    const isDesktop = device === "desktop";
    const side = w * (isDesktop ? 0.17 : 0.07);
    fill(card, { x: 0, y: 0, width: side, height: h }, 0);
    fill(accent, { x: side * (isDesktop ? 0.13 : 0.25), y: h * 0.05, width: unit * 2.4, height: unit * 2.4 });
    for (let index = 0; index < 5; index++) {
      const y = h * (0.2 + index * 0.09);
      const x = side * (isDesktop ? 0.13 : 0.32);
      fill(index === 0 ? accent : soft, { x, y, width: unit * 1.5, height: unit * 1.5 }, unit * 0.4);
      if (isDesktop) fill(index === 0 ? text : soft, { x: x + unit * 2.4, y: y + unit * 0.45, width: side * (0.34 + (index % 3) * 0.09), height: unit * 0.6 }, unit * 0.3);
    }
    const left = side + w * 0.03;
    const width = w * 0.965 - left;
    const gap = w * 0.018;
    label("Panel", left, h * 0.107, unit * 2.4, text, 700);
    if (isDesktop) {
      const main = width * 0.68;
      chart({ x: left, y: h * 0.17, width: main, height: h * 0.45 });
      ring({ x: left + main + gap, y: h * 0.17, width: width - main - gap, height: h * 0.45 });
      bars({ x: left, y: h * 0.65, width: (width - gap) / 2, height: h * 0.305 });
      list({ x: left + (width + gap) / 2, y: h * 0.65, width: (width - gap) / 2, height: h * 0.305 }, 3);
    } else {
      chart({ x: left, y: h * 0.17, width, height: h * 0.43 });
      bars({ x: left, y: h * 0.63, width: (width - gap) / 2, height: h * 0.325 });
      ring({ x: left + (width + gap) / 2, y: h * 0.63, width: (width - gap) / 2, height: h * 0.325 });
    }
  }

  const area = tabArea(device, w, h);
  fill(line, area);
  tabs.forEach((name, index) => {
    const width = area.width / tabs.length;
    const inset = area.height * 0.1;
    const x = area.x + width * index;
    if (index === tab) fill(accent, { x: x + inset, y: area.y + inset, width: width - inset * 2, height: area.height - inset * 2 });
    context.textAlign = "center";
    label(name, x + width / 2, area.y + area.height * 0.64, area.height * 0.37, index === tab ? "#ffffff" : text);
    context.textAlign = "start";
  });

  if (!pointer) return;
  if (device === "phone") {
    context.fillStyle = `rgb(59 130 246 / ${0.35 + pointer.press * 0.3})`;
    context.beginPath();
    context.arc(pointer.x, pointer.y, unit * (1.5 - pointer.press * 0.4), 0, Math.PI * 2);
    context.fill();
    return;
  }
  const size = unit * (2.7 - pointer.press * 0.5);
  context.beginPath();
  [[0, 0], [0, 1], [0.27, 0.76], [0.46, 1.18], [0.62, 1.1], [0.44, 0.69], [0.78, 0.69]].forEach(([x, y]) =>
    context.lineTo(pointer.x + x * size, pointer.y + y * size),
  );
  context.closePath();
  context.fillStyle = "#111b2a";
  context.fill();
  context.strokeStyle = "#ffffff";
  context.lineWidth = unit * 0.22;
  context.stroke();
}
