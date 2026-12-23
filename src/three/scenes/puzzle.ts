import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { arc, burstOut, easeIn, progress, smooth, visibleScale } from "../easing";
import { box, glow, group, matte } from "../models/parts";
import { createParticles } from "../particles";
import { colors } from "./base";

const SPACING = 0.66;
const PIECE_SECONDS = 2.4;
const ASSEMBLED = 13;
const BUG_APPEARS = 14.3;
const IMPACT = 15.4;
const EXPLODED = 17.6;
const LOOP = 19;

export interface Puzzle {
  object: THREE.Group;
  /** Shows the finished cube, for visitors who prefer no motion. */
  solve(): void;
  /** `boost` speeds up the assembly only, so the blast always keeps its rhythm. */
  update(delta: number, time: number, boost: number): void;
}

function createBug() {
  const shell = matte(colors.coral);
  const bug = group(new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), shell));
  const spike = new THREE.ConeGeometry(0.09, 0.3, 8);
  const up = new THREE.Vector3(0, 1, 0);
  for (let index = 0; index < 12; index++) {
    const height = 1 - (index / 11) * 2;
    const angle = index * 2.4;
    const radius = Math.sqrt(1 - height * height);
    const direction = new THREE.Vector3(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
    const mesh = new THREE.Mesh(spike, shell);
    mesh.position.copy(direction).multiplyScalar(0.36);
    mesh.quaternion.setFromUnitVectors(up, direction);
    bug.add(mesh);
  }
  return bug;
}

/** Loose pieces (the problem) build a cube (the solution) until a bug shows up and blasts it apart. */
export function createPuzzle(): Puzzle {
  const geometry = new RoundedBoxGeometry(0.62, 0.62, 0.62, 3, 0.08);
  const palette = ["#34506f", colors.blue, "#34506f", colors.ink, colors.blue, colors.coral];
  const materials = palette.map((color) => (color === colors.blue ? glow(color) : matte(color)));
  const golden = Math.PI * (3 - Math.sqrt(5));
  const upright = new THREE.Quaternion();
  const cube = new THREE.Group();

  const pieces = Array.from({ length: 27 }, (_, index) => {
    const mesh = new THREE.Mesh(geometry, materials[(index + Math.floor(index / 3) + Math.floor(index / 9) * 2) % materials.length]);
    cube.add(mesh);
    // Neighbours in the cube scatter in different directions, evenly spread over a sphere.
    const slot = (index * 10) % 27;
    const height = 1 - (slot / 26) * 2;
    const radius = Math.sqrt(1 - height * height);
    return {
      mesh,
      solved: new THREE.Vector3((index % 3) - 1, Math.floor(index / 9) - 1, (Math.floor(index / 3) % 3) - 1).multiplyScalar(SPACING),
      loose: new THREE.Vector3(Math.cos(slot * golden) * radius, height, Math.sin(slot * golden) * radius).multiplyScalar(
        1.75 + (index % 3) * 0.3,
      ),
      tilt: new THREE.Quaternion().setFromEuler(new THREE.Euler(index * 1.3, index * 2.1, index * 0.7)),
      start: 0.3 + (index / 26) * (ASSEMBLED - PIECE_SECONDS - 0.3),
    };
  });

  const bug = createBug();
  const wave = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.03, 8, 72),
    new THREE.MeshBasicMaterial({ color: colors.yellow, transparent: true }),
  );
  const sparks = createParticles({
    colors: [colors.coral, colors.yellow, colors.ink],
    count: 60,
    gravity: 2,
    life: 1.5,
    size: 0.12,
    kind: "confetti",
  });
  const center = new THREE.Vector3();
  const bugStart = new THREE.Vector3(3.4, 2.2, 2.4);
  const bugEnd = new THREE.Vector3(0.7, 0.5, 0.9);
  const object = group(cube, bug, wave, sparks.object);

  const pose = (clock: number, time: number) => {
    const blast = burstOut(progress(clock, IMPACT, EXPLODED - IMPACT));
    pieces.forEach(({ mesh, solved, loose, tilt, start }, index) => {
      const built = smooth(progress(clock, start, PIECE_SECONDS));
      const amount = clock < IMPACT ? built : 1 - blast;
      mesh.position.lerpVectors(loose, solved, amount);
      mesh.position.y += Math.sin(time * 1.2 + index) * 0.09 * (1 - amount);
      mesh.quaternion.slerpQuaternions(tilt, upright, amount);
      mesh.scale.setScalar(0.62 + amount * 0.38);
    });
    // The finished cube celebrates with a small bounce, then flinches when the bug comes close.
    cube.scale.setScalar(1 + arc(progress(clock, ASSEMBLED, 0.5)) * 0.1 - arc(progress(clock, IMPACT - 0.25, 0.3)) * 0.12);

    const approach = progress(clock, BUG_APPEARS, IMPACT - BUG_APPEARS);
    bug.visible = approach > 0 && clock < IMPACT;
    bug.position.lerpVectors(bugStart, bugEnd, easeIn(approach));
    bug.scale.setScalar(visibleScale(Math.min(approach * 5, 1)));
    bug.rotation.set(time * 5, time * 7, 0);

    const ripple = progress(clock, IMPACT, 1);
    wave.visible = ripple > 0 && ripple < 1;
    wave.scale.setScalar(0.6 + burstOut(ripple) * 1.75);
    (wave.material as THREE.MeshBasicMaterial).opacity = 1 - ripple;
  };

  let clock = 0;
  pose(0, 0);

  return {
    object,
    solve: () => pose(ASSEMBLED + 0.6, 0),
    update(delta, time, boost) {
      const previous = clock;
      clock += clock < ASSEMBLED ? delta * (1 + boost) : delta;
      if (previous < IMPACT && clock >= IMPACT) sparks.emit(center, { count: 60, speed: 6, lift: 1 });
      clock %= LOOP;
      sparks.update(delta);
      cube.rotation.y = time * 0.22;
      pose(clock, time);
    },
  };
}
