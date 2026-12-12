import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export const CELL = 5;
const cube = new T.BoxGeometry(1, 1, 1),
  ball = new T.SphereGeometry(1, 18, 12),
  tube = new T.CylinderGeometry(1, 1, 1, 12),
  cone = new T.ConeGeometry(1, 1, 12);
const V = (x, y, z) => new T.Vector3(x, y, z);
const rounded = new RoundedBoxGeometry(1, 1, 1, 2, 0.1);
function texture(name) {
  const t = new T.TextureLoader().load(window.ART[name]);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const metal = (color, roughness = 0.45, metalness = 0.48) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });
const floorTex = texture("deck"),
  wallTex = texture("bulkhead");
const steel = metal(0x647272),
  dark = metal(0x303c41),
  rust = metal(0x96714d),
  black = metal(0x172526),
  shell = metal(0x24373b, 0.19, 0.74),
  bone = metal(0xc0c4ae),
  rubber = metal(0x373d40, 0.8, 0.12);
const wall = new T.MeshStandardMaterial({
  map: wallTex,
  bumpMap: wallTex,
  bumpScale: 0.075,
  metalness: 0.4,
  roughness: 0.59,
});
const floor = new T.MeshStandardMaterial({
  map: floorTex,
  bumpMap: floorTex,
  bumpScale: 0.055,
  metalness: 0.52,
  roughness: 0.32,
});
const equipment = new T.MeshStandardMaterial({
  color: 0xb3b9ac,
  map: wallTex,
  bumpMap: wallTex,
  bumpScale: 0.008,
  roughness: 0.45,
  metalness: 0.55,
});
const glow = (c) => new T.MeshBasicMaterial({ color: c });
const amber = glow(0xffad54),
  cyan = glow(0xa1f4e9),
  red = glow(0xfb7447);
function part(parent, geo, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
  let o = new T.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.scale.set(sx, sy, sz);
  o.rotation.set(rx, ry, rz);
  parent.add(o);
  return o;
}
function link(parent, a, b, r, mat, shape = tube) {
  let d = b.clone().sub(a),
    mid = a.clone().add(b).multiplyScalar(0.5);
  let m = part(parent, shape, mat, mid.x, mid.y, mid.z, r, d.length(), r);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return m;
}
function label(text, bg = "#102327", fg = "#9aeee0") {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = fg;
  g.font = "bold 54px monospace";
  g.fillText(text, 18, 83);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map: t, side: T.DoubleSide });
}
