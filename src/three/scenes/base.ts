import * as THREE from "three";
import { at, group, matte } from "../models/parts";

export const colors = {
  blue: "#68a9ff",
  coral: "#ff7a5c",
  yellow: "#ffc95c",
  mint: "#5fdcae",
  ink: "#f3f0e8",
  steel: "#8ea3bb",
  slate: "#34506f",
  night: "#1c2b3e",
  deep: "#132033",
};

/** The platform every technology scene stands on. */
export function createFloor() {
  const base = at(new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 0.12, 96), matte("#1a2839")), 0, -0.06);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.012, 8, 128), new THREE.MeshBasicMaterial({ color: colors.blue }));
  edge.rotation.x = Math.PI / 2;
  return group(base, edge);
}
