import { snowTracks } from "./snow-tracks.js";
import { contact } from "./frontier-materials.js";
import { flakeMap } from "./atmosphere.js";
import { makeRay } from "./operator.js";
import { followCamera } from "./camera.js";
import { impacts } from "./impact.js";
import * as T from "three";
import { buildWorld, alien, gunModel, disposeObjects, CELL } from "./world.js";
import { sectors, terrains, nativeTerrain } from "./expeditions.js";
import { guns, breaches, siege, cantorId } from "./campaign.js";
import {
  fx,
  fracture,
  weatherSound,
  pulseSound,
  screech,
  clang,
  rumble,
  tension,
} from "./sound.js";
const $ = (id) => document.getElementById(id),
  v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  clamp = T.MathUtils.clamp;
let models = [],
  debris;
let lift = 0,
  verticalSpeed = 0,
  landing = 0;
let rayModel,
  chase,
  viewCam,
  zoom = 0;
let weaponScene,
  weaponCamera,
  pulseLight,
  fillLight,
  aiming = false,
  aimBlend = 0;
let renderer,
  scene,
  cam,
  hand,
  model,
  torch,
  flash,
  weather,
  world,
  mission,
  data,
  api,
  settings,
  running = false,
  last = 0,
  clock = 0,
  age = 0,
  yaw = 0,
  pitch = 0,
  hp = 100,
  slot = 1,
  mags = [],
  stock = [],
  stage = 0;
let keys = new Set(),
  held = false,
  foes = [],
  effects = [],
  reload = 0,
  cool = 0,
  readyAt = 0,
  kick = 0,
  hurt = 0,
  radio = 0,
  step = 0,
  lightning = 0,
  thunder = 0,
  storm = 0,
  nextStorm = 12,
  persist = 0,
  radarTimer = 0,
  route = [],
  useLock = false,
  env;
let trackerBeat = 0,
  warningTime = 0;
let wave = 0,
  boss = null,
  pulse = null,
  pulseWait = 0;
let preview = null,
  decoy = null,
  decoyTimer = 0,
  decoyReady = 0,
  decoyBeat = 0,
  defense = -1,
  guardReady = false;
let localLights = [],
  ambientAge = 0;
let killed = [],
  seenKits = [],
  kits = [];
const tmp = v(),
  dir = v(),
  ray = new T.Raycaster(),
  sphere = new T.SphereGeometry(1, 8, 6);
const cell = (p) => [Math.round(p.x / CELL), Math.round(p.z / CELL)];
function open(x, z) {
  return !!mission.map[z]?.[x] && mission.map[z][x] !== "#";
}
function canStand(x, z, r = 0.32) {
  return [
    [-r, -r],
    [r, -r],
    [-r, r],
    [r, r],
  ].every(([a, b]) =>
    open(Math.round((x + a) / CELL), Math.round((z + b) / CELL)),
  );
}
function slide(o, dx, dz) {
  // A route can cross the console cell after its link is restored.
  // If movement hits the box head-on, spend that step going around it.
  for (const key of ["A", "B", "X"]) {
    const p = world.sites[key],
      x = o.x - p.x,
      z = o.z - p.z;
    if (Math.abs(x + dx) >= 0.86 || Math.abs(z + dz) >= 0.64) continue;
    const stride = Math.hypot(dx, dz);
    if (Math.abs(x) >= 0.86) {
      dz = (Math.sign(Math.abs(dz) > Math.abs(dx) ? dz : z) || 1) * stride;
      dx = 0;
    } else {
      dx = (Math.sign(Math.abs(dx) > Math.abs(dz) ? dx : x) || 1) * stride;
      dz = 0;
    }
    break;
  }
  if (canStand(o.x + dx, o.z)) o.x += dx;
  if (canStand(o.x, o.z + dz)) o.z += dz;
}
function path(from, to) {
  const [sx, sz] = cell(from),
    [tx, tz] = cell(to),
    q = [[sx, sz]],
    prev = new Map([[sx + "," + sz, null]]);
  for (let i = 0; i < q.length; i++) {
    let [x, z] = q[i];
    if (x === tx && z === tz) {
      let out = [];
      for (let k = x + "," + z; prev.get(k); k = prev.get(k)) {
        let [a, b] = k.split(",").map(Number);
        out.unshift(v(a * CELL, 0, b * CELL));
      }
      return out;
    }
    for (const [a, b] of [
      [x - 1, z],
      [x + 1, z],
      [x, z - 1],
      [x, z + 1],
    ]) {
      let k = a + "," + b;
      if (open(a, b) && !prev.has(k)) {
        prev.set(k, x + "," + z);
        q.push([a, b]);
      }
    }
  }
  return [];
}
function sight(a, b) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    n = Math.ceil(Math.hypot(dx, dz) / 0.4);
  for (let i = 1; i < n; i++)
    if (
      !open(
        Math.round((a.x + (dx * i) / n) / CELL),
        Math.round((a.z + (dz * i) / n) / CELL),
      )
    )
      return false;
  return true;
}
function target() {
  if (defense === 0 && !guardReady && boss?.hp > 0) return boss.root.position;
  return world.sites[stage < 2 ? mission.tasks[stage][0] : "X"];
}
function init() {
  if (renderer) return;
  renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  $("view").append(renderer.domElement);
  env = new T.TextureLoader().load(window.ART.sky);
  env.mapping = T.EquirectangularReflectionMapping;
  env.colorSpace = T.SRGBColorSpace;
  function size() {
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, settings?.quality === "high" ? 1.75 : 1.1),
    );
    renderer.setSize(innerWidth, innerHeight);
    if (cam) {
      cam.aspect = innerWidth / innerHeight;
      cam.updateProjectionMatrix();
      if (weaponCamera) {
        weaponCamera.aspect = cam.aspect;
        weaponCamera.updateProjectionMatrix();
      }
    }
  }
  window.addEventListener("resize", size);
  renderer.userDataSize = size;
  addEventListener("keydown", (e) => {
    if (!running) return;
    if (
      [
        "Space",
        "Tab",
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
      ].includes(e.code)
    )
      e.preventDefault();
    keys.add(e.code);
    if (e.repeat) return;
    if (/^Digit[1-7]$/.test(e.code)) equip(Number(e.code.at(-1)) - 1);
    if (e.code === "ControlRight" || e.code === "KeyJ") fire();
    if (e.code === "Space" && lift === 0 && verticalSpeed === 0) {
      verticalSpeed = 6.8;
      fx(118, 184, 0.16, "triangle", 0.11);
    }
    if (e.code === "KeyV") zoom = zoom ? 0 : 3.65;
    if (e.code === "Minus" || e.code === "NumpadSubtract") adjustZoom(1);
    if (e.code === "Equal" || e.code === "NumpadAdd") adjustZoom(-1);
    if (e.code === "KeyR") load();
    if (e.code === "KeyE") interact();
    if (e.code === "KeyQ") dropEcho();
    if (e.code === "KeyM") $("radar").classList.toggle("expanded");
    if (e.code === "KeyF") {
      torch.visible = !torch.visible;
      fx(400, 240, 0.07);
    }
    if (e.code === "Escape" || e.code === "KeyP") api.pause();
  });
  addEventListener("keyup", (e) => keys.delete(e.code));
  addEventListener("blur", () => {
    if (running) api.pause();
  });
  addEventListener("mousemove", (e) => {
    if (running && (document.pointerLockElement || held || e.buttons === 2)) {
      yaw -= e.movementX * 0.002 * settings.sensitivity;
      pitch = clamp(
        pitch - e.movementY * 0.002 * settings.sensitivity,
        -1.27,
        1.27,
      );
    }
  });
  addEventListener("mousedown", (e) => {
    if (running && e.button === 2) aiming = true;
    if (running && e.button === 0) {
      held = true;
      fire();
      if (!document.pointerLockElement) lock();
    }
  });
  addEventListener("mouseup", (e) => {
    if (e.button === 0) held = false;
    if (e.button === 2) aiming = false;
  });
  addEventListener("contextmenu", (e) => {
    if (running) e.preventDefault();
  });
  addEventListener(
    "wheel",
    (e) => {
      if (!running) return;
      e.preventDefault();
      const direction = Math.sign(e.deltaY || e.deltaX);
      if (e.shiftKey) adjustZoom(direction);
      else if (direction) equip((slot + direction + guns.length) % guns.length);
    },
    { passive: false },
  );
  document.addEventListener("pointerlockchange", () => {
    if (document.pointerLockElement) useLock = true;
    else if (running && useLock) api.pause();
  });
  requestAnimationFrame(loop);
}
function adjustZoom(direction) {
  if (!zoom && direction > 0) zoom = 2.5;
  else if (zoom <= 1.6 && direction < 0) zoom = 0;
  else zoom = clamp(zoom + direction * 0.55, 0, 5.8);
}
function releaseWorld() {
  if (!scene) return;
  rayModel.root.removeFromParent();
  disposeObjects(rayModel.root);
  if (scene.environment !== env) scene.environment?.dispose();
  disposeObjects(scene);
  for (const m of models) if (m) disposeObjects(m);
  models = [];
  effects = [];
  scene.clear();
  weaponScene?.clear();
}
export function prepare(save, opts, callbacks) {
  settings = opts;
  api = callbacks;
  init();
  releaseWorld();
  data = save;
  decoy = null;
  decoyTimer = decoyReady = decoyBeat = 0;
  defense = data.defense ?? -1;
  guardReady = !!data.guardReady;
  mission = sectors[data.level];
  stage = data.stage;
  hp = data.hp;
  slot = data.slot;
  mags = guns.map((g, i) => data.mags[i] ?? g.mag);
  stock = guns.map((g, i) => data.stock[i] ?? g.reserve ?? 0);
  killed = [...data.killed];
  seenKits = [...(data.kits || [])];
  scene = new T.Scene();
  debris = impacts(scene);
  scene.environment = env;
  scene.environmentIntensity = 0.84;
  cam = new T.PerspectiveCamera(71, innerWidth / innerHeight, 0.035, 240);
  cam.rotation.order = "YXZ";
  scene.add(cam);
  world = buildWorld(
    scene,
    mission,
    data.level,
    data.terrain ?? nativeTerrain[data.level],
  );
  if (world.terrainId === "polar" || world.ice)
    world.tracks = snowTracks(scene);
  scene.traverse((o) => {
    if (o.isMesh) o.layers.enable(1);
  });
  if (!world.region && !world.indoors && !world.ash) {
    scene.background = env;
    scene.backgroundIntensity = world.ice ? 1.92 : 0.72;
    scene.backgroundRotation.y = 0.65;
    scene.backgroundBlurriness = 0.012;
  }
  localLights = Array.from({ length: 3 }, () => {
    let l = new T.PointLight(0xffaa66, 0, 10, 1.6);
    scene.add(l);
    return l;
  });
  ambientAge = 1;
  renderer.shadowMap.enabled = opts.quality === "high";
  cam.position.copy(world.sites.S);
  cam.position.y = 1.72;
  if (data.pos) cam.position.fromArray(data.pos);
  for (const key of ["A", "B", "X"]) {
    const pos = world.sites[key];
    if (
      Math.abs(cam.position.x - pos.x) < 0.86 &&
      Math.abs(cam.position.z - pos.z) < 0.64
    )
      cam.position.x = pos.x + 1.12;
  }
  yaw = data.yaw ?? (world.region ? -1.31 : -Math.PI / 2);
  pitch = world.region && !data.pos ? 0.085 : 0;
  verticalSpeed = lift = landing = 0;
  weaponScene = new T.Scene();
  weaponScene.environment = scene.environment;
  weaponScene.environmentIntensity = 1.2;
  weaponScene.environmentRotation.copy(scene.environmentRotation);
  pulseLight = new T.PointLight(0xff9d57, 0, 1.45, 1.75);
  pulseLight.position.set(0.05, 0.05, -1.18);
  weaponScene.add(pulseLight);
  weaponScene.add(new T.HemisphereLight(0xbfd8df, 0x473d32, 1.15));
  let keylight = new T.DirectionalLight(0xffd6a2, 1.4);
  keylight.position.set(-2, 3, -2);
  fillLight = keylight;
  if (world.region) keylight.color.copy(world.moon.color);
  weaponScene.add(keylight);
  let rim = new T.DirectionalLight(0x83c8df, 1.15);
  rim.position.set(3, 1, 2);
  weaponScene.add(rim);
  weaponCamera = new T.PerspectiveCamera(
    65,
    innerWidth / innerHeight,
    0.025,
    4,
  );
  weaponScene.add(weaponCamera);
  hand = new T.Group();
  weaponCamera.add(hand);
  hand.position.set(0.31, -0.25, -0.52);
  zoom = data.zoom ?? 0;
  viewCam = cam;
  chase = followCamera();
  rayModel = makeRay();
  rayModel.root.visible = false;
  scene.add(rayModel.root);
  model = new T.Group();
  hand.add(model);
  equip(slot);
  readyAt = 0;
  torch = new T.SpotLight(0xe7f3df, 25, 36, 0.55, 0.7, 1.25);
  torch.layers.set(1);
  cam.layers.enable(1);
  torch.castShadow = true;
  torch.shadow.mapSize.set(1024, 1024);
  torch.shadow.bias = -0.0012;
  torch.shadow.normalBias = 0.035;
  cam.add(torch);
  torch.position.set(0.08, -0.03, 0);
  torch.target.position.set(0, -0.5, -14);
  cam.add(torch.target);
  torch.visible = data.torch ?? true;
  flash = new T.PointLight(0xffb165, 0, 10, 1.3);
  cam.add(flash);
  flash.position.set(0.3, -0.15, -0.85);
  foes = [];
  wave = data.wave ?? 0;
  boss = null;
  clock = data.clock ?? 0;
  restoreEncounters();
  pulseWait = data.pulseWait ?? 1.7;
  pulse = null;
  if (data.pulse && boss?.hp > 0) {
    pulse = newPulse(v().fromArray(data.pulse.p));
    pulse.remaining = data.pulse.remaining;
  }
  warningTime = trackerBeat = 0;
  $("pulseAlert").textContent = "";
  $("bearing").style.opacity = "0";
  $("boss").hidden = true;
  kits = [];
  for (let j = 0; j < 2; j++) {
    if (seenKits.includes(j)) continue;
    const loc = j ? world.sites.B : world.sites.A;
    const mesh = new T.Mesh(
      new T.BoxGeometry(0.75, 0.44, 0.5),
      new T.MeshStandardMaterial({ color: 0x809677, roughness: 0.5 }),
    );
    mesh.position.copy(loc).add(v(1.4, 0.24, 0.65));
    let mark = new T.Mesh(
      new T.BoxGeometry(0.36, 0.08, 0.52),
      new T.MeshBasicMaterial({ color: 0x96ffbf }),
    );
    mesh.add(mark);
    scene.add(mesh);
    kits.push({ id: j, mesh });
  }
  let count =
      { polar: 7100, comet: 620, orbit: 0, ship: 0, ruins: 450 }[
        world.terrainId
      ] ?? (world.indoors ? 100 : world.ice ? 2880 : world.ash ? 1140 : 1050),
    arr = new Float32Array(count * 6);
  for (let i = 0; i < count; i++) {
    let b = i * 6;
    arr[b] = (Math.random() - 0.5) * 43;
    arr[b + 1] = Math.random() * 17;
    arr[b + 2] = (Math.random() - 0.5) * 43;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(arr, 3));
  if (world.terrainId === "polar" || world.terrainId === "comet") {
    for (let j = 3; j < arr.length; j += 6) {
      arr[j] = Math.random() * 42 - 21;
      arr[j + 1] = Math.random() * 14;
      arr[j + 2] = Math.random() * 42 - 21;
    }
    weather = new T.Points(
      geo,
      new T.PointsMaterial({
        map: flakeMap(),
        color: 0xe5f7ff,
        size: world.terrainId === "polar" ? 0.08 : 0.045,
        transparent: true,
        opacity: 0.76,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
  } else
    weather = new T.LineSegments(
      geo,
      new T.LineBasicMaterial({
        color: world.ice ? 0xedfaff : world.ash ? 0xff8a3e : 0xb3dbe2,
        transparent: true,
        opacity: world.ice || world.ash ? 0.85 : 0.3,
        depthWrite: false,
      }),
    );
  weather.frustumCulled = false;
  weather.visible = count > 0;
  scene.add(weather);
  cool =
    reload =
    kick =
    hurt =
    radio =
    age =
    persist =
    radarTimer =
    lightning =
    thunder =
    clock =
      0;
  clock = data.clock ?? 0;
  nextStorm = data.nextStorm ?? 9;
  decoyReady = data.decoyReady ?? 0;
  if (data.lure?.remaining > 0)
    placeEcho(v().fromArray(data.lure.p), data.lure.remaining);
  $("comms").textContent = "";
  $("hint").textContent = "";
  $("aim").className = "";
  $("damage").style.opacity = "0";
  renderer.userDataSize();
  updateObjective();
  cam.rotation.set(pitch, yaw, 0, "YXZ");
  renderer.render(scene, cam);
}
const profiles = {
  echo: { hp: 78, speed: 3.1, damage: 12 },
  runner: { hp: 49, speed: 4.55, damage: 9 },
  brute: { hp: 174, speed: 2.66, damage: 19 },
  cantor: { hp: 480, speed: 2.15, damage: 23 },
};
function spawnFoe(id, x, z, kind, delay = 0, saved = null) {
  if (killed.includes(id)) return;
  const model = alien(kind);
  const pos = model.root.position;
  pos.set(x * CELL, 0, z * CELL);
  if (saved) {
    const restored = v().fromArray(saved.p);
    if (open(...cell(restored))) pos.copy(restored);
    else if (id >= 20) pos.set(12 * CELL, 0, 4 * CELL);
    pos.y = saved.fall ?? 0;
  }
  model.root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      o.layers.enable(1);
    }
  });
  const waiting = saved?.delay ?? delay;
  model.root.visible = waiting <= 0;
  model.root.rotation.y =
    saved?.yaw ?? Math.atan2(cam.position.x - pos.x, cam.position.z - pos.z);
  scene.add(model.root);
  const shade = new T.Mesh(
    new T.PlaneGeometry(2.38 * model.scale, 1.68 * model.scale),
    contact(),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.visible = false;
  scene.add(shade);
  const profile = profiles[kind];
  const foe = {
    ...model,
    ...profile,
    shade,
    id,
    kind,
    hp: saved?.hp ?? profile.hp,
    active: saved?.active ?? false,
    delay: waiting,
    attack: 1.2,
    nav: 0,
    track: [],
    phase: id * 1.72,
    flinch: 0,
    rush: null,
    leapCooldown: 1.3,
    strike: 0,
    fall: saved?.fall ?? 0,
  };
  foes.push(foe);
  if (id === cantorId) boss = foe;
}
function restoreEncounters() {
  const saved = new Map((data.actors ?? []).map((a) => [a.id, a]));
  mission.enemies.forEach(([x, z], i) => {
    const heavy = data.level === 2 && i === 4;
    spawnFoe(i, x, z, heavy ? "brute" : "echo", 0, saved.get(i));
  });
  if (data.encounterVersion) {
    for (const a of saved.values()) {
      if (a.id >= 20) spawnFoe(a.id, 0, 0, a.kind, a.delay, a);
    }
  } else {
    // An earlier save can already have the first set of guards on deck.
    if (defense >= 0 && !guardReady) {
      siege[0].group.forEach(([x, z], i) =>
        spawnFoe(20 + i, x, z, "echo", 0.6, saved.get(20 + i)),
      );
      wave = 1;
    }
    if (stage === 0 && !data.pos) breach(0);
  }
}
function breach(link) {
  const group = (mission.groups ?? breaches[data.level])[link];
  let count = group.length;
  if (settings.difficulty === "story") count = 1;
  else if (!link && settings.difficulty === "standard") count--;
  for (let i = 0; i < count; i++) {
    const [x, z] = group[i];
    const kind =
      i === 1 && data.level === 2 ? "brute" : i % 2 ? "echo" : "runner";
    spawnFoe(
      100 + 10 * link + i,
      x,
      z,
      kind,
      link ? 1.25 + i * 1.6 : 1.6 + 2.1 * i,
    );
  }
}
function launchWave() {
  const group = siege[wave].group;
  const count =
    settings.difficulty === "story"
      ? 1
      : settings.difficulty === "nightmare"
        ? 3
        : 2;
  for (let i = 0; i < count; i++) {
    const [x, z] = group[i],
      id = 20 + wave * 3 + i;
    const kind = id === cantorId ? "cantor" : i === 0 ? "echo" : "runner";
    spawnFoe(id, x, z, kind, 0.35 + i * 1.15);
  }
  wave++;
  lightning = 1;
  thunder = 0.42;
}
function attackAngle(pos) {
  return Math.atan2(pos.x - cam.position.x, cam.position.z - pos.z) + yaw;
}
function warn(pos, impact = false) {
  const marker = $("bearing");
  marker.style.transform =
    "translate(-50%,-50%) rotate(" + attackAngle(pos) + "rad)";
  marker.classList.toggle("impact", impact);
  warningTime = impact ? 0.66 : 0.48;
}
function injure(amount, pos) {
  if (age < 2.45 || hurt > 0.42) return;
  const multiplier = { story: 0.4, standard: 1, nightmare: 1.38 }[
    settings.difficulty
  ];
  hp = Math.max(0, hp - Math.ceil(amount * multiplier));
  hurt = 0.87;
  warn(pos, true);
  clang(Math.sin(attackAngle(pos)));
  fx(112, 28, 0.41, "triangle", 0.43);
  if (!hp) api.dead();
}
function arrival(enemy) {
  const pos = enemy.root.position;
  enemy.root.visible = true;
  enemy.active = true;
  enemy.fall = world.indoors ? 1.86 : 3.65;
  enemy.leapCooldown = 1.15;
  enemy.attack = 1.32;
  enemy.root.rotation.y = Math.atan2(
    cam.position.x - pos.x,
    cam.position.z - pos.z,
  );
  warn(pos);
  screech(Math.sin(attackAngle(pos)), enemy === boss);
  if (enemy === boss) {
    lightning = 1;
    rumble();
  }
}
function newPulse(position) {
  const ring = new T.Mesh(
    new T.RingGeometry(0.936, 1, 80),
    new T.MeshBasicMaterial({
      color: 0xff612d,
      transparent: true,
      opacity: 0.9,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.scale.setScalar(3.9);
  ring.position.copy(position);
  ring.position.y = 0.065;
  const light = new T.PointLight(0xff3e16, 0, 6);
  light.position.set(0, 0, 1);
  ring.add(light);
  scene.add(ring);
  return { ring, light, remaining: 1.84 };
}
function tickPulse(dt) {
  if (!pulse && boss?.hp > 0 && boss.delay <= 0 && (pulseWait -= dt) <= 0) {
    pulse = newPulse(cam.position);
    fx(90, 710, 1.8, "triangle", 0.23);
  }
  if (!pulse) return;
  const { ring, light } = pulse;
  pulse.remaining -= dt;
  light.intensity = 3 + 12 * (1 - pulse.remaining / 1.84);
  const trapped =
    ring.position.distanceToSquared(v(cam.position.x, 0.065, cam.position.z)) <
    3.9 ** 2;
  $("pulseAlert").textContent = trapped ? "SONIC PULSE   /   MOVE" : "";
  if (pulse.remaining <= 0 || boss?.hp <= 0) {
    if (pulse.remaining <= 0) {
      rumble();
      spark(ring.position, 0xff8643, 0.7);
      if (trapped && lift < 0.68) injure(22, boss.root.position);
    }
    scene.remove(ring);
    disposeObjects(ring);
    pulse = null;
    pulseWait = 3.1;
    $("pulseAlert").textContent = "";
  }
}
function siegeTick(dt) {
  defense = Math.max(0, defense - dt);
  while (wave < siege.length && defense <= siege[wave].at) launchWave();
  tickPulse(dt);
  const alive = boss?.hp > 0;
  const bossVisible = alive && boss.delay <= 0;
  $("boss").hidden = !bossVisible;
  if (bossVisible)
    $("vital").style.transform = "scaleX(" + boss.hp / profiles.cantor.hp + ")";
  $("obj").innerHTML =
    "MAST ALIGNMENT<b>" +
    (defense > 0
      ? "Hold the deck · " + Math.ceil(defense) + " s"
      : "Silence the Cantor") +
    "</b>";
  if (!defense && !alive && running) {
    guardReady = true;
    say("UPLINK READY  //  Return to the transmitter", 6);
    fx(525, 1040, 0.4);
    updateObjective();
    api.save(record());
  }
}
function pursue(enemy, dt) {
  const pos = enemy.root.position;
  if (enemy.delay > 0) {
    enemy.delay = Math.max(0, enemy.delay - dt);
    if (!enemy.delay) arrival(enemy);
    else return;
  }
  const bait =
    decoyTimer > 0 &&
    decoy &&
    enemy !== boss &&
    pos.distanceTo(decoy.position) < 25;
  const prey = bait ? decoy.position : cam.position;
  const dx = prey.x - pos.x,
    dz = prey.z - pos.z,
    d = Math.hypot(dx, dz);
  const visible = d < 27 && sight(pos, prey);
  if (
    !enemy.active &&
    age > 1.2 &&
    ((visible && d < 21 - storm * 7) || d < 7 || (cool > 0 && d < 18))
  ) {
    if (visible) screech(Math.sin(attackAngle(pos)));
    enemy.active = true;
  }
  enemy.attack -= dt;
  enemy.nav -= dt;
  enemy.leapCooldown -= dt;
  enemy.strike = Math.max(0, enemy.strike - dt * 3.4);
  enemy.flinch = Math.max(0, enemy.flinch - dt);
  let moving = 0,
    lunge = 0,
    crouch = 0;
  if (enemy.fall > 0) {
    enemy.fall = Math.max(0, enemy.fall - 8.8 * dt);
    pos.y = enemy.fall;
    crouch = 0.8;
    if (!enemy.fall) clang(Math.sin(attackAngle(pos)));
  } else if (enemy.rush) {
    // Commit to the last observed location. A sidestep can dodge the leap.
    const rush = enemy.rush;
    rush.t += dt;
    if (rush.t < 0) crouch = 1;
    else {
      const t = Math.min(1, rush.t / 0.46),
        stride = (t - rush.progress) * rush.range;
      rush.progress = t;
      slide(pos, rush.x * stride, rush.z * stride);
      lunge = Math.sin(t * Math.PI);
      pos.y = 0.63 * lunge;
      if (t === 1) {
        pos.y = 0;
        enemy.rush = null;
        enemy.leapCooldown = 3.9;
        enemy.attack = 1.1;
        clang(Math.sin(attackAngle(pos)));
        if (
          !bait &&
          pos.distanceTo(cam.position) < 2.62 &&
          sight(pos, cam.position)
        )
          injure(enemy.damage + 5, pos);
      }
    }
  } else if (enemy.active) {
    if (enemy.nav <= 0) {
      enemy.track = visible ? [] : path(pos, prey);
      enemy.nav = 0.34;
    }
    const dest = visible ? prey : enemy.track[0];
    if (dest) {
      const angle = Math.atan2(dest.x - pos.x, dest.z - pos.z);
      enemy.root.rotation.y = angle;
      if (
        visible &&
        d > 3.4 &&
        d < 7.9 &&
        enemy.leapCooldown <= 0 &&
        enemy !== boss &&
        !enemy.flinch
      ) {
        enemy.rush = {
          t: settings.difficulty === "nightmare" ? -0.34 : -0.55,
          x: dx / d,
          z: dz / d,
          range: d - 1.25,
          progress: 0,
        };
        warn(pos);
        screech(Math.sin(attackAngle(pos)));
      } else if (d > 1.38 && !enemy.flinch) {
        let speed =
          enemy.speed *
          { story: 0.63, standard: 1, nightmare: 1.23 }[settings.difficulty];
        if (enemy === boss && enemy.hp < 230) speed *= 1.65;
        const stride = dt * speed;
        let vx = Math.sin(angle),
          vz = Math.cos(angle);
        // Keep the pack spread out when several follow the same passage.
        for (const other of foes) {
          if (other === enemy || other.hp <= 0 || other.delay > 0) continue;
          const p = other.root.position,
            gap = Math.hypot(pos.x - p.x, pos.z - p.z);
          if (gap < 1.48) {
            vx += (pos.x - p.x) * (1.48 - gap);
            vz += (pos.z - p.z) * (1.48 - gap);
          }
        }
        slide(pos, vx * stride, vz * stride);
        moving = 1;
      }
    }
    if (!bait && visible && d < 1.95 && enemy.attack <= 0 && age >= 2.45) {
      enemy.strike = 1;
      enemy.attack = 1.21;
      injure(enemy.damage, pos);
    }
  }
  enemy.phase += dt * (moving ? enemy.speed * 2.6 : 2.4);
  enemy.update(enemy.phase, moving, Math.max(lunge, enemy.strike), crouch);
}
function dropEcho() {
  if (decoyReady > 0) return;
  cam.getWorldDirection(dir);
  let p = cam.position.clone();
  p.y = 0.2;
  for (let i = 0; i < 18; i++) {
    let x = p.x + dir.x * 0.48,
      z = p.z + dir.z * 0.48;
    if (!canStand(x, z, 0.15)) break;
    p.x = x;
    p.z = z;
  }
  placeEcho(p, 6.4);
  decoyReady = 15;
  decoyBeat = 0;
  fx(980, 420, 0.24, "triangle");
  say("ECHO LURE  //  Broadcasting a false roll call", 2.6);
  for (const e of foes)
    if (e.root.position.distanceTo(p) < 25) {
      e.active = true;
      e.nav = 0;
    }
}
function placeEcho(p, remaining) {
  if (!decoy) {
    decoy = new T.Mesh(sphere, new T.MeshBasicMaterial({ color: 0x8cf7eb }));
    decoy.scale.set(0.12, 0.08, 0.12);
    scene.add(decoy);
  }
  decoy.position.copy(p);
  decoy.visible = true;
  decoyTimer = remaining;
}
export function scout() {
  preview = { time: 0, pos: cam.position.clone(), yaw, pitch };
  const s = world.sites.S,
    goal = world.sites.A;
  cam.position.set(s.x, s.y + 3.65, s.z);
  cam.lookAt(goal.x, 1.2, goal.z);
}
function finishScout() {
  if (!preview) return;
  cam.position.copy(preview.pos);
  yaw = preview.yaw;
  pitch = preview.pitch;
  cam.rotation.set(pitch, yaw, 0, "YXZ");
  hand.visible = true;
  preview = null;
}
export function lock() {
  try {
    renderer.domElement.requestPointerLock()?.catch(() => {});
  } catch {}
}
export function play() {
  finishScout();
  running = true;
  last = performance.now();
  useLock = !!document.pointerLockElement;
  keys.clear();
  held = false;
  $("hud").hidden = false;
  lock();
}
export function halt() {
  finishScout();
  running = false;
  held = false;
  aiming = false;
  keys.clear();
  useLock = false;
  if (document.pointerLockElement) document.exitPointerLock();
  $("hud").hidden = true;
}
export function record() {
  return {
    ...data,
    stage,
    defense,
    guardReady,
    encounterVersion: 1,
    wave,
    pulseWait,
    pulse: pulse
      ? { p: pulse.ring.position.toArray(), remaining: pulse.remaining }
      : null,
    lure:
      decoyTimer > 0
        ? { p: decoy.position.toArray(), remaining: decoyTimer }
        : null,
    clock,
    nextStorm,
    decoyReady,
    torch: torch.visible,
    actors: foes
      .filter((a) => a.hp > 0)
      .map((a) => ({
        id: a.id,
        kind: a.kind,
        delay: a.delay,
        fall: a.fall,
        p: a.root.position.toArray(),
        hp: a.hp,
        active: a.active,
        yaw: a.root.rotation.y,
      })),
    hp: Math.max(1, Math.ceil(hp)),
    pos: [cam.position.x, 1.72, cam.position.z],
    yaw,
    zoom,
    slot,
    mags: [...mags],
    stock: [...stock],
    killed: [...killed],
    kits: [...seenKits],
  };
}
export function fresh(level = 0) {
  return {
    level,
    stage: 0,
    hp: 100,
    slot: 1,
    mags: guns.map((g) => g.mag),
    stock: guns.map((g) => g.reserve ?? 0),
    killed: [],
    kits: [],
  };
}
function equip(n) {
  if (model) hand.remove(model);
  slot = n;
  model = models[n] ?? (models[n] = gunModel(n));
  hand.add(model);
  rayModel.equip(model);
  reload = 0;
  kick = 0.12;
  readyAt = performance.now() + 200;
}
function load() {
  if (reload || mags[slot] === guns[slot].mag || (slot > 0 && !stock[slot]))
    return;
  reload = guns[slot].reload;
  fx(160, 390, 0.12, "triangle");
}
function updateObjective() {
  $("obj").innerHTML =
    "0" +
    (data.level + 1) +
    " / " +
    mission.name.toUpperCase() +
    "<b>" +
    (stage < 2 ? mission.tasks[stage][1] : mission.exit) +
    "</b>";
  radarTimer = 0;
}
function say(s, duration = 6) {
  $("comms").textContent = s;
  radio = duration;
}
function interact() {
  if (cam.position.distanceTo(target()) > 3.9 || !sight(cam.position, target()))
    return;
  if (data.level === 1 && stage === 1) {
    api.decode(completeLink);
    return;
  }
  if (stage < 2) {
    completeLink();
    return;
  }
  if (data.level === 2) {
    if (guardReady) {
      api.choice();
      return;
    }
    if (defense < 0) {
      hp = Math.max(65, hp);
      stock[1] += 72;
      stock[2] += 12;
      defense = siege[0].at;
      launchWave();
      api.save(record());
      say(
        "MAST CONTROL  //  Suit patched. Hold the deck. Move out of the red pulse rings.",
        6,
      );
      fx(220, 740, 0.5);
      updateObjective();
    }
  } else api.next(data.level + 1);
}
function completeLink() {
  const t = stage++;
  hp = Math.min(100, hp + 24);
  stock[1] += 36;
  stock[2] += 6;
  fx(510, 980, 0.28, "sine");
  say("RECORDER  //  " + mission.tasks[t][2], 9);
  if (!mission.groups) api.voice(data.level + "t" + t);
  breach(stage);
  clang(0);
  updateObjective();
  api.save(record());
}

function particle(a, b, color, life = 0.065) {
  const geo = new T.BufferGeometry().setFromPoints([a, b]),
    mat = new T.LineBasicMaterial({ color, transparent: true, opacity: 0.95 });
  let mesh = new T.Line(geo, mat);
  scene.add(mesh);
  effects.push({ mesh, life, max: life, geom: true });
}
function spark(where, color, size = 0.12) {
  const mesh = new T.Mesh(
    sphere,
    new T.MeshBasicMaterial({ color, transparent: true }),
  );
  mesh.position.copy(where);
  mesh.scale.setScalar(size);
  scene.add(mesh);
  effects.push({ mesh, life: 0.13, max: 0.13 });
}
function fire() {
  if (
    cool > 0 ||
    performance.now() < readyAt ||
    reload ||
    (zoom && keys.has("KeyC"))
  )
    return;
  if (!mags[slot]) {
    load();
    cool = 0.2;
    return;
  }
  const g = guns[slot];
  mags[slot]--;
  cool = g.delay;
  kick = g.pellets > 1 ? 1 : slot === 4 ? 0.32 : 0.55;
  flash.color.setHex(g.color);
  flash.intensity = 13;
  pulseSound(slot);
  if (slot === 5 && !mags[slot]) fx(1680, 1240, 0.46, "sine", 0.17);
  cam.updateMatrixWorld(true);
  let origin = viewCam.position.clone(),
    start = cam.localToWorld(v(0.24 * (1 - aimBlend), -0.18, -0.85));
  let marked = false,
    downed = false;
  for (let p = 0; p < g.pellets; p++) {
    ray.setFromCamera(
      new T.Vector2(
        (Math.random() - 0.5) * g.spread * (1 - 0.45 * aimBlend),
        (Math.random() - 0.5) * g.spread * (1 - 0.45 * aimBlend),
      ),
      viewCam,
    );
    let rd = ray.ray.direction,
      end = origin.clone().addScaledVector(rd, 65);
    let dist = 65;
    for (let n = 0.4; n < dist; n += 0.32) {
      tmp.copy(origin).addScaledVector(rd, n);
      if (!open(...cell(tmp)) || tmp.y < 0 || (world.indoors && tmp.y > 4.7)) {
        dist = n;
        break;
      }
    }
    let hit = null;
    for (const a of foes) {
      if (
        a.hp <= 0 ||
        a.delay > 0 ||
        (viewCam !== cam && !sight(cam.position, a.root.position))
      )
        continue;
      for (const [height, radius] of [
        [1.32, 0.56],
        [1.97, 0.38],
        [0.66, 0.39],
      ]) {
        let k = a.scale;
        tmp.copy(a.root.position);
        tmp.y += height * k;
        const along = tmp.clone().sub(origin).dot(rd);
        if (
          along > 0 &&
          along < dist &&
          ray.ray.distanceSqToPoint(tmp) < (radius * k) ** 2
        ) {
          dist = Math.max(
            0.08,
            along -
              Math.sqrt(
                Math.max(0, (radius * k) ** 2 - ray.ray.distanceSqToPoint(tmp)),
              ),
          );
          hit = a;
        }
      }
    }
    end.copy(origin).addScaledVector(rd, dist);
    if (!p || g.pellets > 1) particle(start, end, g.color);
    if (hit) {
      marked = true;
      hit.hp -= g.damage;
      hit.active = true;
      if (slot === 3 && hit.rush) {
        hit.rush = null;
        hit.root.position.y = 0;
        hit.leapCooldown = 2.3;
      }
      hit.flinch = hit === boss ? 0 : 0.06;
      debris.burst(end, rd, hit.hp <= 0);
      if (hit.hp <= 0) {
        killed.push(hit.id);
        hit.deathAge = 0;
        hit.root.position.y = 0;
        if (hit === boss) rumble();
        downed = true;
        fx(370, 43, 0.34, "sawtooth", 0.13);
      }
    } else if (dist < 64) debris.burst(end, rd, false, true);
  }
  if (marked) {
    fracture(downed);
    $("aim").className = downed ? "hit down" : "hit";
    setTimeout(() => ($("aim").className = ""), 120);
  }
}
function radar() {
  const c = $("radar"),
    g = c.getContext("2d");
  g.clearRect(0, 0, 120, 120);
  g.save();
  g.translate(60, 60);
  g.strokeStyle = "#69b6a859";
  g.save();
  g.rotate(clock * 1.8);
  g.beginPath();
  g.moveTo(0, 0);
  g.arc(0, 0, 56, -0.42, 0);
  g.closePath();
  g.fillStyle = "#64d7a91c";
  g.fill();
  g.restore();
  for (const r of [18, 37, 56]) {
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.stroke();
  }
  g.rotate(yaw);
  const scale = c.classList.contains("expanded") ? 1.35 : 2.65,
    pt = (p) => [
      (p.x - cam.position.x) * scale,
      (p.z - cam.position.z) * scale,
    ];
  g.fillStyle = "#738a854b";
  const [cx, cz] = cell(cam.position);
  for (let j = cz - 9; j <= cz + 9; j++)
    for (let i = cx - 9; i <= cx + 9; i++)
      if (!open(i, j))
        g.fillRect(
          (i * CELL - cam.position.x - 2.5) * scale,
          (j * CELL - cam.position.z - 2.5) * scale,
          CELL * scale,
          CELL * scale,
        );
  g.beginPath();
  g.moveTo(0, 0);
  for (const p of route) g.lineTo(...pt(p));
  g.lineTo(...pt(target()));
  g.strokeStyle = "#f8b364";
  g.setLineDash([3, 3]);
  g.stroke();
  g.setLineDash([]);
  for (const a of foes.filter((a) => a.hp > 0 && a.delay <= 0)) {
    const [x, y] = pt(a.root.position);
    g.fillStyle = "#ff8563";
    g.beginPath();
    g.arc(x, y, a === boss ? 5 : 2.5, 0, 7);
    g.fill();
  }
  g.restore();
  g.fillStyle = "#defff4";
  g.beginPath();
  g.moveTo(60, 54);
  g.lineTo(64, 65);
  g.lineTo(56, 65);
  g.closePath();
  g.fill();
}
function loop(now) {
  requestAnimationFrame(loop);
  if (preview) {
    let t = (now * 0.00019) % 6.28,
      s = world.sites.S,
      g = world.sites.A;
    hand.visible = false;
    cam.position.set(
      s.x + Math.sin(t) * 1.6,
      world.indoors ? 3.45 : 5.5 + Math.sin(t * 0.8) * 0.5,
      s.z + Math.cos(t) * 1.25,
    );
    cam.lookAt(g.x, world.indoors ? 1.7 : 3.2, g.z);
    renderer.render(scene, cam);
    return;
  }
  if (!running) return;
  const dt = Math.min((now - last) / 1000, 0.055);
  last = now;
  clock += dt;
  age += dt;
  yaw +=
    ((keys.has("ArrowLeft") ? 1 : 0) - (keys.has("ArrowRight") ? 1 : 0)) *
    dt *
    1.65;
  pitch = clamp(
    pitch +
      ((keys.has("PageUp") ? 1 : 0) - (keys.has("PageDown") ? 1 : 0)) * dt,
    -1.27,
    1.27,
  );
  cam.rotation.set(pitch, yaw, 0, "YXZ");
  let f =
      +(keys.has("KeyW") || keys.has("ArrowUp")) -
      +(keys.has("KeyS") || keys.has("ArrowDown")),
    s = +keys.has("KeyD") - +keys.has("KeyA"),
    moving = f || s,
    speed =
      ((keys.has("ShiftLeft") || keys.has("ShiftRight") ? 5.8 : 3.75) * dt) /
      (f && s ? 1.414 : 1);
  if (moving) {
    slide(
      cam.position,
      (-Math.sin(yaw) * f + Math.cos(yaw) * s) * speed,
      (-Math.cos(yaw) * f - Math.sin(yaw) * s) * speed,
    );
    step += speed * 2.6;
    let old = Math.floor((step - speed * 2.6) / Math.PI);
    if (lift === 0 && Math.floor(step / Math.PI) !== old)
      fx(81, 32, 0.09, "triangle", 0.14);
  }
  if ((ambientAge += dt) > 0.4) {
    ambientAge = 0;
    const list = world.lamps
      .slice()
      .sort(
        (a, b) =>
          (a.x - cam.position.x) ** 2 +
          (a.z - cam.position.z) ** 2 -
          (b.x - cam.position.x) ** 2 -
          (b.z - cam.position.z) ** 2,
      );
    localLights.forEach((l, i) => {
      const p = list[i];
      if (p) {
        l.position.set(p.x, p.y, p.z);
        l.color.setHex(p.color);
        l.intensity = 14;
      }
    });
  }
  aimBlend += (Number(aiming) - aimBlend) * Math.min(1, dt * 10);
  if (Math.abs(cam.fov - (71 - aimBlend * 17)) > 0.03) {
    cam.fov = 71 - aimBlend * 17;
    cam.updateProjectionMatrix();
  }
  if (lift > 0 || verticalSpeed > 0) {
    const gravity =
      world.terrainId === "comet"
        ? 9.8
        : world.terrainId === "orbit"
          ? 13.8
          : 19.2;
    lift = Math.max(0, lift + verticalSpeed * dt - gravity * 0.5 * dt * dt);
    verticalSpeed -= gravity * dt;
    if (!lift) {
      verticalSpeed = 0;
      landing = 0.095;
      fx(107, 32, 0.21, "triangle", 0.26);
    }
  }
  landing *= Math.exp(-dt * 12);
  cam.position.y =
    1.72 + lift - landing + (moving && !lift ? Math.sin(step * 2) * 0.032 : 0);
  kick = Math.max(0, kick - dt * 5);
  hand.position.set(
    0.28 * (1 - aimBlend) + Math.sin(step) * 0.009,
    -0.248 +
      aimBlend * 0.075 +
      Math.cos(step * 2) * 0.007 -
      (reload ? 0.14 : 0),
    -0.57 + aimBlend * 0.03 + kick * 0.09,
  );
  hand.rotation.set(
    kick * 0.16 - (reload ? 0.44 : 0),
    -0.26 * aimBlend,
    reload ? -0.32 : 0,
  );
  cool -= dt;
  if (reload > 0) {
    reload -= dt;
    if (reload <= 0) {
      reload = 0;
      let added = slot
        ? Math.min(stock[slot], guns[slot].mag - mags[slot])
        : guns[slot].mag - mags[slot];
      mags[slot] += added;
      if (slot) stock[slot] -= added;
      fx(240, 140, 0.08, "square", 0.08);
    }
  }
  cam.rotation.z = hurt * 0.031 * Math.sin(clock * 48);
  const front = zoom > 0 && keys.has("KeyC");
  viewCam = chase.update(cam, zoom, aimBlend, front, dt, canStand);
  rayModel.root.visible = viewCam !== cam;
  $("aim").hidden = front;
  if (rayModel.root.visible) {
    rayModel.pose(
      cam.position,
      yaw,
      pitch,
      step,
      f,
      s,
      lift,
      kick,
      Number(reload > 0),
      moving && (keys.has("ShiftLeft") || keys.has("ShiftRight")),
    );
  }
  if (held || keys.has("KeyJ") || keys.has("ControlRight")) fire();
  debris.update(dt);
  flash.intensity = Math.max(0, flash.intensity - dt * 105);
  for (let i = effects.length - 1; i >= 0; i--) {
    let e = effects[i];
    e.life -= dt;
    e.mesh.material.opacity = Math.max(0, e.life / e.max);
    if (e.life <= 0) {
      scene.remove(e.mesh);
      if (e.geom) e.mesh.geometry.dispose();
      e.mesh.material.dispose();
      effects.splice(i, 1);
    }
  }
  const vacuum = world.terrainId === "comet" || world.terrainId === "orbit";
  world.region?.update(clock);
  world.tracks?.(clock, cam.position, yaw, lift);
  storm = vacuum
    ? 0
    : world.indoors
      ? 0.16
      : 0.45 +
        0.32 * Math.sin(clock * 0.07 + data.level) +
        0.17 * Math.sin(clock * 0.18);
  world.moon.intensity =
    (world.region?.power ?? (world.indoors ? 0.48 : 1.2)) -
    storm * 0.65 +
    lightning * (settings.flashes ? 4 : 0.28);
  scene.fog.density = world.baseFog + storm * 0.012;
  lightning = Math.max(0, lightning - dt * 3.5);
  if (!world.indoors && !vacuum && (nextStorm -= dt) < 0) {
    lightning = 0.9;
    thunder = 1.1;
    nextStorm = 9 + Math.random() * 19;
  }
  if (thunder > 0 && (thunder -= dt) <= 0) rumble();
  weatherSound(storm);
  let a = weather.geometry.attributes.position.array;
  weather.position.set(cam.position.x, 0, cam.position.z);
  const gust = world.indoors ? 0 : 1.4 + storm * 5;
  if (weather.isPoints) {
    const snow = world.terrainId === "polar";
    for (let j = 0; j < a.length; j += 3) {
      a[j] += (snow ? gust * 1.15 : 0.21) * dt;
      a[j + 1] += (snow ? -2.72 - 0.58 * Math.cos(clock + j) : 0.23) * dt;
      a[j + 2] += Math.sin(clock + j) * dt * 0.51;
      if (a[j + 1] < 2.45 && Math.abs(a[j]) < 0.63 && Math.abs(a[j + 2]) < 0.63)
        a[j + 1] = 12.7;
      if (a[j] > 21) a[j] -= 42;
      if (a[j + 1] < 0) a[j + 1] = 13;
      if (a[j + 1] > 14) a[j + 1] = snow ? 13 : 0;
    }
  } else
    for (let i = 0; i < a.length; i += 6) {
      const flake = world.ice || world.ash;
      a[i] += (flake ? gust * 0.52 + Math.sin(clock + i) : gust) * dt;
      if (a[i] > 21) a[i] -= 42;
      a[i + 1] -=
        (flake ? 1.7 + storm * 2 + Math.cos(i + clock) : 8 + storm * 9) * dt;
      if (a[i + 1] < 0) {
        a[i + 1] = world.indoors ? 4.6 : 14;
        a[i] = (Math.random() - 0.5) * 42;
        a[i + 2] = (Math.random() - 0.5) * 42;
      }
      a[i + 3] = a[i] + gust * (flake ? 0.009 : 0.039);
      a[i + 4] = a[i + 1] - (flake ? 0.048 : 0.4 + storm * 0.34);
      a[i + 5] = a[i + 2] + 0.02;
    }
  weather.geometry.attributes.position.needsUpdate = true;
  decoyReady = Math.max(0, decoyReady - dt);
  decoyTimer = Math.max(0, decoyTimer - dt);
  if (decoy) {
    decoy.visible = decoyTimer > 0;
    if (decoy.visible && (decoyBeat -= dt) <= 0) {
      decoyBeat = 0.9;
      fx(620, 880, 0.12, "sine", 0.11);
      spark(decoy.position, 0x8cffe8, 0.27);
    }
  }
  if (defense >= 0 && !guardReady) siegeTick(dt);
  if (!running) return;
  let pressure = defense >= 0 && !guardReady ? 0.65 : 0;
  for (const enemy of foes) {
    const base = enemy.root.position;
    enemy.shade.visible = enemy.root.visible;
    if (enemy.shade.visible) {
      enemy.shade.position.set(base.x, 0.047, base.z);
      enemy.shade.rotation.z = enemy.root.rotation.y;
      enemy.shade.material.opacity =
        enemy.hp <= 0
          ? Math.max(0, 0.96 - enemy.deathAge * 0.37)
          : Math.max(0, 1 - base.y * 0.64);
    }
    if (enemy.hp <= 0) {
      enemy.deathAge += dt;
      enemy.root.rotation.z = Math.min(1.48, enemy.deathAge * 4);
      enemy.root.position.y =
        Math.min(0.2, enemy.deathAge) -
        Math.max(0, enemy.deathAge - 1.6) * 0.64;
      enemy.root.visible = enemy.deathAge < 3.2;
      continue;
    }
    pursue(enemy, dt);
    if (!running) return;
    if (enemy.active && !enemy.delay)
      pressure +=
        Math.max(0, 1 - enemy.root.position.distanceTo(cam.position) / 24) *
        0.8;
  }
  warningTime = Math.max(0, warningTime - dt);
  $("bearing").style.opacity = Math.min(1, warningTime * 4);
  tension(Math.min(1, pressure), hp);
  for (let i = kits.length - 1; i >= 0; i--) {
    let kit = kits[i];
    if (kit.mesh.position.distanceTo(cam.position) < 2.15) {
      hp = Math.min(100, hp + 28);
      for (let n = 3; n < guns.length; n++) stock[n] += guns[n].mag;
      stock[1] += 42;
      stock[2] += 6;
      seenKits.push(kit.id);
      scene.remove(kit.mesh);
      disposeObjects(kit.mesh);
      kits.splice(i, 1);
      fx(560, 910, 0.17);
      say("FIELD CACHE  //  Suit patched · ammunition recovered", 3);
      api.save(record());
    }
  }
  hurt = Math.max(0, hurt - dt);
  $("damage").style.opacity = hurt;
  if (radio > 0 && (radio -= dt) <= 0) $("comms").textContent = "";
  if ((trackerBeat -= dt) <= 0) {
    const nearest = foes.reduce(
      (d, a) =>
        a.hp > 0 && !a.delay
          ? Math.min(d, a.root.position.distanceTo(cam.position))
          : d,
      100,
    );
    trackerBeat = clamp(nearest * 0.085, 0.35, 2.4);
    if (nearest < 19) fx(760, nearest < 8 ? 1450 : 1120, 0.075, "sine", 0.042);
  }
  if ((radarTimer -= dt) < 0) {
    route = path(cam.position, target());
    radar();
    radarTimer = 0.19;
    let range = Math.round(
      Math.hypot(cam.position.x - target().x, cam.position.z - target().z),
    );
    $("hint").textContent =
      cam.position.distanceTo(target()) < 3.9 && (defense < 0 || guardReady)
        ? "[ E ]  " + (stage < 2 ? mission.tasks[stage][1] : mission.exit)
        : "";
    $("climate").innerHTML =
      (data.terrain
        ? terrains[data.terrain].weather
        : mission.weather
      ).toUpperCase() +
      "<b>" +
      ({
        comet: "LOW GRAVITY",
        orbit: "VACUUM",
        ship: "CABIN  /  16 °C",
        polar: "BLIZZARD  /  −38 °C",
        tunnels: "DRIP LINE  /  4 °C",
      }[world.terrainId] ?? Math.round(12 + storm * 44) + " KM/H  /  WIND") +
      "</b>";
    $("status").innerHTML =
      "SUIT INTEGRITY<b>" +
      Math.ceil(hp) +
      "% &nbsp;·&nbsp; " +
      range +
      " M TO LINK</b>Q / ECHO " +
      (decoyReady > 0 ? Math.ceil(decoyReady) + " s" : "READY");
  }
  $("weapon").innerHTML =
    guns[slot].name.toUpperCase() +
    "<b>" +
    (reload ? "RELOADING" : mags[slot] + " / " + (slot ? stock[slot] : "∞")) +
    "</b>";
  if (
    (persist += dt) > 5 &&
    hp > 35 &&
    (defense < 0 || guardReady) &&
    !foes.some(
      (e) =>
        e.hp > 0 &&
        (e.delay > 0 ||
          (e.active && e.root.position.distanceTo(cam.position) < 8)),
    )
  ) {
    persist = 0;
    api.save(record());
  }
  renderer.render(scene, viewCam);
  if (viewCam !== cam) return;
  fillLight.intensity = 1.76 + lightning * (settings.flashes ? 4 : 0.36);
  pulseLight.color.copy(flash.color);
  pulseLight.intensity = flash.intensity * (settings.flashes ? 0.19 : 0.055);
  renderer.autoClear = false;
  renderer.clearDepth();
  renderer.render(weaponScene, weaponCamera);
  renderer.autoClear = true;
}
