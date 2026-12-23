import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { arc, progress, smooth } from "../easing";
import { group } from "../models/parts";
import { colors, createFloor } from "./base";
import type { Diorama } from "./types";

const COUNT = 360;
const HOLD = 2.6;
const MORPH = 2;
const STEP = HOLD + MORPH;

type Formation = { position: THREE.Vector3; color: THREE.Color }[];

const random = (seed: number) => {
  const value = Math.sin(seed * 127.1) * 43758.5453;
  return value - Math.floor(value);
};
const arrange = (place: (index: number) => [x: number, y: number, z: number, color: string]): Formation =>
  Array.from({ length: COUNT }, (_, index) => {
    const [x, y, z, color] = place(index);
    return { position: new THREE.Vector3(x, y, z), color: new THREE.Color(color) };
  });

/** Loose records. */
const cloud = arrange((index) => {
  const angle = random(index) * Math.PI * 2;
  const radius = Math.sqrt(random(index + 500)) * 2.4;
  const tint = [colors.slate, colors.steel, colors.blue, colors.slate][index % 4];
  return [Math.cos(angle) * radius, 0.4 + random(index + 900) * 3.4, Math.sin(angle) * radius * 0.7, tint];
});

/** A table with its header row and key column. */
const table = arrange((index) => {
  const column = index % 20;
  const row = Math.floor(index / 20);
  const tint = row === 0 ? colors.blue : column < 3 ? colors.ink : row % 2 ? colors.slate : "#4b6a8d";
  return [(column - 9.5) * 0.2, 3.75 - row * 0.2, 0, tint];
});

/** A bar chart: eight columns of 3 x 3 cubes that add up to every record. */
const heights = [2, 3, 5, 4, 5, 6, 7, 8];
const slots = heights.flatMap((height, bar) => Array.from({ length: height * 9 }, (_, cell) => ({ bar, cell })));
const bars = arrange((index) => {
  const { bar, cell } = slots[index];
  const tint = bar === heights.length - 1 ? colors.coral : colors.blue;
  return [(bar - 3.5) * 0.64 + ((cell % 3) - 1) * 0.18, 0.12 + Math.floor(cell / 9) * 0.3, (Math.floor((cell % 9) / 3) - 1) * 0.18, tint];
});

/** The database: three stacked rings. */
const database = arrange((index) => {
  const layer = Math.floor(index / 120);
  const ring = Math.floor((index % 120) / 40);
  const angle = ((index % 40) / 40) * Math.PI * 2;
  return [Math.cos(angle) * 1.3, 0.55 + layer * 1 + ring * 0.2, Math.sin(angle) * 1.3, ring === 2 ? colors.blue : ring ? "#4b6a8d" : colors.slate];
});

const formations = [cloud, table, database, bars];

/** The same records going from chaos to a table, a database and a chart. */
export function createData(): Diorama {
  const mesh = new THREE.InstancedMesh(
    new RoundedBoxGeometry(0.155, 0.155, 0.155, 2, 0.025),
    new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.1 }),
    COUNT,
  );
  // Records move away from their initial bounds.
  mesh.frustumCulled = false;
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  let clock = 0;

  return {
    object: group(createFloor(), mesh),
    still: STEP * 2,
    play() {
      const phase = clock % STEP;
      if (phase < HOLD) clock += HOLD - phase;
    },
    update(delta, time) {
      clock = (clock + delta) % (STEP * formations.length);
      const current = Math.floor(clock / STEP);
      const from = formations[current];
      const to = formations[(current + 1) % formations.length];
      const phase = clock % STEP;

      for (let index = 0; index < COUNT; index++) {
        const amount = smooth(progress(phase, HOLD + random(index + 77) * MORPH * 0.4, MORPH * 0.6));
        dummy.position.lerpVectors(from[index].position, to[index].position, amount);
        dummy.position.z += arc(amount) * (random(index + 33) - 0.3) * 1.4;
        // Only the loose records float; organized data stays put.
        const loose = current === 0 ? 1 - amount : current === formations.length - 1 ? amount : 0;
        dummy.position.y += Math.sin(time * 0.9 + index) * 0.08 * loose;
        const spin = loose * (index + time * 0.3) + arc(amount) * 2;
        dummy.rotation.set(spin, spin * 0.7, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
        mesh.setColorAt(index, tint.lerpColors(from[index].color, to[index].color, amount));
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
  };
}
