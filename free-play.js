import { sectors, terrains, nativeTerrain } from "./expeditions.js";

const drawMap = (canvas, map) => {
  const g = canvas.getContext("2d");
  const unit = Math.floor(
    Math.min(
      canvas.width / (map[0].length + 1),
      canvas.height / (map.length + 1),
    ),
  );
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.save();
  g.translate(
    (canvas.width - map[0].length * unit) / 2,
    (canvas.height - map.length * unit) / 2,
  );
  map.forEach((row, y) =>
    Array.from(row).forEach((ch, x) => {
      if (ch === "#") return;
      g.fillStyle =
        ch === "."
          ? "#365155"
          : ch === "S"
            ? "#91edcf"
            : ch === "X"
              ? "#fc8666"
              : "#f6ac55";
      g.fillRect(x * unit, y * unit, unit - 1, unit - 1);
      if (ch !== ".") {
        g.font = "bold " + Math.round(unit * 0.69) + "px monospace";
        g.textAlign = "center";
        g.fillStyle = "#0b171a";
        g.fillText(ch, (x + 0.5) * unit, (y + 0.7) * unit);
      }
    }),
  );
  g.restore();
};
export function freePlay(panel, checkpoints, enter, initialLevel) {
  const newest = Object.values(checkpoints)
    .filter((c) => initialLevel == null || c.level === initialLevel)
    .sort((a, b) => b.savedAt - a.savedAt)[0];
  let level = initialLevel ?? newest?.level ?? 0,
    terrain = newest?.terrain ?? nativeTerrain[level];
  panel.innerHTML =
    '<div class="kicker">RAY / INDEPENDENT MISSIONS</div><h3>Free play</h3><div class="chooser"><div class="maplist"></div><div class="plan"><div class="conditions"></div><canvas width="408" height="236" aria-label="Sector floor plan"></canvas><p></p></div><div class="biomes"></div></div><div class="sortie"><div class="buttons"></div><small>Separate checkpoint per map and terrain</small></div>';
  const plans = panel.querySelector(".maplist"),
    biomes = panel.querySelector(".biomes"),
    preview = panel.querySelector(".plan");
  const buttons = panel.querySelector(".buttons");
  function option(label, detail, onClick) {
    const b = document.createElement("button");
    b.innerHTML = "<b>" + label + "</b><small>" + detail + "</small>";
    b.onclick = onClick;
    return b;
  }
  sectors.forEach((m, i) =>
    plans.append(
      option(m.name, i < 3 ? "Campaign sector" : "Expedition", () => {
        level = i;
        refresh();
      }),
    ),
  );
  for (const [id, t] of Object.entries(terrains)) {
    const card = option(t.name, t.detail, () => {
      terrain = id;
      refresh();
    });
    card.style.setProperty("--terrain-thumb", "var(--" + t.art + ")");
    card.title = t.detail;
    biomes.append(card);
  }
  function refresh() {
    const selected = sectors[level];
    [...plans.children].forEach((b, i) =>
      b.setAttribute("aria-pressed", level === i),
    );
    [...biomes.children].forEach((b, i) =>
      b.setAttribute("aria-pressed", Object.keys(terrains)[i] === terrain),
    );
    const t = terrains[terrain];
    preview.querySelector(".conditions").innerHTML =
      "<b>" + t.weather + "</b><small>" + t.detail + "</small>";
    drawMap(preview.querySelector("canvas"), selected.map);
    preview.querySelector("p").textContent =
      selected.tasks[0][1] +
      " → " +
      selected.tasks[1][1] +
      " → " +
      selected.exit;
    const saved = checkpoints[level + "-" + terrain];
    panel.querySelector(".sortie small").textContent = saved
      ? "Saved · " + saved.stage + "/2 links · " + saved.hp + "% suit"
      : "Separate checkpoint per map and terrain";
    const start = document.createElement("button");
    start.className = "primary";
    start.textContent = saved ? "Resume free play ↗" : "Deploy ↗";
    start.onclick = () => enter(level, terrain, saved);
    buttons.replaceChildren(start);
    if (saved) {
      const restart = document.createElement("button");
      restart.className = "secondary";
      restart.textContent = "Restart sector";
      restart.onclick = () => enter(level, terrain, null);
      buttons.append(restart);
    }
  }
  refresh();
}
