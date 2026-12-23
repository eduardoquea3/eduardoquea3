import { gsap } from "gsap";
import { MathUtils, Quaternion, Vector3, type Object3D } from "three";
import type { Model } from "./models/types";
import type { Stage } from "./stage";

const MAX_PITCH = 0.6;
const RADIANS_PER_PIXEL = 0.01;

/** Reports pointer drags over the stage, in pixels since the previous event. */
function trackDrag(stage: Stage, onMove: (dx: number, dy: number) => void) {
  const { host } = stage;
  const listeners = new AbortController();
  const { signal } = listeners;
  const press = { id: -1, x: 0, y: 0 };

  const release = (event: PointerEvent) => {
    if (press.id !== event.pointerId) return;
    press.id = -1;
    host.style.cursor = "grab";
  };

  host.style.cursor = "grab";
  // Vertical swipes keep scrolling the page on touch screens.
  host.style.touchAction = "pan-y";
  host.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0) return;
      Object.assign(press, { id: event.pointerId, x: event.clientX, y: event.clientY });
      host.setPointerCapture(event.pointerId);
      host.style.cursor = "grabbing";
    },
    { signal },
  );
  host.addEventListener(
    "pointermove",
    (event) => {
      if (press.id !== event.pointerId) return;
      onMove(event.clientX - press.x, event.clientY - press.y);
      Object.assign(press, { x: event.clientX, y: event.clientY });
    },
    { signal },
  );
  host.addEventListener("pointerup", release, { signal });
  host.addEventListener("pointercancel", release, { signal });
  stage.onDispose(() => listeners.abort());

  return { isDragging: () => press.id !== -1 };
}

/** Lets the visitor turn `target` by dragging, always keeping it upright. */
export function enableDrag(stage: Stage, target: Object3D) {
  const rest = { x: target.rotation.x, y: target.rotation.y };
  const goal = { ...rest };
  const drag = trackDrag(stage, (dx, dy) => {
    goal.y += dx * RADIANS_PER_PIXEL;
    goal.x = MathUtils.clamp(goal.x + dy * 0.006, rest.x - MAX_PITCH, rest.x + MAX_PITCH);
  });

  stage.onFrame((delta, time) => {
    const sway = stage.reducedMotion || drag.isDragging() ? 0 : Math.sin(time * 0.7) * 0.08;
    target.rotation.x = MathUtils.damp(target.rotation.x, goal.x, 8, delta);
    target.rotation.y = MathUtils.damp(target.rotation.y, goal.y + sway, 8, delta);
  });
}

/** Lets the visitor spin `target` without limits: it follows the pointer in any direction. */
export function enableFreeRotation(stage: Stage, target: Object3D) {
  const horizontal = new Vector3(1, 0, 0);
  const vertical = new Vector3(0, 1, 0);
  const turn = new Quaternion();
  const goal = target.quaternion.clone();
  const swayed = new Quaternion();
  const drag = trackDrag(stage, (dx, dy) => {
    // Premultiplying turns around the screen axes, whatever the current orientation is.
    goal.premultiply(turn.setFromAxisAngle(vertical, dx * RADIANS_PER_PIXEL));
    goal.premultiply(turn.setFromAxisAngle(horizontal, dy * RADIANS_PER_PIXEL)).normalize();
  });

  stage.onFrame((delta, time) => {
    const sway = stage.reducedMotion || drag.isDragging() ? 0 : Math.sin(time * 0.7) * 0.08;
    swayed.copy(goal).premultiply(turn.setFromAxisAngle(vertical, sway));
    target.quaternion.slerp(swayed, 1 - Math.exp(-10 * delta));
  });
}

/** Returns a function that animates the model between closed (0) and open (1). */
export function createOpener(stage: Stage, model: Model) {
  const state = { open: 0 };
  model.setOpen(0);
  stage.onDispose(() => gsap.killTweensOf(state));

  return (open: number, duration = 1) =>
    gsap.to(state, {
      open,
      duration: stage.reducedMotion ? 0 : duration,
      ease: "power3.inOut",
      overwrite: true,
      onUpdate: () => model.setOpen(state.open),
    });
}
