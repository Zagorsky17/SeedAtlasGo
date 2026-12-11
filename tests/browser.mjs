import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, webkit, firefox } from "playwright";
const [file, engine = "chromium"] = process.argv.slice(2);
const browser = await { chromium, webkit, firefox }[engine].launch(
  engine === "chromium" ? { channel: "chrome" } : {},
);
try {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1280, height: 840 },
  });
  const remote = [],
    errors = [];
  page.on("request", (req) => {
    if (/^https?:/.test(req.url())) remote.push(req.url());
  });
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("dialog", (dlg) => dlg.accept());
  await page.goto(pathToFileURL(resolve(file)).href);
  await page.locator(".word").first().waitFor();
  assert.equal(await page.locator(".word").count(), 15);
  assert.match(await page.locator(".analysis").innerText(), /699/);
  await page.locator(".word").last().click();
  assert.equal((await page.locator(".check").innerText()).length, 5);
  for (const purpose of ["44", "49", "84", "86"])
    await page.selectOption("#purpose", purpose);
  for (const network of [
    "Solana",
    "Sui",
    "TRON",
    "Base",
    "Ethereum",
    "Bitcoin",
  ])
    await page.selectOption("#network", network);
  await page.click("#more");
  assert.equal(await page.locator(".row").count(), 6);
  await page.locator(".row summary").first().click();
  await page.locator(".secret summary").first().click();
  assert.ok(await page.locator(".secret code").first().innerText());
  await page.click("#lang");
  assert.equal(await page.locator("html").getAttribute("lang"), "en");
  await page.click("#create");
  await page.fill("#pass", "public integration test");
  await page.click("dialog .primary");
  await page.locator("#reveal").waitFor();
  assert.equal(await page.locator(".word").count(), 0);
  const address = await page.locator(".row summary code").first().innerText();
  await page.click("#reveal");
  const phrase = await page
    .locator(".word")
    .evaluateAll((words) =>
      words.map((w) => w.lastChild.textContent).join(" "),
    );
  assert.equal(phrase.split(" ").length, 24);
  await page.click("#clear");
  assert.equal(await page.locator(".row").count(), 0);
  await page.click("#restore");
  await page.fill("#input", phrase);
  await page.fill("#pass", "public integration test");
  await page.click("dialog .primary");
  await page.locator("#reveal").waitFor();
  assert.equal(
    await page.locator(".row summary code").first().innerText(),
    address,
  );
  await page.setViewportSize({ width: 360, height: 720 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.click("#clear");
  await page.click("#restore");
  await page.fill("#input", "abandon ".repeat(12));
  await page.click("dialog .primary");
  assert.match(await page.locator("#error").innerText(), /checksum/);
  await page.click("#cancel");
  await page.evaluate(() => {
    crypto.getRandomValues = () => {
      throw Error("disabled for test");
    };
  });
  await page.click("#create");
  await page.click("dialog .primary");
  assert.match(await page.locator("#error").innerText(), /unavailable/);
  assert.equal(await page.locator(".row").count(), 0);
  await page.reload();
  assert.equal(await page.locator(".word").count(), 15);
  assert.deepEqual(errors, []);
  assert.deepEqual(remote, []);
  console.log(engine + " passed offline ZIP scenarios");
} finally {
  await browser.close();
}
