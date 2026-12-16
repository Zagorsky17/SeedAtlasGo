import {
  examples,
  generate,
  openWallet,
  derive,
  evm,
  checksum,
  bits,
  hex,
  wordIndex,
} from "./wallet.js";
const app = document.querySelector("#app"),
  dialog = document.querySelector("#dialog");
let english = false,
  wallet,
  demo,
  knownPhrase,
  network = "Bitcoin",
  purpose = 84,
  count,
  selected,
  exposed;
const t = (ru, en) => (english ? en : ru);
const formatNames = {
  bip39: "BIP-39",
  standard: "Electrum Standard",
  segwit: "Electrum SegWit",
};
const formatOptions = (current) => Object.entries(formatNames)
  .map(([id, name]) => `<option value="${id}" ${current === id ? "selected" : ""}>${name}</option>`).join("");
const button = (id, label, cls = "") =>
  `<button type="button" id="${id}" class="${cls}">${label}</button>`;
const field = (label, value) =>
  `<div class="kv"><small>${label}</small><code>${value}</code></div>`;
const listen = (id, fn) =>
  document.getElementById(id)?.addEventListener("click", fn);
function clear() {
  wallet?.seed.fill(0);
  wallet?.entropy?.fill(0);
  wallet?.versionHash?.fill(0);
  wallet = null;
  exposed = false;
  selected = 0;
  count = 3;
  demo = false;
  dialog.replaceChildren();
}
function load(phrase, pass = "", format = "bip39") {
  const next = openWallet(phrase, pass, format);
  clear();
  wallet = next;
  if (wallet.versionHash) network = "Bitcoin";
  knownPhrase = wallet.phrase === examples[format];
  demo = knownPhrase && !pass;
  exposed = demo;
  render();
}
function phraseCheck(cs) {
  if (wallet.versionHash) {
    const hash = hex(wallet.versionHash);
    return `<details class="stage"><summary>${t("Проверка версии", "Version check")} · ${wallet.prefix}</summary>
    <p class="hint">${t(`При создании кошелька приложение проверяет случайные наборы из 12 слов. Оно вычисляет HMAC-SHA512 для всей фразы с ключом «Seed version». Для ${formatNames[wallet.format]} результат должен начинаться с ${wallet.prefix}.`, `To create a wallet, the app tests random sets of 12 words. It computes HMAC-SHA512 over the entire phrase with the key “Seed version”. For ${formatNames[wallet.format]}, the result must start with ${wallet.prefix}.`)}</p>
    ${field("HMAC-SHA512 · HEX", `<span class="check">${wallet.prefix}</span>${hash.slice(wallet.prefix.length)}`)}</details>`;
  }
  const raw = bits(wallet.entropy);
  return `<details class="stage"><summary>${t("Исходные биты и контрольная сумма", "Entropy and checksum")}</summary>${field(t("Энтропия · двоичная запись", "Entropy · binary") + " · " + raw.length + " bit", raw)}${field(t("Энтропия · шестнадцатеричная запись", "Entropy · hexadecimal") + " · " + raw.length + " bit", hex(wallet.entropy))}${field(t("Первые биты SHA-256", "First bits of SHA-256"), cs)}</details>`;
}
function phraseDetails() {
  const words = wallet.phrase.split(" ");
  const index = wordIndex(words[selected]);
  const group = index.toString(2).padStart(11, "0");
  const cs = wallet.entropy ? checksum(wallet.entropy) : "";
  const last = cs.length > 0 && selected === words.length - 1;
  const salt = wallet.versionHash ? "electrum" : "mnemonic";
  return `<p class="hint">${t("Выберите слово, чтобы увидеть его биты и позицию в словаре.", "Select a word to inspect its bits and position in the word list.")}</p>
  <div class="words">${words.map((w, i) => `<button class="word" data-word="${i}" aria-pressed="${selected === i}"><span class="num">${String(i + 1).padStart(2, "0")}</span>${w}</button>`).join("")}</div>
  <div class="analysis"><div class="bitbox">${last ? group.slice(0, 11 - cs.length) + '<span class="check">' + cs + "</span>" : group} → ${index} → ${words[selected]}</div>
  <small>${t("Строка", "Word list row")} ${index + 1} / 2048. ${last ? t("Выделены контрольные биты.", "Checksum bits highlighted.") : t("Индексы считаются с нуля.", "Indices start at zero.")}</small></div>
  ${phraseCheck(cs)}
  <details class="stage" id="binary-seed"><summary>${t("Seed · 512 бит", "Seed · 512 bits")}</summary><p class="hint">${t(`PBKDF2 получает seed из слов и соли. Соль начинается со строки «${salt}», за которой следует дополнительная парольная фраза, если она задана.`, `PBKDF2 derives the seed from the words and a salt. The salt starts with “${salt}” followed by the optional passphrase.`)}</p></details>`;
}
function phrasePanel() {
  const title = t("Сид-фраза", "Seed phrase");
  const format = demo
    ? `<select id="example-format" aria-label="${t("Формат учебного примера", "Example format")}">${formatOptions(wallet.format)}</select>`
    : `<span class="tag">${formatNames[wallet.format]}</span>`;
  return `<section class="card"><div class="card-title"><h2>${title}</h2>${format}</div>
  <div class="steps">${wallet.versionHash ? t("Слова → Проверка версии → Seed", "Words → Version check → Seed") : t("Энтропия → Контрольная сумма → Слова → Seed", "Entropy → Checksum → Words → Seed")}</div>
  ${exposed ? phraseDetails()
      : `<p class="hint">${t("Запишите слова по порядку в приватной обстановке.", "Record the words in order in a private place.")}</p>`}
  ${demo ? "" : button("reveal", exposed ? t("Скрыть секреты", "Hide secrets") : t("Показать фразу и разбор", "Reveal phrase and derivation"))}</section>`;
}
const formats = [
  [44, "Legacy", "P2PKH", "1…"],
  [49, "Nested SegWit", "P2SH-P2WPKH", "3…"],
  [84, "Native SegWit", "P2WPKH", "bc1q…"],
  [86, "Taproot", "P2TR", "bc1p…"],
];
const networks = ["Bitcoin", "Litecoin", "Ethereum", "TRON", "Solana", "Sui"];
function addressAt(i, includePrivateKey = false) {
  return derive(wallet.seed, network, i, wallet.versionHash ? wallet.format : purpose, includePrivateKey);
}
function row(i) {
  const data = addressAt(i);
  return `<details class="row"><summary><span class="num">#${i}</span><code>${data.address}</code></summary>
  ${field(t("Путь получения ключа", "Derivation path"), data.path)}
  ${field(t("Публичный ключ", "Public key"), data.publicKey)}
  ${data.internal ? field(t("Внутренний ключ", "Internal key"), data.internal) + field(t("Выходной ключ", "Output key"), data.output) : ""}
  <details class="secret" data-index="${i}"><summary>${t("Показать приватный ключ", "Reveal private key")}</summary></details></details>`;
}
function attachSecrets() {
  for (const el of app.querySelectorAll(".secret:not([data-bound])")) {
    el.dataset.bound = "1";
    const row = el.closest(".row");
    row.ontoggle = () => {
      if (!row.open) {
        el.open = false;
        el.querySelector(".kv")?.remove();
      }
    };
    el.ontoggle = () => {
      el.querySelector(".kv")?.remove();
      if (row.open && el.open && el.isConnected && wallet) {
        const type =
          network === "Bitcoin" || network === "Litecoin"
            ? "WIF"
            : network === "Solana"
              ? "Base58 · 64 bytes"
              : network === "Sui"
                ? "suiprivkey"
                : "hex";
        el.insertAdjacentHTML(
          "beforeend",
          field(
            type,
            addressAt(Number(el.dataset.index), true).privateKey,
          ),
        );
      }
    };
  }
}
function addressTools() {
  if (wallet.versionHash) {
    const type = wallet.format === "standard" ? "Legacy (P2PKH)" : "Native SegWit (P2WPKH)";
    return `<div class="steps">Seed → Bitcoin → ${type}</div>
    <p class="hint">${t(`Версия ${wallet.prefix} задаёт формат адресов этого кошелька. Раскройте адрес, чтобы увидеть путь и ключи.`, `Version ${wallet.prefix} determines the address type for this wallet. Expand an address to see its path and keys.`)}</p>`;
  }
  const options = [...networks, ...evm.slice(1)];
  return `<div class="steps">Seed → ${t("Ветка сети → Пара ключей → Адрес", "Network branch → Key pair → Address")}</div>
  <div class="tools"><label>${t("Сеть", "Network")}<select id="network">${options.map((n) => `<option ${n === network ? "selected" : ""}>${n}</option>`).join("")}</select></label>
  ${network === "Bitcoin" ? `<label>${t("Формат адреса", "Address type")}<select id="purpose">${formats.map(([v, n]) => `<option value="${v}" ${v === purpose ? "selected" : ""}>${n}</option>`).join("")}</select></label>` : ""}</div>
  <p class="hint">${evm.includes(network) ? t("Ethereum и перечисленные EVM-сети используют один путь и адрес. Балансы ведутся отдельно в каждой сети.", "Ethereum and the listed EVM networks share a path and address. Each network tracks its own balance.") : network === "Solana" ? t("В Solana адрес аккаунта — его публичный ключ Ed25519.", "A Solana account uses its Ed25519 public key as its address.") : t("Каждая строка — следующий ключ из той же сид-фразы. Раскройте адрес, чтобы увидеть его путь и ключи.", "Each row is the next key from the same phrase. Expand an address to inspect its path and keys.")}</p>`;
}
function addressPanel() {
  return `<section class="card"><div class="card-title"><h2>${t("Дерево адресов", "Address tree")}</h2><span class="tag">${t("Основная сеть", "Mainnet")}</span></div>
  ${addressTools()}
  <div id="rows">${Array.from({ length: count }, (_, i) => row(i)).join("")}</div>${button("more", t("Ещё 3 адреса", "Show 3 more addresses"), "more")}</section>`;
}
function guideTable(headers, rows) {
  return `<table><thead><tr>${headers.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead>
  <tbody>${rows.map(([first, ...cells]) => `<tr><th scope="row">${first}</th>${cells.map((cell, i) => `<td data-label="${headers[i + 1]}">${cell}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
function pathGuide(i) {
  const { path, address } = addressAt(i);
  const parts = path.split("/");
  let pathLabel;
  const levels = [[t("Главный ключ", "Master key"), t("Начало пути", "Root of the path")]];
  const receiving = [t("Ветка", "Branch"), t("Внешняя ветка 0 — для получения, внутренняя ветка 1 — для сдачи. Здесь выбрана ветка 0.", "External branch 0 receives payments. Internal branch 1 receives change. This path selects 0.")];
  const addressIndex = [t("Номер адреса", "Address index"), i === 0
    ? t("Первый адрес в ветке", "First address on the branch")
    : t(`Адрес с индексом ${i} в этой ветке`, `Address at index ${i} on this branch`)];
  if (wallet.versionHash) {
    pathLabel = formatNames[wallet.format];
    if (wallet.format === "segwit")
      levels.push([t("Ветка Electrum", "Electrum branch"), t("SegWit с одной подписью", "Single-signature SegWit")]);
    levels.push(receiving, addressIndex);
  } else {
    const sol = network === "Solana", sui = network === "Sui";
    const coin = evm.includes(network) ? t("Ethereum и EVM-сети", "Ethereum and EVM networks") : network;
    const standard = network === "Bitcoin" ? purpose : 44;
    const format = network === "Bitcoin" ? " · " + formats.find(([v]) => v === purpose)[1]
      : network === "Litecoin" ? " · Legacy" : "";
    const scheme = `BIP-${standard}${format}`;
    pathLabel = sol || sui ? "SLIP-10 · Ed25519" : scheme;
    if (standard !== 44)
      pathLabel += t(" · Структура пути по BIP-44", " · BIP-44 path structure");
    levels.push(
      [t("Назначение", "Purpose"), scheme],
      [t("Тип монеты", "Coin type"), coin],
      [t("Номер аккаунта", "Account index"), (sol || sui) && i > 0
        ? t(`Аккаунт с индексом ${i}`, `Account at index ${i}`)
        : t("Первый аккаунт", "First account")],
    );
    if (sol || sui) {
      levels.push([t("Ветка", "Branch"), t("В этом пути закреплено значение 0′", "Fixed at 0′ in this path")]);
      if (sui) levels.push([t("Номер адреса", "Address index"), t("Первый адрес аккаунта", "First address of the account")]);
    } else {
      levels.push(network === "Bitcoin" || network === "Litecoin" ? receiving
        : [t("Ветка", "Branch"), t("Для этой сети атлас использует ветку 0", "Seed Atlas uses branch 0 for this network")], addressIndex);
    }
  }
  return `<div class="guide-result"><strong>${pathLabel}</strong><code>${path}</code><code>${address}</code></div>
    ${guideTable([t("Часть", "Part"), t("Что значит", "Meaning"), t("В этом пути", "In this path")],
      parts.map((part, j) => [`<code>${part}</code>`, ...levels[j]]))}
    <p>${wallet.versionHash
      ? t("В Electrum версию кошелька задаёт сама фраза. В пути нет отдельных уровней назначения и типа монеты из BIP-44.", "In Electrum the phrase determines the wallet version. The path omits the separate purpose and coin type levels used in BIP-44.")
      : network === "Solana" || network === "Sui"
        ? t("В этом варианте пути при смене строки меняется номер аккаунта. Для ключей Ed25519 по правилам SLIP-10 все шаги после m усиленные.", "Changing rows here changes the account index. SLIP-10 uses only hardened steps after m for Ed25519 keys.")
        : t("BIP-44 описывает пять уровней после главного ключа. Нумерация аккаунтов и адресов начинается с нуля. Смените строку и посмотрите, какой индекс изменился.", "BIP-44 defines five levels below the master key. Account and address indices start at zero. Select another row to see which index changes.")}</p>`;
}
function coinGuide() {
  const rows = networks.map((name) => {
    const { path, address } = derive(wallet.seed, name, 0, 84, false);
    return [
      name === "Ethereum" ? t("Ethereum и EVM-сети", "Ethereum and EVM networks") : name,
      parseInt(path.split("/")[2], 10), `<code>${path}</code>`, `<code>${address}</code>`,
    ];
  });
  return `<p>${t("В путях со структурой BIP-44 второе число после <code>m</code> указывает, какую ветвь кошелёк использует для выбранной монеты. В пути Litecoin <code>m/44'/2'/0'/0/0</code> это <code>2'</code>. В стандарте этот уровень называется <b>coin_type</b> («тип монеты»). Номера перечислены в реестре <b>SLIP-44</b>.", "In paths that follow the BIP-44 structure, the second number after <code>m</code> selects the branch for the chosen coin. In the Litecoin path <code>m/44'/2'/0'/0/0</code>, that number is <code>2'</code>. BIP-44 calls this level <b>coin_type</b>. The <b>SLIP-44</b> registry lists the assigned numbers.")}</p>
  ${guideTable([t("Сеть", "Network"), "Coin type", t("Путь первого адреса", "First address path"), t("Первый адрес", "First address")], rows)}
  <p>${t("Все адреса получены из одного seed. Для Bitcoin здесь выбран Native SegWit. В Solana и Sui атлас получает ключи по правилам SLIP-10 для схемы цифровой подписи Ed25519. В этих путях все уровни после m используют усиленный вывод.", "All addresses come from the same seed. The Bitcoin row uses Native SegWit. For Solana and Sui, the atlas derives keys with SLIP-10 for the Ed25519 signature scheme. Every step after m in these paths is hardened.")}</p>
  <p>${t("<b>Смарт-контракт</b> — программа в блокчейне. В Ethereum её выполняет виртуальная машина Ethereum (EVM). В совместимых сетях действуют те же правила выполнения контрактов.", "A <b>smart contract</b> is a program on a blockchain. The Ethereum Virtual Machine (EVM) runs these programs on Ethereum. EVM-compatible networks use the same execution model.")}</p>
  <p>${t("Для обычных аккаунтов Ethereum атлас использует ту же ветку, что и MetaMask при импорте сид-фразы. Второе число в пути — <code>60'</code>. Выберите по очереди Ethereum, BNB Smart Chain, Arbitrum One и Base. Для одного индекса вы увидите одинаковый адрес 0x… во всех этих сетях. Баланс каждая сеть учитывает отдельно. По второму числу в пути нельзя определить, какую сеть выбрать для перевода.", "For regular Ethereum accounts, the atlas uses the same branch as MetaMask when importing a seed phrase. The second number in this path is <code>60'</code>. Switch between Ethereum, BNB Smart Chain, Arbitrum One and Base. The same index produces the same 0x… address on all four networks. Each network tracks its own balance. The second number alone cannot tell you which network to use for a transfer.")}</p>
  <p>${t("<b>Chain ID</b> — числовой идентификатор сети. Кошелёк учитывает его при подписании транзакции, чтобы подпись нельзя было повторно использовать в сети с другим Chain ID.", "A <b>chain ID</b> is a numeric network identifier. Wallets include it when signing a transaction to prevent replay on a network with a different chain ID.")}</p>`;
}
function bitcoinGuide() {
  const rows = formats.map(([v, name, script, prefix]) => {
    const { path, address } = derive(wallet.seed, "Bitcoin", 0, v, false);
    return [`<code>${path}</code>`, `${name} · ${script}`, `<code>${prefix}</code>`, `<code>${address}</code>`];
  });
  return `<p>${t("В каждой строке показан первый адрес для получения. Первое число после m выбирает ветку ключей. При его смене меняются и сам ключ, и правила формирования адреса.", "Each row shows the first receiving address. The first number after m selects a key branch. Changing it changes both the key and the rules for creating the address.")}</p>
  ${guideTable([t("Путь", "Path"), t("Формат", "Format"), t("Начало", "Prefix"), t("Первый адрес", "First address")], rows)}
  <p>${t("<b>SegWit</b> переносит подписи и другие данные проверки в отдельную часть транзакции. В Nested SegWit условие P2WPKH помещено внутрь P2SH для совместимости со старыми кошельками. Native SegWit использует P2WPKH напрямую.", "<b>SegWit</b> moves signatures and other verification data into a separate part of a transaction. Nested SegWit wraps P2WPKH in P2SH for compatibility with older wallets. Native SegWit uses P2WPKH directly.")}</p>
  <p>${t("<b>Taproot</b> использует подписи Шнорра и позволяет задавать несколько условий расходования биткоинов. Обозначения P2PKH, P2SH, P2WPKH и P2TR указывают, какие условия нужно выполнить для траты. Их можно встретить в обозревателях блоков.", "<b>Taproot</b> uses Schnorr signatures and supports alternative spending conditions. P2PKH, P2SH, P2WPKH and P2TR identify types of spending conditions. You may see these labels in block explorers.")}</p>`;
}
const rowOption = (i) => `<option value="${i}">#${i}</option>`;
function guidePanel() {
  return `<section class="card guide">
  <h2>${t("От главного ключа к тысячам адресов", "From one master key to thousands of addresses")}</h2>
  <p>${t("<b>HD-кошелёк</b> (hierarchical deterministic) — иерархический детерминированный кошелёк. Из seed он получает главный ключ. Из главного ключа можно получить дочерние ключи, а из каждого дочернего — следующие. Так образуется дерево. Детерминированность означает, что один и тот же алгоритм при том же seed и пути всегда даёт тот же ключ.", "An <b>HD wallet</b> (hierarchical deterministic wallet) builds a key tree. The seed produces the master key, which produces child keys and further branches. This is the hierarchy. Derivation is deterministic because the same seed, algorithm and path always produce the same key.")}</p>
  <details id="path-guide" open><summary>${t("Как читать путь ключа", "How to read a key path")} · ${network}</summary>
  <p>${t("Путь вывода (derivation path) задаёт последовательность шагов от главного ключа до выбранного ключа. Если при восстановлении выбрать другой путь, кошелёк покажет другие адреса.", "A derivation path lists the steps from the master key to a specific key. Restoring with a different path gives you different addresses.")}</p>
  <div class="guide-path"><label>${t("Строка дерева", "Address row")}<select id="guide-index">${Array.from({ length: count }, (_, i) => rowOption(i)).join("")}</select></label>
  <div id="guide-output" aria-live="polite">${pathGuide(0)}</div></div>
  <p>${t("Апостроф (′) после числа обозначает <b>усиленный вывод</b> (hardened). Для такого шага нужен приватный ключ родителя. Тот, кто знает сид-фразу и дополнительную парольную фразу (если она задана), может восстановить и эти ключи.", "An apostrophe (′) after a number marks a <b>hardened</b> step. This step requires the parent private key. Anyone who knows the words and any additional passphrase can reproduce hardened steps too.")}</p>
  <p>${t("<b>Расширенный публичный ключ</b> (xpub) в BIP-32 содержит публичный ключ и код цепочки — дополнительные данные для получения дочерних ключей. По xpub можно вычислить публичные ключи и адреса всех обычных дочерних веток. Для перехода через уровень с апострофом данных xpub недостаточно.", "A BIP-32 <b>extended public key</b> (xpub) includes a public key and a chain code, extra data for deriving child keys. An xpub can derive public keys and addresses along non-hardened branches. It cannot cross a hardened step.")}</p></details>
  ${wallet.versionHash ? "" : `<details id="coin-guide"><summary>${t("Что означает второе число в пути получения ключа", "What the second number in a derivation path means")}</summary><div></div></details>
  <details id="bitcoin-guide"><summary>${t("Четыре адреса Bitcoin из одной фразы", "Four Bitcoin addresses from one phrase")}</summary><div></div></details>`}
  </section>`;
}
function bindGuide() {
  const index = document.getElementById("guide-index");
  index.onchange = () => {
    document.getElementById("guide-output").innerHTML = pathGuide(Number(index.value));
  };
  for (const [id, content] of [["coin-guide", coinGuide], ["bitcoin-guide", bitcoinGuide]]) {
    const section = document.getElementById(id);
    if (section) section.ontoggle = () => {
      if (section.isConnected)
        section.querySelector("div").innerHTML = section.open ? content() : "";
    };
  }
}
function concealSecrets() {
  exposed = false;
  for (const el of app.querySelectorAll(".secret[open]")) {
    el.open = false;
    el.querySelector(".kv")?.remove();
  }
}
function bindPhrase() {
  function refresh(focus) {
    app.querySelector(".card").outerHTML = phrasePanel();
    bindPhrase();
    app.querySelector(focus).focus();
  }
  const exampleFormat = document.getElementById("example-format");
  if (exampleFormat) exampleFormat.onchange = () => {
    load(examples[exampleFormat.value], "", exampleFormat.value);
    document.getElementById("example-format").focus();
  };
  const binary = document.getElementById("binary-seed");
  if (binary) binary.ontoggle = () => {
    binary.querySelector(".kv")?.remove();
    if (binary.open && binary.isConnected && wallet) {
      binary.insertAdjacentHTML("beforeend", field(t("Шестнадцатеричная запись (HEX)", "Hexadecimal representation (HEX)") + " · PBKDF2-HMAC-SHA512 · 2048", hex(wallet.seed)));
    }
  };
  listen("reveal", () => {
    if (exposed) concealSecrets();
    else exposed = true;
    refresh("#reveal");
  });
  app.querySelectorAll("[data-word]").forEach(
    (el) =>
      (el.onclick = () => {
        selected = Number(el.dataset.word);
        refresh(`[data-word="${selected}"]`);
      }),
  );
}
function render() {
  document.documentElement.lang = english ? "en" : "ru";
  document.querySelector("#lang").textContent = english ? "EN → RU" : "RU → EN";
  document.querySelector(".offline").textContent = t("Автономно", "Offline");
  const intro = wallet?.versionHash
    ? t("Сравните, как Electrum Standard и SegWit определяют версию сид-фразы и получают адреса Bitcoin.", "Compare how Electrum Standard and SegWit identify the seed version and derive Bitcoin addresses.")
    : t("Исследуйте, как одна сид-фраза превращается в ключи и адреса разных сетей.", "Explore how one seed phrase produces keys and addresses across networks.");
  app.innerHTML = `<section class="hero"><div><h1>${t("Атлас ключей", "Key atlas")}</h1><p>${intro}</p>
  <div class="actions">${button("create", t("Создать кошелёк", "Create wallet"), "primary")}${button("restore", t("Восстановить", "Restore wallet"))}${!demo ? button("example", t("Пример из курса", "Course example")) : ""}</div></div>
  <pre class="tree" aria-hidden="true">${wallet?.versionHash ? `${formatNames[wallet.format]}\n └── Bitcoin\n     ├── #0\n     ├── #1\n     └── #2` : "seed\n ├── Bitcoin\n ├── Litecoin\n ├── Ethereum\n ├── TRON\n ├── Solana\n └── Sui"}</pre></section>
  ${
    wallet
      ? `${knownPhrase ? `<div class="notice">${t("Эта учебная фраза общедоступна. Не отправляйте средства на её адреса.", "This example phrase is public. Do not send funds to its addresses.")}</div>` : ""}
  <div class="grid">${phrasePanel()}${addressPanel()}</div>${button("clear", t("Очистить сеанс", "Clear session"), "secondary")}${guidePanel()}`
      : ""
  }`;
  listen("create", () => form(false));
  listen("restore", () => form(true));
  listen("example", () => {
    const format = wallet?.format ?? "bip39";
    if (canReplace()) load(examples[format], "", format);
  });
  listen("clear", () => {
    if (canReplace()) {
      clear();
      render();
    }
  });
  bindPhrase();
  if (wallet) bindGuide();
  for (const id of ["network", "purpose"]) {
    const el = document.getElementById(id);
    if (el)
      el.onchange = () => {
        if (id === "network") network = el.value;
        else purpose = Number(el.value);
        count = 3;
        render();
        document.getElementById(id).focus();
      };
  }
  listen("more", () => {
    const rows = document.getElementById("rows");
    for (let i = 0; i < 3; i++) {
      document.getElementById("guide-index").insertAdjacentHTML("beforeend", rowOption(count));
      rows.insertAdjacentHTML("beforeend", row(count++));
    }
    attachSecrets();
  });
  attachSecrets();
}
function canReplace() {
  return (
    !wallet ||
    demo ||
    confirm(
      t(
        "Текущий кошелёк будет закрыт. Вы сохранили формат, слова и парольную фразу?",
        "The current wallet will close. Have you saved the format, words and passphrase?",
      ),
    )
  );
}
function form(restore) {
  dialog.innerHTML = `<form autocomplete="off"><h2>${restore ? t("Восстановить кошелёк", "Restore wallet") : t("Новый кошелёк", "New wallet")}</h2><p class="hint">${t("Используйте проверенную копию на доверенном устройстве без посторонних расширений.", "Use a verified copy on a trusted device without untrusted extensions.")}</p>
  <label>${t("Формат сид-фразы", "Seed phrase format")}<select id="format" aria-describedby="format-hint">${formatOptions(wallet?.format ?? "bip39")}</select></label>
  <p id="format-hint" class="hint" aria-live="polite"></p>
  ${restore ? `<label>${t("Слова на английском", "English words")}<input id="input" type="password" required spellcheck="false" autocapitalize="off" autocomplete="off"></label>` : `<div id="count"><label>${t("Количество слов", "Word count")}<select id="length">${[12, 15, 18, 21, 24].map((n) => `<option ${n === 24 ? "selected" : ""}>${n}</option>`).join("")}</select></label></div>`}
  <label>${t("Парольная фраза (необязательно)", "Passphrase (optional)")}<input id="pass" type="password" autocomplete="off"></label>
  ${restore ? "" : `<label>${t("Повторите парольную фразу", "Confirm passphrase")}<input id="pass-confirm" type="password" autocomplete="off"></label>`}
  <p class="hint">${t("Для восстановления нужны тот же формат, слова, парольная фраза и путь. Опечатка в пароле может открыть другой кошелёк.", "Recovery requires the same format, words, passphrase and path. A passphrase typo can open a different wallet.")}</p>
  <p id="error" role="alert" class="danger"></p><div class="actions"><button class="primary">${restore ? t("Восстановить", "Restore") : t("Сгенерировать", "Generate")}</button>${button("cancel", t("Отмена", "Cancel"))}</div></form>`;
  const input = dialog.querySelector("#input");
  const format = dialog.querySelector("#format");
  format.onchange = () => {
    const bip39 = format.value === "bip39";
    if (!restore) dialog.querySelector("#count").hidden = !bip39;
    const type = format.value === "standard" ? "Legacy (1…)" : "Native SegWit (bc1q…)";
    dialog.querySelector("#format-hint").textContent = bip39
      ? t("Все сети атласа. BIP-39 учитывает регистр и пробелы в пароле.", "All networks in the atlas. BIP-39 preserves passphrase case and spaces.")
      : t(`12 слов. Только Bitcoin · ${type}. Electrum убирает лишние пробелы и диакритику, игнорирует регистр. Пароли «Ёж» и «еж» дают один кошелёк.`, `12 words. Bitcoin only · ${type}. Electrum lowercases the passphrase and removes accents and extra spaces. “Café” and “cafe” open the same wallet.`);
    dialog.querySelector("#error").textContent = "";
  };
  format.onchange();
  if (input) input.onpaste = (event) => {
    const text = event.clipboardData?.getData("text/plain");
    if (text && /[\r\n]/.test(text)) {
      // Password fields discard line breaks on paste; keep the word boundaries.
      event.preventDefault();
      input.setRangeText(text.replace(/[\r\n]+/g, " "), input.selectionStart, input.selectionEnd, "end");
    }
  };
  listen("cancel", () => dialog.close());
  dialog.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    const pass = dialog.querySelector("#pass").value;
    if (!restore && pass !== dialog.querySelector("#pass-confirm").value) {
      dialog.querySelector("#error").textContent = t("Парольные фразы различаются.", "Passphrases do not match.");
      dialog.querySelector("#pass-confirm").focus();
      return;
    }
    if (!canReplace()) return;
    const bip39 = format.value === "bip39";
    try {
      const phrase = restore
        ? input.value
        : generate(bip39 ? Number(dialog.querySelector("#length").value) : 12, format.value);
      load(phrase, pass, format.value);
      dialog.close();
    } catch (error) {
      const messages = {
        length: bip39 ? t(
          "Допустимо 12, 15, 18, 21 или 24 слова.",
          "Use 12, 15, 18, 21 or 24 words.",
        ) : t("Для Electrum в атласе нужны 12 слов.", "Electrum in this app requires 12 words."),
        word: t(
          "Есть слово вне английского словаря.",
          "A word is outside the English word list.",
        ),
        version: t("Фраза не подходит для выбранной версии Electrum. Проверьте формат, слова и порядок.", "The phrase does not match the selected Electrum version. Check the format, words and order."),
        emptyPass: t("После обработки Electrum пароль пуст. Измените его или оставьте поле пустым.", "Electrum normalizes this passphrase to an empty string. Change it or leave the field blank."),
        unicode: t("Проверьте символы в словах и пароле.", "Check the characters in the words and passphrase."),
        generation: t("Не удалось создать фразу нужной версии. Повторите попытку.", "Could not generate the requested seed version. Try again."),
        checksum: t(
          "Контрольная сумма неверна. Проверьте слова и порядок.",
          "Invalid checksum. Check the words and their order.",
        ),
      };
      dialog.querySelector("#error").textContent =
        messages[error.message] ||
        t(
          "Криптографическая операция недоступна.",
          "Cryptographic operation unavailable.",
        );
    }
  };
  dialog.showModal();
}
dialog.onclose = () => dialog.replaceChildren();
document.querySelector("#lang").onclick = () => {
  const sections = ".row, .guide details";
  const opened = [...app.querySelectorAll(sections)].map((el) => el.open);
  const index = document.getElementById("guide-index")?.value;
  english = !english;
  render();
  app.querySelectorAll(sections).forEach((el, i) => {
    el.open = opened[i];
  });
  if (index && index !== "0") {
    const select = document.getElementById("guide-index");
    select.value = index;
    select.onchange();
  }
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden && wallet && !demo && (exposed || app.querySelector(".secret[open]"))) {
    concealSecrets();
    app.querySelector(".card").outerHTML = phrasePanel();
    bindPhrase();
  }
});
window.addEventListener("pagehide", () => {
  dialog.close();
  clear();
  app.replaceChildren();
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted) render();
});
load(examples.bip39);
