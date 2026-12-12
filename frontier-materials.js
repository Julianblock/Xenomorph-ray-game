import * as T from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function surface(name, color, roughness, metalness, depth = 0.05) {
  const map = new T.TextureLoader().load(window.ART[name]);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.MirroredRepeatWrapping;
  map.anisotropy = 8;
  const m = new T.MeshStandardMaterial({
    color,
    map,
    bumpMap: map,
    bumpScale: depth,
    roughness,
    metalness,
  });
  m.userData.ownsMap = true;
  return m;
}
export function outcrop(detail = 5) {
  const raw = new T.IcosahedronGeometry(1, detail);
  raw.deleteAttribute("normal");
  const stone = mergeVertices(raw);
  raw.dispose();
  const p = stone.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const r =
      0.95 +
      0.085 * Math.sin(10 * x + z) * Math.cos(7 * y - 4 * z) +
      0.036 * Math.cos(26 * y + 7 * x);
    p.setXYZ(i, x * r + 0.12 * y, y * r, z * r);
  }
  stone.computeVertexNormals();
  return stone;
}
export function snowbank() {
  const g = new T.SphereGeometry(1, 30, 16);
  const p = g.attributes.position;
  for (let n = 0; n < p.count; n++) {
    const x = p.getX(n),
      y = p.getY(n),
      z = p.getZ(n);
    const a = Math.cos(7 * x + z * 3) * Math.sin(z * 9 - y * 3);
    p.setY(n, y + 0.052 * a);
    g.attributes.uv.setXY(n, x * 0.46 + 0.5, z * 0.46 + 0.5);
  }
  g.computeVertexNormals();
  return g;
}
export function plating() {
  return new RoundedBoxGeometry(1, 1, 1, 3, 0.08);
}
export function wetPatch() {
  return new T.MeshStandardMaterial({
    color: 0x83918b,
    roughness: 0.105,
    metalness: 0.79,
    envMapIntensity: 1.45,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
  });
}
export function contact() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d"),
    fade = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  fade.addColorStop(0, "#000c");
  fade.addColorStop(0.53, "#0007");
  fade.addColorStop(1, "#0000");
  g.fillStyle = fade;
  g.fillRect(0, 0, 128, 128);
  return new T.MeshBasicMaterial({
    map: new T.CanvasTexture(c),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
}
