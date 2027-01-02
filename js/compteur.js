///////////////////// COMPTEUR DE VUES (site public uniquement) ///////////////////////
// Signale la page affichée au Worker compteur/index.js, puis affiche le total des vues
// sous les crédits (bas de page et fenêtre « À propos »).
// Aucun cookie, aucun identifiant, rien n'est enregistré dans le navigateur.
// En cas de panne ou de blocage, rien ne s'affiche et le site fonctionne normalement.

(function () {
	// Adresse du Worker, ex. "https://compteur-ouessant.<compte>.workers.dev/"
	// Vide = compteur désactivé. Voir DEPLOY-COMPTEUR.md.
	const COUNTER_URL = "https://compteur-ouessant.jeu-solenn.workers.dev/";

	// Ni la version protégée, ni github.io, ni les essais en local ne sont comptés
	const PUBLIC_HOSTS = ["www.petitpatrimoineouessant.fr", "petitpatrimoineouessant.fr"];

	// !! Même liste dans compteur/index.js
	const PAGES = ["index.html", "donnees.html", "association.html", "mentions-legales.html"];

	if (!COUNTER_URL || !PUBLIC_HOSTS.includes(window.location.hostname)) return;

	// Seul le nom de la page est envoyé, sans les paramètres de l'adresse.
	// « / » = index.html ; GitHub Pages accepte aussi les adresses sans « .html ».
	let page = window.location.pathname.slice(1) || "index.html";
	if (!page.endsWith(".html")) page += ".html";
	if (!PAGES.includes(page)) return;

	function showTotal(total) {
		const text = `${total.toLocaleString("fr-FR")} ${total > 1 ? "pages vues" : "page vue"}`;
		document.querySelectorAll(".doc-credits, .about-dialog__credits").forEach((credits) => {
			const line = document.createElement("p");
			line.className = "view-counter";
			line.textContent = text;
			credits.after(line);
		});
	}

	async function countView() {
		try {
			const response = await fetch(COUNTER_URL, {
				method: "POST",
				body: page,
				credentials: "omit",
				referrerPolicy: "no-referrer"
			});
			if (!response.ok) return;
			const { total } = await response.json();
			if (Number.isFinite(total) && total > 0) showTotal(total);
		} catch {
			// Compteur injoignable ou bloqué : sans conséquence pour le visiteur
		}
	}

	// Page préchargée par le navigateur : ne compter que si elle est vraiment affichée
	if (document.prerendering) {
		document.addEventListener("prerenderingchange", countView, { once: true });
	} else {
		countView();
	}
})();
