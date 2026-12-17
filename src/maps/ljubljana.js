// Hand-picked places on the Ljubljana map that the game and the view need
// (the map itself is baked into ljubljana.data.json, see scripts/ljubljana/).

/** Where things happen, by landmark id. */
export const SPOTS = {
  protest: 'parlament', // Trg republike, in front of the parliament
  holiday: 'presernov', // the city celebrates on Prešernov trg
  start: 'presernov', // the camera and the mayor start here
};

/** The rare visitor with his mare: enters from the north (Dunajska), leaves to the south. */
export const VISITOR = { from: { x: 41, y: 0 }, to: { x: 39, y: 68 } };

/** Camera at the start: zoomed in on the old town, the whole map within panning reach. */
export const CAMERA = { zoom: 1.4 };
