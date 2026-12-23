import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createScreen } from "../screen";
import { at, box, glow, group, matte } from "./parts";
import type { Model, Palette } from "./types";

const COLUMNS = 13;
const ROWS = 5;
const KEY_HEIGHT = 0.1;
const CLOSED_ANGLE = Math.PI / 2;
const OPEN_ANGLE = -0.22;

/** Middle of the open laptop, so it can spin in place. */
const CENTER = new THREE.Vector3(0, 1.02, -0.2);

const corners = (halfWidth: number, y: [number, number], z: [number, number]) =>
  [-halfWidth, halfWidth].flatMap((x) => y.flatMap((height) => z.map((depth) => new THREE.Vector3(x, height, depth))));

export interface Laptop extends Model {
  /** Current outer corners, relative to the center of `object`. */
  outline(): THREE.Vector3[];
  /** Runs the screen and presses keys while it types. */
  type(delta: number): void;
}

export function createLaptop({ body, detail, accent }: Palette, still: boolean): Laptop {
  const screen = createScreen(still);
  const shell = matte(body);

  const keys = new THREE.InstancedMesh(new RoundedBoxGeometry(0.19, 0.06, 0.19, 2, 0.025), matte(detail), COLUMNS * ROWS);
  const pressed = new Float32Array(COLUMNS * ROWS);
  const matrix = new THREE.Matrix4();
  const placeKeys = () => {
    pressed.forEach((amount, index) => {
      const x = ((index % COLUMNS) - (COLUMNS - 1) / 2) * 0.225;
      const z = -0.72 + Math.floor(index / COLUMNS) * 0.225;
      keys.setMatrixAt(index, matrix.makeTranslation(x, KEY_HEIGHT - amount * 0.05, z));
    });
    keys.instanceMatrix.needsUpdate = true;
  };
  placeKeys();

  const base = group(
    box([3.3, 0.16, 2.15], shell, 0.07),
    keys,
    at(box([1, 0.02, 0.52], matte("#4a6a8f"), 0.01), 0, 0.085, 0.72),
  );

  const display = new THREE.Mesh(new THREE.PlaneGeometry(3.08, 1.925), new THREE.MeshBasicMaterial({ map: screen.texture }));
  const logo = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), glow(accent));
  logo.scale.z = 0.2;
  const lid = group(at(box([3.3, 2.12, 0.1], shell, 0.05), 0, 1.06), at(display, 0, 1.07, 0.053), at(logo, 0, 1.06, -0.05));
  at(lid, 0, 0.13, -1.05);

  const machine = group(base, lid);
  machine.position.copy(CENTER).negate();
  const baseCorners = corners(1.65, [-0.08, 0.13], [-1.075, 1.075]).map((corner) => corner.sub(CENTER));
  const lidCorners = corners(1.65, [0, 2.12], [-0.09, 0.06]);
  const outline = [...baseCorners, ...lidCorners.map((corner) => corner.clone())];

  let untilNextKey = 0;

  return {
    object: group(machine),
    outline() {
      lid.updateMatrix();
      lidCorners.forEach((corner, index) => outline[baseCorners.length + index].copy(corner).applyMatrix4(lid.matrix).sub(CENTER));
      return outline;
    },
    setOpen: (value) => void (lid.rotation.x = THREE.MathUtils.lerp(CLOSED_ANGLE, OPEN_ANGLE, value)),
    type(delta) {
      const typing = screen.update(delta);
      untilNextKey -= delta;
      if (typing && untilNextKey <= 0) {
        pressed[Math.floor(Math.random() * pressed.length)] = 1;
        untilNextKey = 0.06;
      }
      if (!pressed.some((amount) => amount > 0)) return;
      pressed.forEach((amount, index) => (pressed[index] = Math.max(0, amount - delta * 7)));
      placeKeys();
    },
  };
}
