import * as T from "three";
import {
  surface,
  outcrop,
  snowbank,
  plating,
  wetPatch,
} from "./frontier-materials.js";
export function wilderness(id, { put, box, rod, steel, cyan, amber, lamps }) {
  const snow = id === "polar",
    temple = id === "ruins";
  const stone = outcrop(),
    scree = outcrop(1),
    drift = snowbank(),
    slab = plating();
  const ground = snow
    ? surface("powder", 0xf9fdff, 0.74, 0.08, 0.17)
    : temple
      ? surface("moss", 0xb7c0a5, 0.78, 0.1, 0.17)
      : surface("nucleus", 0xdbe4f8, 0.57, 0.31, 0.132);
  const rock = surface(
    "nucleus",
    temple ? 0x6a716c : snow ? 0x889eaf : 0x9892ac,
    0.62,
    0.24,
    0.27,
  );
  const relic = temple ? surface("resin", 0x636e68, 0.48, 0.42, 0.15) : rock;
  const water = temple ? wetPatch() : null;
  const ice = new T.MeshPhysicalMaterial({
    color: 0x8cbfdd,
    roughness: 0.25,
    metalness: 0.21,
    clearcoat: 0.43,
  });
  const brush = temple
    ? new T.MeshStandardMaterial({ color: 0x6e713a, roughness: 0.88 })
    : null;
  const blade = new T.ConeGeometry(0.5, 1, 5);
  function monolith(x, z, height, width) {
    // Two swept, fluted prongs separated by a glowing seam.
    put(slab, relic, x, height * 0.25, z, width, height * 0.6, width * 0.57);
    for (const s of [-1, 1]) {
      const xx = x + s * width * 0.293;
      put(
        slab,
        relic,
        xx,
        height * 0.604,
        z,
        width * 0.38,
        height * 0.88,
        width * 0.53,
        0,
        0,
        -s * 0.12,
      );
      for (let n = -1; n <= 1; n++)
        for (const side of [-1, 1])
          rod(
            rock,
            xx + n * width * 0.094,
            height * 0.56,
            z + width * 0.274 * side,
            0.034 * width,
            height * 0.84,
            0.034 * width,
            0,
            0,
            -s * 0.12,
          );
    }
    for (let i = 0; i < 5; i++)
      box(
        amber,
        x,
        height * (0.16 + 0.042 * i),
        z,
        0.045 * width,
        0.014 * height,
        width * 0.6,
      );
  }
  function wall(x, z, k) {
    const h = 3.2 + ((k * 11) % 5) * 0.63;
    if (temple) {
      put(slab, relic, x, 1.45, z, 4.96, 3.14, 4.92);
      for (let n = -2; n <= 2; n++) {
        const xx = x + 0.93 * n;
        put(slab, rock, xx, 1.6, z, 0.85, 3.1 + Math.cos(n + k) * 0.15, 5);
      }
      if (k % 3 === 0) monolith(x, z, 7 + (k % 7), 2.77);
      else put(drift, ground, x, 3.07, z, 2.86, 0.42, 2.68, 0, k);
      return;
    }
    put(stone, rock, x, 0.54, z, 2.78, h, 2.74, 0, k * 0.491, 0.09);
    for (let n = 0; n < 6; n++) {
      const phi = n * 1.047 + k;
      const xx = x + Math.cos(phi) * 1.47,
        zz = z + Math.sin(phi) * 1.47;
      const H = h * (0.52 + 0.19 * Math.sin(4 * k + n));
      put(stone, rock, xx, 1, zz, 1.24, H, 1.34, 0, phi, 0.13);
      if (snow)
        put(
          drift,
          ground,
          xx,
          1 + H * 0.93,
          zz,
          1.49,
          0.72,
          1.38,
          0,
          phi,
          0.14,
        );
    }
    if (snow) put(drift, ground, x, h + 0.13, z, 2.35, 0.96, 2.1, 0, k);
    else if (k % 3 === 0)
      put(blade, ice, x, h + 0.3, z, 0.89, 2.13, 0.76, 0, k, 0.34);
  }
  function tile(x, z, k) {
    box(ground, x, -0.16, z, 5, 0.31, 5);
    for (let i = 0; i < 9; i++) {
      const xx = x + 2.41 * Math.sin(i * 114 + k * 17.7),
        zz = z + 2.42 * Math.cos((k + 7) * i + k * 0.65);
      const r = 0.029 + 0.05 * Math.abs(Math.sin(k + i * 5));
      if (!snow)
        put(scree, rock, xx, 0.013, zz, r * 1.6, r * 0.82, r * 1.51, 0, k + i);
    }
    if (temple && k % 3 === 1)
      put(drift, water, x, 0.002, z, 2.26, 0.014, 1.29, 0, k);
    if (snow && k % 4 === 0)
      put(drift, ground, x, -0.11, z, 2.01, 0.15, 2.32, 0, k);
  }
  function edge(x, z, di, dj, k, perimeter) {
    if (snow) {
      for (let i = 0; i < 3; i++) {
        const t = 1.61 * (i - 1);
        put(
          drift,
          ground,
          x + dj * t,
          0.019,
          z + di * t,
          di ? 1.13 : 1.67,
          0.42 + ((k + i) % 5) * 0.145,
          dj ? 1.13 : 1.67,
          0,
          0,
          0,
        );
      }
      if (k % 4 === 0)
        put(stone, rock, x, 0.42, z, 0.86, 1.01, 0.91, 0, k, 0.27);
    } else {
      for (let j = 0; j < 9; j++) {
        const t = -2.4 + j * 0.55 + Math.sin(k + j * 71) * 0.13;
        const recess = Math.cos(k * 13 + j * 3.7) * 0.27;
        const r = 0.12 + ((k * 29 + j * 7) % 13) * 0.038;
        put(
          scree,
          rock,
          x + dj * t + di * recess,
          0.02,
          z + di * t + dj * recess,
          r * 1.65,
          r,
          r * 1.41,
          0,
          j,
        );
        if (temple) {
          for (let q = 0; q < 5; q++)
            put(
              blade,
              brush,
              x + dj * t - di * 0.59,
              0.137,
              z + di * t - dj * 0.59,
              0.03,
              0.35 + 0.2 * Math.cos(q * k),
              0.056,
              q * 0.27,
              j * 0.43,
              q * 0.26 - 0.49,
            );
        } else if (j % 4 === 0)
          put(
            blade,
            ice,
            x + dj * t,
            0.22,
            z + di * t,
            0.21,
            0.61 + 0.18 * Math.sin(k),
            0.23,
            0,
            k,
            0.52,
          );
      }
    }
    if (perimeter) {
      // Extend the ground below the walkable ridge into the distant valley.
      put(
        drift,
        ground,
        x + di * 2.9,
        -1.64,
        z + dj * 2.9,
        5.5,
        1.49,
        5.5,
        0,
        k,
      );
    }
    if (perimeter && k % 4 === 0 && k !== 54) {
      if (temple) monolith(x + di * 4, z + dj * 4, 8 + (k % 14), 3.3);
      else
        put(
          stone,
          rock,
          x + di * 5,
          -0.52,
          z + dj * 5,
          2.46,
          2.6 + (k % 5),
          2.71,
          0,
          k,
          0.37,
        );
    }
    if (k % 5 === 0) {
      const xx = x - di * 0.86,
        zz = z - dj * 0.86;
      rod(steel, xx, 0.69, zz, 0.045, 1.42, 0.045);
      rod(temple ? amber : cyan, xx, 1.42, zz, 0.058, 0.39, 0.058);
      lamps.push({
        x: xx,
        y: 1.54,
        z: zz,
        color: temple ? 0xff9624 : 0x9eddff,
      });
    }
  }
  return { tile, edge, wall };
}
