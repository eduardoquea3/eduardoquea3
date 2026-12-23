import { Vector3, type Quaternion } from "three";
import { DISTANCE } from "./stage";

const point = new Vector3();

/**
 * Largest scale that keeps every corner inside the view once the object is rotated.
 * Expects an object centered at the origin and the visible world size at z = 0.
 */
export function fitScale(corners: Vector3[], rotation: Quaternion, width: number, height: number) {
  let scale = Infinity;
  for (const corner of corners) {
    point.copy(corner).applyQuaternion(rotation);
    // Solves scale * |p| * DISTANCE / (DISTANCE - scale * p.z) = half, the perspective projection.
    for (const [offset, half] of [
      [Math.abs(point.x), width / 2],
      [Math.abs(point.y), height / 2],
    ]) {
      const reach = offset * DISTANCE + half * point.z;
      if (reach > 0) scale = Math.min(scale, (half * DISTANCE) / reach);
    }
  }
  return scale;
}
