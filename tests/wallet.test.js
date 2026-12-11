import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  generate,
  openWallet,
  derive,
  evm,
  example,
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
// Independently generated with Python bip_utils on the public course mnemonic.
for (const ref of samples)
  test([ref.network, ref.purpose, ref.index].join(" "), () => {
    const key = derive(wallet.seed, ref.network, ref.index, ref.purpose);
    const { privateKey, ...publicFields } = key;
    assert.deepEqual(derive(wallet.seed, ref.network, ref.index, ref.purpose, false), publicFields);
    assert.equal(key.address, ref.address);
    let privateHex = privateKey.replace(/^0x/, "");
    if (ref.network === "Bitcoin")
      privateHex = hex(WIF().decode(key.privateKey));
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
test("randomness unavailable", (ctx) => {
  ctx.mock.method(crypto, "getRandomValues", () => {
    throw Error("unavailable");
  });
  assert.throws(() => generate(24), /unavailable/);
});
