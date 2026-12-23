import * as THREE from "three";
import { progress, smooth, visibleScale } from "../easing";
import { at, box, glow, group, matte } from "../models/parts";
import { colors, createFloor } from "./base";
import type { Diorama } from "./types";

const CYCLE = 4.2;
const GRIP = 0.17;
const RELEASE = 0.74;
const BELT_TOP = 0.62;
const SPACING = 0.82;
const CRATE = 0.46;
const LINE_Z = 0.75;
const ARM_Z = -0.45;
const STATION_X = 1.05;
const LINK = 1.22;
const SHOULDER = 0.95;
const REACH = Math.hypot(STATION_X, LINE_Z - ARM_Z);
const SWING = Math.atan2(STATION_X, LINE_Z - ARM_Z);
const GRIPPER = 0.42;

function createCrate() {
  const status = new THREE.MeshStandardMaterial({ roughness: 0.4 });
  const crate = group(
    box([CRATE, CRATE, CRATE], matte("#7489a1"), 0.03),
    box([CRATE + 0.012, 0.09, CRATE + 0.012], status, 0.01),
  );
  /** 0 is a raw request, 1 is a finished response. */
  const setDone = (value: number) => {
    status.color.set(colors.night).lerp(new THREE.Color(colors.blue), value);
    status.emissive.copy(status.color);
    status.emissiveIntensity = value * 0.9;
  };
  return { crate, setDone };
}

function createBelt(center: number) {
  const steel = matte(colors.slate);
  const belt = group(
    at(box([2.1, 0.07, 0.6], matte("#0f1a29"), 0.02), 0, BELT_TOP - 0.035),
    ...[-0.34, 0.34].map((z) => at(box([2.14, 0.13, 0.06], steel, 0.02), 0, BELT_TOP - 0.05, z)),
    ...[-0.85, 0.85].flatMap((x) => [-0.28, 0.28].map((z) => at(box([0.08, BELT_TOP - 0.1, 0.08], steel, 0.02), x, (BELT_TOP - 0.1) / 2, z))),
  );
  const slats = Array.from({ length: 10 }, () => {
    const slat = box([0.025, 0.012, 0.58], matte(colors.slate), 0.004);
    belt.add(at(slat, 0, BELT_TOP));
    return slat;
  });
  return { belt: at(belt, center, 0, LINE_Z), slats };
}

function createRack(lights: THREE.MeshStandardMaterial[]) {
  const rack = group(at(box([0.8, 2, 0.6], matte(colors.night), 0.03), 0, 1));
  for (let row = 0; row < 7; row++) {
    rack.add(at(box([0.68, 0.2, 0.03], matte("#2a3f59"), 0.01), 0, 0.26 + row * 0.25, 0.3));
    for (let index = 0; index < 2; index++) {
      const light = glow(index ? colors.mint : colors.blue);
      lights.push(light);
      rack.add(at(box([0.05, 0.04, 0.02], light, 0.008), 0.18 + index * 0.1, 0.26 + row * 0.25, 0.32));
    }
  }
  return rack;
}

/** An assembly line: an industrial arm takes each request, processes it and hands over the response. */
export function createBackend(): Diorama {
  const lights: THREE.MeshStandardMaterial[] = [];
  const input = createBelt(-1.05 - 0.75);
  const output = createBelt(1.05 + 0.75);

  const paint = matte("#d9662f");
  const joint = matte(colors.night);
  const pivot = (radius: number, width: number) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 36), joint);
    mesh.rotation.z = Math.PI / 2;
    return mesh;
  };
  const upper = group(at(box([0.24, 0.26, LINK], paint, 0.06), 0, 0, LINK / 2), pivot(0.2, 0.36));
  const fore = group(at(box([0.18, 0.19, LINK], paint, 0.05), 0, 0, LINK / 2), pivot(0.16, 0.3));
  const fingers = [-1, 1].map((side) => box([0.04, 0.3, 0.16], matte(colors.steel), 0.015));
  const gripper = group(
    pivot(0.12, 0.24),
    at(box([0.1, 0.22, 0.1], joint, 0.02), 0, -0.12),
    at(box([0.6, 0.06, 0.18], joint, 0.02), 0, -0.22),
    ...fingers,
  );
  const turret = group(at(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.5, 40), paint), 0, SHOULDER - 0.25), upper, fore, gripper);
  const arm = at(
    group(at(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.45, 48), joint), 0, 0.225), turret),
    0,
    0,
    ARM_Z,
  );

  const carried = createCrate();
  const waiting = [1, 2, 3].map(createCrate);
  const finished = [1, 2, 3].map(createCrate);
  waiting.forEach(({ setDone }) => setDone(0));
  finished.forEach(({ setDone }) => setDone(1));

  const crateY = BELT_TOP + CRATE / 2 + 0.01;
  const low = crateY + GRIPPER;
  const high = low + 0.75;
  let clock = 0;
  let rush = 0;

  const poseArm = (swing: number, height: number) => {
    turret.rotation.y = swing * SWING;
    const y = height - SHOULDER;
    const distance = Math.hypot(REACH, y);
    const lift = Math.atan2(y, REACH) + Math.acos(Math.min(1, distance / (2 * LINK)));
    const elbow = { z: Math.cos(lift) * LINK, y: Math.sin(lift) * LINK };
    upper.position.y = SHOULDER;
    upper.rotation.x = -lift;
    fore.position.set(0, SHOULDER + elbow.y, elbow.z);
    fore.rotation.x = -Math.atan2(y - elbow.y, REACH - elbow.z);
    gripper.position.set(0, height, REACH);
    // Keeps the crate aligned with the belts while the arm turns.
    gripper.rotation.y = -turret.rotation.y;
  };

  return {
    object: group(
      createFloor(),
      input.belt,
      output.belt,
      arm,
      at(createRack(lights), -1.15, 0, -1.75),
      at(createRack(lights), -0.25, 0, -1.95),
      at(createRack(lights), 0.65, 0, -1.95),
      at(createRack(lights), 1.5, 0, -1.7),
      carried.crate,
      ...waiting.map(({ crate }) => crate),
      ...finished.map(({ crate }) => crate),
    ),
    still: CYCLE * 0.42,
    play: () => void (rush = 4),
    update(delta, time) {
      rush = Math.max(0, rush - delta);
      clock = (clock + delta * (1 + Math.min(rush, 1) * 1.2)) % CYCLE;
      const phase = clock / CYCLE;

      const swing = -1 + 2 * smooth(progress(phase, 0.3, 0.3)) - 2 * smooth(progress(phase, 0.82, 0.18));
      const down =
        (1 - smooth(progress(phase, 0.2, 0.13))) * smooth(progress(phase, 0, 0.14)) +
        smooth(progress(phase, 0.58, 0.13)) * (1 - smooth(progress(phase, 0.76, 0.1)));
      poseArm(swing, THREE.MathUtils.lerp(high, low, down));

      const holding = smooth(progress(phase, GRIP - 0.03, 0.03)) - smooth(progress(phase, RELEASE - 0.01, 0.03));
      fingers.forEach((finger, index) => at(finger, (index ? 1 : -1) * (0.3 - holding * 0.045), -0.36));

      const feed = smooth(progress(phase, 0.32, 0.28));
      const eject = smooth(progress(phase, 0.79, 0.21));
      if (phase < GRIP) carried.crate.position.set(-STATION_X, crateY, LINE_Z);
      else if (phase < RELEASE) {
        const angle = swing * SWING;
        carried.crate.position.set(Math.sin(angle) * REACH, THREE.MathUtils.lerp(high, low, down) - GRIPPER, ARM_Z + Math.cos(angle) * REACH);
      } else carried.crate.position.set(STATION_X + eject * SPACING, crateY, LINE_Z);
      carried.setDone(smooth(progress(phase, 0.36, 0.2)));

      waiting.forEach(({ crate }, index) => {
        at(crate, -STATION_X - (index + 1 - feed) * SPACING, crateY, LINE_Z);
        crate.visible = index < 2;
        crate.scale.setScalar(visibleScale(index === 1 ? feed : 1));
      });
      finished.forEach(({ crate }, index) => {
        at(crate, STATION_X + (index + 1 + eject) * SPACING, crateY, LINE_Z);
        crate.visible = index < 1;
        crate.scale.setScalar(visibleScale(1 - eject));
      });
      input.slats.forEach((slat, index) => (slat.position.x = -1.02 + ((index * 0.205 + feed * SPACING) % 2.05)));
      output.slats.forEach((slat, index) => (slat.position.x = -1.02 + ((index * 0.205 + eject * SPACING) % 2.05)));
      lights.forEach((light, index) => (light.emissiveIntensity = Math.sin(time * (1.5 + (index % 5) * 0.8) + index * 1.9) > -0.2 ? 1 : 0.1));
    },
  };
}
