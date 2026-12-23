import { MathUtils } from "three";
import { createOpener } from "../../three/interaction";
import { models, type ModelName } from "../../three/models";
import type { Palette } from "../../three/models/types";
import { useStage } from "./useStage";

interface Props {
  model: ModelName;
  palette: Palette;
  /** Shown while the scene loads or when WebGL is unavailable. */
  glyph: string;
}

const REST = { x: 0.3, y: -0.45 };

export default function ProjectObject({ model: name, palette, glyph }: Props) {
  const { hostRef, status } = useStage((stage) => {
    const card = stage.host.closest("a");
    const model = models[name](palette);
    const open = createOpener(stage, model);
    const goal = { ...REST };
    model.object.rotation.set(REST.x, REST.y, 0);
    stage.root.add(model.object);
    stage.onResize((width, height) => stage.root.scale.setScalar(Math.min(width, height) / 4.3));
    stage.onFrame((delta, time) => {
      const { rotation } = model.object;
      const sway = stage.reducedMotion ? 0 : Math.sin(time * 0.8) * 0.12;
      rotation.x = MathUtils.damp(rotation.x, goal.x, 6, delta);
      rotation.y = MathUtils.damp(rotation.y, goal.y + sway, 6, delta);
      if (!stage.reducedMotion) model.update?.(delta, time);
    });

    if (!card || !window.matchMedia("(hover: hover)").matches) {
      open(1, 2);
      return;
    }
    const enter = () => open(1, 1.2);
    const leave = () => {
      Object.assign(goal, REST);
      open(0, 0.8);
    };
    const move = (event: PointerEvent) => {
      const bounds = card.getBoundingClientRect();
      goal.x = REST.x + ((event.clientY - bounds.top) / bounds.height - 0.5) * 0.7;
      goal.y = ((event.clientX - bounds.left) / bounds.width - 0.5) * 1.8;
    };
    const listeners = new AbortController();
    const { signal } = listeners;
    card.addEventListener("pointerenter", enter, { signal });
    card.addEventListener("pointerleave", leave, { signal });
    card.addEventListener("pointermove", move, { signal });
    card.addEventListener("focus", enter, { signal });
    card.addEventListener("blur", leave, { signal });
    stage.onDispose(() => listeners.abort());
  });

  return (
    <div className="absolute inset-0 grid place-items-center" aria-hidden="true">
      {status !== "ready" && <span className="font-display text-[7rem] leading-[.8]">{glyph}</span>}
      <div ref={hostRef} className="absolute inset-0 overflow-hidden" />
    </div>
  );
}
