import * as THREE from "three";
import { at, box, glow, group, matte } from "./parts";
import type { Model, Palette } from "./types";

const SEGMENTS = 96;
const INDICES_PER_SEGMENT = 6;

/** A Pomodoro timer: opening it runs a full session. */
export function createTimer({ body, detail, accent }: Palette): Model {
  const face = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.25, 64), matte(body));
  face.rotation.x = Math.PI / 2;
  const rim = at(new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.07, 12, 72), matte(detail)), 0, 0, 0.1);

  const progress = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.82, SEGMENTS, 1, Math.PI / 2, Math.PI * 2), glow(accent));
  progress.position.z = 0.14;
  // The ring is built counterclockwise; turning it over makes it fill clockwise.
  progress.rotation.y = Math.PI;
  (progress.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;

  const hand = group(at(box([0.07, 0.75, 0.06], matte(detail), 0.03), 0, 0.34));
  hand.position.z = 0.2;
  const ticks = new THREE.Group();
  for (let index = 0; index < 12; index++) {
    const angle = (index / 12) * Math.PI * 2;
    const tick = at(box([0.04, 0.12, 0.04], matte(detail), 0.01), Math.sin(angle) * 0.94, Math.cos(angle) * 0.94, 0.14);
    tick.rotation.z = -angle;
    ticks.add(tick);
  }
  const hub = at(new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), matte(detail)), 0, 0, 0.2);
  const button = at(box([0.32, 0.26, 0.24], matte(detail)), 0, 1.28);

  return {
    object: group(face, rim, progress, hand, ticks, hub, button),
    setOpen(value) {
      const amount = 0.25 + value * 0.75;
      progress.geometry.setDrawRange(0, Math.round(SEGMENTS * amount) * INDICES_PER_SEGMENT);
      hand.rotation.z = -amount * Math.PI * 2;
      button.position.y = 1.28 - Math.sin(Math.min(value * 4, 1) * Math.PI) * 0.08;
    },
  };
}
