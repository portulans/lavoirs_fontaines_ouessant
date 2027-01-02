///////////////////// QUELQUES CHIFFRES (page donnees.html) ///////////////////////
// Histogrammes Plotly (barres empilées, horizontales sur petit écran : points « à voir » / autres points),
// calculés sur l'ensemble des points. Sur le site public, data.geojson ne contient que les points
// affichés : les comptages de tout l'inventaire (sauf types inconnus) viennent de data/stats.json,
// créé par scripts/make-public-version.py.
// Utilise TYPE_LABELS, typeLabel, safeText et les règles de présence dans les sources
// (isSourcePresent, mentionsPoullHaFeunteun, hasBdTopo) définis dans commun.js.

(function () {
const statsAccordion = document.getElementById("stats-accordion");
const statsTabButtons = Array.from(document.querySelectorAll(".stats-tab[role='tab']"));
const statsTabPanels = Array.from(document.querySelectorAll(".stats-panel[role='tabpanel']"));
const histogramByType = document.getElementById("histogram-by-type");
const histogramByStatut = document.getElementById("histogram-by-statut");
const histogramBySource = document.getElementById("histogram-by-source");
const histogramByPrecision = document.getElementById("histogram-by-precision");

const STATS_CHART_STYLE = {
	// Hauteur totale de chaque histogramme (en pixels, libellés compris)
	height: 600,
	text: "#1c2b36",
	grid: "rgba(28, 43, 54, 0.1)",
	// Couleurs des deux parties de chaque barre
	aVoir: "#3f9e68",
	autres: "#9cc3e0"
};

const STATS_SERIES_LABELS = {
	aVoir: "Points affichés",
	autres: "Autres points inventoriés"
};

function hasPlotly() {
	return typeof window.Plotly !== "undefined" && typeof window.Plotly.react === "function";
}

function getStatsLabel(propertyKey, value) {
	if (propertyKey === "type") {
		return typeLabel(value);
	}

	if (propertyKey === "statut") {
		return safeText(value, "Inconnu");
	}

	return safeText(value, "Inconnu");
}

// Même règle que le filtre « Application publique » de la carte
function isTrueValue(value) {
	return value === true || value === 1 || String(value).trim().toLowerCase() === "true";
}

/////////// 1. Calcul des comptages ///////////

// Compte les points par valeur d'une propriété, en séparant « à voir » / autres.
// Retourne : [{ label: "Lavoir", aVoir: 12, autres: 30 }, ...] trié par total décroissant.
function aggregateByProperty(features, propertyKey) {
	const counts = new Map();

	features.forEach((feature) => {
		const properties = feature?.properties || {};
		const rawValue = safeText(properties[propertyKey], "Inconnu");
		const label = getStatsLabel(propertyKey, rawValue);
		const item = counts.get(label) || { label, aVoir: 0, autres: 0 };
		if (isTrueValue(properties.a_voir)) {
			item.aVoir += 1;
		} else {
			item.autres += 1;
		}
		counts.set(label, item);
	});

	return sortStatsItems(Array.from(counts.values()));
}

// Total décroissant, puis ordre alphabétique
function sortStatsItems(items) {
	return items.sort((a, b) => {
		const totalA = a.aVoir + a.autres;
		const totalB = b.aVoir + b.autres;
		if (totalB !== totalA) {
			return totalB - totalA;
		}
		return a.label.localeCompare(b.label, "fr", { sensitivity: "base" });
	});
}

// Sources de l'histogramme « Par source », dans l'ordre d'affichage.
// Garder la même liste dans scripts/make-public-version.py (STATS_SOURCES).
const STATS_SOURCES = [
	{ label: "Cadastre 1842", isPresent: (props) => isSourcePresent(props.src_c1842) },
	{ label: "Plan 1910", isPresent: (props) => isSourcePresent(props.src_p1910) },
	{ label: "Carte de Poull Ha Feunteun", isPresent: mentionsPoullHaFeunteun },
	{ label: "BD TOPO IGN", isPresent: hasBdTopo }
];

// Compte les points présents dans chaque source. Un point peut être dans plusieurs
// sources : la somme des barres n'est pas le nombre de points.
function aggregateBySource(features) {
	return STATS_SOURCES.map(({ label, isPresent }) => {
		const present = features.map((feature) => feature?.properties || {}).filter(isPresent);
		const aVoir = present.filter((props) => isTrueValue(props.a_voir)).length;
		return { label, aVoir, autres: present.length - aVoir };
	});
}

// Format des statistiques (identique à celui de data/stats.json, où les libellés
// sont les valeurs brutes, ex. « lavoir_fontaine ») :
// {
//   "type":      [{ "label": "Lavoir", "aVoir": 12, "autres": 30 }, ...],
//   "statut":    [{ "label": "Existant", "aVoir": 40, "autres": 20 }, ...],
//   "precision": [{ "label": "exacte", "aVoir": 50, "autres": 39 }, ...],
//   "source":    [{ "label": "Plan 1910", "aVoir": 30, "autres": 20 }, ...],
//   "total":     183
// }
// Calculé uniquement sur data.geojson (lavoirs, fontaines…) : les puits ne sont pas comptés,
// ni les points marqués « ne_pas_compter » (ex. plusieurs hypothèses pour un même lavoir).
function computeStats(allFeatures) {
	const features = allFeatures.filter((feature) => !isTrueValue(feature?.properties?.ne_pas_compter));
	return {
		type: aggregateByProperty(features, "type"),
		statut: aggregateByProperty(features, "statut"),
		precision: aggregateByProperty(features, "precision_geom"),
		source: aggregateBySource(features),
		total: features.length
	};
}

/////////// 2. Affichage (barres empilées) ///////////

// Nombre de caractères maximum par ligne pour les libellés (penchés) sous les barres :
// au-delà, le libellé passe sur deux lignes pour ne pas déborder du cadre
const STATS_LABEL_MAX_CHARS = 18;

// Coupe un libellé long sur plusieurs lignes (aux espaces) pour qu'il tienne sous sa barre
function wrapStatsLabel(label, maxChars = STATS_LABEL_MAX_CHARS) {
	const words = String(label).split(/\s+/);
	const lines = [];
	let current = "";
	words.forEach((word) => {
		if (current && (current + " " + word).length > maxChars) {
			lines.push(current);
			current = word;
		} else {
			current = current ? `${current} ${word}` : word;
		}
	});
	if (current) lines.push(current);
	return lines.join("<br>");
}

// Petit écran (même seuil que style.css) : barres horizontales, pour que les libellés
// aient chacun leur ligne au lieu de se chevaucher
const statsNarrowScreen = window.matchMedia("(max-width: 620px)");

// titleDetail : texte entre parenthèses dans le titre (par défaut, la somme des barres)
function renderStatsHistogram(container, items, chartTitle, titleDetail) {
	if (!container) return;

	if (!hasPlotly()) {
		container.innerHTML = "<p>Plotly n'est pas disponible pour afficher cet histogramme.</p>";
		return;
	}

	if (!Array.isArray(items) || items.length === 0) {
		container.innerHTML = "<p>Aucune donnée à afficher.</p>";
		return;
	}

	const labels = items.map((item) => item.label);
	const totals = items.map((item) => (item.aVoir || 0) + (item.autres || 0));
	const grandTotal = totals.reduce((sum, value) => sum + value, 0);

	const horizontal = statsNarrowScreen.matches;

	const makeTrace = (key) => {
		const values = items.map((item) => item[key] || 0);
		return {
			type: "bar",
			orientation: horizontal ? "h" : "v",
			name: STATS_SERIES_LABELS[key],
			x: horizontal ? values : labels,
			y: horizontal ? labels : values,
			marker: { color: STATS_CHART_STYLE[key] },
			hovertemplate: `${horizontal ? "%{y}<br>%{x}" : "%{x}<br>%{y}"} ${STATS_SERIES_LABELS[key].toLowerCase()}<extra></extra>`
		};
	};

	// Total affiché au bout de chaque barre (au-dessus, ou à droite si elles sont horizontales)
	const totalAnnotations = labels.map((label, index) => ({
		...(horizontal
			? { x: totals[index], y: label, xanchor: "left", xshift: 2 }
			: { x: label, y: totals[index], yanchor: "bottom", yshift: 2 }),
		text: String(totals[index]),
		showarrow: false,
		font: { size: 12, color: STATS_CHART_STYLE.text }
	}));

	const labelAxis = {
		automargin: true,
		// Les libellés les plus longs sont coupés en deux lignes (le survol garde le nom complet)
		tickmode: "array",
		tickvals: labels,
		ticktext: labels.map((label) => wrapStatsLabel(label)),
		tickfont: { size: 12, color: STATS_CHART_STYLE.text },
		// Vertical : libellés penchés. Horizontal : première barre en haut.
		...(horizontal ? { autorange: "reversed", ticks: "outside", ticklen: 5, tickcolor: "rgba(0,0,0,0)" } : { tickangle: -35 })
	};

	const valueAxis = {
		automargin: true,
		tickformat: ",d",
		showgrid: true,
		gridcolor: STATS_CHART_STYLE.grid,
		zeroline: false,
		title: { text: "Nombre de points", ...(horizontal ? { standoff: 8 } : {}) }
	};

	window.Plotly.react(
		container,
		[makeTrace("aVoir"), makeTrace("autres")],
		{
			title: {
				text: `${chartTitle} (${titleDetail ?? grandTotal})`,
				font: { size: 15, color: STATS_CHART_STYLE.text },
				x: 0,
				xanchor: "left",
				// Titre collé en haut du cadre…
				yref: "container",
				y: 0.98,
				yanchor: "top"
			},
			barmode: "stack",
			bargap: 0.25,
			annotations: totalAnnotations,
			// …et légende sur sa propre ligne, juste au-dessus des barres
			legend: {
				orientation: "h",
				// Petit écran : aligné sur le bord du cadre (une entrée par ligne si la place manque)
				xref: horizontal ? "container" : "paper",
				x: 0,
				xanchor: "left",
				y: 1,
				yanchor: "bottom",
				traceorder: "normal",
				font: { size: 14, color: STATS_CHART_STYLE.text },
				// Largeur du texte de chaque entrée (en pixels) : doit dépasser le libellé le plus long
				// (« Autres points inventoriés »), sinon il est tronqué
				entrywidthmode: "pixels",
				entrywidth: 170
			},
			paper_bgcolor: "rgba(0,0,0,0)",
			plot_bgcolor: "rgba(0,0,0,0)",
			// Vertical : marges réservées aux libellés penchés (bas) et à leur débord vers la gauche.
			// Horizontal : marges fixes (autoexpand: false), la gauche laisse la place d'un libellé
			// de STATS_LABEL_MAX_CHARS caractères ; sinon Plotly réduit trop les barres.
			margin: horizontal ? { t: 90, r: 30, b: 60, l: 120, autoexpand: false } : { t: 80, r: 20, b: 130, l: 90 },
			height: STATS_CHART_STYLE.height,
			autosize: true,
			xaxis: horizontal ? valueAxis : labelAxis,
			yaxis: horizontal ? labelAxis : valueAxis,
			font: {
				// Guillemets obligatoires autour d'un nom contenant un chiffre : sans eux, le navigateur
				// ignore la police et la légende, mal mesurée, est tronquée
				family: "'Source Sans 3', 'Segoe UI', sans-serif",
				color: STATS_CHART_STYLE.text,
				size: 12
			}
		},
		{
			responsive: true,
			displayModeBar: false
		}
	);
}

function renderStats(stats) {
	renderStatsHistogram(histogramByType, stats?.type, "Répartition par type");
	renderStatsHistogram(histogramByStatut, stats?.statut, "Répartition par statut");
	renderStatsHistogram(histogramBySource, stats?.source, "Points par source", `sur ${stats?.total} points`);
	if (histogramByPrecision) {
		renderStatsHistogram(histogramByPrecision, stats?.precision, "Répartition par précision");
	}
}

function getActiveStatsTabButton() {
	return statsTabButtons.find((button) => button.getAttribute("aria-selected") === "true") || statsTabButtons[0] || null;
}

function getStatsPanelByButton(button) {
	if (!button) return null;
	const panelId = button.getAttribute("aria-controls");
	if (!panelId) return null;
	return document.getElementById(panelId);
}

function resizePlotlyInPanel(panel) {
	if (!panel || !hasPlotly()) return;
	const chart = panel.querySelector(".stats-histogram");
	if (!chart) return;
	window.setTimeout(() => {
		window.Plotly.Plots.resize(chart);
	}, 0);
}

function activateStatsTab(targetButton, moveFocus) {
	if (!targetButton) return;

	statsTabButtons.forEach((button) => {
		const isSelected = button === targetButton;
		button.setAttribute("aria-selected", isSelected ? "true" : "false");
		button.setAttribute("tabindex", isSelected ? "0" : "-1");
	});

	statsTabPanels.forEach((panel) => {
		if (!panel) return;
		panel.hidden = true;
	});

	const targetPanel = getStatsPanelByButton(targetButton);
	if (targetPanel) {
		targetPanel.hidden = false;
		resizePlotlyInPanel(targetPanel);
	}

	if (moveFocus) {
		targetButton.focus();
	}
}

function setupStatsTabs() {
	if (!statsTabButtons.length || !statsTabPanels.length) return;

	statsTabButtons.forEach((button, index) => {
		button.addEventListener("click", () => {
			activateStatsTab(button, false);
		});

		button.addEventListener("keydown", (event) => {
			const lastIndex = statsTabButtons.length - 1;
			let nextIndex = index;

			if (event.key === "ArrowRight") {
				nextIndex = index === lastIndex ? 0 : index + 1;
			} else if (event.key === "ArrowLeft") {
				nextIndex = index === 0 ? lastIndex : index - 1;
			} else if (event.key === "Home") {
				nextIndex = 0;
			} else if (event.key === "End") {
				nextIndex = lastIndex;
			} else {
				return;
			}

			event.preventDefault();
			activateStatsTab(statsTabButtons[nextIndex], true);
		});
	});

	activateStatsTab(getActiveStatsTabButton(), false);

	if (statsAccordion) {
		statsAccordion.addEventListener("toggle", () => {
			if (!statsAccordion.open) return;
			const activeButton = getActiveStatsTabButton();
			const activePanel = getStatsPanelByButton(activeButton);
			resizePlotlyInPanel(activePanel);
		});
	}

	window.addEventListener("resize", () => {
		const activeButton = getActiveStatsTabButton();
		const activePanel = getStatsPanelByButton(activeButton);
		resizePlotlyInPanel(activePanel);
	});
}

setupStatsTabs();

/////////// Chargement des points (lavoirs, fontaines… ; sans les puits) ///////////

async function fetchGeojsonFeatures(url) {
	const response = await fetch(url);
	if (!response.ok) {
		throw new Error(`Erreur HTTP ${response.status}`);
	}
	const geojson = await response.json();
	return Array.isArray(geojson.features) ? geojson.features : [];
}

// Site public : comptages déjà faits, il reste à traduire et trier les libellés
async function fetchPublicStats() {
	const response = await fetch("./data/stats.json");
	if (!response.ok) {
		throw new Error(`Erreur HTTP ${response.status}`);
	}
	const stats = await response.json();
	const prepare = (items, propertyKey) =>
		sortStatsItems(items.map((item) => ({ ...item, label: getStatsLabel(propertyKey, item.label) })));
	return {
		...stats,
		type: prepare(stats.type, "type"),
		statut: prepare(stats.statut, "statut"),
		precision: prepare(stats.precision, "precision_geom")
	};
}

async function loadStats() {
	// Site public : seul l'histogramme par type est présent (scripts/make-public-version.py)
	if (!histogramByType) return;
	try {
		const stats = document.body.dataset.site === "public"
			? await fetchPublicStats()
			: computeStats(await fetchGeojsonFeatures("./data/data.geojson"));
		// Attendre la police du site : sinon Plotly mesure la légende avec une police
		// de remplacement plus étroite et la fin des textes est tronquée
		if (document.fonts?.ready) {
			await document.fonts.ready;
		}
		renderStats(stats);
		// Passage petit écran <-> grand écran (rotation du téléphone, fenêtre redimensionnée)
		statsNarrowScreen.addEventListener("change", () => {
			renderStats(stats);
			resizePlotlyInPanel(getStatsPanelByButton(getActiveStatsTabButton()));
		});
	} catch (error) {
		console.warn("Impossible de charger les données pour les chiffres", error);
		histogramByType.innerHTML = "<p>Impossible de charger les données.</p>";
		histogramByStatut.innerHTML = "<p>Impossible de charger les données.</p>";
		if (histogramBySource) {
			histogramBySource.innerHTML = "<p>Impossible de charger les données.</p>";
		}
	}
}

loadStats();
})();
