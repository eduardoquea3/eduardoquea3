import * as THREE from "three";
import { arc, progress, smooth, visibleScale } from "../easing";
import { at, box, glow, group, matte } from "../models/parts";
import { colors, createFloor } from "./base";
import type { Diorama } from "./types";

const CYCLE = 2.8;
const SLOTS = 6;
const TRACK_Y = 0.5;
const TRACK_Z = 0.9;
const START_X = -2.35;
const GATES = [-1.35, -0.45];
const versions = [colors.blue, "#4f6f95"];

function createContainer() {
  const paint = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.15 });
  const container = group(box([0.84, 0.42, 0.42], paint, 0.02), at(box([0.05, 0.05, 0.02], glow(colors.mint), 0.008), 0.34, 0.13, 0.225));
  for (let index = 0; index < 8; index++) container.add(at(box([0.03, 0.34, 0.45], paint, 0.008), -0.35 + index * 0.085, 0));
  return { container, setVersion: (version: number) => void paint.color.set(versions[version]) };
}

function createCloud() {
  const shape = new THREE.Shape();
  shape.moveTo(-1.45, -1);
  shape.lineTo(1.45, -1);
  shape.bezierCurveTo(2.25, -1, 2.4, 0.1, 1.6, 0.25);
  shape.bezierCurveTo(1.65, 1.05, 0.75, 1.35, 0.35, 0.95);
  shape.bezierCurveTo(0, 1.6, -1.3, 1.4, -1.25, 0.5);
  shape.bezierCurveTo(-2.3, 0.5, -2.35, -1, -1.45, -1);
  const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: false, curveSegments: 40 }), matte("#1b2d44"));
  const points = shape.getSpacedPoints(160).slice(0, -1).map(({ x, y }) => new THREE.Vector3(x, y, 0.1));
  const outline = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), 320, 0.02, 8, true),
    new THREE.MeshBasicMaterial({ color: colors.blue }),
  );
  return group(plate, outline);
}

/** A delivery pipeline: each container passes its checks and replaces an older version in the cloud. */
export function createDevops(): Diorama {
  const cloud = at(createCloud(), 0, 2.72, -0.5);
  cloud.scale.set(1.12, 1.08, 1);

  const steel = matte(colors.slate);
  const track = group(
    at(box([3.1, 0.08, 0.62], matte("#0f1a29"), 0.02), -1.2, TRACK_Y - 0.26, TRACK_Z),
    ...[-0.34, 0.34].map((z) => at(box([3.14, 0.12, 0.05], steel, 0.02), -1.2, TRACK_Y - 0.26, TRACK_Z + z)),
    at(box([1.15, 0.1, 0.8], steel, 0.03), 0.35, 0.05, TRACK_Z),
    ...[-2.4, -1.2, 0].map((x) => at(box([0.1, 0.2, 0.5], steel, 0.02), x, 0.1, TRACK_Z)),
  );
  const gates = GATES.map((x) => {
    const light = glow(colors.mint);
    const frame = group(
      ...[-0.42, 0.42].map((z) => at(box([0.1, 1.1, 0.08], matte(colors.steel), 0.02), 0, 0.55, z)),
      at(box([0.1, 0.1, 0.92], matte(colors.steel), 0.02), 0, 1.1),
      at(box([0.11, 0.03, 0.7], light, 0.01), 0, 1.04),
    );
    return { frame: at(frame, x, 0, TRACK_Z), light, x };
  });

  const slots = Array.from({ length: SLOTS }, (_, index) => ({
    ...createContainer(),
    home: new THREE.Vector3(((index % 3) - 1) * 0.98, index < 3 ? 2.89 : 2.19, -0.12),
  }));
  const incoming = createContainer();
  const rising = createContainer();
  const lift = new THREE.Vector3(0.35, TRACK_Y, TRACK_Z);

  const versionOf = (deploy: number) => ((Math.floor(deploy / SLOTS) % 2) + 2) % 2;
  let clock = 0;
  let rush = 0;

  return {
    object: group(
      createFloor(),
      cloud,
      track,
      ...gates.map((gate) => gate.frame),
      ...slots.map((slot) => slot.container),
      incoming.container,
      rising.container,
    ),
    still: CYCLE * 3.45,
    play: () => void (rush = 3),
    update(delta) {
      rush = Math.max(0, rush - delta);
      // Two full versions make a seamless loop.
      clock = (clock + delta * (1 + Math.min(rush, 1) * 1.5)) % (CYCLE * SLOTS * 2);
      const deploy = Math.floor(clock / CYCLE);
      const phase = clock / CYCLE - deploy;

      // The next container rides the track and passes both checks.
      const ride = smooth(progress(phase, 0, 0.92));
      incoming.setVersion(versionOf(deploy));
      incoming.container.position.set(THREE.MathUtils.lerp(START_X, lift.x, ride), TRACK_Y, TRACK_Z);
      incoming.container.scale.setScalar(visibleScale(smooth(progress(phase, 0, 0.12))));
      gates.forEach(({ light, x }) => {
        const distance = Math.abs(incoming.container.position.x - x);
        light.emissiveIntensity = 0.1 + Math.max(0, 1 - distance / 0.55) * 1.6;
      });

      // Meanwhile the previous one goes up and takes its slot.
      const target = (((deploy - 1) % SLOTS) + SLOTS) % SLOTS;
      const climb = smooth(progress(phase, 0.05, 0.85));
      rising.setVersion(versionOf(deploy - 1));
      rising.container.position.lerpVectors(lift, slots[target].home, climb);
      rising.container.position.z += arc(climb) * 0.35;

      slots.forEach(({ container, home, setVersion }, index) => {
        const age = (((deploy - 2 - index) % SLOTS) + SLOTS) % SLOTS;
        setVersion(versionOf(deploy - 2 - age));
        const retired = index === target ? smooth(progress(phase, 0.45, 0.25)) : 0;
        container.position.copy(home);
        container.scale.setScalar(visibleScale(1 - retired));
      });
    },
  };
}
