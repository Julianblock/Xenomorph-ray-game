import * as T from "three";
export function softDisc(color, stops) {
  const c = document.createElement("canvas");
  c.width = c.height = 96;
  const g = c.getContext("2d");
  const radial = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [t, alpha] of stops) radial.addColorStop(t, color + alpha);
  g.fillStyle = radial;
  g.fillRect(0, 0, 96, 96);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
export function flakeMap() {
  return softDisc("#ffffff", [
    [0, "ff"],
    [0.32, "da"],
    [0.63, "63"],
    [1, "00"],
  ]);
}

// One point batch for haze surrounding all practical lights. Hardware depth
// testing hides sources behind opaque structures without CPU ray checks.
export function haze(scene, lights) {
  if (!lights.length) return;
  const positions = [],
    colors = [];
  for (const light of lights) {
    positions.push(light.x, light.y, light.z);
    colors.push(...new T.Color(light.color).toArray());
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const m = new T.PointsMaterial({
    map: softDisc("#ffffff", [
      [0, "e3"],
      [0.047, "ad"],
      [0.127, "65"],
      [0.32, "2b"],
      [0.67, "09"],
      [1, "00"],
    ]),
    size: 3.7,
    vertexColors: true,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    blending: T.AdditiveBlending,
    toneMapped: false,
  });
  const lightsMesh = new T.Points(g, m);
  lightsMesh.renderOrder = 4;
  scene.add(lightsMesh);
}
