import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, webkit, firefox } from "playwright";
const [file, engine = "chromium"] = process.argv.slice(2);
const samples = JSON.parse(readFileSync(new URL("./reference.json", import.meta.url)));
const electrum = samples.filter((ref) => ref.electrum && ref.index === 0);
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
  const entropy = page.locator(".stage").first();
  const guidePath = page.locator(".guide-result code").first();
  const guideLabel = page.locator(".guide-result strong");
  const guideAddress = page.locator(".guide-result code").last();
  const firstAddress = (network, purpose = 44) => samples.find((ref) =>
    ref.network === network && ref.purpose === purpose && ref.index === 0);
  const coins = page.locator("#coin-guide tbody tr");
  const formats = page.locator("#bitcoin-guide tbody tr");
  assert.equal(await guidePath.innerText(), "m/84'/0'/0'/0/0");
  assert.equal(await guideLabel.innerText(), "BIP-84 · Native SegWit · Структура пути по BIP-44");
  assert.deepEqual(await page.locator("#guide-output tbody th").allTextContents(),
    ["m", "84'", "0'", "0'", "0", "0"]);
  assert.equal(await page.innerText("#coin-guide summary"), "Что означает второе число в пути получения ключа");
  await page.click("#coin-guide summary");
  await coins.first().waitFor();
  assert.deepEqual(await page.locator("#coin-guide tbody td:first-of-type").allTextContents(),
    ["0", "2", "60", "195", "501", "784"]);
  const names = ["Bitcoin", "Litecoin", "Ethereum", "TRON", "Solana", "Sui"];
  assert.deepEqual(await page.locator("#coin-guide td:last-child code").allTextContents(),
    names.map((name) => firstAddress(name, name === "Bitcoin" ? 84 : 44).address));
  await page.click("#bitcoin-guide summary");
  await formats.first().waitFor();
  assert.deepEqual(await page.locator("#bitcoin-guide td:last-child code").allTextContents(),
    [44, 49, 84, 86].map((v) => firstAddress("Bitcoin", v).address));
  assert.equal(await page.locator(".secret code").count(), 0);
  await entropy.locator("summary").click();
  const [binary, hexadecimal] = await entropy.locator("code").allTextContents();
  assert.match(binary, /^[01]{160}$/);
  assert.match(hexadecimal, /^[0-9a-f]{40}$/);
  assert.equal(
    Array.from(hexadecimal, (digit) => parseInt(digit, 16).toString(2).padStart(4, "0")).join(""),
    binary,
  );
  assert.deepEqual(await entropy.locator("small").allTextContents(), [
    "Энтропия · двоичная запись · 160 bit",
    "Энтропия · шестнадцатеричная запись · 160 bit",
    "Первые биты SHA-256",
  ]);
  assert.match(await page.locator(".analysis").innerText(), /699/);
  await page.locator(".word").last().click();
  assert.equal((await page.locator(".check").innerText()).length, 5);
  await page.selectOption("#network", "Solana");
  for (const ref of electrum) {
    await page.selectOption("#example-format", ref.electrum);
    assert.equal(await page.locator("#coin-guide, #bitcoin-guide").count(), 0);
    assert.equal(await guidePath.innerText(), ref.path);
    assert.match(await guideLabel.innerText(), /^Electrum (Standard|SegWit)$/);
    assert.equal(await guideAddress.innerText(), ref.address);
    assert.equal(await page.locator(".word").count(), 12);
    assert.equal(await page.locator("#network, #purpose").count(), 0);
    await page.locator(".word").last().click();
    assert.equal(await page.locator(".analysis .check").count(), 0);
    await entropy.locator("summary").click();
    assert.match(await entropy.innerText(), /Проверка версии/);
    assert.equal(await entropy.locator(".check").innerText(), ref.electrum === "standard" ? "01" : "100");
    const row = page.locator(".row").first();
    assert.equal(await row.locator("summary code").innerText(), ref.address);
    await row.locator("summary").first().click();
    assert.equal(await row.locator(".kv code").first().innerText(), ref.path);
    await row.locator(".secret summary").click();
    assert.equal(await row.locator(".secret code").innerText(), ref.wif);
    await page.click("#more");
    assert.equal(await page.locator(".row").count(), 6);
  }
  await page.selectOption("#example-format", "bip39");
  assert.equal(await page.locator(".secret code").count(), 0);
  for (const purpose of ["44", "49", "84", "86"]) {
    await page.selectOption("#purpose", purpose);
    assert.equal(await guidePath.innerText(), `m/${purpose}'/0'/0'/0/0`);
    const label = await guideLabel.innerText();
    assert.ok(label.startsWith(`BIP-${purpose} · `));
    assert.equal(label.includes("Структура пути по BIP-44"), purpose !== "44");
  }
  await page.selectOption("#network", "Litecoin");
  assert.equal(await page.locator("#purpose").count(), 0);
  assert.equal(await guidePath.innerText(), "m/44'/2'/0'/0/0");
  assert.equal(await guideLabel.innerText(), "BIP-44 · Legacy");
  const ltc = firstAddress("Litecoin");
  assert.equal(await guideAddress.innerText(), ltc.address);
  await page.locator(".row summary").first().click();
  await page.locator(".secret summary").first().click();
  assert.equal(await page.locator(".secret code").innerText(), ltc.wif);
  for (const network of [
    "Solana",
    "Sui",
    "TRON",
    "Base",
    "Ethereum",
    "Bitcoin",
  ]) {
    await page.selectOption("#network", network);
    await page.selectOption("#guide-index", "1");
    const parts = await page.locator("#guide-output tbody th").allTextContents();
    assert.equal(parts.join("/"), await guidePath.innerText());
    assert.equal(await guideAddress.innerText(), await page.locator(".row summary code").nth(1).innerText());
    if (network === "Solana" || network === "Sui") {
      assert.equal(parts[3], "1'");
      assert.equal(await guideLabel.innerText(), "SLIP-10 · Ed25519");
    } else assert.equal(parts.at(-1), "1");
  }
  await page.click("#more");
  assert.equal(await page.locator(".row").count(), 6);
  await page.selectOption("#guide-index", "5");
  await page.click("#coin-guide summary");
  await page.locator(".row summary").first().click();
  await page.locator(".secret summary").first().click();
  assert.ok(await page.locator(".secret code").first().innerText());
  await page.click("#lang");
  assert.equal(await page.locator("html").getAttribute("lang"), "en");
  assert.equal(await guidePath.innerText(), "m/86'/0'/0'/0/5");
  assert.equal(await guideLabel.innerText(), "BIP-86 · Taproot · BIP-44 path structure");
  await coins.first().waitFor();
  assert.equal(await page.innerText("#coin-guide summary"), "What the second number in a derivation path means");
  assert.match(await page.innerText("#coin-guide"), /chain ID/);
  assert.deepEqual(await entropy.locator("small").allTextContents(), [
    "Entropy · binary · 160 bit",
    "Entropy · hexadecimal · 160 bit",
    "First bits of SHA-256",
  ]);
  await page.click("#create");
  assert.equal(await page.inputValue("#format"), "bip39");
  await page.selectOption("#format", "segwit");
  assert.ok(await page.locator("#length").isHidden());
  await page.selectOption("#format", "bip39");
  assert.equal(await page.inputValue("#length"), "24");
  await page.fill("#pass", "public integration test");
  await page.click("dialog .primary");
  assert.match(await page.locator("#error").innerText(), /do not match/);
  await page.fill("#pass-confirm", "public integration test");
  await page.click("dialog .primary");
  await page.locator("#reveal").waitFor();
  assert.equal(await page.locator(".word").count(), 0);
  const address = await page.locator(".row summary code").first().innerText();
  assert.equal(await guideAddress.innerText(), address);
  assert.equal(await page.locator(".guide table").count(), 1);
  await page.click("#reveal");
  const phrase = await page
    .locator(".word")
    .evaluateAll((words) =>
      words.map((w) => w.lastChild.textContent).join(" "),
    );
  assert.equal(phrase.split(" ").length, 24);
  const firstRow = page.locator(".row").first();
  const privateValue = firstRow.locator(".secret code");
  await firstRow.locator("summary").first().click();
  await firstRow.locator(".secret summary").click();
  await privateValue.waitFor();
  await firstRow.locator("summary").first().click();
  await privateValue.waitFor({state:"detached"});
  await firstRow.locator("summary").first().click();
  assert.equal(await privateValue.count(),0);
  await firstRow.locator(".secret summary").click();
  await privateValue.waitFor();
  assert.equal(await page.locator("#binary-seed code").count(),0);
  await page.locator("#binary-seed summary").click();
  await page.locator("#binary-seed code").waitFor();
  await page.locator("#binary-seed summary").click();
  await page.locator("#binary-seed code").waitFor({state:"detached"});
  await page.locator("#binary-seed summary").click();
  await page.locator("#binary-seed code").waitFor();
  await page.click("#reveal");
  assert.equal(await page.locator(".word, .stage code, .secret code").count(),0);
  await page.click("#reveal");
  await firstRow.locator(".secret summary").click();
  await privateValue.waitFor();
  await page.evaluate(() => {
    Object.defineProperty(document,"hidden",{configurable:true,value:true});
    document.dispatchEvent(new Event("visibilitychange"));
    delete document.hidden;
  });
  assert.equal(await page.locator(".word, .stage code, .secret code").count(),0);
  await page.click("#clear");
  assert.equal(await page.locator(".row").count(), 0);
  assert.equal(await page.locator(".guide").count(), 0);
  await page.click("#restore");
  assert.equal(await page.locator("#input").getAttribute("type"),"password");
  await page.locator("#input").evaluate((input, words) => {
    const event = new Event("paste", {cancelable:true});
    Object.defineProperty(event,"clipboardData",{value:{getData:()=>words.replaceAll(" ","\n")}});
    input.dispatchEvent(event);
  }, phrase);
  await page.fill("#pass", "public integration test");
  await page.click("dialog .primary");
  await page.locator("#reveal").waitFor();
  assert.equal(
    await page.locator(".row summary code").first().innerText(),
    address,
  );
  await page.setViewportSize({ width: 360, height: 720 });
  await page.click("#coin-guide summary");
  await coins.first().waitFor();
  await page.click("#bitcoin-guide summary");
  await formats.first().waitFor();
  assert.equal(await formats.last().locator("td:last-child code").innerText(), address);
  assert.equal(await page.locator(".word, .secret code, .stage code").count(), 0);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.click("#reveal");
  await entropy.locator("summary").click();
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
  for (const { electrum: format } of electrum) {
    await page.click("#create");
    await page.selectOption("#format", format);
    assert.match(await page.innerText("#format-hint"), /12 words.*Bitcoin only/);
    await page.fill("#pass", "Café   Test");
    await page.fill("#pass-confirm", "Café   Test");
    await page.click("dialog .primary");
    await page.locator("#reveal").waitFor();
    assert.equal(await page.locator(".word, #example-format, #purpose, #network").count(), 0);
    const addresses = await page.locator(".row summary code").allTextContents();
    assert.match(addresses[0], format === "standard" ? /^1/ : /^bc1q/);
    await page.click("#reveal");
    const words = await page.locator(".word").evaluateAll((buttons) =>
      buttons.map((el) => el.lastChild.textContent));
    assert.equal(words.length, 12);
    await entropy.locator("summary").click();
    assert.match(await entropy.innerText(), /Version check/);
    await page.locator("#binary-seed summary").click();
    await page.locator("#binary-seed code").waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.click("#reveal");
    assert.equal(await page.locator(".word, .stage, .secret code").count(), 0);
    await page.click("#clear");
    await page.click("#restore");
    await page.selectOption("#format", format === "standard" ? "segwit" : "standard");
    await page.fill("#input", words.join(" "));
    await page.fill("#pass", "cafe test");
    await page.click("dialog .primary");
    assert.match(await page.innerText("#error"), /Electrum version/);
    assert.equal(await page.locator(".row").count(), 0);
    await page.selectOption("#format", format);
    await page.click("dialog .primary");
    await page.locator("#reveal").waitFor();
    assert.deepEqual(await page.locator(".row summary code").allTextContents(), addresses);
    assert.equal(await page.locator(".word, #input, #pass").count(), 0);
    await page.click("#example");
    assert.equal(await page.inputValue("#example-format"), format);
    assert.ok(await page.locator(".notice").isVisible());
    await page.click("#clear");
  }
  await page.evaluate(() => {
    crypto.getRandomValues = () => {
      throw Error("disabled for test");
    };
  });
  await page.click("#create");
  await page.click("dialog .primary");
  assert.match(await page.locator("#error").innerText(), /unavailable/);
  await page.selectOption("#format", "segwit");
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
