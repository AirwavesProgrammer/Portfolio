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

// Kontaktformular: wird später mit n8n verbunden
document.querySelector("#contact-form").addEventListener("submit", (event) => {
  event.preventDefault();
  document.querySelector("#form-status").textContent =
    "Das Formular ist noch nicht angebunden. Bitte schreib mir per E-Mail.";
});