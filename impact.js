import { vapor } from "./vapor.js";
import * as T from "three";

// Fixed-size buffers let successive impacts overlap without new draw calls.
export function impacts(scene) {
  const count = 400;
  const fumes = vapor(scene);
  const chips = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ vertexColors: false }),
    count,
  );
  const decals = new T.InstancedMesh(
    new T.CircleGeometry(1, 11),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
    80,
  );
  const flare = new T.PointLight(0xa4ff64, 0, 4, 1.8);
  for (const mesh of [chips, decals]) {
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  }
  scene.add(chips, decals, flare);
  const data = Array.from({ length: count }, () => ({
    life: 0,
    p: new T.Vector3(),
    v: new T.Vector3(),
    color: new T.Color(),
  }));
  let cursor = 0,
    marks = 0;
  const dummy = new T.Object3D();
  function burst(point, dir, lethal, armor = false) {
    const total = armor ? 7 : lethal ? 58 : 18;
    flare.position.copy(point).addScaledVector(dir, -0.38);
    fumes.emit(
      flare.position,
      dir,
      armor ? "spark" : lethal ? "rupture" : "spray",
    );
    flare.color.setHex(armor ? 0xffab5c : 0xb8ff57);
    flare.intensity = lethal ? 8 : 3.5;
    for (let n = 0; n < total; n++) {
      const a = data[cursor++ % count];
      a.p.copy(point).addScaledVector(dir, -0.25);
      a.v
        .randomDirection()
        .multiplyScalar(1.4 + Math.random() * (lethal ? 5 : 3));
      a.v.y += 1.4;
      a.v.addScaledVector(dir, armor ? -2 : -0.8);
      a.chitin = n % 4 === 0 && !armor;
      a.life = a.max = armor
        ? 0.22 + Math.random() * 0.17
        : 0.44 + Math.random() * 0.51;
      a.color.setHex(
        armor ? 0xffbd6e : a.chitin ? 0x394c49 : n % 3 ? 0xcfff50 : 0x6fb535,
      );
      a.r = a.chitin ? 0.066 : 0.02 + Math.random() * 0.024;
      a.mark = !armor && !a.chitin && n % 3 === 1;
    }
  }
  function update(dt) {
    fumes.update(dt);
    let active = 0;
    flare.intensity *= Math.exp(-dt * 25);
    for (const a of data) {
      if ((a.life -= dt) <= 0) continue;
      a.v.y -= 13.4 * dt;
      a.p.addScaledVector(a.v, dt);
      if (a.p.y < 0.033) {
        if (a.mark) {
          const ix = marks++ % decals.instanceMatrix.count;
          dummy.position.set(a.p.x, 0.04, a.p.z);
          dummy.rotation.set(-Math.PI / 2, 0, Math.random() * 6);
          dummy.scale.set(a.r * 3.8, a.r * 2.1, 1);
          dummy.updateMatrix();
          decals.setMatrixAt(ix, dummy.matrix);
          decals.setColorAt(ix, a.color);
          decals.count = Math.min(marks, decals.instanceMatrix.count);
          decals.instanceColor.needsUpdate =
            decals.instanceMatrix.needsUpdate = true;
          a.mark = false;
        }
        a.v.y *= -0.28;
        a.p.y = 0.034;
        a.life = Math.min(0.17, a.life);
      }
      const r = a.r * Math.min(1, a.life * 6);
      dummy.position.copy(a.p);
      dummy.rotation.set(a.life * 8, a.p.y * 3, a.life * 5);
      dummy.scale.set(r, r * (a.chitin ? 1.8 : 2.8), r * 0.72);
      dummy.updateMatrix();
      chips.setMatrixAt(active, dummy.matrix);
      chips.setColorAt(active++, a.color);
    }
    chips.count = active;
    if (active)
      chips.instanceColor.needsUpdate = chips.instanceMatrix.needsUpdate = true;
  }
  return { burst, update };
}
