import * as T from "three";

export function habitat(scene, tools) {
  const { steel, dark, rust, amber, cyan } = tools;
  const station = new T.Group();
  station.position.set(48, 11, -30);
  station.rotation.set(0.17, -0.31, -0.46);
  scene.add(station);
  const arrays = new T.MeshStandardMaterial({
    color: 0x26344d,
    roughness: 0.32,
    metalness: 0.55,
  });
  const hub = new T.Group();
  station.add(hub);
  const square = new T.BoxGeometry(1, 1, 1);
  const dummy = new T.Object3D(),
    packs = new Map();
  function block(parent, mat, x, y, z, w, h, d, theta = 0) {
    const id = parent.id + "-" + mat.id;
    if (!packs.has(id)) packs.set(id, { parent, mat, list: [] });
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, theta);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    packs.get(id).list.push(dummy.matrix.clone());
  }
  function band(r, w, z, m) {
    const drum = new T.Mesh(new T.TorusGeometry(r, w, 10, 96), m);
    drum.position.z = z;
    hub.add(drum);
  }
  for (const z of [-1.52, 1.52]) {
    band(9, 0.76, z, steel);
    band(9.4, 0.166, z + 0.64, dark);
    band(8.61, 0.125, z + 0.71, rust);
    band(8.35, 0.056, z + 0.6, cyan);
  }
  band(2, 0.38, 2, steel);
  for (let j = 0; j < 72; j++) {
    const theta = (j * Math.PI) / 36;
    const arm = (m, r, z, l, w, d) =>
      block(
        hub,
        m,
        r * Math.cos(theta),
        r * Math.sin(theta),
        z,
        l,
        w,
        d,
        theta,
      );
    if (j % 9 === 0) {
      arm(steel, 4.96, 0, 8, 0.44, 2.3);
      for (const s of [-1, 1]) arm(rust, 4.96, s * 1.24, 7.6, 0.17, 0.26);
      arm(dark, 7.66, 0, 1.12, 0.93, 3.36);
    }
    if (j % 3 === 0) {
      arm(dark, 9.03, 0, 1.83, 1.04, 4.88);
      arm(steel, 9.25, 0.06, 1.65, 0.75, 5.24);
      arm(j % 9 ? cyan : amber, 9.39, 2.73, 0.43, 0.32, 0.14);
    }
    arm(j % 3 ? cyan : amber, 9.02, 2.37, 0.123, 0.52, 0.12);
  }
  const hull = new T.Mesh(new T.CylinderGeometry(1.86, 1.44, 13.7, 24), steel);
  hull.rotation.x = Math.PI / 2;
  station.add(hull);
  for (let j = 0; j < 4; j++) {
    const collar = new T.Mesh(
      new T.TorusGeometry(1.51 + j * 0.114, 0.133, 9, 38),
      j === 3 ? cyan : dark,
    );
    collar.position.z = 4.02 + j * 0.91;
    station.add(collar);
  }
  for (let j = 0; j < 10; j++) {
    const a = (j * Math.PI) / 5;
    block(
      station,
      steel,
      1.6 * Math.cos(a),
      1.6 * Math.sin(a),
      3.57,
      0.155,
      0.314,
      5.81,
      a,
    );
  }
  block(station, dark, 0, 0, -5.3, 41, 0.62, 0.62);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = s * (12 + i * 2.51);
      block(station, arrays, x, 0, -5.3, 2.35, 9.4, 0.22);
      for (let k = -4; k <= 4; k++)
        block(station, steel, x, k, -5.14, 2.35, 0.058, 0.05);
      block(station, steel, x + s * 1.14, 0, -5.14, 0.083, 9.42, 0.08);
    }
    block(station, amber, 20.58 * s, 0, -5.25, 0.21, 0.26, 0.3);
  }
  for (const { parent, mat, list } of packs.values()) {
    const geom = new T.InstancedMesh(square, mat, list.length);
    list.forEach((m, i) => geom.setMatrixAt(i, m));
    parent.add(geom);
  }
  return (t) => {
    hub.rotation.z = t * 0.054;
  };
}
