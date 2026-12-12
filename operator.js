import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

function nameplate() {
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 145;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#162128";
  ctx.fillRect(0, 0, 384, 145);
  ctx.strokeStyle = "#d3954a";
  ctx.lineWidth = 8;
  ctx.strokeRect(5, 5, 374, 135);
  ctx.font = "bold 109px monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = "#f3ead3";
  ctx.fillText("R A Y", 192, 109);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map });
}
export function makeRay() {
  const root = new T.Group();
  const cube = new RoundedBoxGeometry(1, 1, 1, 3, 0.16);
  const ball = new T.SphereGeometry(1, 20, 14);
  const cloth = (color, roughness = 0.81, metalness = 0.06) =>
    new T.MeshStandardMaterial({ color, roughness, metalness });
  const coat = cloth(0x69704d),
    fold = cloth(0x414933),
    boots = cloth(0x202324),
    pants = cloth(0x343d42),
    skin = cloth(0xc48f77),
    beard = cloth(0x55443b),
    salt = cloth(0x988c7c),
    cap = cloth(0x40434a);
  const pack = cloth(0x3c4746, 0.46, 0.35),
    steel = cloth(0x808987, 0.29, 0.71),
    rust = cloth(0xa94929),
    amber = cloth(0xda9142);
  const glow = new T.MeshBasicMaterial({ color: 0x80ece0 });
  function joint(parent, x, y, z) {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  function add(parent, geo, material, x, y, z, a, b, c) {
    const mesh = new T.Mesh(geo, material);
    mesh.scale.set(a, b, c);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const box = (g, ...args) => add(g, cube, ...args);
  const oval = (g, ...args) => add(g, ball, ...args);
  const grain = document.createElement("canvas");
  grain.width = grain.height = 256;
  const brush = grain.getContext("2d");
  brush.fillStyle = "#afafaf";
  brush.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 4) {
      const shade = Math.floor(103 + Math.random() * 145);
      brush.fillStyle = "rgb(" + shade + "," + shade + "," + shade + ")";
      brush.fillRect(x + (y % 4), y, 2, 2);
    }
  }
  const weave = new T.CanvasTexture(grain);
  for (const material of [coat, fold, pants, cap, boots]) {
    material.map = weave;
    material.bumpMap = weave;
    material.bumpScale = 0.012;
  }
  function band(parent, material, y, r, thickness, depth) {
    const seam = add(
      parent,
      new T.TorusGeometry(r, thickness, 6, 32),
      material,
      0,
      y,
      0,
      1,
      depth,
      1,
    );
    seam.rotation.x = Math.PI / 2;
  }
  const hips = joint(root, 0, 0.9, 0);
  const body = joint(hips, 0, 0, 0);
  oval(body, coat, 0, 0.324, 0, 0.341, 0.425, 0.25);
  box(body, coat, 0, 0.355, 0, 0.615, 0.544, 0.408);
  oval(body, fold, 0, 0.596, 0.029, 0.33, 0.16, 0.25);
  oval(body, skin, 0, 0.672, 0, 0.114, 0.143, 0.117);
  box(body, boots, 0, 0.05, 0, 0.598, 0.098, 0.431);
  box(body, steel, 0, 0.06, -0.224, 0.128, 0.073, 0.023);
  box(body, fold, 0, 0.369, -0.24, 0.038, 0.495, 0.025);
  band(body, fold, 0.614, 0.333, 0.016, 0.76);
  band(body, coat, 0.646, 0.31, 0.026, 0.75);
  const head = joint(body, 0, 0.826, -0.027);
  oval(head, skin, 0, 0, 0, 0.154, 0.192, 0.16);
  oval(head, skin, 0, -0.029, -0.153, 0.032, 0.035, 0.044);
  oval(head, beard, 0, -0.115, -0.102, 0.084, 0.083, 0.07);
  oval(head, salt, 0, -0.152, -0.121, 0.06, 0.055, 0.049);
  oval(head, beard, 0, -0.071, -0.154, 0.082, 0.019, 0.025);
  oval(head, cap, 0, 0.112, 0.007, 0.169, 0.125, 0.173);
  oval(head, rust, 0, 0.063, 0, 0.174, 0.05, 0.178);
  oval(head, cap, 0, 0.081, 0, 0.176, 0.055, 0.18);
  for (let i = 0; i < 5; i++)
    band(head, cap, 0.063 + i * 0.012, 0.172 - i * 0.001, 0.0055, 1.024);
  band(head, rust, 0.05, 0.172, 0.005, 1.015);
  const legs = [],
    arms = [];
  for (const side of [-1, 1]) {
    oval(head, skin, side * 0.145, -0.01, 0, 0.025, 0.044, 0.03);
    oval(
      head,
      beard,
      side * 0.059,
      0.03,
      -0.147,
      0.041,
      0.008,
      0.011,
    ).rotation.z = side * 0.08;
    oval(head, boots, side * 0.057, 0.006, -0.149, 0.014, 0.009, 0.007);
    box(head, boots, side * 0.16, 0, 0.008, 0.041, 0.125, 0.098);
    box(head, pack, side * 0.178, 0, 0.008, 0.017, 0.083, 0.078);
    box(
      body,
      boots,
      side * 0.206,
      0.428,
      -0.179,
      0.084,
      0.447,
      0.104,
    ).rotation.z = side * -0.14;
    box(
      body,
      boots,
      side * 0.227,
      0.373,
      0.177,
      0.055,
      0.49,
      0.093,
    ).rotation.z = -0.12 * side;
    box(body, pack, side * 0.206, 0.4, -0.235, 0.074, 0.097, 0.031);
    box(body, fold, side * 0.266, 0.072, 0.053, 0.119, 0.141, 0.184);
    const thigh = joint(hips, side * 0.151, -0.01, 0);
    oval(thigh, pants, 0, -0.184, 0, 0.133, 0.266, 0.14);
    box(thigh, pack, side * 0.099, -0.227, 0.012, 0.094, 0.18, 0.177);
    const knee = joint(thigh, 0, -0.41, 0);
    oval(knee, pants, 0, -0.154, 0.011, 0.105, 0.236, 0.11);
    band(knee, boots, -0.15, 0.105, 0.011, 1.04);
    band(knee, pack, -0.284, 0.103, 0.014, 1.09);
    box(knee, boots, 0, -0.027, -0.097, 0.168, 0.177, 0.068);
    box(knee, boots, 0, -0.372, -0.046, 0.194, 0.178, 0.313);
    box(knee, pack, 0, -0.44, -0.05, 0.196, 0.038, 0.318);
    legs.push({ thigh, knee });
    const shoulder = joint(body, side * 0.327, 0.523, 0);
    oval(shoulder, coat, 0, -0.137, 0.015, 0.113, 0.214, 0.122);
    box(shoulder, fold, 0, -0.096, 0, 0.218, 0.174, 0.238);
    box(shoulder, amber, side * 0.109, -0.086, 0, 0.016, 0.055, 0.145);
    const elbow = joint(shoulder, 0, -0.309, 0);
    oval(elbow, coat, 0, -0.133, 0, 0.093, 0.183, 0.097);
    box(elbow, boots, 0, -0.306, 0, 0.146, 0.145, 0.124);
    arms.push({ shoulder, elbow });
  }
  box(body, boots, 0, 0.385, 0.213, 0.42, 0.522, 0.117);
  box(body, pack, 0, 0.377, 0.282, 0.36, 0.465, 0.13);
  box(body, fold, 0, 0.307, 0.354, 0.3, 0.194, 0.033);
  box(body, nameplate(), 0, 0.51, 0.356, 0.302, 0.113, 0.025);
  for (let i = 0; i < 4; i++)
    box(body, boots, 0, 0.268 + i * 0.034, 0.371, 0.208, 0.014, 0.016);
  for (const side of [-1, 1]) {
    box(body, steel, side * 0.195, 0.386, 0.272, 0.04, 0.392, 0.094);
    box(body, amber, side * 0.196, 0.416, 0.321, 0.041, 0.15, 0.017);
    box(body, glow, side * 0.1, 0.174, 0.354, 0.086, 0.014, 0.015);
  }
  const mount = joint(body, 0.155, 0.406, -0.452);
  mount.scale.setScalar(0.76);
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = shadowCanvas.height = 96;
  const g = shadowCanvas.getContext("2d"),
    gradient = g.createRadialGradient(48, 48, 4, 48, 48, 48);
  gradient.addColorStop(0, "#000b");
  gradient.addColorStop(1, "#0000");
  g.fillStyle = gradient;
  g.fillRect(0, 0, 96, 96);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.5, 1.12),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shadowCanvas),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  root.add(shadow);
  function equip(model) {
    mount.clear();
    const held = model.clone();
    held.rotation.y = 0;
    mount.add(held);
  }
  function pose(
    position,
    yaw,
    pitch,
    stride,
    forward,
    side,
    lift,
    kick,
    reload,
    sprint,
  ) {
    root.position.set(position.x, lift, position.z);
    root.rotation.y = yaw;
    shadow.position.y = 0.044 - lift;
    shadow.material.opacity = 1 - lift * 0.47;
    const moving = forward || side;
    const swing = moving ? Math.sin(stride) : 0;
    hips.position.y = 0.91 - (moving ? 0.043 * Math.abs(Math.cos(stride)) : 0);
    body.rotation.x = -0.055 - (sprint ? 0.15 : 0) + pitch * 0.16;
    body.rotation.y = 0.073 * swing;
    head.rotation.x = pitch * 0.53;
    legs.forEach(({ thigh, knee }, i) => {
      const phase = swing * (i ? 1 : -1);
      thigh.rotation.x =
        lift > 0.04
          ? i
            ? 0.72
            : -0.14
          : forward * phase * (sprint ? 0.76 : 0.55);
      thigh.rotation.z = side * phase * 0.41 + (i ? 1 : -1) * 0.055;
      knee.rotation.x = lift > 0.04 ? -0.84 : -0.09 - Math.max(0, phase) * 0.79;
    });
    arms.forEach(({ shoulder, elbow }, i) => {
      shoulder.rotation.x = (i ? 0.43 : 0.82) + pitch * 0.54 + kick * 0.085;
      shoulder.rotation.z = (i ? -1 : 1) * 0.094;
      elbow.rotation.x = (i ? 1.39 : 0.82) - reload * 0.65;
      elbow.rotation.z = i ? -0.42 : 0.84;
    });
    mount.rotation.x = pitch * 0.73 + kick * 0.13 - reload * 0.57;
    mount.position.z = -0.452 + kick * 0.086;
  }
  return { root, pose, equip };
}
