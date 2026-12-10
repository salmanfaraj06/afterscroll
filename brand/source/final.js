// Afterscroll final mark: the tied ring. 200×200 artboard.
const I='#141011',T='#ff4a1c',C='#2233ff',Y='#ffd23f',P='#f3efe6',W='#ffffff';
// Bow drawn horizontally around (0,0); s = loop half-width. Loops pinch to a waist at the knot.
function bow0(s, fill, tails = true, counters = true, hole = null) {
  // loop: teardrop from the knot out to one side; counter = small inner opening
  const L = (d) => `M0 ${-s * .2}C${d * s * .32} ${-s * .98} ${d * s * 1.14} ${-s * .9} ${d * s * 1.1} ${-s * .06}C${d * s * 1.07} ${s * .62} ${d * s * .38} ${s * .52} 0 ${s * .2}Z`;
  const Cn = (d) => `M${d * s * .42} ${-s * .14}C${d * s * .56} ${-s * .5} ${d * s * .86} ${-s * .46} ${d * s * .84} ${-s * .08}C${d * s * .82} ${s * .2} ${d * s * .58} ${s * .18} ${d * s * .42} ${-s * .14}Z`;
  const t = (d) => { const w = s * .36, x0 = d * s * .02, y0 = -s * .05, x1 = d * s * .66, y1 = s * .86;
    const L2 = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L2, uy = (y1 - y0) / L2, px = -uy * w / 2, py = ux * w / 2;
    const P = (x, y) => `${x.toFixed(2)} ${y.toFixed(2)}`;
    return `M${P(x0 + px, y0 + py)}L${P(x1 + px, y1 + py)}L${P(x1 - ux * w * .5, y1 - uy * w * .5)}L${P(x1 - px, y1 - py)}L${P(x0 - px, y0 - py)}Z`; };
  const loops = `${L(-1)} ${L(1)}`;
  return `${tails ? `<path d="${t(-1)} ${t(1)}" fill="${fill}"/>` : ''}<path d="${loops}" fill="${fill}"/>${counters && hole ? `<path d="${Cn(-1)} ${Cn(1)}" fill="${hole}"/>` : ''}<rect x="${-s * .29}" y="${-s * .36}" width="${s * .58}" height="${s * .72}" rx="${s * .17}" fill="${fill}"/>`;
}
// The knocked-out bow: the same bow, grown by a gap in the ground colour, then the bow on top.
function tiedBow(x, y, rot, s, bowCol, ground, gap, tails, counters = true) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><g stroke="${ground}" stroke-width="${gap * 2}" stroke-linejoin="round">${bow0(s, ground, tails, false)}</g>${bow0(s, bowCol, tails, counters, ground)}</g>`;
}
const K = { cx: 100, cy: 88, r: 56 };
const at = (deg) => [K.cx + K.r * Math.cos(deg * Math.PI / 180), K.cy + K.r * Math.sin(deg * Math.PI / 180)];
const [bx, by] = at(120); // 7 o'clock
const MARK = {
  main: (ring = I, bow = Y, ground = T) => `<circle cx="${K.cx}" cy="${K.cy}" r="${K.r}" fill="none" stroke="${ring}" stroke-width="28"/>${tiedBow(bx, by, 30, 34, bow, ground, 10, true)}`,
  small: (ring = I, bow = Y, ground = T) => `<circle cx="100" cy="96" r="58" fill="none" stroke="${ring}" stroke-width="34"/>${tiedBow(100 + 58 * Math.cos(2.0944), 96 + 58 * Math.sin(2.0944), 30, 40, bow, ground, 12, false, false)}`,
  bare: (ring = I) => `<circle cx="100" cy="100" r="58" fill="none" stroke="${ring}" stroke-width="30"/>`,
};
// 16px favicon, built on the pixel grid (viewBox 16).
const FAV = (ring = I, bow = Y, ground = T) => `<rect width="16" height="16" rx="3.5" fill="${ground}"/><circle cx="8.5" cy="7" r="5.5" fill="none" stroke="${ring}" stroke-width="3"/><g transform="rotate(30 4.6 11)"><rect x="1.3" y="8.6" width="7" height="5" rx="2" fill="${ground}"/><rect x="1.8" y="9" width="3" height="4" rx="1.2" fill="${bow}"/><rect x="5.2" y="9" width="3" height="4" rx="1.2" fill="${bow}"/><rect x="4.1" y="9.8" width="1.6" height="2.4" rx=".6" fill="${bow}"/></g>`;

// ---- Round 7: upright bow variants ----
const V = {
  // badge: ring + disc at 4:30 holding an upright bow (the "add story" spot)
  badge: (ring = I, bow = I, disc = Y, ground = T, s = 26) => { const x = 100 + 60 * Math.cos(Math.PI / 4), y = 96 + 60 * Math.sin(Math.PI / 4);
    return `<circle cx="96" cy="92" r="58" fill="none" stroke="${ring}" stroke-width="28"/><circle cx="${x}" cy="${y}" r="${s * 1.55 + 9}" fill="${ground}"/><circle cx="${x}" cy="${y}" r="${s * 1.55}" fill="${disc}"/><g transform="translate(${x} ${y - s * .08})">${bow0(s, bow, false, true, disc)}</g>`; },
  badgeTails: (ring = I, bow = I, disc = Y, ground = T, s = 24) => { const x = 100 + 60 * Math.cos(Math.PI / 4), y = 96 + 60 * Math.sin(Math.PI / 4);
    return `<circle cx="96" cy="92" r="58" fill="none" stroke="${ring}" stroke-width="28"/><circle cx="${x}" cy="${y}" r="${s * 1.65 + 9}" fill="${ground}"/><circle cx="${x}" cy="${y}" r="${s * 1.65}" fill="${disc}"/><g transform="translate(${x} ${y - s * .25})">${bow0(s, bow, true, true, disc)}</g>`; },
  foot: (ring = I, bow = Y, ground = T) => `<circle cx="100" cy="88" r="56" fill="none" stroke="${ring}" stroke-width="28"/>${tiedBow(100, 144, 0, 36, bow, ground, 10, true)}`,
  corner: (ring = I, bow = Y, ground = T) => `<circle cx="96" cy="100" r="56" fill="none" stroke="${ring}" stroke-width="28"/>${tiedBow(96 + 56 * Math.cos(-Math.PI / 4), 100 + 56 * Math.sin(-Math.PI / 4), 0, 34, bow, ground, 10, true)}`,
};

// ---- FINAL (round 8) ----
const FINAL = {
  ring: { cx: 100, cy: 88, r: 56, w: 28 },
  bow: { x: 100, y: 144, s: 36, gap: 10 },
  main: (ring = I, bow = Y, ground = T) => V.foot(ring, bow, ground),
  small: (ring = I, bow = Y, ground = T) => `<circle cx="100" cy="86" r="56" fill="none" stroke="${ring}" stroke-width="34"/>${tiedBow(100, 146, 0, 44, bow, ground, 12, false, false)}`,
  bare: (ring = I) => `<circle cx="100" cy="100" r="56" fill="none" stroke="${ring}" stroke-width="28"/>`,
  fav: (ring = I, bow = Y, ground = T) => `<rect width="16" height="16" rx="3.6" fill="${ground}"/><circle cx="8" cy="7" r="4.4" fill="none" stroke="${ring}" stroke-width="2.6"/><rect x="2.6" y="9.4" width="10.8" height="5" rx="2.2" fill="${ground}"/><path d="M8 11.9 3.4 9.9v4.1zM8 11.9l4.6-2v4.1z" fill="${bow}" stroke="${bow}" stroke-width="1" stroke-linejoin="round"/><rect x="7" y="10.7" width="2" height="2.5" rx=".7" fill="${bow}"/>`,
};
const OFF = (deg, s, sw = 30, tails = true, counters = true, cx = 104, cy = 92, r = 56) => (ring = I, bow = Y, ground = T) => { const a = deg * Math.PI / 180;
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${ring}" stroke-width="${sw}"/>${tiedBow(cx + r * Math.cos(a), cy + r * Math.sin(a), 0, s, bow, ground, 10, tails, counters)}`; };
