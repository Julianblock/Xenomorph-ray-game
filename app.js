import { guns, missions, endings } from "./campaign.js";
import { prepare, scout, play, halt, record, fresh } from "./engine.js";
import { startSound, volumeSet, quiet, fx } from "./sound.js";
const $ = (id) => document.getElementById(id),
  SAVE = "blackrain.campaign.1",
  OPT = "blackrain.options.1",
  ARCH = "blackrain.archive.1";
function get(k, d) {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
}
let disk = true;
function put(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch {
    disk = false;
    return false;
  }
}
let save = get(SAVE, null),
  archive = get(ARCH, { unlocked: 0, endings: [] }),
  opts = {
    difficulty: "standard",
    volume: 0.65,
    sensitivity: 1,
    flashes: true,
    quality: "high",
    ...get(OPT, {}),
  };
if (save && (!missions[save.level] || !Array.isArray(save.mags))) save = null;
let overlay = $("overlay"),
  narrator = null,
  timer = null,
  mode = "home",
  tab = "campaign",
  sceneStep,
  live = false;
for (const [name, img] of Object.entries(window.ART))
  document.documentElement.style.setProperty("--" + name, "url(" + img + ")");
document.querySelector(".ray").src = window.ART.ray;
function commit(s) {
  save = s ? { ...s, savedAt: Date.now() } : null;
  put(SAVE, save);
}
function voice(id) {
  stopVoice();
  if (!opts.volume) return;
  narrator = new Audio(window.VOICE[id]);
  narrator.volume = opts.volume;
  narrator.play().catch(() => {});
}
function stopVoice() {
  if (narrator) {
    narrator.pause();
    narrator = null;
  }
}
function cancelFilm() {
  clearTimeout(timer);
  stopVoice();
  sceneStep = null;
}
function btn(text, action, primary = false) {
  let b = document.createElement("button");
  b.className = primary ? "primary" : "secondary";
  b.textContent = text;
  b.onclick = action;
  return b;
}
function dialog(k, title, copy, buttons) {
  cancelFilm();
  overlay.hidden = false;
  overlay.className = "";
  overlay.innerHTML =
    '<div class="dialog"><div class="kicker"></div><h3></h3><p></p><div class="buttons"></div></div>';
  overlay.querySelector(".kicker").textContent = k;
  overlay.querySelector("h3").textContent = title;
  overlay.querySelector("p").textContent = copy;
  overlay.querySelector(".buttons").append(...buttons);
}
function home() {
  cancelFilm();
  if (live) halt();
  live = false;
  mode = "home";
  overlay.hidden = true;
  $("home").hidden = false;
  $("hud").hidden = true;
  quiet();
  showTab("campaign");
}
function cards() {
  let index = save?.level ?? (archive.endings.length ? 2 : 0);
  $("cards").innerHTML = "";
  missions.forEach((m, i) => {
    const b = document.createElement("button");
    b.className = "chapter" + (index === i ? " active" : "");
    b.innerHTML =
      '<span class="thumb" style="background-image:var(--' +
      m.art +
      ')"></span><span><small>SECTOR 0' +
      (i + 1) +
      "</small><strong>" +
      m.name +
      "</strong></span><em>↗</em>";
    b.onclick = () => {
      mode = "brief";
      dialog(
        m.zone,
        "Sector 0" + (i + 1) + " / " + m.name,
        [
          "Restore power on the storm deck and inspect the impossible time clock.",
          "Trace the extra voice into the flooded condenser galleries.",
          "Climb to the mast and find a way to bring the last shift home.",
        ][i],
        [
          ...(!save && archive.endings.length
            ? [
                btn(
                  "Replay sector ↗",
                  () => {
                    commit(fresh(i));
                    startSound();
                    $("home").hidden = true;
                    intro(i);
                  },
                  true,
                ),
              ]
            : []),
          btn("Back", home, true),
        ],
      );
    };
    $("cards").append(b);
  });
  $("deploy").innerHTML =
    (save
      ? "Resume campaign"
      : archive.endings.length
        ? "Begin again"
        : "Begin campaign") + " <b>↗</b>";
  $("saveInfo").textContent = !disk
    ? "Storage unavailable · progress lasts for this session"
    : save
      ? "Checkpoint • " +
        missions[save.level].name +
        " • " +
        save.stage +
        "/2 links restored"
      : "Keyboard + mouse  /  Single player";
}
