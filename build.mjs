import { build } from "esbuild";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const read = (p) => readFileSync(p, "utf8"),
  data = (p, m) =>
    "data:" + m + ";base64," + readFileSync(p).toString("base64");
const out = await build({
  entryPoints: ["app.js"],
  bundle: true,
  minify: true,
  write: false,
  format: "iife",
  legalComments: "inline",
});
const art = Object.fromEntries(
  [
    "station",
    "hive",
    "tape",
    "ray",
    "face",
    "pack",
    "parka",
    "orbit",
    "comet",
    "valley",
    "whiteout",
    "hull",
    "moss",
    "nucleus",
    "powder",
    "bulkhead",
    "deck",
    "sky",
    "winter",
    "plaque",
    "party",
    "resin",
  ].map((k) => [k, data("assets/" + k + ".jpg", "image/jpeg")]),
);
const voices = Object.fromEntries(
  readdirSync("assets/voice")
    .filter((p) => p.endsWith(".mp3"))
    .map((p) => [p.slice(0, -4), data("assets/voice/" + p, "audio/mpeg")]),
);
const css = read("style.css").replace(
  "FONTDATA",
  data("assets/display.ttf", "font/ttf"),
);
writeFileSync(
  "Blackrain.html",
  read("index.src.html")
    .replace(
      "</head>",
      () =>
        '<script type="text/plain" id="third-party-notices">' +
        read("node_modules/three/LICENSE") +
        "\n" +
        read("assets/FONT-LICENSE.txt") +
        "</script></head>",
    )
    .replace("/*STYLE*/", () => css)
    .replace("/*CODE*/", () =>
      (
        "window.ART=" +
        JSON.stringify(art) +
        ";window.VOICE=" +
        JSON.stringify(voices) +
        ";" +
        out.outputFiles[0].text
      ).replaceAll("</script", "<\\/script"),
    ),
);
