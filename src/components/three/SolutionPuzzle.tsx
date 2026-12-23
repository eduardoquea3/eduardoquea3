import { MathUtils } from "three";
import { enableDrag } from "../../three/interaction";
import { createPuzzle } from "../../three/scenes/puzzle";
import { useStage } from "./useStage";

const MAX_BOOST = 7;

export default function SolutionPuzzle() {
  const { hostRef, status } = useStage((stage) => {
    const puzzle = createPuzzle();
    puzzle.object.rotation.set(0.45, 0.6, 0);
    stage.root.add(puzzle.object);
    stage.onResize((width, height) => stage.root.scale.setScalar(Math.min(width, height) / 5.3));
    enableDrag(stage, puzzle.object);

    if (stage.reducedMotion) {
      puzzle.solve();
      return;
    }
    let scroll = window.scrollY;
    let boost = 0;
    stage.onFrame((delta, time) => {
      const speed = delta ? Math.abs(window.scrollY - scroll) / delta : 0;
      scroll = window.scrollY;
      boost = MathUtils.damp(boost, Math.min(speed / 120, MAX_BOOST), 5, delta);
      puzzle.update(delta, time, boost);
    });
  });

  if (status === "failed") return null;

  return <div ref={hostRef} className="h-[380px] w-full overflow-hidden max-md:h-[320px]" />;
}
