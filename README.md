# Seed Atlas · Атлас ключей

Распакуйте весь архив в папку и откройте `index.html` в браузере. Страница работает локально без подключения к сети. Кнопка RU → EN переключает язык интерфейса. Слова BIP-39 всегда английские.

1. Выберите слово **first** в примере из CryptoCourse. Сравните его 11 бит с индексом в словаре. Нажмите последнее слово, чтобы увидеть контрольные биты.
2. Выберите сеть и раскройте адрес в дереве. Сравните пути двух адресов. Для Bitcoin переключите Native SegWit на Legacy и посмотрите, как изменились путь и адрес. Начальная фраза общедоступна. Любой читатель курса может потратить средства с её адресов.
3. Для личного кошелька нажмите **Создать кошелёк** на доверенном устройстве без посторонних расширений и демонстрации экрана. Проверьте копию архива по SHA-256, полученному от преподавателя по доверенному каналу. На macOS используйте `shasum -a 256 Seed-Atlas.zip`.
4. Запишите слова по порядку. Если задали дополнительную парольную фразу, сохраните её точно, включая пробелы и регистр. При восстановлении укажите те же слова, парольную фразу, сеть, формат адреса и путь. Перед пополнением проверьте восстановление первого адреса в совместимом кошельке. Для импорта отдельного ключа Bitcoin учитывайте тип адреса. WIF в ветке Taproot содержит исходный ключ до преобразования BIP-86.
5. Нажмите **Очистить сеанс**. Приложение сбрасывает данные вкладки. JavaScript не гарантирует стирание всех копий из памяти браузера. Бумажная резервная копия остаётся у вас.

## English

Extract the entire ZIP into one folder and open `index.html` in a browser. Switch to English with **RU → EN**. The app works offline.

1. Select **first** in the course example to inspect its bits and dictionary index. Select the last word to see the checksum bits. The example is public. Anyone can spend funds sent to its addresses.
2. Select a network and expand an address to inspect its derivation path and keys. Compare two indices, then compare Bitcoin address types.
3. For personal funds use **Create wallet** on a trusted device without untrusted extensions or screen sharing. Verify the archive using the SHA-256 received through a trusted channel. On macOS run `shasum -a 256 Seed-Atlas.zip`.
4. Back up the words in order and the exact optional passphrase, including spaces and capitalization. Restore with the same network, address type and derivation path. Verify the first address in a compatible wallet before funding it. A Bitcoin WIF requires the matching address type. Taproot WIF is the internal private key before the BIP-86 tweak.
5. **Clear session** resets the page. JavaScript cannot guarantee erasure of every copy from browser memory.

## Сборка / Build

В исходном проекте / In the source project, run `npm ci`, `npm test`, then `npm run build` (Node.js 22.12+, npm, zip). Результат / Output: `Seed-Atlas.zip`, `Seed-Atlas.zip.sha256`. Included library versions and licenses are listed in `LICENSES.txt`.

[Пример автономного генератора / Offline generator reference](https://github.com/iancoleman/bip39) · [BIP-39](https://bips.dev/39/) · [BIP-86](https://bips.dev/86/) · [TRON](https://tronweb.network/docu/docs/API%20List/utils/fromMnemonic) · [Phantom](https://help.phantom.com/articles/12988493966227) · [Sui](https://docs.sui.io/develop/transactions/transaction-auth/auth-overview)
