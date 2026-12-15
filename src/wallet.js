import {
  entropyToMnemonic,
  mnemonicToEntropy,
  mnemonicToSeedSync,
  validateMnemonic,
} from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english.js";
import { HDKey } from "@scure/bip32";
import EdRoot from "micro-key-producer/slip10.js";
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { sha256, sha512 } from "@noble/hashes/sha2.js";
import { hmac } from "@noble/hashes/hmac.js";
import { pbkdf2 } from "@noble/hashes/pbkdf2.js";
import { keccak_256 } from "@noble/hashes/sha3.js";
import { blake2b } from "@noble/hashes/blake2.js";
import { bytesToHex as hex, concatBytes, utf8ToBytes } from "@noble/hashes/utils.js";
import { base58, createBase58check, bech32 } from "@scure/base";
import { p2sh, p2pkh, p2wpkh, p2tr, WIF } from "@scure/btc-signer";
import { cjk, combining, legacyWords } from "./electrum-data.js";

export const example =
  "first want ability snack duck economy swift window virus coin capable wealth father family magic";
// Public single-signature vectors from Electrum's tests/test_wallet_vertical.py.
export const examples = {
  bip39: example,
  standard: "cycle rocket west magnet parrot shuffle foot correct salt library feed song",
  segwit: "bitter grass shiver impose acquire brush forget axis eager alone wine silver",
};
const electrum = {
  standard: { prefix: "01", branch: "m/0", addressType: 44 },
  segwit: { prefix: "100", branch: "m/0'/0", addressType: 84 },
};
const litecoin = { bech32: "ltc", pubKeyHash: 48, scriptHash: 50, wif: 176 };
export const evm = [
  "Ethereum",
  "BNB Smart Chain",
  "Polygon",
  "Base",
  "Arbitrum One",
  "Avalanche C-Chain",
];
export const normalize = (value) =>
  value.normalize("NFKD").trim().split(/\s+/u).join(" ");
function normalizeElectrum(value) {
  if (/[\ud800-\udfff]/u.test(value)) throw Error("unicode");
  const text = value.normalize("NFKD").toLowerCase().replace(combining, "")
    .replace(/[\p{White_Space}\u001c-\u001f]+/gu, " ").replace(/^ | $/g, "");
  const chars = Array.from(text);
  return chars.filter((c, i) =>
    c !== " " || !cjk.test(chars[i - 1]) || !cjk.test(chars[i + 1]),
  ).join("");
}
const versionKey = utf8ToBytes("Seed version");
function electrumVersion(phrase, words, format) {
  const hash = hmac(sha512, versionKey, utf8ToBytes(phrase));
  if (hex(hash.subarray(0, 2)).startsWith(electrum[format].prefix) &&
      !words.every((word) => legacyWords.has(word))) return hash;
  hash.fill(0);
}
export const wordIndex = (word) => wordlist.indexOf(word);

export function generate(length, format = "bip39") {
  if (format !== "bip39") {
    if (!Object.hasOwn(electrum, format)) throw Error("format");
    if (length !== 12) throw Error("length");
    const random = new Uint16Array(length);
    try {
      // Sample independent 11-bit indices. Bound retries even if the RNG is faulty.
      for (let i = 0; i < 131072; i++) {
        crypto.getRandomValues(random);
        const words = Array.from(random, (n) => wordlist[n & 2047]);
        if (words.at(-1) === wordlist[0]) continue;
        const phrase = words.join(" ");
        const version = electrumVersion(phrase, words, format);
        if (!version) continue;
        version.fill(0);
        if (!validateMnemonic(phrase, wordlist)) return phrase;
      }
      throw Error("generation");
    } finally {
      random.fill(0);
    }
  }
  if (![12, 15, 18, 21, 24].includes(length)) throw Error("length");
  const bytes = crypto.getRandomValues(new Uint8Array((length * 4) / 3));
  try {
    return entropyToMnemonic(bytes, wordlist);
  } finally {
    bytes.fill(0);
  }
}
export function openWallet(input, passphrase = "", format = "bip39") {
  const bip39 = format === "bip39";
  if (!bip39 && !Object.hasOwn(electrum, format)) throw Error("format");
  const phrase = bip39 ? normalize(input) : normalizeElectrum(input);
  const words = phrase.split(" ");
  if (bip39 ? ![12, 15, 18, 21, 24].includes(words.length) : words.length !== 12)
    throw Error("length");
  if (words.some((word) => !wordlist.includes(word))) throw Error("word");
  if (!bip39) {
    const pass = normalizeElectrum(passphrase);
    if (passphrase && !pass) throw Error("emptyPass");
    const versionHash = electrumVersion(phrase, words, format);
    if (!versionHash) throw Error("version");
    const seed = pbkdf2(sha512, phrase, "electrum" + pass, { c: 2048, dkLen: 64 });
    return { phrase, format, seed, versionHash, prefix: electrum[format].prefix };
  }
  let entropy;
  try {
    entropy = mnemonicToEntropy(phrase, wordlist);
  } catch {
    throw Error("checksum");
  }
  return { phrase, format, entropy, seed: mnemonicToSeedSync(phrase, passphrase) };
}
export function bits(bytes) {
  return Array.from(bytes, (b) => b.toString(2).padStart(8, "0")).join("");
}
export const checksum = (entropy) =>
  bits(sha256(entropy)).slice(0, entropy.length / 4);
export { hex };

function ethereumAddress(bytes) {
  const lower = hex(bytes);
  const check = hex(keccak_256(new TextEncoder().encode(lower)));
  return (
    "0x" +
    Array.from(lower, (c, i) =>
      parseInt(check[i], 16) >= 8 ? c.toUpperCase() : c,
    ).join("")
  );
}
export function derive(seed, network, index, type = 84, includePrivateKey = true) {
  if (!Number.isInteger(index) || index < 0 || index >= 2 ** 31)
    throw Error("index");
  const mode = Object.hasOwn(electrum, type) ? electrum[type] : null;
  if (mode && network !== "Bitcoin") throw Error("network");
  if (network === "Solana" || network === "Sui") {
    const sol = network === "Solana";
    const path = sol ? `m/44'/501'/${index}'/0'` : `m/44'/784'/${index}'/0'/0'`;
    const key = EdRoot.fromMasterSeed(seed).derive(path);
    const pub = key.publicKeyRaw;
    const tagged = (bytes) => concatBytes(Uint8Array.of(0), bytes);
    return {
      path,
      publicKey: sol ? base58.encode(pub) : hex(pub),
      address: sol
        ? base58.encode(pub)
        : "0x" + hex(blake2b(tagged(pub), { dkLen: 32 })),
      ...(includePrivateKey && {
        privateKey: sol
          ? base58.encode(concatBytes(key.privateKey, pub))
          : bech32.encodeFromBytes("suiprivkey", tagged(key.privateKey)),
      }),
    };
  }
  const btc = network === "Bitcoin",
    ltc = network === "Litecoin",
    tron = network === "TRON";
  if (!btc && !ltc && !tron && !evm.includes(network)) throw Error("network");
  const coin = btc ? 0 : ltc ? 2 : tron ? 195 : 60;
  const purpose = btc ? mode?.addressType ?? type : 44;
  const branch = mode?.branch ?? `m/${purpose}'/${coin}'/0'/0`;
  const path = `${branch}/${index}`;
  const key = HDKey.fromMasterSeed(seed).derive(path);
  const pub = key.publicKey;
  if (btc || ltc) {
    const params = ltc ? litecoin : undefined;
    const formats = {
      44: () => p2pkh(pub, params),
      49: () => p2sh(p2wpkh(pub)),
      84: () => p2wpkh(pub),
      86: () => p2tr(pub.slice(1)),
    };
    const output = formats[purpose]();
    return {
      path,
      address: output.address,
      publicKey: hex(pub),
      ...(includePrivateKey && { privateKey: WIF(params).encode(key.privateKey) }),
      ...(purpose === 86 && {
        internal: hex(output.tapInternalKey),
        output: hex(output.tweakedPubkey),
      }),
    };
  }
  const uncompressed = secp256k1.Point.fromBytes(pub).toBytes(false);
  const addr = keccak_256(uncompressed.slice(1)).slice(-20);
  return {
    path,
    publicKey: hex(uncompressed),
    ...(includePrivateKey && { privateKey: (tron ? "" : "0x") + hex(key.privateKey) }),
    address: tron
      ? createBase58check(sha256).encode(concatBytes(Uint8Array.of(65), addr))
      : ethereumAddress(addr),
  };
}
