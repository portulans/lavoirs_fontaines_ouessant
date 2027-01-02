///////////////////// TEXTES DU SITE (dossier contenu/) ///////////////////////
// Chaque élément portant un attribut data-contenu="contenu/fichier.md"
// est rempli avec le texte Markdown correspondant, converti en HTML.

(function () {
	// Conversion minimale si la bibliothèque « marked » n'a pas pu être chargée :
	// un paragraphe par bloc de texte, sans mise en forme.
	function plainTextToHtml(markdown) {
		const container = document.createElement("div");
		markdown
			.replace(/<!--[\s\S]*?-->/g, "")
			.split(/\n\s*\n/)
			.map((block) => block.trim())
			.filter(Boolean)
			.forEach((block) => {
				const paragraph = document.createElement("p");
				paragraph.textContent = block;
				container.appendChild(paragraph);
			});
		return container.innerHTML;
	}

	// Décomptes automatiques : {{nb_lavoirs}} et {{nb_fontaines}} dans les textes sont remplacés
	// par le nombre de points de data.geojson (sans ceux marqués « ne_pas_compter »).
	// !! Même règle dans scripts/make-public-version.py (count_points) : le site public ne
	// !! contient qu'une partie des points, ses décomptes sont donc écrits à la publication.
	const COUNT_PLACEHOLDER = /\{\{\s*(nb_lavoirs|nb_fontaines)\s*\}\}/g;
	let countsPromise = null;

	function isLavoirType(type) {
		// Lavoirs de tous types (lavoir_fontaine, lavoir_puits…) et douets
		return type.startsWith("lavoir") || type === "doue" || type === "douet";
	}

	async function fetchCounts() {
		const response = await fetch("./data/data.geojson", { cache: "no-cache" });
		if (!response.ok) {
			throw new Error(`Erreur HTTP ${response.status}`);
		}
		const types = (await response.json()).features
			.map((feature) => feature.properties || {})
			.filter((props) => String(props.ne_pas_compter).trim().toLowerCase() !== "true")
			.map((props) => String(props.type ?? "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
		return {
			nb_lavoirs: types.filter(isLavoirType).length,
			nb_fontaines: types.filter((type) => type === "fontaine").length
		};
	}

	async function fillCounts(markdown) {
		if (markdown.search(COUNT_PLACEHOLDER) === -1) return markdown;
		let counts = {};
		try {
			countsPromise = countsPromise || fetchCounts();
			counts = await countsPromise;
		} catch (error) {
			console.warn("Impossible de calculer les décomptes", error);
		}
		// Données indisponibles : « plusieurs lavoirs » plutôt qu'un repère visible
		return markdown.replace(COUNT_PLACEHOLDER, (match, key) => counts[key] ?? "plusieurs");
	}

	async function loadContenu(element) {
		const url = element.dataset.contenu;
		try {
			const response = await fetch(url, { cache: "no-cache" });
			if (!response.ok) {
				throw new Error(`Erreur HTTP ${response.status}`);
			}
			const markdown = await fillCounts(await response.text());
			element.innerHTML = window.marked
				? window.marked.parse(markdown)
				: plainTextToHtml(markdown);
		} catch (error) {
			console.warn(`Impossible de charger ${url}`, error);
			element.innerHTML = `<p class="contenu__error">Texte indisponible (${url}).</p>`;
		}
	}

	document.querySelectorAll("[data-contenu]").forEach(loadContenu);
})();
