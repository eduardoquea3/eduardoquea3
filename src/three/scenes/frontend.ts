import * as THREE from "three";
import { arc, progress, smooth } from "../easing";
import { at, box, group, matte } from "../models/parts";
import { colors, createFloor } from "./base";
import { drawDashboard, tabArea, tabs, type Device } from "./dashboard";
import type { Diorama } from "./types";

const STEP = 3.6;
const CLICK = 1.3;
const FRAME_SECONDS = 1 / 30;

const series = [
  [0.2, 0.35, 0.3, 0.55, 0.48, 0.7, 0.62, 0.85],
  [0.62, 0.5, 0.72, 0.58, 0.8, 0.42, 0.55, 0.38],
  [0.3, 0.28, 0.46, 0.66, 0.6, 0.88, 0.74, 0.92],
];

function createDisplay(device: Device, width: number, height: number, pixels: number) {
  const canvas = document.createElement("canvas");
  canvas.width = pixels;
  canvas.height = Math.round((pixels * height) / width);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture }));
  return { device, canvas, texture, mesh, context: canvas.getContext("2d")! };
}

/** One page on a monitor, a laptop and a phone. Using it on one device updates the three of them. */
export function createFrontend(): Diorama {
  const metal = matte(colors.steel);
  const bezel = matte(colors.deep);

  const desktop = createDisplay("desktop", 3.5, 1.98, 1280);
  const monitor = group(
    at(box([3.66, 2.14, 0.1], bezel, 0.04), 0, 1.95),
    at(desktop.mesh, 0, 1.95, 0.052),
    at(box([0.36, 0.95, 0.08], metal, 0.03), 0, 0.5, -0.06),
    at(box([1.25, 0.05, 0.7], metal, 0.02), 0, 0.03),
  );
  const laptop = createDisplay("laptop", 1.94, 1.21, 960);
  const lid = group(at(box([2.06, 1.33, 0.05], bezel, 0.025), 0, 0.665), at(laptop.mesh, 0, 0.665, 0.027));
  lid.rotation.x = -0.22;
  const notebook = group(
    at(box([2.06, 0.07, 1.3], metal, 0.03), 0, 0.035, 0.65),
    at(box([1.8, 0.01, 0.56], bezel, 0.004), 0, 0.072, 0.42),
    at(box([0.62, 0.01, 0.36], matte("#7b90a8"), 0.004), 0, 0.072, 0.98),
    at(lid, 0, 0.06, 0.02),
  );
  const phone = createDisplay("phone", 0.72, 1.5, 420);
  const handset = group(at(box([0.8, 1.6, 0.07], bezel, 0.034), 0, 0.8), at(phone.mesh, 0, 0.8, 0.036));
  handset.rotation.x = -0.12;

  const displays = [desktop, laptop, phone];
  const bodies = [
    { body: monitor, home: new THREE.Vector3(0.15, 0, -0.75), turn: 0 },
    { body: notebook, home: new THREE.Vector3(-1.45, 0, 0.55), turn: 0.32 },
    { body: handset, home: new THREE.Vector3(1.95, 0, 1.05), turn: -0.12 },
  ];

  const values = [...series[0]];
  const focus = [1, 0, 0];
  let clock = 0;
  let tab = 0;
  let clicked = false;
  let dark = 0;
  let darkGoal = 0;
  let active = 0;
  let untilDraw = 0;

  return {
    object: group(createFloor(), ...bodies.map(({ body }) => body)),
    still: 0.2,
    play: () => void (darkGoal = 1 - darkGoal),
    update(delta) {
      clock += delta;
      if (clock >= STEP) {
        clock %= STEP;
        clicked = false;
        active = (active + 1) % displays.length;
      }
      const next = (tab + 1) % tabs.length;
      if (clock >= CLICK && !clicked) {
        clicked = true;
        tab = next;
      }
      values.forEach((value, index) => (values[index] = THREE.MathUtils.damp(value, series[tab][index], 5, delta)));
      dark = THREE.MathUtils.damp(dark, darkGoal, 5, delta);

      bodies.forEach(({ body, home, turn }, index) => {
        focus[index] = THREE.MathUtils.damp(focus[index], index === active ? 1 : 0, 3.5, delta);
        body.position.copy(home);
        body.position.z += focus[index] * 0.28;
        body.rotation.y = turn;
        body.scale.setScalar(1 + focus[index] * 0.05);
      });

      untilDraw -= delta;
      if (untilDraw > 0) return;
      untilDraw = FRAME_SECONDS;
      displays.forEach(({ device, canvas, context, texture }, index) => {
        let pointer = null;
        if (index === active) {
          const area = tabArea(device, canvas.width, canvas.height);
          const target = clicked ? tab : next;
          const arrival = smooth(progress(clock, 0.2, CLICK - 0.35));
          const leaving = smooth(progress(clock, CLICK + 0.6, 1.1));
          const amount = arrival - leaving;
          pointer = {
            x: THREE.MathUtils.lerp(canvas.width * 0.55, area.x + (area.width / tabs.length) * (target + 0.5), amount),
            y: THREE.MathUtils.lerp(canvas.height * 0.42, area.y + area.height * 0.55, amount),
            press: arc(progress(clock, CLICK - 0.1, 0.3)),
          };
        }
        drawDashboard(context, device, { tab, values, dark, pointer });
        texture.needsUpdate = true;
      });
    },
  };
}
