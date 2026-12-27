// ===== Einstellungen =====
const GITHUB_USER = "AirwavesProgrammer";
// Leer = alle Repos anzeigen. Beispiel: ["Portfolio", "discord_bot"]
const SHOWN_REPOS = [];
// Lokal geht das Formular an n8n, online an Formspree
const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
const FORM_ENDPOINT = isLocal
  ? "http://localhost:5678/webhook/kontakt"
  : "https://formspree.io/f/xeakvrow";

const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, lessMotion ? 0 : ms));

// ===== Workflow im Kopfbereich =====
const flow = document.querySelector("#flow");
const flowStatus = flow.querySelector(".flow-status");
const runButton = flow.querySelector("#run");

async function runFlow() {
  runButton.disabled = true;
  flow.querySelectorAll(".on").forEach((element) => element.classList.remove("on"));
  const steps = [
    ['[data-step="in"]', "Anfrage kommt an."],
    ['[data-wire="1"]'],
    ['[data-step="clean"]', "Name, E-Mail, Anliegen und Nachricht werden übernommen."],
    ['[data-wire="2"]'],
    ['[data-step="ai"]', "Die lokale KI schreibt eine kurze Zusammenfassung."],
    ['[data-wire="3"]'],
    ['[data-step="save"]', "Gespeichert. Das war eine Simulation."]
  ];
  for (const [selector, text] of steps) {
    flow.querySelector(selector).classList.add("on");
    if (text) flowStatus.textContent = text;
    await wait(text ? 800 : 450);
  }
  runButton.disabled = false;
}
runButton.addEventListener("click", runFlow);

// ===== Kontaktformular =====
const form = document.querySelector("#contact-form");
const formStatus = document.querySelector("#form-status");
const success = document.querySelector("#success");
const sendButton = form.querySelector(".send");
const sendLabel = form.querySelector(".send-label");
const counter = document.querySelector("#counter");
const fields = ["name", "email", "message"].map((id) => document.getElementById(id));
form.noValidate = true; // eigene Fehlermeldungen statt Browser-Blasen

// ===== Spam-Bremse =====
// Bremst Menschen und einfache Skripte im Browser. Wer direkt an Formspree
// sendet, umgeht sie; dagegen schützen die Filter und Limits von Formspree.
const PAUSE_MS = 60 * 1000;
const MAX_PER_HOUR = 3;
let sentTimes = [];

function recentSends() {
  try {
    const stored = JSON.parse(localStorage.getItem("sentTimes"));
    if (Array.isArray(stored)) sentTimes = stored;
  } catch { /* Speicher gesperrt: Liste im Arbeitsspeicher nutzen */ }
  return sentTimes.filter((time) => Date.now() - time < 60 * 60 * 1000);
}

function rememberSend() {
  sentTimes = [...recentSends(), Date.now()];
  try {
    localStorage.setItem("sentTimes", JSON.stringify(sentTimes));
  } catch { /* siehe oben */ }
}

function limitMessage() {
  const sent = recentSends();
  if (sent.length >= MAX_PER_HOUR) return "Du hast schon mehrere Nachrichten gesendet. Bitte versuch es in einer Stunde erneut.";
  if (sent.length && Date.now() - sent.at(-1) < PAUSE_MS) return "Bitte warte eine Minute, bevor du die nächste Nachricht sendest.";
  return "";
}

function check(input) {
  let error = "";
  if (!input.value.trim()) {
    error = { name: "Bitte gib deinen Namen ein.", email: "Bitte gib deine E-Mail-Adresse ein.", message: "Bitte schreib eine Nachricht." }[input.id];
  } else if (input.id === "message" && input.value.trim().length < 10) {
    error = "Bitte schreib mindestens 10 Zeichen.";
  } else if (input.type === "email" && !input.validity.valid) {
    error = "Die Adresse ist unvollständig, z. B. name@firma.de.";
  }
  input.closest(".field").classList.toggle("invalid", Boolean(error));
  input.closest(".field").classList.toggle("valid", !error);
  input.setAttribute("aria-invalid", Boolean(error));
  document.getElementById(`${input.id}-error`).textContent = error;
  return !error;
}

fields.forEach((input) => {
  input.addEventListener("blur", () => input.value && check(input));
  input.addEventListener("input", () => input.closest(".field").classList.contains("invalid") && check(input));
});
document.querySelector("#message").addEventListener("input", (event) => {
  counter.textContent = `${event.target.value.length} / 1000`;
});

function setSending(sending) {
  sendButton.disabled = sending;
  sendButton.classList.toggle("sending", sending);
  sendLabel.textContent = sending ? "Wird gesendet" : "Nachricht senden";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  formStatus.textContent = "";
  const invalid = fields.filter((input) => !check(input));
  if (invalid.length) return invalid[0].focus();

  const limit = limitMessage();
  if (limit) {
    formStatus.textContent = limit;
    return;
  }

  setSending(true);
  try {
    const response = await fetch(FORM_ENDPOINT, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" }
    });
    if (!response.ok) throw new Error(`Status ${response.status}`);
    rememberSend();
    form.reset();
    form.hidden = true;
    success.hidden = false;
    success.querySelector("h3").focus();
  } catch (error) {
    console.error(error);
    formStatus.textContent = error.message === "Status 429"
      ? "Gerade kommen zu viele Anfragen an. Deine Eingaben sind noch da, versuch es in ein paar Minuten erneut."
      : "Die Nachricht wurde nicht gesendet. Deine Eingaben sind noch da, versuch es in einem Moment erneut.";
  } finally {
    setSending(false);
  }
});

document.querySelector("#again").addEventListener("click", () => {
  success.hidden = true;
  form.hidden = false;
  counter.textContent = "0 / 1000";
  form.querySelectorAll(".field").forEach((field) => field.classList.remove("valid", "invalid"));
  document.querySelector("#name").focus();
});

// ===== GitHub-Projekte =====
const repoList = document.querySelector("#repo-list");
const repoStatus = document.querySelector("#repo-status");

function createElement(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text; // sicher gegen eingeschleusten Code
  if (className) element.className = className;
  return element;
}

async function loadRepos() {
  try {
    const response = await fetch(`https://api.github.com/users/${GITHUB_USER}/repos?sort=updated&per_page=100`);
    if (!response.ok) throw new Error(`Status ${response.status}`);
    const all = await response.json();
    const repos = SHOWN_REPOS.length ? all.filter((repo) => SHOWN_REPOS.includes(repo.name)) : all;
    repoList.replaceChildren(...repos.map((repo) => {
      const card = createElement("article", "", "card spot");
      const title = createElement("h3", "");
      const link = createElement("a", repo.name);
      // Nur echte GitHub-Links zulassen (kein "javascript:" o. Ä.)
      if (String(repo.html_url).startsWith("https://github.com/")) link.href = repo.html_url;
      title.append(link);
      card.append(title, createElement("p", repo.description ?? "Code ansehen auf GitHub."));
      if (repo.language) {
        const tags = createElement("ul", "", "tags");
        tags.append(createElement("li", repo.language));
        card.append(tags);
      }
      return card;
    }));
    repoStatus.textContent = repos.length ? "" : "Noch keine öffentlichen Projekte.";
  } catch (error) {
    console.error(error);
    repoList.replaceChildren();
    repoStatus.textContent = "GitHub ist gerade nicht erreichbar. Lade die Seite später neu.";
  }
}
loadRepos();

// ===== Kleine Effekte =====
// Lichtpunkt folgt der Maus
document.addEventListener("pointermove", (event) => {
  const card = event.target.closest(".spot");
  if (!card) return;
  const box = card.getBoundingClientRect();
  card.style.setProperty("--x", `${event.clientX - box.left}px`);
  card.style.setProperty("--y", `${event.clientY - box.top}px`);
});

if ("IntersectionObserver" in window) {
  document.documentElement.classList.add("js");
  // Zeitstrahl zeichnet sich beim Erreichen
  new IntersectionObserver(([entry], observer) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      observer.disconnect();
    }
  }).observe(document.querySelector(".timeline"));

  // Aktuellen Abschnitt in der Navigation markieren
  const spy = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      document.querySelector(`.nav-links a[href="#${entry.target.id}"]`)?.classList.toggle("active", entry.isIntersecting);
    }
  }, { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll("section[id]").forEach((section) => spy.observe(section));
}

// Workflow einmal automatisch zeigen
if (!lessMotion) setTimeout(() => flow.querySelector(".on") || runFlow(), 1200);