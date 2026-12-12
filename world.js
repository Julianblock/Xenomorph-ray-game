import { weathered } from "./patina.js";
import { haze } from "./atmosphere.js";
import { contact } from "./frontier-materials.js";
import { resonator } from "./resonator.js";
import { frontier } from "./frontier.js";
import { landscape } from "./landscape.js";
import { fieldKit } from "./field-kit.js";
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
  bone = metal(0x818c83, 0.29, 0.59),
  rubber = metal(0x373d40, 0.8, 0.12);
for (const mat of [dark, steel, rust, black, rubber]) weathered(mat);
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
  g.fillText(text, 18, 83, 474);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map: t, side: T.DoubleSide });
}
const alienTex = texture("resin");
const carapace = new T.MeshPhysicalMaterial({
  color: 0x697d83,
  map: alienTex,
  bumpMap: alienTex,
  bumpScale: 0.035,
  roughness: 0.34,
  metalness: 0.39,
  clearcoat: 0.56,
  clearcoatRoughness: 0.25,
});
const crown = new T.MeshPhysicalMaterial({
  color: 0x101a22,
  roughness: 0.245,
  metalness: 0.45,
  clearcoat: 0.93,
  clearcoatRoughness: 0.16,
  iridescence: 0.21,
  iridescenceThicknessRange: [150, 370],
});
const tendon = new T.MeshStandardMaterial({
  color: 0x83939d,
  map: alienTex,
  bumpMap: alienTex,
  bumpScale: 0.019,
  roughness: 0.41,
  metalness: 0.31,
});
function sinew(group, a, b, rx, rz, material) {
  let d = b.clone().sub(a),
    m = a.clone().add(b).multiplyScalar(0.5);
  let o = part(group, ball, material, m.x, m.y, m.z, rx, d.length() * 0.56, rz);
  o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return o;
}
function curve(group, points, r, material) {
  const geo = new T.TubeGeometry(
    new T.CatmullRomCurve3(points),
    Math.max(6, (points.length - 1) * 3),
    r,
    6,
    false,
  );
  const mesh = new T.Mesh(geo, material);
  group.add(mesh);
  return mesh;
}
function combine(group) {
  for (const g of group.children.filter((c) => c.isGroup)) combine(g);
  const groups = new Map();
  for (const o of group.children.filter((c) => c.isMesh)) {
    o.updateMatrix();
    const geom = o.geometry.clone().applyMatrix4(o.matrix);
    if (!groups.has(o.material)) groups.set(o.material, []);
    groups.get(o.material).push(geom);
    group.remove(o);
  }
  for (const [mat, geos] of groups) {
    const geometry = mergeGeometries(geos);
    geos.forEach((g) => g.dispose());
    group.add(new T.Mesh(geometry, mat));
  }
}
function buildChorus(kind) {
  const root = new T.Group(),
    body = new T.Group();
  root.add(body);
  const lump = (g, x, y, z, a, b, c, mat = carapace, r = 0) =>
    part(g, ball, mat, x, y, z, a, b, c, r);
  // The rib cage leans ahead of the pelvis and the skull overhangs the shoulders.
  lump(body, 0, 0.12, -0.04, 0.225, 0.34, 0.215);
  lump(body, 0, 0.45, 0.095, 0.334, 0.38, 0.225, carapace, 0.41);
  lump(body, 0, -0.18, -0.13, 0.26, 0.21, 0.19);
  const head = new T.Group();
  head.position.set(0, 0.82, 0.235);
  body.add(head);
  const boss = kind === "cantor";
  const glow = red;
  if (!boss)
    resonator(head, kind, {
      lump,
      curve,
      link,
      V,
      crown,
      carapace,
      tendon,
      black,
      bone,
      shell,
    });
  else {
    // A split facial shield and paired rows of resonating fins frame the throat.
    lump(head, 0, 0.06, 0.09, 0.244, 0.236, 0.29, black);
    lump(head, 0, -0.06, 0.34, 0.138, 0.165, 0.098, tendon);
    for (const s of [-1, 1]) {
      const cheek = lump(
        head,
        s * 0.134,
        0.095,
        0.167,
        0.172,
        0.204,
        0.329,
        crown,
        -0.24,
      );
      cheek.rotation.z = s * 0.36;
      curve(
        head,
        [
          V(s * 0.03, 0.24, 0.347),
          V(s * 0.066, 0.12, 0.437),
          V(s * 0.117, 0.025, 0.46),
        ],
        0.016,
        glow,
      );
      curve(
        head,
        [
          V(s * 0.198, 0.056, 0.293),
          V(s * 0.189, -0.079, 0.436),
          V(s * 0.122, -0.18, 0.479),
        ],
        0.047,
        carapace,
      );
      link(
        head,
        V(s * 0.122, -0.18, 0.479),
        V(s * 0.061, -0.227, 0.554),
        0.038,
        bone,
        cone,
      );
      for (let k = 0; k < 5; k++) {
        const base = V(s * 0.209, 0.105 - k * 0.052, 0.18 - k * 0.043);
        const width = (boss ? 1.05 : 0.44) - k * 0.043;
        const tip = V(
          s * width,
          (boss ? 0.73 : 0.36) - k * 0.148,
          -0.32 - 0.06 * k,
        );
        link(head, base, tip, boss ? 0.114 : 0.061, carapace, cone);
        const mid = base.clone().lerp(tip, 0.63);
        curve(
          head,
          [base, mid.clone().add(V(0, 0.036, 0.075)), tip],
          boss ? 0.018 : 0.009,
          glow,
        );
      }
      for (let k = 0; k < 4; k++) {
        const y = 0.61 - 0.091 * k;
        curve(
          body,
          [
            V(s * 0.047, y - 0.084, 0.367 - k * 0.02),
            V(s * 0.177, y - 0.05, 0.34 - k * 0.019),
            V(s * 0.257, y, 0.29 - k * 0.024),
          ],
          boss ? 0.024 : 0.012,
          glow,
        );
      }
      if (boss) {
        const bar = V(s * 0.84, 0.74, 0.016);
        sinew(body, V(s * 0.25, 0.52, 0), bar, 0.18, 0.14, carapace);
        for (let k = 0; k < 4; k++) {
          const h = 0.64 - k * 0.13;
          link(
            body,
            V(s * 0.59, h, 0),
            V(s * (1.15 - 0.092 * k), h + 0.35, -0.45),
            0.095,
            tendon,
            cone,
          );
        }
      }
    }
  }
  for (const s of [-1, 1]) {
    // Shoulder blades and seven contoured external ribs wrap the chest.
    for (let k = 0; k < 7; k++) {
      let y = 0.68 - k * 0.103,
        w = 0.36 - k * 0.024,
        z = 0.22 - k * 0.026;
      curve(
        body,
        [
          V(s * 0.032, y - 0.085, z + 0.132),
          V(s * w * 0.65, y - 0.035, z + 0.14),
          V(s * w, y + 0.015, z + 0.05),
          V(s * w * 0.95, y + 0.055, z - 0.145),
        ],
        k < 4 ? 0.035 : 0.027,
        tendon,
      );
    }
    curve(
      body,
      [
        V(s * 0.085, 0.7, 0.33),
        V(s * 0.29, 0.73, 0.21),
        V(s * 0.42, 0.61, 0.08),
      ],
      0.045,
      carapace,
    );
    for (let k = 0; k < 3; k++) {
      const from = V(s * 0.166, 0.63 - 0.15 * k, -0.108);
      const to = V(s * (0.425 + 0.107 * k), 1.12 - 0.162 * k, -0.61 - 0.15 * k);
      const mid = V(s * (0.29 + k * 0.07), 0.88 - 0.16 * k, -0.377);
      curve(body, [from, mid, to], 0.073 - k * 0.01, carapace);
      link(
        body,
        to,
        to.clone().add(V(s * 0.067, 0.091, -0.27)),
        0.083 - k * 0.012,
        shell,
        cone,
      );
      curve(
        body,
        [from, mid.clone().add(V(s * 0.047, 0, 0.046)), to],
        0.016,
        tendon,
      );
    }
  }
  curve(
    body,
    [
      V(0, 0.625, 0.375),
      V(0, 0.36, 0.302),
      V(0, 0.034, 0.189),
      V(0, -0.17, 0.055),
    ],
    0.045,
    shell,
  );
  for (let k = 0; k < 7; k++) {
    const y = 0.594 - k * 0.093;
    lump(
      body,
      0,
      y,
      0.368 - 0.026 * k,
      0.062 - k * 0.003,
      0.06,
      0.043,
      carapace,
      0.19,
    );
  }
  head.name = "head";
  for (const s of [-1, 1]) {
    let arm = new T.Group();
    arm.position.set(s * 0.36, 0.6, 0.11);
    body.add(arm);
    arm.name = "arm" + s;
    const shoulder = V(0, 0, 0),
      elbow = V(s * 0.24, -0.36, -0.055),
      wrist = V(s * 0.35, -0.49, 0.33);
    lump(arm, 0, 0, 0, 0.149, 0.164, 0.16);
    sinew(arm, shoulder, elbow, 0.116, 0.115, carapace);
    sinew(arm, elbow, wrist, 0.081, 0.1, tendon);
    curve(arm, [elbow, V(s * 0.36, -0.43, -0.01), wrist], 0.047, carapace);
    lump(arm, wrist.x, wrist.y, wrist.z, 0.084, 0.065, 0.112);
    for (let j = 0; j < 4; j++) {
      const u = j / 3;
      curve(
        arm,
        [
          V(s * 0.021, 0.135 - u * 0.095, 0.073),
          V(s * 0.149, -0.076 - u * 0.02, 0.089 - u * 0.041),
          V(s * 0.217, -0.233, 0.037 - u * 0.043),
          elbow,
        ],
        0.022,
        j === 0 ? shell : tendon,
      );
      curve(
        arm,
        [
          elbow,
          V(s * (0.294 + u * 0.056), -0.369 + u * 0.041, 0.147),
          V(s * 0.35, -0.451, 0.31),
        ],
        0.023,
        carapace,
      );
      const f = elbow.clone().lerp(wrist, 0.16 + j * 0.197);
      link(
        arm,
        f,
        f.clone().add(V(s * (0.178 - u * 0.068), 0.066, -0.153)),
        0.041,
        shell,
        cone,
      );
    }
    for (let k = 0; k < 4; k++) {
      let x = wrist.x + s * (k - 1.5) * 0.04;
      let tip = V(
        x + s * (0.043 + (k - 1) * 0.034),
        -0.636 - k * 0.009,
        0.594 - Math.abs(k - 1) * 0.041,
      );
      curve(
        arm,
        [V(x, -0.5, 0.36), V(x + s * 0.045, -0.54, 0.48), tip],
        0.02,
        carapace,
      );
      link(
        arm,
        tip,
        V(tip.x - s * 0.018, tip.y - 0.123, tip.z + 0.018),
        0.018,
        bone,
        cone,
      );
    }
    let leg = new T.Group();
    leg.position.set(s * 0.16, -0.19, -0.1);
    body.add(leg);
    leg.name = "leg" + s;
    const hip = V(0, 0, 0),
      knee = V(s * 0.22, -0.34, 0.29),
      heel = V(s * 0.32, -0.68, -0.19),
      foot = V(s * 0.36, -0.89, 0.14);
    sinew(leg, hip, knee, 0.15, 0.141, carapace);
    lump(leg, knee.x, knee.y, knee.z, 0.104, 0.11, 0.105);
    sinew(leg, knee, heel, 0.085, 0.104, tendon);
    curve(leg, [knee, V(s * 0.28, -0.52, 0.005), heel], 0.041, carapace);
    sinew(leg, heel, foot, 0.052, 0.071, tendon);
    for (let i = 0; i < 3; i++) {
      const mid = knee.clone().lerp(heel, 0.22 + i * 0.21);
      curve(
        leg,
        [
          V(mid.x + s * 0.082, mid.y + 0.048, mid.z - 0.041),
          V(mid.x + s * 0.057, mid.y - 0.033, mid.z + 0.089),
          V(mid.x - s * 0.064, mid.y - 0.012, mid.z + 0.064),
        ],
        0.019,
        shell,
      );
    }
    for (let k = 0; k < 3; k++) {
      let x = s * (0.28 + k * 0.079);
      curve(leg, [foot, V(x, -0.91, 0.26), V(x, -0.91, 0.39)], 0.03, carapace);
      link(
        leg,
        V(x, -0.91, 0.39),
        V(x + s * 0.014, -0.93, 0.47),
        0.025,
        bone,
        cone,
      );
    }
  }
  const tail = new T.Group();
  body.add(tail);
  let last = V(0, -0.19, -0.14);
  for (let k = 1; k <= 23; k++) {
    const f = k / 23,
      p = V(
        Math.sin(f * 2.62) * 1.57 + f * f * 0.41,
        -0.19 - 0.76 * Math.sin(f * Math.PI) + f * 1.27,
        -0.14 - 1.89 * Math.sin(f * 2.47),
      ),
      r = 0.111 * (1 - f * 0.8);
    link(tail, last, p, r, carapace);
    lump(tail, p.x, p.y, p.z, r * 1.06, r * 0.84, r * 0.74, tendon);
    if (k > 3)
      link(
        tail,
        p,
        V(p.x, p.y + r * 1.55, p.z - 0.065),
        r * 0.52,
        carapace,
        cone,
      );
    last = p;
  }
  link(
    tail,
    last,
    last.clone().add(V(-0.36, 0.24, 0.36)),
    0.081,
    carapace,
    cone,
  );
  tail.name = "tail";
  combine(root);
  return root;
}
// Cache the four articulated rigs. Clones animate independently and share buffers.
const rigs = new Map();
export function alien(kind) {
  if (!rigs.has(kind)) {
    const rig = buildChorus(kind);
    rig.traverse((part) => {
      if (part.isMesh) sharedGeometry.add(part.geometry);
    });
    rigs.set(kind, rig);
  }
  const root = rigs.get(kind).clone(),
    body = root.children[0];
  const head = root.getObjectByName("head"),
    jaw = root.getObjectByName("jaw"),
    tail = root.getObjectByName("tail");
  const legs = [-1, 1].map((s) => root.getObjectByName("leg" + s));
  const arms = [-1, 1].map((s) => root.getObjectByName("arm" + s));
  const scale = { runner: 0.88, echo: 1, brute: 1.32, cantor: 1.58 }[kind];
  root.scale.setScalar(scale);
  function update(t, moving, lunge = 0, crouch = 0) {
    body.position.y =
      1.142 +
      Math.sin(t * 2) * (0.019 + moving * 0.029) -
      crouch * 0.22 -
      moving * 0.06;
    body.rotation.x = 0.1 + moving * 0.138 + lunge * 0.31 + crouch * 0.18;
    body.rotation.z = Math.sin(t) * 0.055 * moving;
    head.rotation.y = (0.12 + Math.sin(t * 0.57) * 0.38) * (1 - lunge);
    head.rotation.z = Math.sin(t * 0.41) * 0.094;
    if (jaw)
      jaw.rotation.x =
        0.034 + 0.07 * (1 + Math.sin(t * 1.96)) + crouch * 0.2 + lunge * 0.46;
    head.rotation.x = Math.sin(t * 0.7) * 0.05 - body.rotation.x * 0.65;
    legs.forEach(
      (l, i) =>
        (l.rotation.x =
          -body.rotation.x * 0.8 +
          Math.sin(t + i * Math.PI) * 0.55 * moving +
          lunge * 0.65),
    );
    arms.forEach((a, i) => {
      a.rotation.x =
        Math.sin(t + i * Math.PI) * (-0.18 - moving * 0.37) -
        lunge * 0.87 -
        moving * 0.21;
      a.rotation.z =
        Math.cos(t * 0.5 + i) * 0.12 +
        (i ? 1 : -1) * (lunge * 0.47 + crouch * 0.57);
    });
    tail.rotation.y = -0.121 + 0.324 * Math.sin(t * 0.64);
    tail.rotation.x = -body.rotation.x + 0.121 * Math.cos(t * 0.52);
    tail.rotation.z = 0.144 * Math.sin(t * 0.71) + 0.11 * lunge;
  }
  update(0, 0);
  return { root, update, scale };
}
export function gunModel(index) {
  if (index >= 3) return fieldKit(index);
  let g = new T.Group();
  g.scale.setScalar(0.72);
  g.rotation.y = 0.26;
  const barrel = index === 0 ? 0.32 : index === 1 ? 0.65 : 0.54;
  part(g, rounded, equipment, 0, 0, 0, 0.24, 0.24, barrel);
  part(g, rounded, equipment, 0, 0.095, -0.05, 0.22, 0.09, barrel * 0.88);
  part(g, rounded, rubber, 0, -0.16, 0.09, 0.14, 0.24, 0.14, -0.23);
  for (let s of [-1, 1]) {
    part(
      g,
      rounded,
      index === 2 ? rust : black,
      s * 0.124,
      0.012,
      -0.02,
      0.022,
      0.13,
      barrel * 0.76,
    );
    for (let i = 0; i < 6; i++)
      part(
        g,
        rounded,
        steel,
        s * 0.14,
        0.025,
        -barrel * 0.36 + i * barrel * 0.103,
        0.017,
        0.074,
        0.02,
      );
    part(
      g,
      rounded,
      index === 0 ? cyan : amber,
      s * 0.14,
      0.07,
      0.058,
      0.02,
      0.018,
      0.07,
    );
  }
  part(
    g,
    tube,
    black,
    0,
    0.03,
    -barrel * 0.59,
    0.071,
    barrel * 0.38,
    0.071,
    Math.PI / 2,
  );
  part(
    g,
    tube,
    steel,
    0,
    0.025,
    -barrel * 0.81,
    0.082,
    0.085,
    0.082,
    Math.PI / 2,
  );
  if (index === 2)
    part(g, tube, dark, 0, -0.09, -0.3, 0.08, 0.45, 0.08, Math.PI / 2);
  if (index === 1) {
    part(g, rounded, black, 0, -0.2, -0.03, 0.13, 0.25, 0.2, 0.12);
    part(g, rounded, black, -0.052, 0.178, -0.01, 0.022, 0.082, 0.12);
    part(g, rounded, black, 0.052, 0.178, -0.01, 0.022, 0.082, 0.12);
    part(g, rounded, black, 0, 0.22, -0.01, 0.12, 0.022, 0.12);
  }
  part(g, rounded, cyan, 0, 0.17, -barrel * 0.43, 0.025, 0.032, 0.028);
  part(g, ball, rubber, 0.07, -0.2, 0.16, 0.083, 0.11, 0.123);
  if (index) {
    part(
      g,
      rounded,
      rubber,
      -0.067,
      -0.115,
      -0.15,
      0.155,
      0.14,
      0.23,
      -0.15,
      0,
      -0.22,
    );
    for (let k = 0; k < 4; k++)
      part(
        g,
        rounded,
        black,
        -0.129,
        -0.075,
        -0.242 + k * 0.051,
        0.054,
        0.098,
        0.042,
        0,
        0,
        -0.28,
      );
    part(g, rounded, dark, -0.07, -0.17, -0.065, 0.15, 0.16, 0.1, 0.42);
  }
  for (let s of [-1, 1]) {
    for (let k = 0; k < 5; k++)
      part(
        g,
        tube,
        black,
        s * 0.135,
        0.045,
        -barrel * 0.39 + k * barrel * 0.18,
        0.012,
        0.009,
        0.012,
        0,
        0,
        Math.PI / 2,
      );
    for (let k = 0; k < 4; k++) {
      part(
        g,
        ball,
        rubber,
        s * 0.061,
        -0.151 - k * 0.029,
        0.13 - k * 0.004,
        0.085,
        0.024,
        0.059,
      );
    }
  }
  if (index === 1) {
    const display = label("RAY / 07", "#152525", "#e6b765");
    part(g, rounded, display, -0.105, 0.1, 0.22, 0.097, 0.051, 0.015);
    for (let n = 0; n < 6; n++)
      part(g, rounded, black, 0, 0.147, -0.19 + n * 0.052, 0.16, 0.018, 0.016);
  }
  return g;
}
export function buildWorld(scene, m, index, terrainId) {
  const batch = new Map(),
    dummy = new T.Object3D();
  function put(geo, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    const key = geo.uuid + mat.uuid;
    if (!batch.has(key)) batch.set(key, { geo, mat, ms: [] });
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    batch.get(key).ms.push(dummy.matrix.clone());
  }
  function strut(a, b, r, mat) {
    const d = b.clone().sub(a),
      mid = a.clone().add(b).multiplyScalar(0.5),
      rot = new T.Euler().setFromQuaternion(
        new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()),
      );
    put(tube, mat, mid.x, mid.y, mid.z, r, d.length(), r, rot.x, rot.y, rot.z);
  }
  function cable(a, b, sag) {
    let last = a;
    for (let n = 1; n <= 10; n++) {
      let f = n / 10,
        p = a.clone().lerp(b, f);
      p.y -= Math.sin(Math.PI * f) * sag;
      strut(last, p, 0.045, black);
      last = p;
    }
  }
  const box = (...args) => put(cube, ...args),
    rod = (...args) => put(tube, ...args);
  const occlusion = contact(),
    plane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  occlusion.opacity = 0.73;
  const sites = {},
    lamps = [],
    letters = "SABX",
    indoors = terrainId === "tunnels" || terrainId === "ship";
  let terrain = indoors ? 0x112427 : index === 2 ? 0x243139 : 0x1a3038;
  scene.background = new T.Color(terrain);
  scene.fog = new T.FogExp2(terrain, 0.026);
  let hemi = new T.HemisphereLight(
    indoors ? 0xa6dbcf : 0xc6e6ff,
    0x383e3e,
    1.05,
  );
  scene.add(hemi);
  let moon = new T.DirectionalLight(0xb9e7ff, 2.1);
  moon.position.set(-30, 50, -30);
  scene.add(moon);
  const warm = new T.DirectionalLight(0xf7a464, 0.8);
  warm.position.set(30, 12, 40);
  scene.add(warm);
  const ice = terrainId === "frost",
    ash = terrainId === "ash";
  const natural = ice || ash ? landscape(ice, put, scene, lamps) : null;
  const region = frontier(terrainId, scene, moon, hemi, warm, {
    box,
    rod,
    put,
    strut,
    lamps,
    steel,
    dark,
    cyan,
    amber,
    rust,
    floor,
  });
  if (region && !indoors) {
    const center = V(
      ((m.map[0].length - 1) * CELL) / 2,
      0,
      ((m.map.length - 1) * CELL) / 2,
    );
    moon.target.position.copy(center);
    moon.position.add(center);
    scene.add(moon.target);
    moon.castShadow = true;
    const shadow = moon.shadow;
    shadow.mapSize.set(2048, 2048);
    shadow.bias = -0.00028;
    shadow.normalBias = 0.031;
    shadow.radius = 1.55;
    Object.assign(shadow.camera, {
      left: -48,
      right: 48,
      top: 48,
      bottom: -48,
      near: 0.28,
      far: 155,
    });
    shadow.camera.updateProjectionMatrix();
  }
  const border = (i, j) =>
    !i || !j || j === m.map.length - 1 || i === m.map[j].length - 1;
  for (let j = 0; j < m.map.length; j++)
    for (let i = 0; i < m.map[j].length; i++) {
      const ch = m.map[j][i],
        x = i * CELL,
        z = j * CELL,
        k = i * 17 + j * 37;
      if (ch === "#") {
        const adjacent = [
          [i - 1, j],
          [i + 1, j],
          [i, j - 1],
          [i, j + 1],
        ].some(([a, b]) => m.map[b]?.[a] && m.map[b][a] !== "#");
        if (!adjacent) continue;
        if (region) {
          if (!border(i, j)) region.wall(x, z, k);
          continue;
        }
        if (natural) {
          natural.ridge(x, z, k);
          continue;
        }
        const h = indoors ? 4.9 : 4.6 + (k % 3) * 0.42;
        box(
          indoors && k % 3 === 0 ? carapace : wall,
          x,
          h / 2,
          z,
          4.99,
          h,
          4.99,
        );
        box(dark, x, 0.22, z, 5.07, 0.43, 5.07);
        box(steel, x, h - 0.24, z, 5.07, 0.13, 5.07);
        for (let s of [-1, 1]) {
          box(dark, x + s * 2.35, h * 0.5, z, 0.17, h, 5.04);
          box(dark, x, h * 0.5, z + s * 2.35, 5.04, h, 0.17);
        }
        if (!indoors) {
          rod(rust, x, h + 0.14, z, 0.12, 4.96, 0.12, 0, 0, Math.PI / 2);
          if (k % 6 === 0) {
            rod(steel, x, h + 1, z, 1.1, 2, 1.1);
            rod(dark, x, h + 2, z, 1.15, 0.15, 1.15);
          }
        }
        continue;
      }
      if (region) region.tile(x, z, k);
      else box(natural?.ground ?? floor, x, -0.14, z, 5, 0.27, 5);
      if (indoors && !region) {
        box(wall, x, 4.95, z, 5, 0.3, 5);
        box(dark, x, 4.52, z, 5, 0.33, 0.26);
        for (let n = 0; n < 3; n++)
          rod(
            n % 2 ? rust : steel,
            x - 1.6 + n * 0.32,
            4.5,
            z,
            0.12,
            5,
            0.12,
            Math.PI / 2,
          );
        if (k % 3 === 0) {
          box(cyan, x, 4.36, z, 1.6, 0.05, 0.14);
          box(black, x, 4.41, z, 1.9, 0.08, 0.27);
        }
      }
      if (!region && !natural && k % 9 === 0) {
        box(dark, x, 0.016, z, 2.4, 0.014, 0.73);
        for (let s = 0; s < 11; s++)
          box(steel, x - 1.1 + s * 0.22, 0.028, z, 0.05, 0.022, 0.72);
      }
      for (const [di, dj] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        if (m.map[j + dj]?.[i + di] !== "#") continue;
        const xx = x + di * 2.38,
          zz = z + dj * 2.38;
        put(
          plane,
          occlusion,
          xx,
          0.014,
          zz,
          di ? 2.44 : 7.5,
          1,
          di ? 7.5 : 2.44,
        );
        if (region) {
          region.edge(xx, zz, di, dj, k, border(i + di, j + dj));
          continue;
        }
        if (natural) {
          natural.edge(xx, zz, di, dj, k);
          continue;
        }
        if (k % 2 === 0) {
          box(black, xx, 2.97, zz, di ? 0.21 : 1.14, 0.34, dj ? 0.21 : 1.14);
          lamps.push({
            x: xx - di * 0.42,
            y: 2.96,
            z: zz - dj * 0.42,
            color: k % 3 ? 0xffa44b : 0x8ee4ee,
          });
          box(
            k % 3 ? amber : cyan,
            xx - di * 0.13,
            2.98,
            zz - dj * 0.13,
            di ? 0.08 : 0.89,
            0.123,
            dj ? 0.08 : 0.89,
          );
          box(
            k % 3 ? rust : steel,
            xx - di * 0.12,
            0.022,
            zz - dj * 0.12,
            di ? 0.34 : 1.5,
            0.03,
            dj ? 0.34 : 1.5,
          );
        }
        if (k % 3 === 0) {
          rod(dark, xx - di * 0.13, 1.66, zz - dj * 0.13, 0.096, 3.33, 0.096);
          for (let a = 0; a < 3; a++)
            rod(
              steel,
              xx - di * 0.13,
              0.38 + a,
              zz - dj * 0.13,
              0.12,
              0.08,
              0.12,
            );
        }
      }
      if (letters.includes(ch)) {
        sites[ch] = V(x, 0, z);
        if (ch !== "S") {
          put(plane, occlusion, x, 0.022, z, 3.91, 1, 2.86);
          lamps.push({
            x,
            y: 2.22,
            z,
            color: ch === "X" ? 0xffb65a : 0x96edff,
          });
          box(black, x, 0.08, z, 1.92, 0.15, 1.3);
          box(dark, x, 0.68, z, 0.97, 1.25, 0.71);
          box(steel, x, 1.38, z, 1.2, 0.22, 0.83);
          const panel = label(ch === "X" ? "TRANSFER" : ch + " / LINK");
          part(scene, cube, panel, x, 1.64, z, 1.28, 0.39, 0.69);
          rod(ch === "X" ? amber : cyan, x, 2.18, z, 0.06, 0.59, 0.06);
          for (let n = 0; n < 3; n++)
            box(amber, x - 0.39 + n * 0.22, 1.51, z + 0.32, 0.11, 0.04, 0.07);
        }
      }
    }
  if (!indoors && !natural && !region) {
    // Guyed gantries, suspended power feeds and antenna above the flooded approach.
    for (let n = 0; n < 4; n++) {
      let x = 10 + n * 14,
        z = 7 + (n % 2) * 13;
      for (let side of [-1, 1]) {
        box(steel, x, 6, z + side * 5, 0.22, 12, 0.22);
        box(rust, x + 0.64, 6, z + side * 5, 0.18, 12, 0.18);
        for (let y = 1; y < 12; y += 2)
          strut(
            V(x, y, z + side * 5),
            V(x + 0.64, y + 1.4, z + side * 5),
            0.05,
            dark,
          );
      }
      box(steel, x, 12, z, 0.25, 0.32, 10.5);
      box(amber, x, 11.7, z, 0.4, 0.09, 1.3);
      if (n < 3) {
        let nextZ = 7 + ((n + 1) % 2) * 13;
        for (let k = 0; k < 3; k++)
          cable(
            V(x, 12, z + k * 0.3),
            V(x + 14, 12, nextZ + k * 0.3),
            1.4 + k * 0.25,
          );
      }
    }
    let baseX = index === 2 ? 29 : 34,
      baseZ = index === 2 ? 8 : 31;
    for (let j = 0; j < 4; j++) {
      let x = baseX + (j % 2 ? 3 : -3),
        z = baseZ + (j < 2 ? 3 : -3);
      strut(
        V(x, 4, z),
        V(baseX + (x - baseX) * 0.4, 16, baseZ + (z - baseZ) * 0.4),
        0.24,
        steel,
      );
      strut(
        V(x, 6, z),
        V(baseX - (x - baseX) * 0.6, 13, baseZ + (z - baseZ) * 0.6),
        0.12,
        rust,
      );
    }
    const dish = new T.Group();
    dish.position.set(baseX, 16, baseZ);
    dish.rotation.set(0.75, 0.55, -0.35);
    scene.add(dish);
    const points = Array.from(
      { length: 16 },
      (_, i) => new T.Vector2(i * 0.42, (i * 0.42) ** 2 * 0.049),
    );
    const skin = new T.MeshStandardMaterial({
      color: 0x99aab0,
      map: wallTex,
      side: T.DoubleSide,
      roughness: 0.55,
      metalness: 0.5,
    });
    const bowl = new T.Mesh(new T.LatheGeometry(points, 54), skin);
    dish.add(bowl);
    for (let n = 0; n < 20; n++) {
      let ang = (n * Math.PI) / 10;
      let end = V(Math.cos(ang) * 6.29, 1.96, Math.sin(ang) * 6.29);
      link(dish, V(0, -0.14, 0), end, 0.058, steel);
      if (n % 5 === 0) link(dish, end, V(0, 4.2, 0), 0.055, dark);
    }
    part(dish, tube, rust, 0, 4.18, 0, 0.23, 0.76, 0.23);
  } else if (indoors && !region) {
    // The exchanger has insulated pressure vessels suspended between the galleries.
    for (let n = 0; n < 5; n++) {
      let x = 6 + n * 11,
        z = 12 + (n % 2) * 15;
      rod(dark, x, 3.82, z, 0.43, 7, 0.43, Math.PI / 2);
      for (let j = -3; j <= 3; j++)
        rod(steel, x, 3.82, z + j, 0.46, 0.09, 0.46, Math.PI / 2);
      cable(V(x - 3, 4.6, z), V(x + 4, 4.6, z + 3), 0.95);
    }
  }
  if (!indoors && !natural && !region) {
    for (let n = 0; n < 33; n++) {
      const theta = n * 2.3999;
      let x = 30 + Math.sin(theta) * (48 + (n % 5) * 3),
        z = 22 + Math.cos(theta) * (47 + (n % 7) * 3),
        h = 7 + ((n * 19) % 24);
      box(dark, x, h / 2, z, 4 + (n % 4), h, 5);
      rod(steel, x, h + 2, z, 0.45, 5, 0.45);
      box(amber, x, h - 0.7, z + 2.52, 1.7, 0.21, 0.05);
      for (let k = 3; k < h; k += 4) box(black, x, k, z, 6, 0.24, 6);
      if (n % 4 === 0) {
        rod(rust, x + 2, h * 0.6, z, 0.55, h * 1.2, 0.55);
        rod(red, x, h + 4.5, z, 0.1, 0.2, 0.1);
      }
    }
  }
  haze(scene, lamps);
  for (const { geo, mat, ms } of batch.values()) {
    const mesh = new T.InstancedMesh(geo, mat, ms.length);
    ms.forEach((v, n) => mesh.setMatrixAt(n, v));
    mesh.castShadow = !mat.transparent && !mat.isMeshBasicMaterial;
    mesh.receiveShadow = !mat.transparent;
    scene.add(mesh);
  }
  return {
    lamps,
    sites,
    moon,
    region,
    terrainId,
    baseFog:
      region?.haze ?? (indoors ? 0.035 : ice ? 0.038 : ash ? 0.03 : 0.023),
    indoors,
    ice,
    ash,
  };
}

// Keep reusable geometry and materials alive across sector loads.
const sharedGeometry = new Set([cube, ball, tube, cone, rounded]);
const sharedMaterial = new Set([
  steel,
  dark,
  rust,
  black,
  shell,
  bone,
  rubber,
  wall,
  floor,
  amber,
  cyan,
  red,
  equipment,
  carapace,
  crown,
  tendon,
]);
export function disposeObjects(root) {
  const geometries = new Set(),
    materials = new Set();
  root.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    if (o.geometry && !sharedGeometry.has(o.geometry))
      geometries.add(o.geometry);
    if (o.material && !sharedMaterial.has(o.material))
      materials.add(o.material);
    if (o.isLight && o.shadow) o.shadow.dispose();
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => {
    if (m.map?.isCanvasTexture || m.userData.ownsMap) m.map.dispose();
    m.dispose();
  });
}
