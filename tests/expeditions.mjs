import assert from "node:assert/strict";
import { chromium } from "playwright";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { sectors, terrains } from "../expeditions.js";
import { breaches } from "../campaign.js";

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 940, height: 660 } });
const errors = [];
page.on("pageerror", (err) => errors.push(err.message));
const button = (name) => page.getByRole("button", { name, exact: true });
try {
  await page.goto(pathToFileURL(resolve("Blackrain.html")).href);
  await button("Options").click();
  await page.selectOption("#quality", "balanced");
  await button("Campaign").click();
  await page.locator("#deploy").click();
  const saved = () =>
    page.evaluate(() => localStorage.getItem("blackrain.campaign.1"));
  const original = await saved();
  assert.ok(original);
  await page.reload();
  for (const [i, map] of sectors.entries()) {
    for (const [x, z] of [
      ...map.enemies,
      ...(map.groups ?? breaches[i]).flat(),
    ]) {
      assert.ok(
        map.map[z]?.[x] && map.map[z][x] !== "#",
        map.name + " spawn " + x + "," + z,
      );
    }
    for (const terrain of Object.values(terrains)) {
      await button("Free play").click();
      await page.locator(".maplist button").nth(i).click();
      await page
        .locator(".biomes button")
        .filter({ hasText: terrain.name })
        .click();
      await button("Deploy ↗").click();
      await button("Enter sector ↗").click({ timeout: 10000 });
      await page.waitForFunction(
        (name) => document.getElementById("climate").textContent.includes(name),
        terrain.weather.toUpperCase(),
        { timeout: 5000 },
      );
      assert.match(
        await page.locator("#obj").textContent(),
        new RegExp(map.name, "i"),
      );
      await page.keyboard.press("KeyP");
      await button("Command deck").click();
      assert.equal(await saved(), original);
      console.log(map.name, terrain.name);
    }
  }
  assert.equal(
    await page.evaluate(
      () =>
        Object.keys(JSON.parse(localStorage.getItem("blackrain.sorties.1")))
          .length,
    ),
    sectors.length * Object.keys(terrains).length,
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
