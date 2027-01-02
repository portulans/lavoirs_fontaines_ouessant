///////////////////////// MAIN MAP PART //////////////////////////
// Zoom maximal de la carte, commun à toutes les couches (voir js/tiles.js)
const ZOOM_MAX = 22;

const map = L.map("map", {
	maxZoom: ZOOM_MAX,
	zoomControl: true,
	preferCanvas: true,
  fullscreenControl: true,
  fullscreenControlOptions: {
      position: 'topleft',
      // Plein écran sur le bloc carte + légende (et pas seulement la carte)
      fullscreenElement: document.getElementById('map-column') || false
  },
});

L.control.locate({
    setViw:true,
    strings: {
    title: "Me situer sur la carte !"
  }}).addTo(map);
