import * as THREE from "three";

interface ParticleOptions {
  colors: string[];
  count: number;
  gravity: number;
  life: number;
  size: number;
  /** Confetti shrinks as it falls; smoke grows and then fades out. */
  kind: "confetti" | "smoke";
}

export interface Particles {
  object: THREE.InstancedMesh;
  emit(origin: THREE.Vector3, options: { count: number; speed: number; lift?: number }): void;
  update(delta: number): void;
}

export function createParticles({ colors, count, gravity, life, size, kind }: ParticleOptions): Particles {
  const geometry = kind === "confetti" ? new THREE.BoxGeometry(size, size, size * 0.3) : new THREE.IcosahedronGeometry(size, 2);
  const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ roughness: 0.6 }), count);
  // Particles travel far from the origin, so the initial bounds would cull them.
  mesh.frustumCulled = false;
  const pool = Array.from({ length: count }, (_, index) => {
    mesh.setColorAt(index, new THREE.Color(colors[index % colors.length]));
    return { position: new THREE.Vector3(), velocity: new THREE.Vector3(), age: life, spin: index * 1.7 };
  });
  const dummy = new THREE.Object3D();
  let next = 0;

  const update = (delta: number) => {
    pool.forEach((particle, index) => {
      particle.age = Math.min(particle.age + delta, life);
      particle.velocity.y -= gravity * delta;
      particle.velocity.multiplyScalar(Math.exp(-1.6 * delta));
      particle.position.addScaledVector(particle.velocity, delta);
      const age = particle.age / life;
      dummy.position.copy(particle.position);
      dummy.rotation.set(particle.spin + age * 7, particle.spin * 2 + age * 9, 0);
      dummy.scale.setScalar(Math.max(kind === "confetti" ? 1 - age ** 3 : Math.sin(age * Math.PI), 0.0001));
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  update(0);

  return {
    object: mesh,
    emit(origin, { count: amount, speed, lift = 0 }) {
      for (let index = 0; index < amount; index++) {
        const particle = pool[next];
        next = (next + 1) % count;
        particle.age = 0;
        particle.position.copy(origin);
        particle.velocity.randomDirection().multiplyScalar(speed * (0.5 + Math.random() * 0.5));
        particle.velocity.y += lift;
      }
    },
    update,
  };
}
