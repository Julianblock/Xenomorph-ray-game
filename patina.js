import * as T from "three";

// Deterministic fine surface grain shared across reusable props.
function patina(timber) {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  const pixels = g.createImageData(size, size);
  let seed = 7685;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let y = 0; y < size; y++) {
    let row = (random() - 0.5) * 13;
    for (let x = 0; x < size; x++) {
      const u = x / size,
        v = y / size;
      const warp =
        v +
        0.014 * Math.sin(8 * u + 6 * v) +
        0.004 * Math.sin(u * 23) +
        0.04 * Math.sin(u * 3 + v * 4);
      const edge = Math.min(u, v, 1 - u, 1 - v);
      const rough = Math.sin(u * 63 + v * 22) * Math.sin(v * 41 - u * 14) * 4.3;
      const a = timber
        ? 204 +
          21 * Math.sin(71 * warp) +
          10 * Math.cos(warp * 403) +
          13 * Math.cos(187 * warp + Math.sin(warp * 33) * 4) +
          random() * 24
        : 209 +
          row +
          rough +
          random() * 24 +
          (edge < 0.027 ? 38 * (1 - edge / 0.027) : 0);
      const i = 4 * (y * size + x);
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = a;
      pixels.data[i + 3] = 255;
    }
  }
  g.putImageData(pixels, 0, 0);
  if (!timber)
    for (let j = 0; j < 870; j++) {
      const x = random() * size,
        y = random() * size;
      const l = Math.pow(random(), 4) * 83;
      g.lineWidth = random() * 1.23;
      g.strokeStyle = j % 2 ? "#ffffff78" : "#56565652";
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + l * (random() - 0.5), y + l * (random() - 0.5));
      g.stroke();
    }
  const tex = new T.CanvasTexture(c);
  tex.anisotropy = 8;
  return tex;
}
const metalGrain = patina(false),
  woodGrain = patina(true);
export function weathered(material, timber = false) {
  material.map = material.bumpMap = timber ? woodGrain : metalGrain;
  material.bumpScale = timber ? 0.004 : 0.0029;
  material.color.multiplyScalar(1.24);
  return material;
}
