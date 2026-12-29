// Portraits for the choice of the creature: the only place that knows the files. They are illustrations; other ones (or pictures of the models) go in here:
// two pictures per species, good and evil, 384 x 640, lying on each other, made by scripts/key/beasts.py (list of sources and boxes at its top).
/** @param {string} base of the page @param {string} species @param {'good'|'evil'} side @param {'avif'|'webp'} type */
export const portrait = (base, species, side, type) => `${base}brand/beasts/${species}-${side}.${type}`;
