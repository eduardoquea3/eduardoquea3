import type { Object3D } from "three";

export interface Diorama {
  object: Object3D;
  /** Second of the loop that best represents the scene when it must stay still. */
  still: number;
  update(delta: number, time: number): void;
  /** Reacts to a click or tap. The scene never needs it to keep going. */
  play(): void;
}
