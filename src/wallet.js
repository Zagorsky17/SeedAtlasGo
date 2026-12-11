import {
  entropyToMnemonic,
  mnemonicToEntropy,
  mnemonicToSeedSync,
} from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english.js";
import { HDKey } from "@scure/bip32";
import EdRoot from "micro-key-producer/slip10.js";
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { keccak_256 } from "@noble/hashes/sha3.js";
import { blake2b } from "@noble/hashes/blake2.js";
import { bytesToHex as hex, concatBytes } from "@noble/hashes/utils.js";
import { base58, createBase58check, bech32 } from "@scure/base";
import { p2sh, p2pkh, p2wpkh, p2tr, WIF } from "@scure/btc-signer";

export const example =
  "first want ability snack duck economy swift window virus coin capable wealth father family magic";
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
export function generate(length) {
  if (![12, 15, 18, 21, 24].includes(length)) throw Error("length");
  const bytes = crypto.getRandomValues(new Uint8Array((length * 4) / 3));
  try {
    return entropyToMnemonic(bytes, wordlist);
  } finally {
    bytes.fill(0);
  }
}
export function openWallet(input, passphrase = "") {
  const phrase = normalize(input);
  const words = phrase.split(" ");
  if (![12, 15, 18, 21, 24].includes(words.length)) throw Error("length");
  if (words.some((word) => !wordlist.includes(word))) throw Error("word");
  let entropy;
  try {
    entropy = mnemonicToEntropy(phrase, wordlist);
  } catch {
    throw Error("checksum");
  }
  return { phrase, entropy, seed: mnemonicToSeedSync(phrase, passphrase) };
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
export function derive(seed, network, index, purpose = 84, includePrivateKey = true) {
  if (!Number.isInteger(index) || index < 0 || index >= 2 ** 31)
    throw Error("index");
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
    tron = network === "TRON";
  if (!btc && !tron && !evm.includes(network)) throw Error("network");
  const path = `m/${btc ? purpose : 44}'/${btc ? 0 : tron ? 195 : 60}'/0'/0/${index}`;
  const key = HDKey.fromMasterSeed(seed).derive(path);
  const pub = key.publicKey;
  if (btc) {
    const formats = {
      44: () => p2pkh(pub),
      49: () => p2sh(p2wpkh(pub)),
      84: () => p2wpkh(pub),
      86: () => p2tr(pub.slice(1)),
    };
    const output = formats[purpose]();
    return {
      path,
      address: output.address,
      publicKey: hex(pub),
      ...(includePrivateKey && { privateKey: WIF().encode(key.privateKey) }),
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
