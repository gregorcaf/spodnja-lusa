// The municipality's name: Ljubljana. Texts never write it directly but use placeholders
// ({obcina}, {obcine}, {obcini}, {obcino}, {Obcina}, {ime}), so every case reads naturally.

const FORMS = {
  obcina: 'Ljubljana',
  Obcina: 'Ljubljana',
  obcine: 'Ljubljane',
  obcini: 'Ljubljani',
  obcino: 'Ljubljano',
  ime: 'Ljubljana',
};

/** All the ways texts refer to the municipality. */
export function municipalityForms() {
  return FORMS;
}

const PLACEHOLDER = /\{(obcina|Obcina|obcine|obcini|obcino|ime)\}/g;

/** Fills {obcina}, {Obcina}, {obcine}, {obcini}, {obcino} and {ime} in a text. */
export function withMunicipality(text) {
  if (typeof text !== 'string' || !text.includes('{')) return text;
  return text.replace(PLACEHOLDER, (_, key) => FORMS[key]);
}

/** Title for the top bar and the browser tab. */
export function municipalityTitle() {
  return 'Mestna občina Ljubljana';
}
