// Clothes of the citizens under an evil god: everybody wears another night. The drawn cold dress is night blue with silver for all; here its cloth, linen and silver change
// from one set of colours (cast.js slot) to the next, by one sum for the people from near (figures.js) and from afar (far.js), so nobody changes the clothes on the way.
// Priests, soldiers and people of the story keep the drawn dress with its silver, but what is night blue there turns into wet black: evil is black, silver and gold.

/** Eight cloths from black over coal, anthracite and slate to smoke, one with a breath of violet, as they look on average (sRGB): told apart by light and dark, none of them blue */
export const NIGHTS = ['#2b2a2d', '#111113', '#4a4b4e', '#58595b', '#423e49', '#1d1d1f', '#353437', '#6a6b6f'];
/** Share of the light of aprons, shirts and light robes: silver grey … soot */
export const LINENS = [1, 0.5, 0.2, 0.75, 0.09];
/** Hems, belts and embroidery in silver: 1 as drawn, 0 none. On wide light robes it is the robe that grows dark. */
export const SILVERS = [1, 0, 0.45, 0];
/** What the citizens of a set wear; the cloth goes with the one of the good side, so freeSlot() keeps neighbours apart here too. @param {number} slot 0 … cast.js SLOTS − 1 */
export const nightOf = (slot) => ({ cloth: slot % 8, linen: ((slot % 8) * 2 + Math.floor(slot / 8)) % 5, silver: (slot + Math.floor(slot / 8)) % 4 });
/** How far skin and hair of the good side show on the evil one, as a power of the factors */
export const SHOWS = { hair: 0.7, skin: 0.6 };

const lin = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }), f = (x) => x.toFixed(4);
/** Average light of the drawn night blue */
const DRAWN = 0.024;
/** The same for grey wool (Fjell, Ash, robes of Seidin), which is drawn lighter: without it night blue would shine there */
const GREY = 0.05;
/** Black of those who keep the drawn dress: a hint of its folds stays */
export const COAL = '#1a191c';
/** nightWear(colour of the drawn cold dress in linear light, 1 main cloth … 0 other parts, slot or below 0: as drawn, in black) */
export const NIGHT = `
vec3 nightWear(vec3 c, float wool, float slot) {
  float l = dot(c, vec3(0.3, 0.55, 0.15)), top = max(c.b, max(c.r, c.g));
  if (slot < -0.5) { // cloth becomes black, embroidery and linen lose the last blue; leather and the wine red scarf have none
    float navy = smoothstep(0.08, 0.3, (c.b - c.r) / max(top, 0.0005)), ornament = smoothstep(0.05, 0.13, l);
    return mix(c, mix(vec3(${lin(COAL).map(f).join()}) * min(l / ${f(DRAWN)}, 2.2), vec3(l), ornament), navy);
  }
  const vec3 cloths[8] = vec3[8](${NIGHTS.map((h) => `vec3(${lin(h).map(f).join()})`).join()});
  const float linens[5] = float[5](${LINENS.map(f).join()});
  const float silvers[4] = float[4](${SILVERS.map(f).join()});
  int s = int(slot + 0.5); vec3 wear = cloths[s % 8]; float linen = linens[((s % 8) * 2 + s / 8) % 5], silver = silvers[(s + s / 8) % 4];
  float blue = smoothstep(0.2, 0.5, (c.b - c.r) / max(top, 0.0005)), light = smoothstep(0.045, 0.11, l) * (1.0 - 0.35 * blue);
  vec3 cloth = wear * min(l / mix(${f(GREY)}, ${f(DRAWN)}, blue), 1.9 - 0.6 * (1.0 - blue));
  // Linen and silver are drawn with a trace of blue: grey here; leather and skin are warm and stay
  vec3 pale = mix(c, vec3(l), smoothstep(0.02, 0.14, (c.b - c.r) / max(top, 0.0005)));
  vec3 o = mix(pale, cloth, max(blue, wool) * (1.0 - light) * 0.96);
  return mix(o, mix(pale * linen, mix(wear * (0.75 + 1.2 * l), pale, silver), wool), light);
}
`;
