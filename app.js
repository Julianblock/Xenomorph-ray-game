import { freePlay } from "./free-play.js";
import { sectors, terrains } from "./expeditions.js";
import { shortcutList } from "./controls.js";
import { guns, missions, endings } from "./campaign.js";
import { prepare, scout, play, halt, record, fresh } from "./engine.js";
import { startSound, volumeSet, quiet, fx } from "./sound.js";
const $ = (id) => document.getElementById(id),
  SAVE = "blackrain.campaign.1",
  OPT = "blackrain.options.1",
  ARCH = "blackrain.archive.1",
  FREE = "blackrain.sorties.1";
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
let campaignSave = save,
  sorties = get(FREE, {});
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
  if (save?.terrain) {
    sorties[save.level + "-" + save.terrain] = save;
    put(FREE, sorties);
  } else {
    campaignSave = save;
    put(SAVE, save);
  }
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
  save = campaignSave;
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
          btn("Free play", () => {
            home();
            showTab("free", i);
          }),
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
function showTab(t, level = 0) {
  tab = t;
  document
    .querySelectorAll("nav button")
    .forEach((b) => b.classList.toggle("selected", b.dataset.tab === t));
  $("campaign").hidden = t !== "campaign";
  $("panel").hidden = t === "campaign";
  if (t === "campaign") {
    cards();
    return;
  }
  if (t === "free") {
    freePlay($("panel"), sorties, startSortie, level);
    return;
  }
  if (t === "locker") {
    $("panel").innerHTML =
      '<div class="kicker">PERSONAL EFFECTS / R-07</div><h3>Ray’s locker</h3><div class="locker">' +
      [
        [
          "winter",
          "Cold-weather kit",
          "One good coat and something sweet for the walk back.",
        ],
        [
          "plaque",
          "Chain of command",
          "The official duty roster lists Ray as salvage lead. His desk has its own wording.",
        ],
        [
          "party",
          "Shore leave",
          "A different hat for every kind of trouble. This one stays planetside.",
        ],
      ]
        .map(
          ([id, name, copy]) =>
            '<article><img src="' +
            window.ART[id] +
            '" alt="' +
            name +
            '"><h4>' +
            name +
            "</h4><p>" +
            copy +
            "</p></article>",
        )
        .join("") +
      "</div>";
    return;
  }
  if (t === "arsenal") {
    $("panel").innerHTML =
      '<div class="kicker">SALVAGE DIVISION / ISSUE KIT</div><h3>Field arsenal</h3><div class="inventory">' +
      guns
        .map(
          (g, i) =>
            "<article><small>0" +
            (i + 1) +
            " / " +
            g.type +
            "</small><h4>" +
            g.name +
            "</h4><p>" +
            g.desc +
            "</p><br><small>" +
            g.mag +
            " ROUND CAPACITY</small></article>",
        )
        .join("") +
      "</div><p>All seven weapons deploy with Ray. Switch with 1–7 or the mouse wheel.</p>";
    return;
  }
  $("panel").innerHTML =
    '<div class="kicker">FLIGHT RECORDER / CONFIGURATION</div><h3>Options</h3><label>Difficulty<select id="difficulty"><option value="story">Story</option><option value="standard">Standard</option><option value="nightmare">Nightmare</option></select></label><label>Render quality<select id="quality"><option value="high">High</option><option value="balanced">Balanced</option></select></label><label>Master volume<input type="range" id="volume" min="0" max="1" step=".05"></label><label>Look sensitivity<input type="range" id="sensitivity" min=".35" max="2.5" step=".05"></label><label>Lightning flashes<input type="checkbox" id="flashes"></label><p>WASD move · Mouse look · Left click fire · Right click aim · Q echo lure · M tracker · Shift sprint · R reload · E use · F torch · Esc pause. Space jumps · V switches camera · H shows all controls.</p>';
  for (const key of Object.keys(opts)) {
    const e = $(key);
    if (!e) continue;
    if (key === "flashes") e.checked = opts[key];
    else e.value = opts[key];
    e.oninput = () => {
      opts[key] =
        key === "flashes"
          ? e.checked
          : ["volume", "sensitivity"].includes(key)
            ? Number(e.value)
            : e.value;
      volumeSet(opts.volume);
      put(OPT, opts);
    };
  }
}
document.querySelector(".operator").onclick = () => showTab("locker");
document
  .querySelectorAll("nav button")
  .forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));
function film(art, k, title, copy, id, onward, last = false) {
  cancelFilm();
  mode = "film";
  overlay.hidden = false;
  overlay.className = "scene";
  overlay.innerHTML =
    '<div class="film" style="background-image:var(--' +
    art +
    ')"></div><div class="sceneCopy"><div class="kicker"></div><h3></h3><p></p><div class="buttons"></div></div><div class="progress"></div>';
  overlay.querySelector(".kicker").textContent = k;
  overlay.querySelector("h3").textContent = title;
  overlay.querySelector("p").textContent = copy;
  overlay
    .querySelector(".buttons")
    .append(btn(last ? "Continue ↗" : "Next shot →", onward));
  let delay = Math.max(8800, copy.split(" ").length * 410 + 1600);
  overlay.querySelector(".progress").style.animationDuration = delay + "ms";
  if (id === "0i1") {
    const portrait = document.createElement("aside");
    portrait.className = "flightID";
    portrait.innerHTML =
      '<img src="' +
      window.ART.ray +
      '" alt="Ray"><span>SKIFF R-07<br><b>RAY</b><br>SALVAGE LEAD</span>';
    overlay.append(portrait);
  }
  sceneStep = onward;
  timer = setTimeout(onward, delay);
  voice(id);
}
function intro(level, i = 0) {
  let m = missions[level],
    entry = m.intro[i];
  film(
    i === 1 && level === 2 ? "station" : m.art,
    "TRANSMISSION 0" + (level + 1) + "  /  " + (i + 1) + " OF 2",
    entry[0],
    entry[1],
    level + "i" + i,
    () => (i === 0 ? intro(level, 1) : briefing()),
    i === 1,
  );
}
function startSortie(level, terrain, checkpoint) {
  volumeSet(opts.volume);
  startSound();
  $("home").hidden = true;
  commit(checkpoint ?? { ...fresh(level), terrain });
  briefing();
}
function completeSortie() {
  const { level, terrain, killed } = record();
  halt();
  live = false;
  mode = "done";
  delete sorties[level + "-" + terrain];
  put(FREE, sorties);
  save = campaignSave;
  dialog(
    "FREE PLAY / " + terrains[terrain].name.toUpperCase(),
    sectors[level].name + " cleared",
    "Ray made it out. " +
      killed.length +
      " creatures down. Both links recovered.",
    [
      btn(
        "Pick a level",
        () => {
          home();
          showTab("free", level);
        },
        true,
      ),
      btn("Command deck", home),
    ],
  );
}
function briefing() {
  mode = "brief";
  const m = sectors[save.level];
  try {
    prepare(save, opts, callbacks);
    live = true;
    scout();
  } catch (err) {
    rendererError(err);
    return;
  }
  dialog(
    "RAY  /  " +
      (save.terrain ? terrains[save.terrain].name.toUpperCase() : m.zone),
    m.name,
    "Follow the amber route on your tracker. " +
      (save.stage < 2 ? m.tasks[save.stage][1] : m.exit) +
      ". WASD moves, Space jumps, and E uses a console. V switches camera. Press H to pause and see every shortcut.",
    [btn("Enter sector ↗", resume, true), btn("Command deck", home)],
  );
  overlay.className = "scout";
}
function rendererError(err) {
  console.error(err);
  mode = "error";
  dialog(
    "RENDERER OFFLINE",
    "WebGL unavailable",
    "This game requires WebGL 2. Open the game in a desktop browser with graphics acceleration enabled.",
    [btn("Command deck", home, true)],
  );
}
function launch() {
  cancelFilm();
  try {
    prepare(save, opts, callbacks);
    live = true;
    resume();
  } catch (err) {
    rendererError(err);
  }
}
function resume() {
  cancelFilm();
  mode = "playing";
  overlay.hidden = true;
  $("home").hidden = true;
  volumeSet(opts.volume);
  startSound();
  play();
}
function decoder(solved) {
  halt();
  mode = "decode";
  let entry = [],
    sequence = 0;
  const signal = [0, 0, 0, 1, 1];
  dialog(
    "CONDENSER / ACOUSTIC COUPLER",
    "Answer the pipes",
    "The crew used a five-beat handshake. Listen to the pipe, then tap the same rhythm back.",
    [],
  );
  const box = overlay.querySelector(".dialog"),
    buttons = box.querySelector(".buttons"),
    meter = document.createElement("div");
  meter.className = "decoder";
  meter.setAttribute("aria-live", "polite");
  box.insertBefore(meter, buttons);
  const ready = () => {
    meter.textContent =
      "RETURN  /  " +
      entry.map((k) => (k ? "━" : "•")).join("  ") +
      "  " +
      "_ ".repeat(5 - entry.length);
  };
  function listen() {
    let token = ++sequence;
    entry = [];
    let i = 0;
    function beat() {
      if (mode !== "decode" || token !== sequence) return;
      if (i === 5) {
        ready();
        return;
      }
      let long = signal[i++];
      fx(
        long ? 310 : 610,
        long ? 210 : 420,
        long ? 0.36 : 0.12,
        "triangle",
        0.42,
      );
      meter.textContent =
        "INCOMING  /  " +
        signal
          .slice(0, i)
          .map((k) => (k ? "━" : "•"))
          .join("  ");
      setTimeout(beat, long ? 740 : 430);
    }
    beat();
  }
  function tap(k) {
    sequence++;
    entry.push(k);
    fx(k ? 310 : 610, k ? 210 : 420, k ? 0.36 : 0.12, "triangle", 0.4);
    ready();
    if (entry.length < 5) return;
    if (entry.join("") === signal.join("")) {
      resume();
      solved();
    } else {
      entry = [];
      meter.textContent = "NO REPLY  /  Replay the signal and try again.";
    }
  }
  buttons.append(
    btn("Short •", () => tap(0), true),
    btn("Long ━", () => tap(1), true),
    btn("Replay signal", listen),
    btn("Disconnect", resume),
  );
  listen();
}
const callbacks = {
  save: commit,
  voice,
  decode: decoder,
  pause() {
    if (mode !== "playing") return;
    halt();
    quiet();
    mode = "paused";
    commit(record());
    dialog(
      "FLIGHT RECORDER  /  " + (disk ? "SAVED" : "SESSION ONLY"),
      "On standby",
      "WASD move · Shift sprint · E use · Q echo lure · F torch · M tracker · R reload · 1–7 switch weapons · Space jump · V camera. Follow the amber tracker route to your objective.",
      [
        btn("Resume ↗", resume, true),
        btn("Controls", showHelp),
        btn("Command deck", home),
      ],
    );
  },
  dead() {
    halt();
    mode = "dead";
    fx(95, 22, 0.8, "sawtooth");
    dialog(
      "SUIT TELEMETRY LOST",
      "Signal lost",
      "The recorder retained your last checkpoint. Ray can pick up the signal there.",
      [btn("Retry checkpoint ↗", launch, true), btn("Command deck", home)],
    );
  },
  next(level) {
    if (save.terrain) return completeSortie();
    halt();
    live = false;
    archive.unlocked = Math.max(archive.unlocked, level);
    put(ARCH, archive);
    commit(fresh(level));
    intro(level);
  },
  choice() {
    if (save?.terrain) return completeSortie();
    if (live) {
      halt();
      commit(record());
    }
    mode = "choice";
    dialog(
      "MAST CONTROL / ONE TRANSMISSION",
      "Choose a channel",
      "The tight beam conceals the shelter coordinates. An open call reaches every tug and carries the lost shift’s last recording. Ray has enough power for one.",
      [
        btn("Send tight beam", () => finish("beam"), true),
        btn("Open distress call", () => finish("open")),
      ],
    );
  },
};
function finish(id) {
  archive.lastTransmission = save;
  archive.endings = [...new Set([...archive.endings, id])];
  put(ARCH, archive);
  commit(null);
  live = false;
  let e = endings[id];
  film(
    "tape",
    "FINAL RECORDING / " + (id === "beam" ? "PRIVATE CHANNEL" : "ALL STATIONS"),
    e[0],
    e[1],
    id,
    () => {
      mode = "done";
      dialog(
        "KEPLER SALVAGE DIVISION",
        "Shift complete",
        "Recovered by Ray, operator R-07. Three sectors cleared. " +
          archive.endings.length +
          " of 2 final transmissions recorded.",
        [
          btn("Command deck", home, true),
          btn("Replay transmission", () => {
            commit(archive.lastTransmission);
            callbacks.choice();
          }),
        ],
      );
    },
    true,
  );
}
$("deploy").onclick = () => {
  startSound();
  volumeSet(opts.volume);
  $("home").hidden = true;
  if (save) {
    briefing();
  } else {
    commit(fresh());
    intro(0);
  }
};
let closeHelp = null;
function showHelp() {
  if (mode === "help") {
    closeHelp();
    return;
  }
  if (!["home", "paused", "playing"].includes(mode)) return;
  const prior = mode;
  if (prior === "playing") {
    halt();
    quiet();
    commit(record());
  }
  mode = "help";
  closeHelp = () => {
    closeHelp = null;
    if (prior === "playing") resume();
    else if (prior === "paused") {
      mode = "playing";
      callbacks.pause();
    } else {
      overlay.hidden = true;
      mode = "home";
    }
  };
  dialog("OPERATOR RAY  /  H OR ?", "Controls", "", [
    btn(prior === "playing" ? "Resume ↗" : "Back", closeHelp, true),
  ]);
  const box = overlay.querySelector(".dialog");
  box.classList.add("helpPanel");
  box.querySelector("p").replaceWith(shortcutList());
}
$("controlsKey").onclick = showHelp;
addEventListener("keydown", (e) => {
  if (
    !e.repeat &&
    (e.code === "KeyH" ||
      e.key === "?" ||
      (mode === "help" && e.code === "Escape"))
  ) {
    e.preventDefault();
    showHelp();
    return;
  }
  if (
    mode === "film" &&
    ["Space", "Enter", "Escape"].includes(e.code) &&
    e.target.tagName !== "BUTTON"
  ) {
    e.preventDefault();
    sceneStep?.();
  }
});
home();
