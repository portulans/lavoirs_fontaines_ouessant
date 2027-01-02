///////////////////// CODE COMMUN AUX PAGES (index.html, donnees.html) ///////////////////////
// Date de dernière mise à jour, fenêtre « À propos » et liste des contributeurs.
// (Code déplacé depuis app.js pour être aussi utilisé par donnees.html.)

/////////// Fonctions et libellés partagés (utilisés aussi par app.js et stats.js) ///////////

const TYPE_LABELS = {
	fontaine: "Fontaine",
	source: "Source",
	lavoir_fontaine: "Lavoir avec fontaine",
	"lavoir en bordure de greve": "Lavoir en bordure de grève",
	aiguade: "Aiguade",
	"doué": "Douet",
	routoir: "Routoir",
	lavoir: "Lavoir",
	lavoir_puits: "Lavoir avec puits",
	abreuvoir: "Abreuvoir",
	mare: "Mare",
	puit: "Puits",
	puits: "Puits",
	"puits sureleve": "Puits surélevé",
	"puits sureleve": "Puits surélevé",
	"puits au sol": "Puits au sol",
	pompe: "Pompe",
	"pompe à eau": "Pompe à eau",
	"pompe manuelle": "Pompe manuelle",
	"autre type de pompe": "Autre type de pompe",
	citerne:"Citerne",
	inconnu: "Type inconnu"
};

function safeText(value, fallback = "Non renseigné") {
	if (value === null || value === undefined) {
		return fallback;
	}
	const text = String(value).trim();
	return text.length ? text : fallback;
}

function normalizeText(value) {
	return safeText(value, "")
		.toLowerCase()
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.trim();
}

function typeLabel(rawType) {
	const directMatch = TYPE_LABELS[rawType];
	if (directMatch) return directMatch;

	const normalizedMatch = TYPE_LABELS[normalizeText(rawType)];
	if (normalizedMatch) return normalizedMatch;

	return safeText(rawType);
}

/////////// Présence d'un point dans les sources (fiche et filtre de la carte, histogramme) ///////////

function isSourcePresent(value) {
	if (value === true) return true;
	if (value === false || value === null || value === undefined) return false;
	if (typeof value === "number") return value === 1;
	if (typeof value === "string") {
		const normalized = normalizeText(value);
		return normalized === "true" || normalized === "1" || normalized === "oui";
	}
	return false;
}

function hasPanelValue(value) {
	if (value === null || value === undefined) return false;
	const text = String(value).trim();
	return text.length > 0;
}

function sourceValueFromProps(props) {
	return hasPanelValue(props?.src_geom)
		? props.src_geom
		: hasPanelValue(props?.source)
			? props.source
			: hasPanelValue(props?.src)
				? props.src
				: null;
}

function mentionsPoullHaFeunteun(props) {
	return normalizeText(sourceValueFromProps(props)).includes("poull ha feunteun");
}

function hasBdTopo(props) {
	return hasPanelValue(props?.identifiant_bdtopo);
}

(function () {
const dateMajElement = document.getElementById("date-maj");
const contributorsContent = document.getElementById("contributors-content");
const aboutDialog = document.getElementById("about-dialog");

/////////// Menu mobile (bouton « hamburger ») ///////////

const siteHeader = document.querySelector(".site-header");
const menuToggle = document.querySelector(".menu-toggle");

function setMenuOpen(open) {
	if (!siteHeader || !menuToggle) return;
	siteHeader.classList.toggle("is-menu-open", open);
	menuToggle.setAttribute("aria-expanded", String(open));
	menuToggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
}

menuToggle?.addEventListener("click", () => {
	setMenuOpen(!siteHeader.classList.contains("is-menu-open"));
});
// Fermer le menu : clic en dehors, touche Échap, ou choix d'une entrée
document.addEventListener("click", (event) => {
	if (siteHeader && !siteHeader.contains(event.target)) setMenuOpen(false);
});
document.addEventListener("keydown", (event) => {
	if (event.key === "Escape" && siteHeader?.classList.contains("is-menu-open")) {
		setMenuOpen(false);
		menuToggle.focus();
	}
});
document.querySelectorAll(".header-nav .header-nav__link").forEach((link) => {
	link.addEventListener("click", () => setMenuOpen(false));
});

/////////// Fenêtre « À propos » ///////////

document.querySelectorAll("[data-open-about]").forEach((button) => {
	button.addEventListener("click", () => aboutDialog?.showModal());
});
document.getElementById("about-dialog-close")?.addEventListener("click", () => aboutDialog?.close());
// Fermer en cliquant sur le fond (en dehors du contenu de la boîte de dialogue)
aboutDialog?.addEventListener("click", (event) => {
	if (event.target === aboutDialog) aboutDialog.close();
});

/////////// Contributeurs ///////////

function renderContributors(entries) {
	if (!contributorsContent) return;
	contributorsContent.innerHTML = "";

	if (!Array.isArray(entries) || entries.length === 0) {
		contributorsContent.textContent = "Aucun contributeur disponible.";
		return;
	}

	const visibleEntries = entries.filter((entry) => {
		if (entry?.display === true) return true;
		if (entry?.display === false) return false;
		return true;
	});

	if (visibleEntries.length === 0) {
		contributorsContent.textContent = "Aucun contributeur à afficher.";
		return;
	}

	const sortedEntries = [...visibleEntries].sort((a, b) => {
		const idA = Number(a?.id);
		const idB = Number(b?.id);
		if (Number.isFinite(idA) && Number.isFinite(idB)) {
			return idA - idB;
		}
		return safeText(a?.name, "").localeCompare(safeText(b?.name, ""), "fr", { sensitivity: "base" });
	});

	const list = document.createElement("ul");
	sortedEntries.forEach((entry) => {
		const item = document.createElement("li");
		const name = safeText(entry?.name, "Nom non renseigné");
		const role = safeText(entry?.role, "");
		item.textContent = role ? `${name} — ${role}` : name;
		list.appendChild(item);
	});

	contributorsContent.appendChild(list);

	const message = document.createElement("p");
	message.className = "references-accordion__note";
	message.textContent = "Vous souhaitez ajouter une information ou une illustration ou alors signaler une erreur ? Contactez-nous";
	contributorsContent.appendChild(message);
}

async function loadContributors() {
	if (!contributorsContent) return;

	try {
		const response = await fetch("./data/contributeurs.json");
		if (!response.ok) {
			throw new Error(`Erreur HTTP ${response.status}`);
		}

		const entries = await response.json();
		renderContributors(entries);
	} catch (error) {
		console.warn("Impossible de charger contributeurs.json", error);
		contributorsContent.textContent = "Impossible de charger les contributeurs.";
	}
}

/////////// Date de dernière mise à jour (dernier commit GitHub) ///////////

function parseGithubRepoFromLocation() {
	const host = window.location.hostname || "";
	if (!host.endsWith(".github.io")) {
		return null;
	}

	const owner = host.replace(/\.github\.io$/i, "").trim();
	const repo = (window.location.pathname || "")
		.split("/")
		.filter(Boolean)[0] || "";

	if (!owner || !repo) {
		return null;
	}

	return { owner, repo };
}

function formatFrenchDateTime(isoDate) {
	const date = new Date(isoDate);
	if (!Number.isFinite(date.getTime())) {
		return null;
	}

	const datePart = new Intl.DateTimeFormat("fr-FR", {
		day: "2-digit",
		month: "long",
		year: "numeric",
		timeZone: "Europe/Paris"
	}).format(date);

	const timePart = new Intl.DateTimeFormat("fr-FR", {
		hour: "2-digit",
		minute: "2-digit",
		hour12: false,
		timeZone: "Europe/Paris"
	}).format(date);

	return `${datePart} à ${timePart}`;
}

// Cloudflare : version.json est généré au build par scripts/build-cloudflare.sh
async function updateDateMajFromBuild() {
	if (!dateMajElement) return false;

	try {
		const response = await fetch("./version.json", { cache: "no-cache" });
		if (!response.ok) return false;

		const info = await response.json();
		const formattedDate = formatFrenchDateTime(info?.lastUpdate);
		if (!formattedDate) return false;

		dateMajElement.textContent = formattedDate;
		return true;
	} catch {
		return false;
	}
}

async function updateDateMaj() {
	if (await updateDateMajFromBuild()) return;
	await updateDateMajFromGithub();
}

async function updateDateMajFromGithub() {
	if (!dateMajElement) return;

	const repoFromUrl = parseGithubRepoFromLocation();
	if (!repoFromUrl) {
		return;
	}

	const commitsUrl =
		`https://api.github.com/repos/${repoFromUrl.owner}/${repoFromUrl.repo}/commits` +
		`?per_page=1`;

	try {
		const response = await fetch(commitsUrl, {
			headers: { Accept: "application/vnd.github+json" }
		});
		if (!response.ok) {
			throw new Error(`Erreur HTTP ${response.status}`);
		}

		const commits = await response.json();
		if (!Array.isArray(commits) || commits.length === 0) {
			return;
		}

		const lastCommitDate = commits[0]?.commit?.committer?.date || commits[0]?.commit?.author?.date;
		const formattedDate = formatFrenchDateTime(lastCommitDate);
		if (formattedDate) {
			dateMajElement.textContent = formattedDate;
		}
	} catch (error) {
		console.warn("Impossible de mettre à jour automatiquement la date de mise à jour", error);
	}
}

updateDateMaj();
loadContributors();
})();
