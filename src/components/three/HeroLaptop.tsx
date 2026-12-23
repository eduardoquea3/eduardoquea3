import { useRef } from "react";
import { fitScale } from "../../three/fit";
import { createOpener, enableFreeRotation } from "../../three/interaction";
import { createLaptop } from "../../three/models/laptop";
import { defaultPalette } from "../../three/models/types";
import { useStage } from "./useStage";

/** Share of the canvas the laptop may fill. The rest leaves room for its floating motion. */
const SAFE_AREA = 0.96;

export default function HeroLaptop() {
  const frameRef = useRef<HTMLDivElement>(null);
  const { hostRef, status } = useStage((stage) => {
    const frame = frameRef.current;
    if (!frame) return;
    const laptop = createLaptop(defaultPalette, stage.reducedMotion);
    laptop.object.rotation.set(0.3, 0.42, 0);
    stage.root.add(laptop.object);

    const view = { width: 1, height: 1, scale: 1 };
    stage.onResize((width, height) => {
      const frameWidth = width * (frame.clientWidth / stage.host.clientWidth);
      const frameHeight = height * (frame.clientHeight / stage.host.clientHeight);
      Object.assign(view, { width, height, scale: Math.min(frameWidth / 4.35, frameHeight / 3.3) });
    });

    enableFreeRotation(stage, laptop.object);
    stage.onFrame((delta, time) => {
      laptop.type(delta);
      // Some orientations need more room than others: step back just enough to show all of it.
      const fit = fitScale(laptop.outline(), laptop.object.quaternion, view.width * SAFE_AREA, view.height * SAFE_AREA);
      stage.root.scale.setScalar(Math.min(view.scale, fit));
      stage.root.position.y = stage.reducedMotion ? 0 : Math.sin(time * 1.1) * 0.06;
    });
    createOpener(stage, laptop)(1, 1.8);
  });

  if (status === "failed") return null;

  return (
    <div ref={frameRef} className="relative h-[540px] max-md:h-[290px]">
      <div ref={hostRef} className="absolute -inset-x-2 -inset-y-12 max-md:-inset-y-5" />
    </div>
  );
}
