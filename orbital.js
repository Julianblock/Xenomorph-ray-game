import * as T from "three";
import { plating, surface } from "./frontier-materials.js";

export function orbital(
  ship,
  { put, box, rod, strut, lamps, steel, dark, cyan, amber, rust, floor },
) {
  const skin = surface("hull", 0xc1c6ca, 0.51, 0.38, 0.075);
  const panel = plating();
  const glass = new T.MeshPhysicalMaterial({
    color: 0x91dce8,
    roughness: 0.15,
    metalness: 0.23,
    transparent: true,
    opacity: 0.115,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const joint = (x, y, z) => new T.Vector3(x, y, z);
  const rail = (mat, x, y, z, width, h, depth, alongX) =>
    box(mat, x, y, z, alongX ? width : depth, h, alongX ? depth : width);
  function tile(x, z, k) {
    box(floor, x, -0.155, z, 5, 0.3, 5);
    for (const side of [-1, 1]) {
      box(dark, x, 0.012, z + side * 1.99, 4.98, 0.035, 0.19);
      box(
        k % 5 === 0 ? amber : steel,
        x,
        0.033,
        z + side * 1.99,
        4.4,
        0.013,
        0.044,
      );
      for (let n = 0; n < 3; n++)
        box(
          rust,
          x - 2 + n * 0.23,
          0.029,
          z + side * 1.8,
          0.115,
          0.028,
          0.28,
          0,
          0.42,
        );
    }
    if (!ship) return;
    box(skin, x, 4.97, z, 5, 0.32, 5);
    box(dark, x, 4.55, z - 2.41, 5, 0.45, 0.19);
    for (const side of [-1, 1]) {
      const zz = z + side * 1.52;
      box(dark, x, 4.62, zz, 5, 0.42, 0.468);
      box(k % 5 ? cyan : amber, x, 4.398, zz, 4.4, 0.055, 0.19);
      rod(steel, x, 4.46, z + side * 1.03, 0.081, 5, 0.081, 0, 0, Math.PI / 2);
      if (k % 4 === 0)
        lamps.push({ x, y: 4.33, z: zz, color: k % 5 ? 0xc2efff : 0xff8736 });
    }
    for (let n = 0; n < 9; n++)
      box(steel, x - 2.15 + n * 0.52, 4.75, z, 0.18, 0.17, 1.52);
  }
  function edge(x, z, di, dj, k, perimeter) {
    const horizontal = dj !== 0;
    function beam(mat, distance, y, width, height, depth, inset = 0) {
      rail(
        mat,
        x + dj * distance - di * inset,
        y,
        z + di * distance - dj * inset,
        width,
        height,
        depth,
        horizontal,
      );
    }
    if (ship && perimeter) {
      beam(glass, 0, 2.48, 4.94, 3.7, 0.04);
      beam(skin, 0, 0.48, 5, 0.96, 0.48);
      beam(skin, 0, 4.26, 5, 1.08, 0.45);
      beam(dark, 0, 1.04, 5, 0.18, 0.55);
      beam(steel, 0, 3.77, 5, 0.13, 0.41);
      beam(cyan, 0, 0.85, 4.74, 0.044, 0.038, 0.26);
      for (const s of [-1, 1]) {
        beam(dark, s * 2.37, 2.36, 0.26, 3.8, 0.45);
        beam(steel, s * 2.19, 2.35, 0.047, 3, 0.28);
        for (const level of [1.18, 3.6]) {
          strut(
            joint(
              x + s * dj * 2.21,
              level + (level < 2 ? 0.55 : -0.55),
              z + s * di * 2.21,
            ),
            joint(x + s * dj * 1.64, level, z + s * di * 1.64),
            0.085,
            dark,
          );
        }
      }
    } else if (!ship && perimeter) {
      beam(dark, 0, 0.11, 5, 0.23, 0.28);
      beam(steel, 0, 0.97, 5, 0.065, 0.096);
      beam(rust, 0, 0.48, 5, 0.046, 0.075);
      for (let n = -2; n <= 2; n += 2) {
        beam(steel, n, 0.55, 0.071, 1.11, 0.097);
        beam(k % 2 ? amber : cyan, n, 1.12, 0.105, 0.055, 0.115);
      }
    } else {
      beam(dark, 0, 0.12, 5, 0.24, 0.23);
      beam(dark, 0, 2.49, 5, 0.44, 0.16);
      beam(k % 3 ? amber : cyan, 0, 2.51, 1.4, 0.066, 0.06, 0.11);
      for (const s of [-1, 1]) {
        beam(steel, 2.16 * s, 1.39, 0.115, 2.77, 0.15);
        for (let n = 0; n < 4; n++)
          beam(dark, 1.94 * s, 0.57 + n * 0.08, 0.24, 0.038, 0.076, 0.088);
      }
    }
    if (k % 3 === 0 && !(ship && perimeter))
      lamps.push({
        x: x - di * (perimeter ? 0.03 : 0.16),
        y: perimeter ? 1.17 : 2.51,
        z: z - dj * (perimeter ? 0.03 : 0.16),
        color: (perimeter ? k % 2 : k % 3) ? 0xffb371 : 0x7dbfff,
      });
  }
  function wall(x, z, k) {
    const h = ship ? 4.86 : 2.7 + (k % 4) * 0.28;
    put(panel, skin, x, h * 0.5, z, 4.98, h, 4.98);
    box(dark, x, h, z, 4.9, 0.148, 4.9);
    if (!ship && k % 3 === 1) {
      for (let j = 0; j < 2; j++) {
        rod(steel, x + 1.2 * j, h + 1, z, 0.09, 2, 0.09);
        box(amber, x + j * 1.2, h + 2, z, 0.1, 0.12, 0.1);
      }
    }
  }
  if (!ship) {
    for (let j = 0; j < 5; j++) {
      const x = -10 + j * 23,
        z = 59 + (j % 2) * 5;
      for (let n = 0; n < 8; n++) {
        const yy = 2 + n * 2.6;
        for (const s of [-1, 1]) {
          box(steel, x + s * 1.2, yy, z, 0.141, 2.6, 0.16);
          strut(
            joint(x + s * 1.2, yy - 1.28, z),
            joint(x - s * 1.2, yy + 1.28, z),
            0.071,
            dark,
          );
        }
        box(steel, x, yy + 1.3, z, 2.65, 0.15, 0.15);
      }
      box(amber, x, 23, z, 0.43, 0.31, 0.38);
      box(skin, x, 20, z, 14, 1.8, 2.2);
    }
  }
  return { tile, edge, wall };
}
