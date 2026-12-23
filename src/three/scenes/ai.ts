import * as THREE from "three";
import { arc, smooth, visibleScale } from "../easing";
import { glow, group } from "../models/parts";
import { colors, createFloor } from "./base";
import type { Diorama } from "./types";

const LAYERS = [5, 8, 8, 5, 1];
const SIGNALS = 26;
const HOP_SECONDS = 0.75;

interface Node {
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  heat: number;
  /** Extra light when a signal arrives. */
  glow: number;
}

/** A neural network: signals cross its layers and converge on an answer. */
export function createAi(): Diorama {
  const layers = LAYERS.map((size, layer): Node[] => {
    const isAnswer = size === 1;
    return Array.from({ length: size }, (_, index) => {
      const material = glow(isAnswer ? "#cfe2fb" : colors.blue);
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(isAnswer ? 0.3 : 0.12, 28, 20), material);
      const angle = (index / size) * Math.PI * 2 + layer * 0.4;
      const radius = isAnswer ? 0 : 0.75 + size * 0.075;
      mesh.position.set((layer - 2) * 1.12, 2 + Math.sin(angle) * radius, Math.cos(angle) * radius);
      return { mesh, material, heat: 0, glow: isAnswer ? 0.3 : 1.1 };
    });
  });

  const links: THREE.Vector3[] = [];
  layers.slice(1).forEach((layer, index) => layer.forEach((to) => layers[index].forEach((from) => links.push(from.mesh.position, to.mesh.position))));
  const web = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(links),
    new THREE.LineBasicMaterial({ color: colors.blue, transparent: true, opacity: 0.2 }),
  );

  const pick = (layer: number) => layers[layer][Math.floor(Math.random() * layers[layer].length)];
  const spark = new THREE.SphereGeometry(0.05, 14, 10);
  const sparkMaterial = new THREE.MeshBasicMaterial({ color: "#d8ebff" });
  const signals = Array.from({ length: SIGNALS }, (_, index) => ({
    mesh: new THREE.Mesh(spark, sparkMaterial),
    layer: index % (LAYERS.length - 1),
    progress: (index * 0.37) % 1,
    from: pick(index % (LAYERS.length - 1)),
    to: pick((index % (LAYERS.length - 1)) + 1),
  }));
  let boost = 0;

  return {
    object: group(createFloor(), web, ...layers.flat().map((node) => node.mesh), ...signals.map((signal) => signal.mesh)),
    still: 0.3,
    play: () => void (boost = 3),
    update(delta, time) {
      boost = Math.max(0, boost - delta);
      const speed = (1 + Math.min(boost, 1) * 1.8) / HOP_SECONDS;

      signals.forEach((signal) => {
        signal.progress += delta * speed;
        if (signal.progress >= 1) {
          signal.progress %= 1;
          signal.to.heat = 1;
          signal.layer++;
          signal.from = signal.to;
          if (signal.layer >= LAYERS.length - 1) {
            signal.layer = 0;
            signal.from = pick(0);
            signal.from.heat = 1;
          }
          signal.to = pick(signal.layer + 1);
        }
        signal.mesh.position.lerpVectors(signal.from.mesh.position, signal.to.mesh.position, smooth(signal.progress));
        signal.mesh.scale.setScalar(visibleScale(0.4 + arc(signal.progress) * 0.8));
      });

      layers.flat().forEach((node, index) => {
        node.heat = Math.max(0, node.heat - delta * 1.6);
        node.material.emissiveIntensity = 0.12 + node.heat * node.glow;
        node.mesh.scale.setScalar(1 + node.heat * 0.22 + Math.sin(time * 1.4 + index) * 0.02);
      });
    },
  };
}
