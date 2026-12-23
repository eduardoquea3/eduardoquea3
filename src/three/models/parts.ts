import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const matte = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.1 });

export const glow = (color: string) =>
  new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.7, roughness: 0.4 });

export function box(size: [number, number, number], material: THREE.Material, radius = 0.05) {
  const safeRadius = Math.min(radius, Math.min(...size) / 2);
  return new THREE.Mesh(new RoundedBoxGeometry(...size, 3, safeRadius), material);
}

export function at<T extends THREE.Object3D>(object: T, x: number, y: number, z = 0): T {
  object.position.set(x, y, z);
  return object;
}

export function group(...children: THREE.Object3D[]) {
  const result = new THREE.Group();
  result.add(...children);
  return result;
}
