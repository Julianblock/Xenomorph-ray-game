import { weathered } from "./patina.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function fieldKit(slot) {
  const root = new T.Group();
  const box = new RoundedBoxGeometry(1, 1, 1, 3, 0.1);
  const tube = new T.CylinderGeometry(1, 1, 1, 24);
  const colors = [0x252b30, 0x61686b, 0x75452a, 0x14181d, 0x393f3f, 0xb98443];
  const materials = colors.map(
    (color, i) =>
      new T.MeshStandardMaterial({
        color,
        roughness: i === 2 ? 0.52 : 0.34,
        metalness: i === 2 || i === 3 ? 0.05 : 0.69,
      }),
  );
  materials.forEach((mat, i) => weathered(mat, i === 2));
  function add(shape, i, x, y, z, w, h, d) {
    const mesh = new T.Mesh(shape, materials[i]);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    root.add(mesh);
    return mesh;
  }
  const block = (...args) => add(box, ...args);
  function round(i, x, y, z, r, length) {
    const item = add(tube, i, x, y, z, r, length, r);
    item.rotation.x = Math.PI / 2;
    return item;
  }
  const short = slot === 3,
    twin = slot === 6;
  root.scale.setScalar(short ? 0.88 : 0.78);
  root.rotation.y = 0.26;
  const finish = slot === 4 ? 0 : 2;
  block(finish, 0, -0.071, 0.014, 0.16, 0.15, short ? 0.27 : 0.62);
  block(0, 0, 0.035, 0, 0.156, 0.115, short ? 0.3 : 0.48);
  if (short) {
    round(1, 0, -0.027, -0.045, 0.112, 0.164);
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i;
      round(
        0,
        0.093 * Math.sin(a),
        -0.027 + 0.093 * Math.cos(a),
        -0.045,
        0.021,
        0.14,
      );
    }
    block(1, 0, 0.07, -0.19, 0.094, 0.07, 0.39);
    block(2, 0, -0.13, 0.12, 0.104, 0.19, 0.123).rotation.x = -0.33;
  } else if (twin) {
    for (let side of [-1, 1]) {
      round(1, side * 0.058, 0.075, -0.31, 0.059, 0.97);
      round(0, side * 0.058, 0.075, 0.147, 0.061, 0.08);
    }
    block(2, 0, -0.021, -0.32, 0.19, 0.09, 0.52);
  } else if (slot === 5) {
    block(2, 0, -0.003, -0.36, 0.154, 0.132, 0.62);
    round(0, 0, 0.037, -0.61, 0.042, 0.58);
    block(1, 0, 0.075, -0.049, 0.093, 0.044, 0.25);
    block(2, 0, -0.108, 0.24, 0.14, 0.18, 0.21).rotation.x = -0.22;
  } else {
    round(0, 0, 0.032, -0.27, 0.072, 0.67);
    block(3, 0, -0.03, -0.288, 0.154, 0.113, 0.268);
    for (let i = 0; i < 9; i++)
      block(4, 0, -0.03, -0.18 - i * 0.028, 0.161, 0.122, 0.012);
    block(0, 0, -0.2, -0.051, 0.073, 0.224, 0.112).rotation.x = 0.19;
    const ring = new T.Mesh(
      new T.TorusGeometry(0.041, 0.011, 7, 22),
      materials[0],
    );
    ring.position.set(0, 0.131, -0.44);
    root.add(ring);
  }
  block(3, 0.033, -0.18, 0.145, 0.154, 0.17, 0.21);
  if (!short) {
    block(3, -0.068, -0.13, -0.21, 0.15, 0.137, 0.22).rotation.z = -0.28;
    for (let i = 0; i < 4; i++)
      block(
        4,
        -0.13,
        -0.076,
        -0.274 + i * 0.043,
        0.063,
        0.1,
        0.038,
      ).rotation.z = -0.23;
  }
  if (!twin)
    for (let side of [-1, 1])
      block(1, side * 0.043, 0.107, 0.121, 0.024, 0.043, 0.057);
  block(5, 0, twin ? 0.136 : 0.12, short ? -0.33 : -0.45, 0.014, 0.02, 0.023);
  return root;
}
