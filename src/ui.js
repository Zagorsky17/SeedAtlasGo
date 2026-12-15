import {
  example,
  generate,
  openWallet,
  derive,
  evm,
  checksum,
  bits,
  hex,
  normalize,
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
const button = (id, label, cls = "") =>
  `<button type="button" id="${id}" class="${cls}">${label}</button>`;
const field = (label, value) =>
  `<div class="kv"><small>${label}</small><code>${value}</code></div>`;
const listen = (id, fn) =>
  document.getElementById(id)?.addEventListener("click", fn);
function clear() {
  wallet?.seed.fill(0);
  wallet?.entropy.fill(0);
  wallet = null;
  exposed = false;
  selected = 0;
  count = 3;
  demo = false;
  dialog.replaceChildren();
}
function load(phrase, pass = "") {
  const next = openWallet(phrase, pass);
  clear();
  wallet = next;
  knownPhrase = normalize(phrase) === example;
  demo = knownPhrase && !pass;
  exposed = demo;
  render();
}
function phraseDetails() {
  const words = wallet.phrase.split(" "),
    raw = bits(wallet.entropy),
    cs = checksum(wallet.entropy);
  const group = (raw + cs).slice(selected * 11, selected * 11 + 11);
  const last = selected === words.length - 1;
  return `<p class="hint">${t("Выберите слово, чтобы увидеть его биты и позицию в словаре.", "Select a word to inspect its bits and position in the word list.")}</p>
  <div class="words">${words.map((w, i) => `<button class="word" data-word="${i}" aria-pressed="${selected === i}"><span class="num">${String(i + 1).padStart(2, "0")}</span>${w}</button>`).join("")}</div>
  <div class="analysis"><div class="bitbox">${last ? group.slice(0, 11 - cs.length) + '<span class="check">' + cs + "</span>" : group} → ${parseInt(group, 2)} → ${words[selected]}</div>
  <small>${t("Строка", "Word list row")} ${parseInt(group, 2) + 1} / 2048. ${last ? t("Выделены контрольные биты.", "Checksum bits highlighted.") : t("Индексы считаются с нуля.", "Indices start at zero.")}</small></div>
  <details class="stage"><summary>${t("Исходные биты и контрольная сумма", "Entropy and checksum")}</summary>${field(t("Энтропия · двоичная запись", "Entropy · binary") + " · " + raw.length + " bit", raw)}${field(t("Энтропия · шестнадцатеричная запись", "Entropy · hexadecimal") + " · " + raw.length + " bit", hex(wallet.entropy))}${field(t("Первые биты SHA-256", "First bits of SHA-256"), cs)}</details>
  <details class="stage" id="binary-seed"><summary>${t("Seed · 512 бит", "Seed · 512 bits")}</summary><p class="hint">${t("Слова и дополнительная парольная фраза определяют seed. Из seed получают ветки ключей.", "The words and optional passphrase determine the seed. The seed determines the key branches.")}</p></details>`;
}
function phrasePanel() {
  const title = t("Сид-фраза", "Seed phrase");
  return `<section class="card"><div class="card-title"><h2>${title}</h2><span class="tag">BIP-39</span></div>
  <div class="steps">${t("Энтропия → Контрольная сумма → Слова → Seed", "Entropy → Checksum → Words → Seed")}</div>
  ${exposed ? phraseDetails()
      : `<p class="hint">${t("Запишите слова по порядку в приватной обстановке.", "Record the words in order in a private place.")}</p>`}
  ${demo ? "" : button("reveal", exposed ? t("Скрыть секреты", "Hide secrets") : t("Показать фразу и разбор", "Reveal phrase and derivation"))}</section>`;
}
const formats = [
  [44, "Legacy"],
  [49, "Nested SegWit"],
  [84, "Native SegWit"],
  [86, "Taproot"],
];
function row(i) {
  const data = derive(wallet.seed, network, i, purpose, false);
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
          network === "Bitcoin"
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
            derive(wallet.seed, network, Number(el.dataset.index), purpose)
              .privateKey,
          ),
        );
      }
    };
  }
}
function addressPanel() {
  const options = [
    "Bitcoin",
    "Ethereum",
    "TRON",
    "Solana",
    "Sui",
    ...evm.slice(1),
  ];
  return `<section class="card"><div class="card-title"><h2>${t("Дерево адресов", "Address tree")}</h2><span class="tag">${t("Основная сеть", "Mainnet")}</span></div>
  <div class="steps">Seed → ${t("Ветка сети → Пара ключей → Адрес", "Network branch → Key pair → Address")}</div>
  <div class="tools"><label>${t("Сеть", "Network")}<select id="network">${options.map((n) => `<option ${n === network ? "selected" : ""}>${n}</option>`).join("")}</select></label>
  ${network === "Bitcoin" ? `<label>${t("Формат адреса", "Address type")}<select id="purpose">${formats.map(([v, n]) => `<option value="${v}" ${v === purpose ? "selected" : ""}>${n}</option>`).join("")}</select></label>` : ""}</div>
  <p class="hint">${evm.includes(network) ? t("Ethereum и перечисленные EVM-сети используют один путь и адрес. Балансы ведутся отдельно в каждой сети.", "Ethereum and the listed EVM networks share a path and address. Each network tracks its own balance.") : network === "Solana" ? t("В Solana адрес аккаунта — его публичный ключ Ed25519.", "A Solana account uses its Ed25519 public key as its address.") : t("Каждая строка — следующий ключ из той же сид-фразы. Раскройте адрес, чтобы увидеть его путь и ключи.", "Each row is the next key from the same phrase. Expand an address to inspect its path and keys.")}</p>
  <div id="rows">${Array.from({ length: count }, (_, i) => row(i)).join("")}</div>${button("more", t("Ещё 3 адреса", "Show 3 more addresses"), "more")}</section>`;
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
  app.innerHTML = `<section class="hero"><div><h1>${t("Атлас ключей", "Key atlas")}</h1><p>${t("Исследуйте, как одна сид-фраза превращается в ключи и адреса разных сетей.", "Explore how one seed phrase produces keys and addresses across networks.")}</p>
  <div class="actions">${button("create", t("Создать кошелёк", "Create wallet"), "primary")}${button("restore", t("Восстановить", "Restore wallet"))}${!demo ? button("example", t("Пример из курса", "Course example")) : ""}</div></div>
  <pre class="tree" aria-hidden="true">seed\n ├── Bitcoin\n ├── Ethereum\n ├── TRON\n ├── Solana\n └── Sui</pre></section>
  ${
    wallet
      ? `${knownPhrase ? `<div class="notice">${t("Учебная фраза опубликована в курсе. Используйте эти адреса только для примера.", "This phrase is published in the course. Use these addresses only as examples.")}</div>` : ""}
  <div class="grid">${phrasePanel()}${addressPanel()}</div>${button("clear", t("Очистить сеанс", "Clear session"), "secondary")}`
      : ""
  }`;
  listen("create", () => form(false));
  listen("restore", () => form(true));
  listen("example", () => {
    if (canReplace()) load(example);
  });
  listen("clear", () => {
    if (canReplace()) {
      clear();
      render();
    }
  });
  bindPhrase();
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
    for (let i = 0; i < 3; i++)
      rows.insertAdjacentHTML("beforeend", row(count++));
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
        "Текущий кошелёк будет закрыт. Вы сохранили слова и парольную фразу?",
        "The current wallet will close. Have you backed up the words and passphrase?",
      ),
    )
  );
}
function form(restore) {
  dialog.innerHTML = `<form autocomplete="off"><h2>${restore ? t("Восстановить кошелёк", "Restore wallet") : t("Новый кошелёк", "New wallet")}</h2><p class="hint">${t("Для личного кошелька используйте проверенную копию приложения на доверенном устройстве без посторонних расширений.", "Use a verified copy on a trusted device without untrusted extensions for a personal wallet.")}</p>
  ${restore ? `<label>${t("Английские слова BIP-39", "English BIP-39 words")}<input id="input" type="password" required spellcheck="false" autocapitalize="off" autocomplete="off"></label>` : `<label>${t("Количество слов", "Word count")}<select id="length">${[12, 15, 18, 21, 24].map((n) => `<option ${n === 24 ? "selected" : ""}>${n}</option>`).join("")}</select></label>`}
  <label>${t("Парольная фраза BIP-39 (необязательно)", "BIP-39 passphrase (optional)")}<input id="pass" type="password" autocomplete="off"></label>
  ${restore ? "" : `<label>${t("Повторите парольную фразу, если задали её", "Confirm the passphrase if you set one")}<input id="pass-confirm" type="password" autocomplete="off"></label>`}
  <p class="hint">${t("Для повторного получения адреса нужны те же слова, точная парольная фраза и тот же путь. Опечатка в пароле откроет другой кошелёк.", "Recovering an address requires the same words, exact passphrase and path. A passphrase typo opens a different wallet.")}</p>
  <p id="error" role="alert" class="danger"></p><div class="actions"><button class="primary">${restore ? t("Восстановить", "Restore") : t("Сгенерировать", "Generate")}</button>${button("cancel", t("Отмена", "Cancel"))}</div></form>`;
  const input = dialog.querySelector("#input");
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
    try {
      const phrase = restore
        ? dialog.querySelector("#input").value
        : generate(Number(dialog.querySelector("#length").value));
      load(phrase, pass);
      dialog.close();
    } catch (error) {
      const messages = {
        length: t(
          "Допустимо 12, 15, 18, 21 или 24 слова.",
          "Use 12, 15, 18, 21 or 24 words.",
        ),
        word: t(
          "Есть слово вне английского списка BIP-39.",
          "A word is outside the English BIP-39 list.",
        ),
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
  const rows = [...app.querySelectorAll(".row")].map((row) => row.open);
  english = !english;
  render();
  app.querySelectorAll(".row").forEach((row, i) => {
    row.open = rows[i];
  });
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
load(example);
