import * as THREE from "three";

export interface Stage {
  readonly host: HTMLElement;
  readonly root: THREE.Group;
  readonly reducedMotion: boolean;
  /** Registers a callback that receives the frame delta and total time, in seconds. */
  onFrame(callback: (delta: number, time: number) => void): void;
  /** Receives the visible world size at z = 0. Runs immediately and on every resize. */
  onResize(callback: (width: number, height: number) => void): void;
  onDispose(callback: () => void): void;
  dispose(): void;
}

/** Distance from the camera to the plane z = 0. */
export const DISTANCE = 16;
const FIELD_OF_VIEW = 22;
const MAX_PIXEL_RATIO = 2;

function disposeTree(object: THREE.Object3D) {
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh || child instanceof THREE.Line)) return;
    if (child instanceof THREE.InstancedMesh) child.dispose();
    child.geometry.dispose();
    const materials: THREE.Material[] = Array.isArray(child.material) ? child.material : [child.material];
    materials.forEach((material) => {
      if ("map" in material && material.map instanceof THREE.Texture) material.map.dispose();
      material.dispose();
    });
  });
}

/**
 * Mounts a transparent Three.js scene in `host`. It renders only while the host is on screen.
 * Throws when WebGL is unavailable, so callers can keep their static fallback.
 */
export function createStage(host: HTMLElement): Stage {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  renderer.domElement.style.display = "block";
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 50);
  camera.position.z = DISTANCE;

  const key = new THREE.DirectionalLight("#ffffff", 2.6);
  key.position.set(4, 7, 8);
  const rim = new THREE.DirectionalLight("#68a9ff", 2.2);
  rim.position.set(-6, 2, -3);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(1024);
  key.shadow.normalBias = 0.03;
  key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 25 });
  const root = new THREE.Group();
  scene.add(new THREE.HemisphereLight("#dbe9ff", "#1c2b3e", 1.7), key, rim, root);

  const frameCallbacks: ((delta: number, time: number) => void)[] = [];
  const resizeCallbacks: ((width: number, height: number) => void)[] = [];
  const disposeCallbacks: (() => void)[] = [];
  const world = { width: 1, height: 2 * DISTANCE * Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2)) };

  const resize = () => {
    const { clientWidth, clientHeight } = host;
    if (!clientWidth || !clientHeight) return;
    renderer.setSize(clientWidth, clientHeight);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    world.width = world.height * camera.aspect;
    resizeCallbacks.forEach((callback) => callback(world.width, world.height));
  };
  resize();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);

  let time = 0;
  let previous = 0;
  const render = (now: number) => {
    const delta = previous ? Math.min((now - previous) / 1000, 0.05) : 0;
    previous = now;
    time += delta;
    frameCallbacks.forEach((callback) => callback(delta, time));
    renderer.render(scene, camera);
  };
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    previous = 0;
    renderer.setAnimationLoop(entry.isIntersecting ? render : null);
  });
  visibilityObserver.observe(host);

  return {
    host,
    root,
    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    onFrame: (callback) => void frameCallbacks.push(callback),
    onResize: (callback) => {
      resizeCallbacks.push(callback);
      callback(world.width, world.height);
    },
    onDispose: (callback) => void disposeCallbacks.push(callback),
    dispose() {
      renderer.setAnimationLoop(null);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      disposeCallbacks.forEach((callback) => callback());
      disposeTree(scene);
      renderer.dispose();
      // Browsers limit the number of live contexts, so release this one right away.
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
