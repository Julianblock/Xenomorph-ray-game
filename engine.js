import * as T from "three";
import { buildWorld, alien, gunModel, disposeObjects, CELL } from "./world.js";
import { guns, missions, breaches, siege, cantorId } from "./campaign.js";
import {
  fx,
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
let models = [];
let weaponScene,
  weaponCamera,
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
  const free = (x, z) =>
    canStand(x, z) &&
    !["A", "B", "X"].some((key) => {
      const p = world.sites[key];
      return Math.abs(x - p.x) < 0.86 && Math.abs(z - p.z) < 0.64;
    });
  if (free(o.x + dx, o.z)) o.x += dx;
  if (free(o.x, o.z + dz)) o.z += dz;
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
    if (/^Digit[1-3]$/.test(e.code)) equip(Number(e.code.at(-1)) - 1);
    if (e.code === "Space") fire();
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
      if (running) equip((slot + (e.deltaY > 0 ? 1 : 2)) % 3);
    },
    { passive: true },
  );
  document.addEventListener("pointerlockchange", () => {
    if (document.pointerLockElement) useLock = true;
    else if (running && useLock) api.pause();
  });
  requestAnimationFrame(loop);
}
