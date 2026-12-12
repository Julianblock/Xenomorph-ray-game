import { vapor } from "./vapor.js";
import { habitat } from "./habitat.js";
import { skyDome } from "./sky.js";
import * as T from "three";
import { orbital } from "./orbital.js";
import { wilderness } from "./wilderness.js";
import { outcrop, surface } from "./frontier-materials.js";

const profiles = {
  orbit: {
    sky: "orbit",
    fog: 0x111220,
    haze: 0.002,
    sun: 0xffebcd,
    power: 2.72,
    angle: 0,
    ambient: 0.62,
    exposure: 0.82,
  },
  ship: {
    sky: "orbit",
    fog: 0x182331,
    haze: 0.013,
    sun: 0xafcffd,
    power: 0.53,
    angle: 0,
    ambient: 0.61,
    exposure: 0.81,
  },
  polar: {
    sky: "whiteout",
    fog: 0x94b5cd,
    haze: 0.027,
    sun: 0xc9e6ff,
    power: 1.4,
    angle: 0.12,
    ambient: 1.22,
    exposure: 1.02,
  },
  comet: {
    sky: "comet",
    fog: 0x342e43,
    haze: 0.005,
    sun: 0xffdcb3,
    power: 2.45,
    angle: -0.41,
    ambient: 0.49,
    exposure: 0.89,
  },
  ruins: {
    sky: "valley",
    fog: 0x6e766b,
    haze: 0.023,
    sun: 0xfff1c3,
    power: 1.72,
    angle: 0,
    ambient: 0.92,
    exposure: 1,
  },
};
export function frontier(id, scene, moon, hemi, warm, tools) {
  const p = profiles[id];
  if (!p) return null;
  const sky = new T.TextureLoader().load(window.ART[p.sky]);
  sky.mapping = T.EquirectangularReflectionMapping;
  sky.colorSpace = T.SRGBColorSpace;
  scene.environment = sky;
  scene.backgroundRotation.y = scene.environmentRotation.y = p.angle;
  if (id === "ship" || id === "orbit") {
    // Tilt toward the local nadir so the blue limb crosses the window line.
    const tilt = new T.Quaternion().setFromAxisAngle(
      new T.Vector3(-0.48, 0, -0.877).normalize(),
      0.89,
    );
    scene.backgroundRotation.setFromQuaternion(tilt);
    scene.environmentRotation.copy(scene.backgroundRotation);
  }
  scene.backgroundIntensity = p.exposure;
  const skyTime = skyDome(scene, sky, id === "polar");
  scene.environmentIntensity = id === "polar" ? 0.64 : 0.8;
  scene.fog.color.setHex(p.fog);
  scene.fog.density = p.haze;
  hemi.intensity = p.ambient;
  moon.color.setHex(p.sun);
  moon.position.set(53, 41, -31);
  warm.intensity = id === "ruins" ? 0.42 : 0.21;
  const builders =
    id === "ship" || id === "orbit"
      ? orbital(id === "ship", tools)
      : wilderness(id, tools);
  const orbitTime = p.sky === "orbit" ? habitat(scene, tools) : null;
  const vent = id === "comet" ? vapor(scene) : null;
  const plumes = [
    [17, -0.28, 1.44],
    [40, -0.28, 1.25],
    [58, -0.36, 21],
    [48, 0, 51],
    [0.65, -0.32, 34],
  ].map((xyz) => new T.Vector3(...xyz));
  const vertical = new T.Vector3(-0.12, 1, 0);
  let previous = 0,
    emission = 0;
  const debris = [];
  if (id === "comet") {
    const shape = outcrop(),
      rock = surface("nucleus", 0xbbb8c9, 0.49, 0.2, 0.23);
    for (let i = 0; i < 18; i++) {
      const piece = new T.Mesh(shape, rock);
      const angle = i * 2.399;
      const r = 0.18 + (i % 5) * 0.35;
      piece.scale.set(r * 1.38, r, 0.94 * r);
      piece.position.set(
        31 + Math.cos(angle) * 38,
        6 + (i % 8) * 1.51,
        22 + Math.sin(angle) * 34,
      );
      piece.rotation.set(i, 0.37 * i, i * 0.4);
      scene.add(piece);
      debris.push(piece);
    }
  }
  function update(t) {
    if (vent) {
      const dt = Math.min(0.08, Math.max(0, t - previous));
      previous = t;
      emission -= dt;
      if (emission <= 0) {
        emission += 0.076;
        plumes.forEach((point, index) => {
          if (Math.cos(t * 1.23 + index * 1.78) > -0.61)
            vent.emit(point, vertical, "ice");
        });
      }
      vent.update(dt);
    }
    skyTime(t);
    orbitTime?.(t);
    debris.forEach((o, i) => {
      o.rotation.y = i + t * (0.035 + i * 0.002);
      o.position.y = 6 + (i % 8) * 1.51 + Math.sin(0.18 * t + i) * 0.82;
    });
  }
  return { ...builders, ...p, update };
}
