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
