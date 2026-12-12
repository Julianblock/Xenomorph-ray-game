import * as T from "three";

const face = new T.TextureLoader().load(window.ART.face);
face.colorSpace = T.SRGBColorSpace;
face.anisotropy = 8;
function relief(x, y, cx, cy, w, h) {
  return Math.exp(-(((x - cx) / w) ** 2 + ((y - cy) / h) ** 2));
}
// Each horizontal section has a photo row, height, radius at the temples,
// front depth, ear-line depth and usable half-width of the portrait in pixels.
const sections = [
  [2, 0.211, 0.06, 0.075, 0.018, 206],
  [38, 0.193, 0.1, 0.099, 0.017, 240],
  [92, 0.163, 0.127, 0.13, 0.016, 286],
  [173, 0.124, 0.149, 0.152, 0.013, 324],
  [210, 0.104, 0.155, 0.159, 0.012, 332],
  [273, 0.076, 0.158, 0.159, 0.01, 346],
  [340, 0.043, 0.157, 0.152, 0.006, 331],
  [366, 0.03, 0.157, 0.149, 0.004, 325],
  [429, 0.002, 0.159, 0.154, 0, 315],
  [488, -0.025, 0.162, 0.16, -0.004, 315],
  [535, -0.047, 0.162, 0.158, -0.006, 320],
  [581, -0.068, 0.161, 0.157, -0.009, 320],
  [629, -0.09, 0.157, 0.156, -0.013, 318],
  [688, -0.116, 0.151, 0.153, -0.021, 306],
  [752, -0.144, 0.136, 0.15, -0.034, 283],
  [807, -0.165, 0.115, 0.145, -0.055, 250],
  [864, -0.187, 0.089, 0.138, -0.077, 198],
  [924, -0.204, 0.061, 0.129, -0.095, 154],
  [974, -0.215, 0.027, 0.117, -0.109, 85],
  [985, -0.218, 0.002, 0.107, -0.109, 6],
];
function surface(rows, cols, sample, material) {
  const points = [],
    uv = [],
    indices = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const [x, y, z, u, v] = sample(j / rows, i / cols);
      points.push(x, y, z);
      uv.push(u, 1 - v);
      if (i === cols || j === rows) continue;
      const a = j * (cols + 1) + i,
        b = a + 1,
        c = a + cols + 1;
      indices.push(a, c, b, b, c, c + 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const part = new T.Mesh(geo, material);
  part.castShadow = true;
  return part;
}
export function portrait(head) {
  const skin = new T.MeshStandardMaterial({
    map: face,
    roughness: 0.84,
    emissiveMap: face,
    emissive: 0x888888,
    bumpMap: face,
    bumpScale: 0.0013,
    side: T.DoubleSide,
  });
  head.add(
    surface(
      95,
      80,
      (row, col) => {
        const t = row * (sections.length - 1);
        const n = Math.min(sections.length - 2, Math.floor(t));
        const [py, y, width, depth, temple, half] = sections[n].map((k, i) =>
          T.MathUtils.lerp(k, sections[n + 1][i], t - n),
        );
        const angle = (col - 0.5) * Math.PI,
          x = -width * Math.sin(angle);
        const cheek = Math.abs(x),
          center = Math.cos(angle);
        let z = temple - (depth + temple) * Math.pow(center, 0.77);
        // Sculpt the bridge, nose tip, brow, eye sockets, cheeks and projecting beard.
        z -= 0.022 * relief(x, y, 0, -0.005, 0.019, 0.062);
        z -= 0.032 * relief(x, y, 0, -0.029, 0.031, 0.023);
        z += 0.011 * relief(cheek, y, 0.061, 0.03, 0.038, 0.018);
        z -= 0.006 * relief(cheek, y, 0.062, 0.063, 0.046, 0.018);
        z -= 0.01 * relief(cheek, y, 0.081, -0.032, 0.043, 0.042);
        z -= 0.012 * relief(x, y, 0, -0.071, 0.061, 0.015);
        z -= 0.033 * relief(x, y, 0, -0.152, 0.078, 0.054);
        z += 0.005 * relief(x, y, 0, -0.089, 0.052, 0.008);
        const px = 510 + Math.sin(angle) * half;
        return [x, y, z, px / 1024, py / 1024];
      },
      skin,
    ),
  );
  // Back of the head is covered by the ribbed wool cap and headset.
  const skull = new T.Mesh(
    new T.SphereGeometry(1, 32, 24),
    new T.MeshStandardMaterial({ color: 0x745447, roughness: 0.96 }),
  );
  skull.position.set(0, 0.014, 0.028);
  skull.scale.set(0.153, 0.175, 0.148);
  head.add(skull);
  const wool = new T.MeshStandardMaterial({
    map: face,
    bumpMap: face,
    bumpScale: 0.003,
    color: 0xc3c5cb,
    roughness: 0.93,
    side: T.DoubleSide,
  });
  const cap = (row, col) => {
    const a = (col - 0.5) * Math.PI * 2;
    const brim = 0.107 - 0.075 * (1 - Math.cos(a));
    const f = (row * Math.PI) / 2;
    const radius = 0.171 * Math.min(1, Math.sin(f) * 1.08);
    const pleat = 0.001 * Math.cos(98 * a);
    const r = radius + pleat * Math.sin(f);
    return [
      -r * Math.sin(a),
      brim + (0.239 - brim) * Math.cos(f),
      0.007 - r * 1.1 * Math.cos(a),
      0.5 + 0.188 * Math.sin(a * 3.5),
      0.012 + 0.16 * row,
    ];
  };
  head.add(surface(30, 200, cap, wool));
  const pts = Array.from(
    { length: 96 },
    (_, i) => new T.Vector3(...cap(1, i / 96).slice(0, 3)),
  );
  const trim = new T.Mesh(
    new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 120, 0.0055, 7, true),
    new T.MeshStandardMaterial({ color: 0x792b22, roughness: 0.78 }),
  );
  head.add(trim);
}
