# Seed Atlas

[Русский](README.md) · [Download the app](https://raw.githubusercontent.com/Zagorsky17/SeedAtlasGo/main/Seed-Atlas.zip)

Seed Atlas shows how one seed phrase produces keys and addresses across cryptocurrency networks. Inspect the bits behind each word in the course example, switch networks and compare addresses derived from successive keys. Wallet generation and recovery run locally in JavaScript.

## Open the app

1. Download `Seed-Atlas.zip`. To verify the ZIP on macOS, run `shasum -a 256 Seed-Atlas.zip` in the download folder. Compare the result with the checksum your instructor provided through a trusted channel.
2. Extract the entire `Seed-Atlas.zip` archive. Keep `index.html`, the script, the stylesheet and the `assets` folder together.
3. Double-click `index.html`. The app opens with a public 15-word example and works offline. Select **RU → EN** for English. All three examples use English words.

## Explore the course example

Select **first**. Its 11 bits, `01010111011`, represent 699. With indices starting at zero, that points to row 700 of the English word list. Select the last word to see five highlighted checksum bits. They are calculated from the 160 random bits encoded by this phrase. Expand **Seed** to see a hexadecimal representation of the 64 bytes used to derive the key branches.

In **Address tree**, expand rows 0 and 1. For Bitcoin Native SegWit, their paths end in `/0/0` and `/0/1`. Select **Show 3 more addresses** to continue the branch. Switch the address type to Legacy and compare the path of the first address.

## From one master key to thousands of addresses

Select Bitcoin and Native SegWit. Below the address tree, choose **Address row → #1**. The path is `m/84'/0'/0'/0/1`. The final 1 selects the second receiving address. Switch to Solana and select **#1** again. In `m/44'/501'/1'/0'` the account index changed.

For BIP-39, expand **What the second number in a derivation path means** and **Four Bitcoin addresses from one phrase**. The first table shows which branch the wallet uses for each coin. The second compares the first address of each Bitcoin branch. Both tables use the current wallet’s seed. Electrum shows the path for the selected Bitcoin wallet version.

## Compare seed phrase formats

In the course example, select **Electrum Standard** and then **Electrum SegWit** beside **Seed phrase**. Each option opens a different public phrase. Do not send funds to the example addresses. Anyone with the app can obtain their keys.

[BIP-39](https://bips.dev/39/) and [Electrum](https://electrum.readthedocs.io/en/latest/seedphrase.html) define how to check the words and derive a seed. Neither encrypts the words. In BIP-39, the last word contains checksum bits. In Electrum, expand **Version check**. The app computes HMAC-SHA512 over the entire phrase with the key `Seed version`. The highlighted leading digits identify the version.

| Format in Seed Atlas | Words | First Bitcoin address |
| --- | --- | --- |
| BIP-39 | 12, 15, 18, 21 or 24 | Depends on the path. Defaults to Native SegWit at `m/84'/0'/0'/0/0`. |
| Electrum Standard | 12, version `01` | Legacy, starts with `1`, path `m/0/0`. |
| Electrum SegWit | 12, version `100` | Native SegWit, starts with `bc1q`, path `m/0'/0/0`. |

Expand **Seed** in each example. Both formats use 2048 iterations of PBKDF2-HMAC-SHA512. An extra input called the salt starts with `mnemonic` for BIP-39 and `electrum` for Electrum. Even if the same words pass both checks, they produce different keys.

Seed Atlas supports single-signature Bitcoin wallets for Electrum. Electrum 1.x, two-factor and multisignature wallets are unsupported. Compare the first addresses with the [public Electrum examples](https://github.com/spesmilo/electrum/blob/4.8.4/tests/test_wallet_vertical.py#L116-L150).

## BIP-39 networks and derivation paths

The path selects a particular key from the seed. In the table, `i` is the row index, starting at zero. Record the full path shown in the app to reproduce a particular address.

| Network | Path | What to look for |
| --- | --- | --- |
| Bitcoin | `m/purpose'/0'/0'/0/i` | Legacy (44), Nested SegWit (49), Native SegWit (84) and Taproot (86). The private key uses WIF. For Taproot this is the internal key before the BIP-86 tweak. |
| Litecoin | `m/44'/2'/0'/0/i` | Legacy (P2PKH) addresses start with L. The private key uses Litecoin WIF. |
| Ethereum, BNB Smart Chain, Polygon, Base, Arbitrum One, Avalanche C-Chain | `m/44'/60'/0'/0/i` | The same index produces the same address across these networks. Each network tracks its own account state. |
| TRON | `m/44'/195'/0'/0/i` | The Base58Check address starts with T. |
| Solana | `m/44'/501'/i'/0'` | The address is the Ed25519 public key encoded in Base58. |
| Sui | `m/44'/784'/i'/0'/0'` | The address begins with 0x. The importable private key begins with suiprivkey. |

[BIP-44](https://bips.dev/44/) defines the path levels and [SLIP-44](https://github.com/satoshilabs/slips/blob/master/slip-0044.md#registered-coin-types) lists the coin types. Compare the default [MetaMask path](https://support.metamask.io/configure/wallet/importing-a-seed-phrase-from-another-wallet-software-derivation-path/) with the Ethereum branch in the atlas.

## Create and restore a wallet

1. Use a trusted device and turn off screen sharing. Select **Create wallet** and choose the **Seed phrase format**. For BIP-39, select the word count. Enter the optional passphrase twice if you use one. Select **Generate**. The app uses the browser’s cryptographic random number generator.
2. Select **Reveal phrase and derivation** and record the format and the words in order. Save the exact passphrase. BIP-39 preserves case and spaces. Electrum lowercases the passphrase and removes accents and extra spaces. For example, `Café` and `cafe` open the same Electrum wallet.
3. Record the first address, network, address type and path. Select **Clear session**, then **Restore wallet**. Select the original seed phrase format, enter the words and passphrase, select the same path and compare addresses. Before funding an address, verify recovery in a compatible wallet.
4. Clear the session when finished. This resets the page state. JavaScript cannot guarantee erasure of every copy from browser memory.

## Build from source

Install Node.js 22.12 or later, npm and the `zip` utility. Run the following in the project root.

```sh
npm ci
npm test
npm run build
```

These commands install the locked dependencies, run the wallet tests and produce `Seed-Atlas.zip` and `Seed-Atlas.zip.sha256`. On macOS, the build also sets the Finder icon on `index.html` and preserves it in the ZIP for extraction with the Mac’s built-in archive utility. Every platform build includes the browser tab icon. Library versions and licenses are listed in `LICENSES.txt`.

[Ian Coleman’s offline generator](https://github.com/iancoleman/bip39) · [BIP-39](https://bips.dev/39/) · [BIP-86](https://bips.dev/86/) · [TRON](https://tronweb.network/docu/docs/API%20List/utils/fromMnemonic) · [Phantom](https://help.phantom.com/articles/12988493966227) · [Sui](https://docs.sui.io/develop/transactions/transaction-auth/auth-overview)
