import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
function strata() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const tile = document.createElement("canvas"),
    brush = tile.getContext("2d");
  let seed = 34117;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  // Accumulate several scales of noise into a single repeatable height field.
  for (let n = 4; n <= 512; n *= 2) {
    tile.width = tile.height = n;
    const pixels = brush.createImageData(n, n);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const x = 255 * random();
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = x;
      pixels.data[i + 3] = 255;
    }
    brush.putImageData(pixels, 0, 0);
    ctx.globalAlpha = n === 4 ? 1 : 0.31;
    ctx.drawImage(tile, 0, 0, 512, 512);
  }
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.MirroredRepeatWrapping;
  map.anisotropy = 4;
  return map;
}
export function landscape(ice, put, scene, lamps) {
  const map = strata();
  const cliff = new T.MeshStandardMaterial({
    color: ice ? 0x83c1df : 0x64544c,
    map,
    bumpMap: map,
    bumpScale: 0.47,
    roughness: ice ? 0.39 : 0.87,
    metalness: 0.17,
  });
  const ground = new T.MeshStandardMaterial({
    color: ice ? 0xe9f5ff : 0x725349,
    map,
    bumpMap: map,
    bumpScale: 0.16,
    roughness: ice ? 0.78 : 0.91,
  });
  const streak = new T.MeshBasicMaterial({ color: ice ? 0xb6edf8 : 0xff712a });
  const stone = new RoundedBoxGeometry(1, 1, 1, 3, 0.16);
  const pillar = new T.CylinderGeometry(0.42, 0.55, 1, ice ? 5 : 7, 4);
  const drift = new T.IcosahedronGeometry(1, 1);
  const offset = stone.attributes.position;
  for (let i = 0; i < offset.count; i++) {
    const x = offset.getX(i),
      y = offset.getY(i),
      z = offset.getZ(i);
    const a =
      0.94 + 0.065 * Math.sin(14 * x + 18 * z + 3 * y) * Math.cos(22 * y + x);
    offset.setXYZ(
      i,
      x * a,
      y + 0.092 * Math.cos(6 * z - 3 * x) * Math.sin(12 * x),
      z * a,
    );
  }
  stone.computeVertexNormals();
  const sky = ice ? 0x849da9 : 0x542e24;
  scene.fog.color.setHex(sky);
  scene.background = new T.Color(sky);
  const light = new T.DirectionalLight(
    ice ? 0xc6e7fb : 0xff7e4d,
    ice ? 1.75 : 2.07,
  );
  light.position.set(3, 1.9, -1);
  scene.add(light);
  for (let i = 0; i < 32; i++) {
    const angle = (i * Math.PI) / 16;
    put(
      drift,
      cliff,
      32 + Math.sin(angle) * 59,
      -8,
      24 + Math.cos(angle) * 59,
      12,
      18 + ((i * 7) % 26),
      13,
      0,
      angle,
      Math.sin(angle) * 0.28,
    );
  }
  function ridge(x, z, k) {
    const h = 4.8 + ((k * 11) % 6) * 0.72;
    put(
      stone,
      cliff,
      x,
      h * 0.42,
      z,
      5.05,
      h * 1.1,
      5.05,
      0,
      ((k % 4) * Math.PI) / 2,
    );
    for (let j = 0; j < 7; j++) {
      const side = k * 2.06 + j * 0.9;
      const cx = x + Math.sin(side) * 1.61,
        cz = z + Math.cos(side) * 1.61;
      const y = h * (0.44 + ((k * j) % 5) * 0.024);
      put(
        pillar,
        cliff,
        cx,
        y - 0.4,
        cz,
        1.5,
        2 * y,
        1.5,
        0,
        side,
        Math.sin(j * k) * 0.113,
      );
      if (ice)
        put(drift, ground, cx, 2 * y - 0.42, cz, 0.79, 0.27, 0.84, 0, side);
      else if (j % 3 === 1)
        put(pillar, streak, cx, 0.11, cz, 1.58, 0.21, 1.6, 0.04, side);
    }
    if (ice) put(drift, ground, x, h * 0.94, z, 2.8, 0.81, 2.7, 0, k);
  }
  function edge(x, z, di, dj, k) {
    put(
      drift,
      ground,
      x,
      0.025,
      z,
      di ? 0.78 : 2.28,
      0.17 + (k % 4) * 0.08,
      dj ? 0.78 : 2.28,
      0,
      0,
      0,
    );
    for (let i = 0; i < 6; i++) {
      const dx = ((k * i) % 11) * 0.16 - 1.1;
      const radius = 0.085 + ((k + i) % 5) * 0.04;
      put(
        drift,
        cliff,
        x + dj * dx - di * 0.8,
        0.05,
        z + di * dx - dj * 0.8,
        radius,
        radius * 0.75,
        radius * 1.46,
        0,
        k * i,
      );
    }
    if (k % 3 === 0) {
      const sx = x - di * 0.53,
        sz = z - dj * 0.53;
      put(pillar, cliff, sx, 0.68, sz, 0.119, 1.36, 0.119);
      put(pillar, streak, sx, 1.42, sz, 0.133, 0.28, 0.133);
      lamps.push({ x: sx, y: 1.56, z: sz, color: ice ? 0x84ceff : 0xff5e1e });
    }
  }
  return { ground, ridge, edge };
}
