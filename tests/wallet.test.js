import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  generate,
  openWallet,
  derive,
  evm,
  example,
  examples,
  wordIndex,
  checksum,
  bits,
  hex,
} from "../src/wallet.js";
import { HDKey } from "@scure/bip32";
import EdRoot from "micro-key-producer/slip10.js";
import { WIF } from "@scure/btc-signer";
import { base58, bech32 } from "@scure/base";
const wallet = openWallet(example);
const samples = JSON.parse(
  readFileSync(new URL("./reference.json", import.meta.url)),
);
// Python bip_utils, except Litecoin and Electrum (Python embit, plus Electrum test_wallet_vertical.py).
for (const ref of samples)
  test([ref.network, ref.electrum ?? ref.purpose, ref.index].join(" "), () => {
    const type = ref.electrum ?? ref.purpose;
    const { seed } = ref.electrum ? openWallet(examples[type], "", type) : wallet;
    const key = derive(seed, ref.network, ref.index, type);
    const { privateKey, ...publicFields } = key;
    assert.deepEqual(derive(seed, ref.network, ref.index, type, false), publicFields);
    assert.equal(key.address, ref.address);
    if (ref.wif) {
      assert.equal(key.path, ref.path);
      assert.equal(key.privateKey, ref.wif);
    }
    let privateHex = privateKey.replace(/^0x/, "");
    if (ref.network === "Bitcoin")
      privateHex = hex(WIF().decode(key.privateKey));
    if (ref.network === "Litecoin")
      privateHex = hex(WIF({ wif: 176 }).decode(key.privateKey));
    if (ref.network === "Solana") {
      const bytes = base58.decode(key.privateKey);
      assert.equal(bytes.length, 64);
      assert.equal(base58.encode(bytes.slice(32)), ref.address);
      privateHex = hex(bytes.slice(0, 32));
    }
    if (ref.network === "Sui") {
      const { prefix, bytes } = bech32.decodeToBytes(key.privateKey);
      assert.equal(prefix, "suiprivkey");
      assert.equal(bytes[0], 0);
      privateHex = hex(bytes.slice(1));
    }
    assert.equal(privateHex, ref.privateHex);
    if (ref.network === "Ethereum")
      for (const network of evm)
        assert.deepEqual(derive(wallet.seed, network, ref.index), key);
  });
test("BIP-39 and derivation vectors", () => {
  const mnemonic = "abandon ".repeat(11) + "about";
  assert.equal(
    hex(openWallet(mnemonic, "TREZOR").seed),
    "c55257c360c07c72029aebc1b53c05ed0362ada38ead3e3e9efa3708e53495531f09a6987599d18264c1e1c92f2cf141630c7a3c4ab7c81b2f001698e7463b04",
  );
  const seed = Uint8Array.from({ length: 16 }, (_, i) => i);
  assert.equal(
    HDKey.fromMasterSeed(seed).derive("m/0'").publicExtendedKey,
    "xpub68Gmy5EdvgibQVfPdqkBBCHxA5htiqg55crXYuXoQRKfDBFA1WEjWgP6LHhwBZeNK1VTsfTFUHCdrfp1bgwQ9xv5ski8PX9rL2dZXvgGDnw",
  );
  assert.equal(
    hex(EdRoot.fromMasterSeed(seed).derive("m/0'").privateKey),
    "68e0fe46dfb67e368c75379acec591dad19df3cde26e63b93a8e704f1dade7a3",
  );
  assert.equal(
    derive(openWallet(mnemonic).seed, "Bitcoin", 0, 84).address,
    "bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu",
  );
});
test("entropy, checksum and restore", () => {
  assert.equal(parseInt(bits(wallet.entropy).slice(0, 11), 2), 699);
  assert.equal(checksum(wallet.entropy).length, 5);
  for (const n of [12, 15, 18, 21, 24])
    assert.equal(openWallet(generate(n)).entropy.length, (n * 4) / 3);
  assert.throws(() => openWallet("abandon ".repeat(12)), /checksum/);
  assert.throws(() => openWallet("absent ".repeat(11) + "typooooo"), /word/);
  assert.throws(() => openWallet("abandon"), /length/);
  assert.deepEqual(
    openWallet(example, "é").seed,
    openWallet(example, "e\u0301").seed,
  );
  assert.notDeepEqual(
    openWallet(example, " x ").seed,
    openWallet(example, "x").seed,
  );
});
test("Electrum versions, passphrase normalization and invalid input", () => {
  const pass = "   ПАРОЛЬ  Ёж Йога  Café   東京  都  ❤️  ";
  const words = examples.segwit.toUpperCase().replaceAll(" ", " \n");
  const result = openWallet(words, pass, "segwit");
  assert.equal(result.phrase, examples.segwit);
  assert.equal(hex(result.seed),
    "faac9ebb14b70e597a161301561ea55527aaf048b15e812a6aaf80774ba125b6d84334bcda1710d0939da320088cd19900eee06ace93302f379e3ae37e22c1b1");
  assert.throws(() => openWallet(words, "", "standard"), /version/);
  assert.throws(() => openWallet(words, "  ", "segwit"), /emptyPass/);
  assert.throws(() => openWallet(words, "\ud800", "segwit"), /unicode/);
  assert.throws(() => openWallet(example, "", "segwit"), /length/);
  assert.throws(() => openWallet(examples.standard, "", "other"), /format/);
  assert.throws(() => openWallet("unknownword ".repeat(12), "", "standard"), /word/);
  assert.throws(() => derive(result.seed, "Ethereum", 0, "segwit"), /network/);
  assert.throws(() => generate(24, "standard"), /length/);
  assert.throws(() => generate(12, "other"), /format/);
});
test("Electrum generation skips legacy and BIP-39 phrases with a matching prefix", (ctx) => {
  const legacy = "shy sick sign silent silly silver simple since sister six size skill";
  const joint = "abandon ".repeat(11) + "mass";
  assert.throws(() => openWallet(legacy, "", "standard"), /version/);
  openWallet(joint);
  openWallet(joint, "", "standard");
  const candidates = [legacy, joint, examples.standard];
  ctx.mock.method(crypto, "getRandomValues", (values) => {
    values.set(candidates.shift().split(" ").map(wordIndex));
    return values;
  });
  assert.equal(generate(12, "standard"), examples.standard);
});
test("generated Electrum phrases restore only under the matching version", () => {
  for (const [format, prefix] of [["standard", "01"], ["segwit", "100"]]) {
    const phrase = generate(12, format);
    const restored = openWallet(phrase, "", format);
    assert.equal(phrase.split(" ").length, 12);
    assert.ok(hex(restored.versionHash).startsWith(prefix));
    assert.equal(restored.prefix, prefix);
    assert.throws(() => openWallet(phrase), /checksum/);
  }
});
test("randomness unavailable", (ctx) => {
  ctx.mock.method(crypto, "getRandomValues", () => {
    throw Error("unavailable");
  });
  assert.throws(() => generate(24), /unavailable/);
  assert.throws(() => generate(12, "segwit"), /unavailable/);
});
