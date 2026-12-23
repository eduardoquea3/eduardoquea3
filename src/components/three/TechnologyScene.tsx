import { useRef } from "react";
import { MathUtils, Mesh } from "three";
import { scenes, type SceneName } from "../../three/scenes";
import { useStage } from "./useStage";

interface Props {
  scene: SceneName;
}

const REST = { x: 0.3, y: -0.32 };
/** Pixels the canvas extends past its frame, so a tilted scene is never cut at the edges. */
const BLEED = { x: 20, y: 70 };

export default function TechnologyScene({ scene }: Props) {
  const frameRef = useRef<HTMLDivElement>(null);
  const { hostRef, status } = useStage((stage) => {
    const frame = frameRef.current;
    if (!frame) return;
    const diorama = scenes[scene]();
    const { object } = diorama;
    object.rotation.set(REST.x, REST.y, 0);
    object.position.y = -1.5;
    object.traverse((child) => {
      if (!(child instanceof Mesh)) return;
      child.castShadow = true;
      child.receiveShadow = true;
    });
    stage.root.add(object);
    stage.onResize((width, height) => {
      // The scene is sized by the frame; the bleed only adds room around it.
      const frameWidth = width * (frame.clientWidth / stage.host.clientWidth);
      const frameHeight = height * (frame.clientHeight / stage.host.clientHeight);
      stage.root.scale.setScalar(Math.min(frameWidth / 6.6, frameHeight / 6.1));
    });

    if (stage.reducedMotion) {
      diorama.update(diorama.still, 1);
      return;
    }

    const goal = { x: 0, y: 0 };
    const pointer = { x: 0, y: 0 };
    const listeners = new AbortController();
    const { signal } = listeners;
    frame.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType !== "mouse") return;
        const bounds = frame.getBoundingClientRect();
        goal.x = (event.clientX - bounds.left) / bounds.width - 0.5;
        goal.y = (event.clientY - bounds.top) / bounds.height - 0.5;
      },
      { signal },
    );
    frame.addEventListener("pointerleave", () => Object.assign(goal, { x: 0, y: 0 }), { signal });
    frame.addEventListener("click", () => diorama.play(), { signal });
    stage.onDispose(() => listeners.abort());

    stage.onFrame((delta, time) => {
      pointer.x = MathUtils.damp(pointer.x, goal.x, 6, delta);
      pointer.y = MathUtils.damp(pointer.y, goal.y, 6, delta);
      object.rotation.x = REST.x + pointer.y * 0.16;
      object.rotation.y = REST.y + pointer.x * 0.9 + Math.sin(time * 0.35) * 0.08;
      diorama.update(delta, time);
    });
  });

  if (status === "failed") return null;

  return (
    <div ref={frameRef} className="relative h-[460px] w-full cursor-pointer max-md:h-[340px]">
      <div ref={hostRef} className="pointer-events-none absolute" style={{ inset: `${-BLEED.y}px ${-BLEED.x}px` }} />
    </div>
  );
}
