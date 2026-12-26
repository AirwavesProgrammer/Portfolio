// Hier deinen GitHub-Benutzernamen eintragen
const GITHUB_USER = "AirwavesProgrammer";

const repoList = document.querySelector("#repo-list");
const repoStatus = document.querySelector("#repo-status");

// Erstellt ein HTML-Element mit Text (textContent ist sicher gegen eingeschleusten Code)
function createElement(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

async function loadRepos() {
  try {
    const response = await fetch(`https://api.github.com/users/${GITHUB_USER}/repos?sort=updated&per_page=6`);
    if (!response.ok) throw new Error(`Status ${response.status}`);
    const repos = await response.json();

    for (const repo of repos) {
      const card = createElement("article", "", "card");
      const link = createElement("a", repo.name);
      link.href = repo.html_url;
      const title = createElement("h3", "");
      title.append(link);
      card.append(
        title,
        createElement("p", repo.description ?? "Noch keine Beschreibung."),
        createElement("p", repo.language ?? "", "tech")
      );
      repoList.append(card);
    }
    repoStatus.textContent = repos.length ? "" : "Noch keine öffentlichen Projekte.";
  } catch (error) {
    console.error(error);
    repoStatus.textContent = "Die GitHub-Projekte konnten gerade nicht geladen werden.";
  }
}

loadRepos();

// Kontaktformular: hier die Adresse deines Formulardienstes eintragen (z. B. Formspree)
const FORM_ENDPOINT = "";

const form = document.querySelector("#contact-form");
const formStatus = document.querySelector("#form-status");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!FORM_ENDPOINT) {
    formStatus.textContent = "Das Formular ist noch nicht angebunden.";
    return;
  }
  formStatus.textContent = "Wird gesendet …";
  try {
    const response = await fetch(FORM_ENDPOINT, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" }
    });
    if (!response.ok) throw new Error(`Status ${response.status}`);
    form.reset();
    formStatus.textContent = "Danke, deine Nachricht ist angekommen.";
  } catch (error) {
    console.error(error);
    formStatus.textContent = "Senden fehlgeschlagen. Bitte versuch es später erneut.";
  }
});

const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Abschnitte beim Scrollen einblenden
if ("IntersectionObserver" in window) {
  document.documentElement.classList.add("js");
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.05 });
  document.querySelectorAll(".reveal").forEach((section) => observer.observe(section));
}

// Fortschrittsbalken oben
const progress = document.querySelector(".progress");
window.addEventListener("scroll", () => {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
}, { passive: true });

// Lichtpunkt auf den Karten (funktioniert auch für die GitHub-Karten)
document.addEventListener("pointermove", (event) => {
  const card = event.target.closest(".card");
  if (!card) return;
  const box = card.getBoundingClientRect();
  card.style.setProperty("--x", `${event.clientX - box.left}px`);
  card.style.setProperty("--y", `${event.clientY - box.top}px`);
});

// Schreibmaschinen-Effekt
const words = ["Webentwicklung", "APIs", "Automatisierung", "KI"];
const typed = document.querySelector("#typed");
let word = 0;
let length = words[0].length;
let deleting = true;

function type() {
  length += deleting ? -1 : 1;
  typed.textContent = words[word].slice(0, length);
  let delay = deleting ? 50 : 100;
  if (!deleting && length === words[word].length) {
    deleting = true;
    delay = 1600;
  } else if (deleting && length === 0) {
    deleting = false;
    word = (word + 1) % words.length;
  }
  setTimeout(type, delay);
}

if (!lessMotion) setTimeout(type, 1600);