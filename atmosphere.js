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
