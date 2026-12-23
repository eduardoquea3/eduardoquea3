import * as THREE from "three";
import { at, glow, group, matte } from "./parts";
import type { Model, Palette } from "./types";

/** A database cylinder that separates into its storage layers. */
export function createDatabase({ body, detail, accent }: Palette): Model {
  const layers = [0, 1, 2].map((index) => {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.5, 48), matte(body));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.035, 10, 64), glow(accent));
    ring.rotation.x = Math.PI / 2;
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), matte(detail));
    return at(group(disc, at(ring, 0, 0.25), at(light, 0.35, 0, 0.9)), 0, 0.58 - index * 0.58);
  });

  return {
    object: group(...layers),
    setOpen(value) {
      layers.forEach((layer, index) => {
        layer.position.y = (1 - index) * (0.55 + value * 0.32);
        layer.rotation.y = value * (index - 1) * 0.7;
      });
    },
  };
}
