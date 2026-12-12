import { missions, endings } from "./campaign.js";
import { execFileSync } from "node:child_process";
import { mkdirSync, unlinkSync } from "node:fs";
mkdirSync("assets/voice", { recursive: true });
const temp = "assets/voice/work.aiff";
function render(id, text, voice) {
  execFileSync("say", ["-v", voice, "-r", "166", "-o", temp, text]);
  execFileSync("ffmpeg", [
    "-loglevel",
    "error",
    "-y",
    "-i",
    temp,
    "-af",
    "highpass=f=190,lowpass=f=3700",
    "-codec:a",
    "libmp3lame",
    "-b:a",
    "64k",
    "assets/voice/" + id + ".mp3",
  ]);
}
missions.forEach((m, i) => {
  m.intro.forEach((v, j) => render(i + "i" + j, v[1], "Daniel"));
  m.tasks.forEach((v, j) => render(i + "t" + j, v[2], "Samantha"));
});
Object.entries(endings).forEach(([id, v]) => render(id, v[1], "Daniel"));
unlinkSync(temp);
