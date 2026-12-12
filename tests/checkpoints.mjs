import assert from "node:assert/strict";
import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const b = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 960, height: 640 } });
let errors = [];
p.on("pageerror", (e) => errors.push(e.message));
const url = pathToFileURL(resolve("Blackrain.html")).href;
await p.goto(url);
const key = "blackrain.campaign.1";
async function seed(changes) {
  await p.evaluate(
    ({ key, changes }) => {
      localStorage.setItem(
        key,
        JSON.stringify({
          level: 0,
          stage: 0,
          pos: [30, 1.72, 16],
          yaw: 0,
          hp: 100,
          slot: 1,
          mags: [14, 36, 6],
          stock: [0, 144, 30],
          kits: [],
          killed: [],
          ...changes,
        }),
      );
      localStorage.setItem(
        "blackrain.options.1",
        JSON.stringify({ quality: "balanced" }),
      );
    },
    { key, changes },
  );
  await p.reload();
  await p.locator("#deploy").click();
  await p.getByText("Enter sector ↗").click();
  await p.waitForTimeout(700);
}
async function hold(code, ms) {
  await p.keyboard.down(code);
  await p.waitForTimeout(ms);
  await p.keyboard.up(code);
}
await seed({});
await hold("KeyJ", 1800);
await p.keyboard.press("KeyR");
await p.waitForTimeout(2300);
await p.keyboard.press("KeyQ");
await p.waitForTimeout(100);
assert.match(await p.locator("#comms").innerText(), /ECHO LURE/);
await p.keyboard.press("KeyP");
let s = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
console.log("combat + reload", s);
assert(s.killed.includes(0));
assert.equal(s.mags[1], 36);
assert(s.stock[1] < 144);
assert.equal(s.mags.length, 7);
assert(s.stock[6] > 0);
await p.reload();
await p.getByText("Resume campaign").click();
await p.getByText("Enter sector ↗").click();
await p.waitForTimeout(350);
assert.match(await p.locator("#weapon").innerText(), /36/);
await p.keyboard.press("KeyH");
assert(await p.locator(".helpPanel").isVisible());
assert.match(await p.locator(".shortcuts").innerText(), /Jump/);
await p.keyboard.press("KeyH");
await p.keyboard.press("KeyV");
await p.keyboard.press("Minus");
await p.keyboard.down("KeyC");
await p.locator("#aim").waitFor({ state: "hidden", timeout: 3000 });
await p.keyboard.up("KeyC");
await p.keyboard.press("Space");
await p.keyboard.press("Digit7");
await p.waitForTimeout(340);
await p.keyboard.press("KeyJ");
await p.keyboard.press("KeyP");
s = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
assert(s.zoom > 3.65);
assert.equal(s.slot, 6);
assert.equal(s.mags[6], 1);
assert.equal(s.pos[1], 1.72);
console.log("camera, controls and extended loadout passed");
await seed({ hp: 1, pos: [30, 1.72, 10], killed: [1, 2] });
await p.getByText("Signal lost", { exact: true }).waitFor({ timeout: 20000 });
await p.getByText("Retry checkpoint ↗").click();
assert(await p.locator("#hud").isVisible());
console.log("death + retry passed");
await seed({ level: 1, stage: 1, pos: [50, 1.72, 35] });
await p.keyboard.press("KeyE");
await p.getByText("Answer the pipes", { exact: true }).waitFor();
for (let i = 0; i < 5; i++)
  await p.getByText("Long ━", { exact: true }).click();
assert.match(await p.locator(".decoder").innerText(), /NO REPLY/);
for (const label of ["Short •", "Short •", "Short •", "Long ━", "Long ━"])
  await p.getByText(label, { exact: true }).click();
assert(await p.locator("#hud").isVisible());
assert.match(await p.locator("#obj").innerText(), /Cycle the mast airlock/);
console.log("acoustic puzzle passed");
await seed({
  level: 2,
  stage: 2,
  guardReady: true,
  defense: 0,
  pos: [60, 1.72, 40],
});
await p.keyboard.press("KeyE");
await p.getByText("Open distress call", { exact: true }).click();
await p.getByText("Continue ↗").click();
assert(await p.getByText("Shift complete", { exact: true }).isVisible());
assert.equal(
  await p.evaluate(
    () => JSON.parse(localStorage.getItem("blackrain.archive.1")).endings[0],
  ),
  "open",
);
await p.getByText("Replay transmission").click();
await p.getByText("Send tight beam").click();
await p.getByText("Continue ↗").click();
assert.match(await p.locator("#overlay").innerText(), /2 of 2/);
await p.getByText("Command deck", { exact: true }).click();
await p.locator(".chapter").nth(1).click();
await p.getByText("Replay sector ↗").click();
await p.getByText("Next shot →").click();
await p.getByText("Continue ↗").click();
await p.getByText("Enter sector ↗").click();
assert.match(await p.locator("#obj").innerText(), /Cold Storage/i);
assert.deepEqual(errors, []);
console.log("open ending and browser errors passed");
await b.close();
