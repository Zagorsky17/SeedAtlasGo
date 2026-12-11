# Repository Guidelines

Seed Atlas is a bilingual, offline wallet-generation tool for CryptoCourse. Students extract the release ZIP and open `index.html` directly. Keep that workflow working with networking disabled.

## Project structure and style

- `src/wallet.js` handles mnemonic validation, entropy generation and network-specific key derivation. Use the pinned cryptography libraries for these operations.
- `src/ui.js` handles wallet sessions, address inspection and Russian/English text. Pair each new label or error message with its translation.
- `index.html` and `style.css` provide the page shell and layout. Edit JavaScript in `src/` and regenerate the browser bundle with the build command.
- Follow the existing ES module style with two-space indentation, double quotes, semicolons and camelCase functions and variables. The package defines build and test scripts only.

## Development and release commands

Use Node.js 22.12 or newer, npm and the `zip` command.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the versions recorded in the lockfile. |
| `npm test` | Run the Node.js test suite in `tests/*.test.js`. |
| `npm run build` | Bundle JavaScript with esbuild and regenerate the license list, ZIP and SHA-256 file. |
| `open index.html` | Launch the local build on macOS. Double-clicking the file also works. |
| `shasum -a 256 -c Seed-Atlas.zip.sha256` | Verify the release archive on macOS. |

## Testing and secret handling

For a derivation change, add an independently verified public vector to `tests/reference.json`. Check the first two indices, address encoding and private-key export in `tests/wallet.test.js`. Use public test mnemonics in fixtures, screenshots and bug reports. Keep personal wallet data out of logs, URLs and browser storage.

For UI or packaging changes, extract the finished ZIP and run the offline Playwright scenario against its entry point. For example, `node tests/browser.mjs ./extracted/index.html chromium` uses installed Google Chrome. The runner also accepts `firefox` and `webkit` with their Playwright browsers installed.

## Commits and pull requests

This checkout has no Git history to establish a commit convention. Use a short imperative subject such as `Verify Taproot address derivation`. In a pull request, describe the user-visible change, list the checks run and link a relevant issue when available.
