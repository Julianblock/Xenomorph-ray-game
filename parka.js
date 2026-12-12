import * as T from "three";
const textile = new T.TextureLoader().load(window.ART.parka);
textile.colorSpace = T.SRGBColorSpace;
textile.anisotropy = 8;

// Rings are measured from the hip socket. The upper edge falls below the chin.
const rings = [
  [0.004, 0.278, 0.206, 0],
  [0.063, 0.3, 0.228, 0.004],
  [0.094, 0.29, 0.217, 0.004],
  [0.117, 0.312, 0.233, 0],
  [0.155, 0.323, 0.236, 0.003],
  [0.264, 0.337, 0.253, 0.003],
  [0.395, 0.334, 0.249, 0.002],
  [0.518, 0.331, 0.238, -0.004],
  [0.57, 0.337, 0.227, -0.003],
  [0.613, 0.309, 0.204, 0.001],
  [0.646, 0.254, 0.171, 0.007],
  [0.662, 0.193, 0.162, 0.006],
  [0.693, 0.226, 0.199, 0.009],
  [0.722, 0.214, 0.183, 0.01],
  [0.738, 0.182, 0.164, 0.013],
  [0.721, 0.157, 0.147, 0.007],
  [0.664, 0.148, 0.128, 0.006],
];
export function parka() {
  const verts = [],
    uv = [],
    indices = [],
    slices = 72;
  for (const [row, [height, width, depth, offset]] of rings.entries()) {
    for (let i = 0; i <= slices; i++) {
      const phi = (i / slices - 0.5) * Math.PI * 2;
      const fall = Math.max(0, Math.cos(phi)) ** 4;
      const x = -Math.sin(phi) * width;
      const fold =
        (row === 5 || row === 8 ? 0.006 : 0.0025) * Math.sin(8 * phi + row);
      const z = offset - (depth + fold) * Math.cos(phi);
      const y = height - (row > 10 ? 0.068 : 0) * fall;
      verts.push(x, y, z);
      const u = row > 10 ? 0.18 + 0.13 * Math.sin(phi) : 0.5 + phi * 0.33;
      uv.push(
        Math.max(0.003, Math.min(0.997, u)),
        row > 10 ? 0.36 + (height - 0.655) * 3 : height / 0.675,
      );
      const a = row * (slices + 1) + i,
        b = a + 1,
        c = a + slices + 1;
      if (row < rings.length - 1 && i < slices)
        indices.push(a, b, c, b, c + 1, c);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const jacket = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({
      map: textile,
      roughness: 0.61,
      bumpMap: textile,
      bumpScale: 0.012,
      emissiveMap: textile,
      emissive: 0x555555,
      side: T.DoubleSide,
    }),
  );
  jacket.castShadow = true;
  jacket.receiveShadow = true;
  return jacket;
}
