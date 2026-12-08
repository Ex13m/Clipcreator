// ta-nabor-2026/papercraft / scene.js: "Nábor LONG" (3:34) as a paper pop-up film, cut to proto/assets/mix_long.wav.
// One printed book page (a meadow) carries 19 small dioramas ("stations") laid out in a serpentine; each scene of
// v12 (BARS in ../scripts/build_long.mjs -> timing.js) is one station: its pieces rise on hinges after the bar line,
// the camera works the shot, then the pieces fold flat and the camera cranes on to the next station on the next bar.
// Brand titles = cut paper cards on hinges (hud.js), drawn into the same WebGL canvas after the lens.
// harness.js + lib/ = the papercraft kit (MIT) with one local patch (H.onOverlay). Deterministic: fixed clock only.
//
// PAPER SPEC
// BRIEF    TA CZ recruitment promo, same structure/texts as v12, papercraft pop-up; autumn morning trout areas,
//          paper anglers (generic toys), judges' tent, boards, calendar pages, podium, map + flags, rule cards, docs
//          with a red PDF tab, pond dioramas, partner boards, CTA with the round TA logo. 16:9 1920x1080, 30 fps.
// STOCK    smooth cardstock, watercolour ground; brand navy #1c2a5a / red #d42a2a / cream on the printed boards.
// LIGHT    key #ffd6a2 x3.0 left-front ~38 deg up, fill #c8d0d8, leak #8e5634 (warm amber shadows).
// LENS     fov 26, pitch 34-55, focus on the shot target, maxBlur 14 px.
// MOTION   rise ~0.35-1.6 s after each bar line (nearest first), fold flat ~1.1 s before the next, camera crane
//          between stations over [b-0.4, b+0.6]; titles flip in on hinges.
// BANNED   look.md 12, real faces / photos, third-party logos other than v12 partners, fish held in hands.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard, prismFold, paperMaterial } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness } from './harness.js';
import { createHud, BRAND } from './hud.js';
import { SCENES, BEAT, BAR, DUR } from './timing.js';

// ---- 0. fonts + images (the build is synchronous after this) --------------------------------------------------------
await Promise.all(['900 100px Montserrat', '800 100px Montserrat', '600 100px "Source Sans 3"', '400 100px "Source Sans 3"']
  .map((f) => document.fonts.load(f, 'AÁČĎÉĚÍŇÓŘŠŤÚŮÝŽaáčďéěíňóřšťúůýžŁł0123456789')));
const IMG = {};
const IMGS = { ta: 'assets/ta_logo.png', taRound: 'assets/ta_round.png', crs: 'assets/crs.png', hb: 'assets/lg_hb.png', atlas: 'assets/lg_atlas.png', fips: 'assets/lg_fips.png',
  troutshop: 'assets/partners/troutshop.png', activefishing: 'assets/partners/activefishing.png', bosset: 'assets/partners/bosset.png', jigovky: 'assets/partners/jigovky.png',
  moonky: 'assets/partners/moonky.png', velkaryba: 'assets/partners/velkaryba.png', libechov: 'assets/partners/libechov.png', klonowiec: 'assets/partners/klonowiec.png',
  ghRing: 'assets/gh/ring.png', ghCore: 'assets/gh/core.png', ghWord: 'assets/gh/word-line.png',
  docZR: 'assets/docs/tournament-rules-02.png', docSR: 'assets/docs/competition-rules-2.png', docNR: 'assets/docs/nomination-regulations-2.png', docKZ: 'assets/docs/codex-2.png' };
await Promise.all(Object.entries(IMGS).map(([k, src]) => new Promise((res) => { const im = new Image(); im.onload = () => { IMG[k] = im; res(); }; im.onerror = () => { console.error('image failed: ' + src); res(); }; im.src = src; })));

// the paper billboard's footage (scripts/screen_frames.py): every frame preloaded, swapped on the fixed clock
const SCREEN = await (await fetch('assets/screen/index.json')).json();
await Promise.all(Object.entries(SCREEN).map(([name, c]) => { c.frames = []; return Promise.all(Array.from({ length: c.n }, (_, i) => new Promise((res) => {
  const im = new Image(); im.onload = () => { c.frames[i] = im; res(); }; im.onerror = () => { console.error('screen frame failed', name, i); res(); }; im.src = `assets/screen/${name}/f${String(i).padStart(3, '0')}.jpg`; }))); }));

// ---- 1. palette -------------------------------------------------------------------------------------------------------
const C = {
  ground: '#d6cba6', wash: '#b6ad84', washB: '#c7bb90', washC: '#d9cca2', path: '#ebdfc4', bankGrass: '#b3ad7f', pageBase: '#d3c89f',
  water: '#3a8c9c', deep: '#276879', rim: '#e2d3ae', foam: '#f3ead6',
  gold: '#e2a634', amber: '#cf7a2e', rust: '#b8552c', olive: '#7d7f3a', pine: '#52704a', pineB: '#456244', blossom: '#f0c4cc', spring: '#9aa858',
  bark: '#efe6d2', trunk: '#6e4428', red: BRAND.red, navy: BRAND.navy, cream: '#f3ead6', paper: '#f7f0e2', ink: '#3a2414', white: '#fbf7ee',
  stone: '#a99a84', wood: '#a26a3e', woodD: '#7a4e30', skin: '#ecc9a2', reed: '#8c8a4a', reedB: '#a69a58', cattail: '#6a3f24', steel: '#9aa0a0', sea: '#9fbcc0',
};

// ---- 2. harness + stations ------------------------------------------------------------------------------------------------
const SP = 72;                                   // station spacing on the page
const slot = (i) => { const row = Math.floor(i / 5), c = i % 5, col = row % 2 ? 4 - c : c; return [(col - 2) * SP, (row - 1.5) * SP]; };
const H = createHarness({
  ground: C.ground, autoOpen: false, roam: true, crossTurn: 40,
  bounds: { x0: -2 * SP - 46, x1: 2 * SP + 46, z0: -1.5 * SP - 46, z1: 1.5 * SP + 42 },
  view: { pitch: 44, dist: 46, target: [slot(0)[0], 1.2, slot(0)[1]] },
  testView: { dist: 30, target: [0, 1.5, 0] },
  light: { key: '#ffd6a2', keyIntensity: 3.0, keyDir: [-0.85, 0.72, 0.6], fill: '#c8d0d8', fillIntensity: 0.8, fillDir: [0.4, 0.5, 1.0],
    sky: '#f2ead8', ground: '#9c8a68', skyIntensity: 0.42, leak: '#8e5634', shadowExtent: 44 },
  lens: { greenDesat: 0.1, focusBand: 0.34, ramp: 0.34, maxBlur: 14, haze: '#d8d2bf', highlightBoost: 0.1 },
});
const THREE = H.THREE, D = P2.draw2;
let rnd = P2.rng(11);
const between = (a, b) => a + rnd() * (b - a);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (u) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(u, 0, 1));

const ST = {};                                   // name -> station
SCENES.forEach((s, i) => { const [x, z] = slot(i); ST[s.name] = { ...s, i, x, z, pieces: [], extra: [], last: i === SCENES.length - 1, vis: null }; });
const STL = SCENES.map((s) => ST[s.name]);

// ---- 3. print helpers (paint space: units, y up) --------------------------------------------------------------------------
function T(g, s, x, y, size, { color = C.navy, weight = 900, align = 'left', family = 'Montserrat', maxW = 0, spacing = 0 } = {}) {
  g.save(); g.translate(x, y); const k = size / 100; g.scale(k, -k);
  g.font = `${weight} 100px ${family.includes(' ') ? `"${family}"` : family}`; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = color;
  if ('letterSpacing' in g) g.letterSpacing = `${spacing}px`;
  if (maxW) { const m = g.measureText(s).width * k; if (m > maxW) g.scale(maxW / m, 1); }
  g.fillText(s, 0, 0); g.restore();
}
function IM(g, im, x, y, w, h) { if (!im) return; g.save(); g.translate(x, y + h); g.scale(1, -1); g.drawImage(im, 0, 0, w, h); g.restore(); }
function fitIM(g, im, cx, cy, bw, bh) { if (!im) return [0, 0]; const s = Math.min(bw / im.naturalWidth, bh / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s; IM(g, im, cx - w / 2, cy - h / 2, w, h); return [w, h]; }
const rrect = (g, x, y, w, h, r = 0) => D.rect(g, x, y, w, h, r);

// a board on legs (or a plain card: legH 0); content(P, box) prints inside the panel
function board(w, h, { legH = 0.9, bg = C.paper, frame = C.wood, rim = 0.16, content = null, round = 0.1, legW = 0.32, inset = 0.9, header = null } = {}) {
  const ax = w / 2 - inset, top = legH + h, pts = [];
  if (legH > 0) pts.push([-ax - legW / 2, 0], [-ax + legW / 2, 0], [-ax + legW / 2, legH], [ax - legW / 2, legH], [ax - legW / 2, 0], [ax + legW / 2, 0], [ax + legW / 2, legH]);
  pts.push([w / 2, legH], [w / 2, top], [-w / 2, top], [-w / 2, legH]);
  if (legH > 0) pts.push([-ax - legW / 2, legH]); else pts.splice(0, 0);
  const cut = P2.roughen(legH > 0 ? pts : [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], rnd, { amp: 0.02 });
  const box = { x0: -w / 2 + rim, y0: legH + rim, w: w - 2 * rim, h: h - 2 * rim };
  const paint = (P) => {
    P.fill(frame); P.felt(0.35);
    P.layer((g) => rrect(g, box.x0, box.y0, box.w, box.h, round), bg, { lip: 0.6, shadow: 0.5 });
    if (header) P.layer((g) => rrect(g, box.x0, box.y0 + box.h - header.h, box.w, header.h, round), header.color, { lip: 0.5, shadow: 0.6 });
    if (content) content(P, box);
    P.innerShade('#3a2010', { alpha: 0.22, blurPx: 8 });
  };
  return [cut, paint];
}

// ---- 4. nature pieces (from papercraft-test) -------------------------------------------------------------------------------
function broadleaf({ h, w, crown, accents, bark = null, lobes = 9 }) {
  const trunkW = Math.max(0.42, w * 0.11), crownY = h * 0.6, ry = h * 0.36;
  const pts = P2.roughen(P2.shape.radial(rnd, { cx: 0, cy: crownY, rx: w / 2, ry, lobes, depth: 0.16, stalk: { w: trunkW, base: 0 } }), rnd);
  const seedL = Math.floor(rnd() * 1e6);
  const paint = (P) => {
    const r = P2.rng(seedL);
    P.gradient(P2.shade(crown, 0.12), P2.shade(crown, -0.14), 0.5); P.felt(0.5);
    P.layer((g) => {
      g.fillStyle = bark || C.trunk;
      P2.fillLimb(g, 0, 0, 0.02 * w, crownY * 0.6, 0.03 * w, crownY + ry * 0.35, trunkW * 1.15, trunkW * 0.45);
      for (let i = 0; i < 6; i++) { const y0 = crownY - ry * 0.4 + i * ry * 0.16, s = i % 2 ? 1 : -1, x1 = s * w * (0.2 + r() * 0.18), y1 = y0 + ry * (0.35 + r() * 0.3); P2.fillLimb(g, 0, y0, s * w * 0.08, y0 + ry * 0.2, x1, y1, trunkW * 0.45, trunkW * 0.16); }
    }, bark || C.trunk, { lip: 0.8 });
    if (bark) P.draw((g) => { g.fillStyle = P2.rgba(C.ink, 0.75); for (let y = 0.25; y < crownY + ry * 0.2; y += 0.38 + r() * 0.3) { const ww = trunkW * (0.35 + r() * 0.45); g.fillRect((r() - 0.5) * trunkW * 0.4 - ww / 2, y, ww, 0.07 + r() * 0.05); } });
    P.layer((g) => { const n = 16 + Math.floor(r() * 8); for (let i = 0; i < n; i++) { const a = r() * 6.283, k = Math.sqrt(0.15 + r() * 0.85) * 0.86; g.fillStyle = i < n * 0.6 ? accents[0] : i < n * 0.9 ? accents[1] : P2.shade(crown, -0.25); P2.fillLeaf(g, Math.cos(a) * w / 2 * k, crownY + Math.sin(a) * ry * k, w / 7.5, a + (r() - 0.5) * 1.2, 0.32); } }, accents[0], { lip: 0.9 });
    P.innerShade(P2.shade(crown, -0.6), { alpha: 0.35, blurPx: 10 });
  };
  return [pts, paint];
}
function conifer({ h, w }) {
  const tiers = 5, trunkH = h * 0.1, pts = [[w * 0.06, 0]];
  const tierY = (k) => trunkH + (h - trunkH) * k / tiers, right = [];
  for (let k = 0; k < tiers; k++) { const hw = w / 2 * (1 - k / tiers * 0.82); right.push([hw, tierY(k)], [hw * 0.42, tierY(k) + (h - trunkH) / tiers * 0.82]); }
  pts.push([w * 0.06, trunkH], ...right, [0, h], ...right.slice().reverse().map(([x, y]) => [-x, y]), [-w * 0.06, trunkH], [-w * 0.06, 0]);
  const outline = P2.roughen(pts, rnd), col = rnd() < 0.5 ? C.pine : C.pineB;
  const paint = (P) => {
    P.gradient(P2.shade(col, 0.08), P2.shade(col, -0.2), 0.3); P.felt(0.45);
    P.layer((g) => { g.fillRect(-w * 0.06, 0, w * 0.12, trunkH * 1.3); }, C.trunk);
    for (let k = 0; k < tiers; k++) {
      const hw = w / 2 * (1 - k / tiers * 0.82), y0 = tierY(k), y1 = y0 + (h - trunkH) / tiers * 1.25;
      P.layer((g) => { g.beginPath(); g.moveTo(-hw * 0.98, y0); for (let s = 0; s <= 6; s++) { const x = -hw + s * hw / 3; g.quadraticCurveTo(x - hw / 6, y0 - 0.12, x, y0 + 0.02); } g.lineTo(0, Math.min(h, y1 + 0.4)); g.closePath(); g.fill(); }, P2.shade(col, 0.04 + k * 0.045), { rim: 0.8, lip: 0.7 });
    }
    P.marks('tick', { color: P2.shade(col, 0.35), alpha: 0.45, size: 0.05, angle: 0.6 });
  };
  return [outline, paint];
}
const mound = (w, h, lobes = 7, depth = 0.18) => P2.roughen(P2.shape.mound(rnd, { w, h, lobes, depth }), rnd);
const tuft = () => [mound(2.6, 1.5, 8, 0.42), (P) => { P.gradient('#a8a066', '#7e7a46', 0.3); P.felt(0.4); P.marks('tick', { color: '#5f5c34', alpha: 0.5, size: 0.12, angle: 0.2 }); P.marks('dot', { color: C.gold, alpha: 0.8, size: 0.06, density: 0.2 }); }];
const rock = () => { const w = between(2.4, 3.6), col = P2.shade(C.stone, (rnd() - 0.5) * 0.12); return [mound(w, w * 0.52, 4, 0.1), (P) => { const { box } = P; P.gradient(P2.shade(col, 0.12), P2.shade(col, -0.15), 0.6); P.felt(0.5);
  P.layer((g) => { g.beginPath(); g.moveTo(box.x0 + box.w * 0.55, box.y0); g.lineTo(box.x1, box.y0); g.lineTo(box.x1, box.y1 * 0.6); g.lineTo(box.x0 + box.w * 0.62, box.y1); g.closePath(); g.fill(); }, P2.shade(col, -0.2), { lip: 0.6 });
  P.layer((g) => { D.ell(g, box.x0 + box.w * 0.35, box.y1 * 0.88, box.w * 0.22, box.h * 0.12); }, '#8a8f52', { lip: 0.7 }); }]; };
function reedsPiece() {
  const n = 7 + Math.floor(rnd() * 3), H0 = between(2.0, 2.7), r = P2.rng(Math.floor(rnd() * 1e6)), blades = [];
  for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.5; blades.push({ x: u * 1.5, a: Math.PI / 2 - u * 1.25 + (r() - 0.5) * 0.2, L: H0 * (0.6 + r() * 0.4) * (1 - Math.abs(u) * 0.5), tail: r() < 0.4 && Math.abs(u) < 0.35 }); }
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(P2.shade(C.reed, -0.12)); D.ell(g, 0, 0.36, 1.1, 0.36);
    for (const b of blades) { g.fillStyle = ink(b.tail ? C.reedB : (b.x > 0 ? C.reed : '#9a9450')); P2.fillLeaf(g, b.x, 0.15, b.L, b.a, 0.15); }
    for (const b of blades) if (b.tail) { const tx = b.x + Math.cos(b.a) * b.L * 0.75, ty = 0.15 + Math.sin(b.a) * b.L * 0.75; g.fillStyle = ink(C.cattail); D.rect(g, tx - 0.13, ty - 0.32, 0.26, 0.55, 0.12); }
  }, { w: 4.2, h: H0 + 0.6, name: 'reeds' });
}

// ---- 5. people & gear (generic paper toys) --------------------------------------------------------------------------------
const JACKETS = ['#6f7a45', C.navy, '#9a5a32', '#8a8058', '#4f6e72', C.red, '#5d6a3a', '#7a6a4a'];
const CAPS = [C.red, '#e8dcc0', C.navy, '#c98a2e', '#4a5a3a', C.cream, C.red, '#2f3a2a'];
// pose: 'fight' (bent rod), 'cast' (rod up and back), 'net' (landing net out to the water), 'stand' (rod upright)
function angler(i, dir = 1, { pose = 'fight', jacket = JACKETS[i % 8], cap = CAPS[i % 8], hair = null, bib = null, small = false } = {}) {
  const bend = 0.75 + (i % 3) * 0.2, vest = i % 2 === 0;
  return P2.drawnPiece((g, ink) => {
    g.save(); g.scale(dir, 1); if (small) { g.translate(-1.2 * 0.18, 0); g.scale(0.82, 0.8); }
    g.fillStyle = ink('#3c4634'); D.rect(g, -1.5, 0.12, 0.27, 1.3, 0.06);
    g.fillStyle = ink('#46523c'); D.rect(g, -1.17, 0.12, 0.27, 1.3, 0.06);
    g.fillStyle = ink('#2d2a22'); D.rect(g, -1.56, 0, 0.4, 0.2, 0.06); D.rect(g, -1.22, 0, 0.44, 0.2, 0.06);
    if (hair) { g.fillStyle = ink(hair); D.ell(g, -1.48, 2.3, 0.2, 0.42); }                   // a ponytail
    g.fillStyle = ink(jacket); D.rect(g, -1.64, 1.22, 0.72, 1.06, 0.2);
    if (vest) { g.fillStyle = ink(P2.mix(jacket, '#d8c8a0', 0.45)); D.rect(g, -1.5, 1.35, 0.46, 0.7, 0.1); }
    if (bib) { g.fillStyle = ink(C.white); D.rect(g, -1.45, 1.45, 0.42, 0.42, 0.05); g.fillStyle = ink(bib, 'print'); D.ell(g, -1.24, 1.66, 0.12, 0.12); }
    g.fillStyle = ink(C.skin); D.ell(g, -1.26, 2.52, 0.25, 0.27);
    if (hair) { g.fillStyle = ink(hair); D.rect(g, -1.5, 2.55, 0.48, 0.26, 0.12); }
    else { g.fillStyle = ink(cap); D.rect(g, -1.53, 2.62, 0.54, 0.24, 0.11); D.rect(g, -1.08, 2.64, 0.32, 0.08, 0.04); }
    g.fillStyle = ink('#2a1608', 'print'); D.ell(g, -1.12, 2.5, 0.035, 0.045);
    g.fillStyle = ink(P2.shade(jacket, -0.12)); P2.fillLimb(g, -1.3, 2.08, -1.0, 1.95, -0.74, 1.78, 0.22, 0.18);
    g.fillStyle = ink('#2b2218');
    if (pose === 'fight') P2.fillLimb(g, -1.05, 1.52, 0.55 + bend * 0.4, 3.25, 2.25, 2.05 - bend * 0.5, 0.13, 0.07);
    else if (pose === 'cast') P2.fillLimb(g, -1.0, 1.55, -1.5, 2.9, -2.1, 4.2, 0.13, 0.07);
    else if (pose === 'stand') P2.fillLimb(g, -0.78, 0.2, -0.72, 2.4, -0.62, 4.0, 0.12, 0.07);
    else if (pose === 'net') { g.fillStyle = ink('#3a3428'); P2.fillLimb(g, -1.0, 1.6, 0.2, 1.5, 1.6, 0.9, 0.1, 0.09); g.fillStyle = ink('#4c5a42'); D.ell(g, 2.0, 0.7, 0.55, 0.36); }
    if (pose !== 'net') { g.fillStyle = ink('#c9a46a', 'print'); P2.fillLimb(g, -1.05, 1.52, -0.9, 1.66, -0.72, 1.82, 0.13, 0.12); g.fillStyle = ink(C.steel); D.ell(g, -0.86, 1.62, 0.12, 0.1); }
    g.fillStyle = ink(C.skin); D.ell(g, -0.72, 1.8, 0.11, 0.1);
    g.restore();
  }, { w: 5.2, h: 4.4, name: `angler ${i}` });
}
// a front-facing toy figure (rotation scene, podium, groups): rod upright at the side, or arms up
function figure(i, { arms = 'rod', jacket = JACKETS[i % 8], cap = CAPS[i % 8], hair = null, h = 1 } = {}) {
  return P2.drawnPiece((g, ink) => {
    g.save(); g.scale(h, h);
    g.fillStyle = ink('#3c4634'); D.rect(g, -0.36, 0.12, 0.3, 1.25, 0.06); D.rect(g, 0.06, 0.12, 0.3, 1.25, 0.06);
    g.fillStyle = ink('#2d2a22'); D.rect(g, -0.42, 0, 0.38, 0.2, 0.06); D.rect(g, 0.04, 0, 0.38, 0.2, 0.06);
    if (hair) { g.fillStyle = ink(hair); D.rect(g, -0.32, 1.9, 0.64, 0.75, 0.25); }
    g.fillStyle = ink(jacket); D.rect(g, -0.46, 1.18, 0.92, 1.1, 0.22);
    g.fillStyle = ink(P2.shade(jacket, -0.15));
    if (arms === 'up') { P2.fillLimb(g, -0.38, 2.1, -0.75, 2.5, -0.7, 3.05, 0.2, 0.16); P2.fillLimb(g, 0.38, 2.1, 0.75, 2.5, 0.7, 3.05, 0.2, 0.16); g.fillStyle = ink(C.skin); D.ell(g, -0.7, 3.1, 0.11, 0.11); D.ell(g, 0.7, 3.1, 0.11, 0.11); }
    else { P2.fillLimb(g, -0.42, 2.15, -0.6, 1.8, -0.55, 1.4, 0.2, 0.16); P2.fillLimb(g, 0.42, 2.15, 0.6, 1.8, 0.58, 1.45, 0.2, 0.16); g.fillStyle = ink(C.skin); D.ell(g, -0.55, 1.36, 0.1, 0.1); D.ell(g, 0.58, 1.4, 0.1, 0.1); }
    if (arms === 'rod') { g.fillStyle = ink('#2b2218'); P2.fillLimb(g, 0.62, 0.3, 0.66, 2.4, 0.75, 4.1, 0.11, 0.06); g.fillStyle = ink(C.steel); D.ell(g, 0.55, 1.2, 0.12, 0.1); }
    g.fillStyle = ink(C.skin); D.ell(g, 0, 2.55, 0.29, 0.31);
    if (hair) { g.fillStyle = ink(hair); D.rect(g, -0.3, 2.62, 0.6, 0.3, 0.14); }
    else { g.fillStyle = ink(cap); D.rect(g, -0.31, 2.66, 0.62, 0.26, 0.12); D.rect(g, -0.34, 2.64, 0.68, 0.08, 0.04); }
    g.fillStyle = ink('#2a1608', 'print'); D.ell(g, -0.1, 2.52, 0.035, 0.045); D.ell(g, 0.1, 2.52, 0.035, 0.045);
    g.fillStyle = ink(P2.mix(jacket, '#f3ead6', 0.55), 'print'); D.rect(g, -0.06, 1.25, 0.12, 0.95);
    g.restore();
  }, { w: 2.4 * h, h: (arms === 'rod' ? 4.3 : 3.4) * h, name: `figure ${i}` });
}
const pegPost = (i, num = null) => board(1.0, 0.7, { legH: 0.9, legW: 0.22, inset: 0.5, frame: '#9a6a40', bg: C.paper, rim: 0.08, content: num == null ? (P, b) => P.draw((g) => { g.fillStyle = i % 2 ? C.navy : C.red; D.ell(g, 0, b.y0 + b.h / 2, 0.14, 0.14); }) : (P, b) => P.draw((g) => T(g, String(num), 0, b.y0 + 0.11, 0.42, { align: 'center', color: i % 2 ? C.navy : C.red })) });
const net = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink('#3a3428'); P2.fillLimb(g, -1.1, 0.05, -0.4, 0.9, 0.25, 1.55, 0.1, 0.09);
  g.fillStyle = ink('#4c5a42'); D.ell(g, 0.6, 1.78, 0.52, 0.42);
  g.strokeStyle = P2.rgba('#e8dcc0', 0.55); g.lineWidth = 0.035;
  for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(0.6 + k * 0.14 - 0.3, 1.4); g.lineTo(0.6 + k * 0.14 + 0.3, 2.15); g.stroke(); g.beginPath(); g.moveTo(0.6 + k * 0.14 + 0.3, 1.4); g.lineTo(0.6 + k * 0.14 - 0.3, 2.15); g.stroke(); }
}, { w: 2.5, h: 2.3, name: 'net' });
const bucket = (col) => P2.drawnPiece((g, ink) => { g.fillStyle = ink(col); D.poly(g, [[-0.42, 0], [0.42, 0], [0.5, 0.82], [-0.5, 0.82]]); g.fillStyle = ink(P2.shade(col, -0.25)); D.rect(g, -0.52, 0.72, 1.04, 0.14, 0.04); g.fillStyle = ink(C.cream, 'print'); D.rect(g, -0.44, 0.3, 0.88, 0.1); }, { w: 1.2, h: 0.95, name: 'bucket' });
const tackle = (col) => P2.drawnPiece((g, ink) => { g.fillStyle = ink(col); D.rect(g, -0.7, 0, 1.4, 0.7, 0.08); g.fillStyle = ink(P2.shade(col, -0.25)); D.rect(g, -0.72, 0.58, 1.44, 0.18, 0.05); g.fillStyle = ink('#d9c27a', 'print'); D.rect(g, -0.1, 0.42, 0.2, 0.14, 0.03); }, { w: 1.6, h: 0.9, name: 'tackle box' });
const stool = () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#6a6a5a'); P2.fillLimb(g, -0.45, 0, -0.1, 0.4, 0.4, 0.75, 0.08, 0.08); P2.fillLimb(g, 0.45, 0, 0.1, 0.4, -0.4, 0.75, 0.08, 0.08); g.fillStyle = ink('#3f5a4a'); D.rect(g, -0.55, 0.7, 1.1, 0.16, 0.05); }, { w: 1.3, h: 0.95, name: 'stool' });
const flagPole = (k) => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink('#8a6a48'); D.rect(g, -0.08, 0, 0.16, 4.3, 0.06);
  const [a, b] = [[C.red, C.navy], [C.navy, C.red], [C.red, '#e6d8bc']][k % 3];
  g.fillStyle = ink('#e6d8bc'); D.poly(g, [[0.0, 3.25], [1.8, 3.72], [0.0, 4.2]]);
  g.fillStyle = ink(a); D.poly(g, [[0.0, 3.25], [1.8, 3.72], [0.0, 3.56]]);
  g.fillStyle = ink(b); D.poly(g, [[0.0, 3.88], [1.8, 3.72], [0.0, 4.2]]);
  g.fillStyle = ink('#c99a4a'); D.ell(g, 0, 4.32, 0.14, 0.14);
}, { w: 3.8, h: 4.5, name: 'flag' });
// national flags (rectangular, printed on the cut): cz, pl, sk, jp, de, at, it, hu, si, fr
function nationFlag(code, { pole = 4.4, fw = 2.2 } = {}) {
  const fh = fw * 0.66, y0 = pole - fh, pts = P2.roughen([[-0.09, 0], [0.09, 0], [0.09, y0], [fw, y0], [fw, pole], [-0.09, pole + 0.12], [-0.09, 0]].slice(0, 6), rnd, { amp: 0.01 });
  const paint = (P) => {
    P.fill('#8a6a48'); P.felt(0.3);
    P.layer((g) => {
      const x0 = 0.09, w = fw - 0.09, hh = fh, tri = (c) => { g.fillStyle = c; D.poly(g, [[x0, y0], [x0 + w * 0.5, y0 + hh / 2], [x0, pole]]); };
      const hs = (cols) => cols.forEach((c, k) => { g.fillStyle = c; g.fillRect(x0, pole - hh * (k + 1) / cols.length, w, hh / cols.length + 0.01); });
      const vs = (cols) => cols.forEach((c, k) => { g.fillStyle = c; g.fillRect(x0 + w * k / cols.length, y0, w / cols.length + 0.01, hh); });
      if (code === 'cz') { hs(['#f7f2ea', '#d7141a']); tri('#11457e'); }
      else if (code === 'pl') hs(['#f7f2ea', '#dc143c']);
      else if (code === 'sk') { hs(['#f7f2ea', '#0b4ea2', '#ee1c25']); g.fillStyle = '#ee1c25'; D.rect(g, x0 + w * 0.2, y0 + hh * 0.22, w * 0.22, hh * 0.5, 0.08); g.fillStyle = '#f7f2ea'; g.fillRect(x0 + w * 0.3, y0 + hh * 0.3, w * 0.03, hh * 0.38); }
      else if (code === 'jp') { hs(['#f7f2ea']); g.fillStyle = '#bc002d'; D.ell(g, x0 + w / 2, y0 + hh / 2, hh * 0.3, hh * 0.3); }
      else if (code === 'de') hs(['#1c1c1c', '#dd0000', '#ffce00']);
      else if (code === 'at') hs(['#ed2939', '#f7f2ea', '#ed2939']);
      else if (code === 'it') vs(['#009246', '#f7f2ea', '#ce2b37']);
      else if (code === 'hu') hs(['#ce2939', '#f7f2ea', '#477050']);
      else if (code === 'si') hs(['#f7f2ea', '#0000a0', '#ed1c24']);
      else if (code === 'fr') vs(['#0055a4', '#f7f2ea', '#ef4135']);
    }, '#f7f2ea', { lip: 0.5, shadow: 0.5 });
    P.innerShade('#3a2010', { alpha: 0.2 });
  };
  return [pts, paint];
}
const bunting = () => P2.drawnPiece((g, ink) => {
  const sag = (x) => 2.8 - 0.35 * (1 - (x / 4) ** 2);
  g.fillStyle = ink('#6a5a44'); for (let i = 0; i <= 40; i++) { const x = -3.95 + i * 0.1975; D.ell(g, x, sag(x), 0.11, 0.09); }
  g.fillStyle = ink('#8a6a48'); D.rect(g, -4.1, 0, 0.2, 3.1, 0.06); D.rect(g, 3.9, 0, 0.2, 3.1, 0.06);
  const cols = [C.red, '#e6d8bc', C.navy];
  for (let i = 0; i < 9; i++) { const x0 = -3.65 + i * 0.83, x1 = x0 + 0.66, xm = (x0 + x1) / 2; g.fillStyle = ink(cols[i % 3]); D.poly(g, [[x0, sag(x0)], [x1, sag(x1)], [xm, sag(xm) - 0.72]]); }
}, { w: 8.6, h: 3.4, name: 'bunting' });
const table = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink('#8a6a48'); D.rect(g, -1.1, 0, 0.12, 1.0); D.rect(g, 0.98, 0, 0.12, 1.0);
  g.fillStyle = ink(C.cream); D.rect(g, -1.25, 0.85, 2.5, 0.3, 0.04);
  g.fillStyle = ink(C.navy); D.rect(g, -1.25, 0.55, 2.5, 0.32, 0.03);
  g.fillStyle = ink(C.red, 'print'); D.rect(g, -1.25, 0.58, 2.5, 0.05);
  g.fillStyle = ink('#9aa0a0'); D.rect(g, 0.25, 1.1, 0.6, 0.3, 0.06);
  g.fillStyle = ink('#e8dcc0'); D.rect(g, -0.85, 1.12, 0.6, 0.06, 0.02);
}, { w: 2.7, h: 1.6, name: 'judge table' });
const duck = (drake) => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(drake ? '#b8aa92' : '#a8865a'); D.ell(g, 0, 0.32, 0.62, 0.3);
  g.fillStyle = ink(drake ? '#6a5a4a' : '#7a5a3a'); D.poly(g, [[-0.5, 0.4], [-0.86, 0.62], [-0.6, 0.25]]);
  g.fillStyle = ink(drake ? '#2f6a4a' : '#8a6a44'); D.ell(g, 0.42, 0.72, 0.2, 0.2);
  g.fillStyle = ink('#e3a83a'); D.poly(g, [[0.58, 0.7], [0.86, 0.64], [0.6, 0.6]]);
  g.fillStyle = ink('#1e140c', 'print'); D.ell(g, 0.48, 0.77, 0.03, 0.03);
}, { w: 1.9, h: 1.0, name: 'duck' });
// trout (and a char: darker, cream spots, white-edged fins); lure: a pink spoon in the jaw on a short line
const fishPiece = ({ kind = 'trout', lure = false } = {}) => P2.drawnPiece((g, ink) => {
  const ch = kind === 'char';
  g.fillStyle = ink(ch ? '#5a6a4a' : '#7a8452'); D.poly(g, [[-1.0, 0.42], [-1.42, 0.72], [-1.35, 0.42], [-1.42, 0.1]]);
  g.fillStyle = ink(ch ? '#d98a5a' : '#c9c6a6'); D.ell(g, 0, 0.42, 1.08, 0.33);
  g.fillStyle = ink(ch ? '#4d5e46' : '#6f7a4a'); D.ell(g, 0.02, 0.58, 0.98, 0.18);
  if (!ch) { g.fillStyle = ink('#d9867a'); D.ell(g, -0.05, 0.4, 0.86, 0.08); }
  g.fillStyle = ink(ch ? '#4d5e46' : '#7a8452'); D.poly(g, [[-0.2, 0.7], [0.12, 0.92], [0.22, 0.7]]);
  g.fillStyle = ink(ch ? '#f3ead6' : '#c98a6a'); D.poly(g, [[0.35, 0.25], [0.1, 0.06], [0.0, 0.22]]);
  g.fillStyle = ink(ch ? '#f3dfb0' : '#2a2418', 'print'); for (let k = 0; k < 14; k++) D.ell(g, -0.8 + (k * 0.137) % 1.5, 0.48 + ((k * 7) % 5) * 0.05, 0.035, 0.035);
  g.fillStyle = ink('#f3ead6', 'print'); D.ell(g, 0.82, 0.48, 0.07, 0.07); g.fillStyle = ink('#1e140c', 'print'); D.ell(g, 0.84, 0.48, 0.035, 0.035);
  if (lure) { g.fillStyle = ink('#e85aa0'); D.ell(g, 1.22, 0.34, 0.2, 0.11, -0.4); g.fillStyle = ink('#8a8a8a'); D.rect(g, 1.0, 0.35, 0.16, 0.04); }
}, { w: lure ? 3.4 : 2.9, h: 1.0, name: kind });
function judgeTent(st, dx, dz, at, yaw = -0.35) {
  const S = 4.4, h = 2.7, x = st.x + dx, z = st.z + dz;
  const canvas = (open) => (P) => { const { box } = P; P.gradient(P2.shade(C.cream, 0.04), P2.shade(C.cream, -0.12), 0.3); P.felt(0.4);
    if (open) P.layer((g) => { D.rect(g, box.x0 + box.w * 0.12, 0, box.w * 0.76, box.h * 0.72); }, '#4a3a2c', { lip: 0.5 });
    P.layer((g) => { g.beginPath(); g.moveTo(box.x0, box.y1); g.lineTo(box.x1, box.y1); g.lineTo(box.x1, box.y1 - box.h * 0.16); for (let s = 8; s >= 0; s--) { const xx = box.x0 + s * box.w / 8; g.quadraticCurveTo(xx + box.w / 16, box.y1 - box.h * 0.3, xx, box.y1 - box.h * 0.16); } g.closePath(); g.fill(); }, C.red, { lip: 0.8 });
    P.layer((g) => { D.rect(g, box.x0, box.y1 - box.h * 0.07, box.w, box.h * 0.07); }, C.navy); P.innerShade('#4a3020', { alpha: 0.3 }); };
  const roof = (P) => { const { box } = P; P.fill(C.cream); P.layer((g) => { for (let s = 0; s < 8; s += 2) D.rect(g, box.x0 + s * box.w / 8, 0, box.w / 8, box.h); }, C.red, { lip: 0.7 }); P.felt(0.35); P.innerShade('#4a2010', { alpha: 0.3 }); };
  const node = prismFold([[-S / 2, 0], [S / 2, 0], [S / 2, -S], [-S / 2, -S]], { h, roof: 'pyramid', roofH: 1.9, paper: H.paper, seed: 501 + st.i, paints: { wall: [canvas(true), canvas(false), canvas(false), canvas(false)], roof }, print: H.cardOpts(x, z) });
  return putNode(node, { dx, dz, height: h + 1.9, yaw, at });
}
function house(st, dx, dz, { w = 4, d = 3, h = 2.4, wall = C.cream, roofC = C.red, at, yaw = 0.2, windows = 2 } = {}) {
  const x = st.x + dx, z = st.z + dz;
  const wallP = (front) => (P) => { const { box } = P; P.gradient(P2.shade(wall, 0.05), P2.shade(wall, -0.12), 0.3); P.felt(0.4);
    if (front) for (let k = 0; k < windows; k++) P.layer((g) => D.rect(g, box.x0 + box.w * (0.18 + k * 0.42), box.h * 0.42, box.w * 0.22, box.h * 0.3, 0.04), '#3a4a5a', { lip: 0.6 });
    if (front) P.layer((g) => D.rect(g, box.x0 + box.w * 0.42, 0, box.w * 0.16, box.h * 0.55, 0.03), C.woodD, { lip: 0.6 });
    P.innerShade('#4a3020', { alpha: 0.25 }); };
  const roof = (P) => { P.gradient(P2.shade(roofC, 0.08), P2.shade(roofC, -0.15), 0.4); P.felt(0.4); P.marks('scallop', { color: P2.shade(roofC, -0.3), alpha: 0.4, size: 0.12 }); P.innerShade('#3a1008', { alpha: 0.3 }); };
  const node = prismFold([[-w / 2, 0], [w / 2, 0], [w / 2, -d], [-w / 2, -d]], { h, roof: 'pyramid', roofH: 1.4, paper: H.paper, seed: 700 + Math.round(dx * 10 + dz), paints: { wall: [wallP(true), wallP(false), wallP(false), wallP(false)], roof }, print: H.cardOpts(x, z) });
  return putNode(node, { dx, dz, height: h + 1.4, yaw, at });
}

// ---- 6. boards, cards, icons ----------------------------------------------------------------------------------------------------
function icon(g, kind, cx, cy, s, col = C.navy) {
  g.save(); g.translate(cx, cy); g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round';
  const st = (w, c = col) => { g.strokeStyle = c; g.lineWidth = w; };
  if (kind === 'lure') { g.fillStyle = C.red; D.ell(g, 0.05, -0.05, 0.62, 0.32, -0.5); g.fillStyle = C.gold; D.ell(g, 0.12, -0.12, 0.28, 0.12, -0.5); st(0.07); g.beginPath(); g.moveTo(-0.5, 0.3); g.lineTo(-0.85, 0.55); g.stroke(); g.beginPath(); g.arc(0.55, -0.42, 0.16, -2.4, 1.2); g.stroke(); }
  else if (kind === 'hook') { st(0.12); g.beginPath(); g.moveTo(0.1, 0.8); g.lineTo(0.1, -0.35); g.arc(-0.2, -0.35, 0.3, 0, Math.PI, true); g.lineTo(-0.5, -0.05); g.stroke(); g.fillStyle = col; D.ell(g, 0.1, 0.82, 0.1, 0.1); st(0.1, C.red); g.beginPath(); g.moveTo(-0.85, -0.8); g.lineTo(0.75, 0.75); g.stroke(); }
  else if (kind === 'ruler') { g.fillStyle = C.gold; D.rect(g, -0.9, -0.28, 1.8, 0.56, 0.05); st(0.05); for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(-0.8 + k * 0.2, 0.28); g.lineTo(-0.8 + k * 0.2, k % 2 ? 0.12 : 0.02); g.stroke(); } T(g, '18 mm', 0, -0.2, 0.32, { align: 'center', color: col }); }
  else if (kind === 'rod') { st(0.08); g.beginPath(); g.moveTo(-0.9, -0.8); g.quadraticCurveTo(0.1, 0.0, 0.9, 0.85); g.stroke(); g.fillStyle = '#c9a46a'; D.rect(g, -0.95, -0.9, 0.42, 0.16, 0.05); g.fillStyle = C.steel; D.ell(g, -0.5, -0.62, 0.16, 0.16); T(g, '2,7 m', 0.45, -0.55, 0.3, { align: 'center', color: C.red }); }
  else if (kind === 'reel') { g.fillStyle = C.steel; D.ell(g, 0, 0, 0.55, 0.55); g.fillStyle = col; D.ell(g, 0, 0, 0.3, 0.3); g.fillStyle = C.gold; D.ell(g, 0, 0, 0.12, 0.12); st(0.1); g.beginPath(); g.moveTo(0.4, -0.4); g.lineTo(0.75, -0.75); g.stroke(); g.fillStyle = C.red; D.ell(g, 0.78, -0.78, 0.13, 0.13); g.fillStyle = col; D.rect(g, -0.12, 0.5, 0.24, 0.42, 0.05); }
  else if (kind === 'lures') { for (const [x, y, c, a] of [[-0.45, 0.2, C.red, -0.5], [0.2, 0.35, C.gold, 0.3], [-0.05, -0.4, '#5a9a7a', -0.2]]) { g.fillStyle = c; D.ell(g, x, y, 0.36, 0.17, a); } g.fillStyle = col; D.ell(g, 0.55, -0.35, 0.3, 0.13, 0.4); }
  else if (kind === 'net') { st(0.09); g.beginPath(); g.moveTo(-0.9, -0.85); g.lineTo(-0.05, 0.0); g.stroke(); g.fillStyle = '#4c5a42'; D.ell(g, 0.35, 0.35, 0.55, 0.42); st(0.03, '#e8dcc0'); for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(0.35 + k * 0.13 - 0.3, 0.0); g.lineTo(0.35 + k * 0.13 + 0.3, 0.7); g.stroke(); } }
  else if (kind === 'release') { g.fillStyle = C.water; D.ell(g, 0, -0.6, 0.9, 0.22); g.fillStyle = '#c9c6a6'; D.ell(g, 0, 0.15, 0.6, 0.2, -0.6); g.fillStyle = '#6f7a4a'; D.ell(g, 0.05, 0.25, 0.5, 0.09, -0.6); st(0.08, C.red); g.beginPath(); g.moveTo(0.5, -0.25); g.quadraticCurveTo(0.75, -0.5, 0.45, -0.6); g.stroke(); }
  else if (kind === 'check') { g.fillStyle = C.red; D.rect(g, -0.5, -0.5, 1, 1, 0.08); st(0.16, C.paper); g.beginPath(); g.moveTo(-0.28, 0.0); g.lineTo(-0.05, -0.24); g.lineTo(0.32, 0.26); g.stroke(); }
  g.restore();
}
// a rule / kit card: number, icon, title, subline
const infoCard = ({ num = null, ic, title, sub, w = 5.4, h = 4.2, legH = 0.6 }) => board(w, h, { legH, frame: C.navy, bg: C.paper, rim: 0.14, content: (P, b) => {
  P.layer((g) => rrect(g, b.x0, b.y0 + b.h - 0.75, b.w, 0.75, 0.06), C.navy, { lip: 0.5, shadow: 0.5 });
  P.draw((g) => {
    if (num) T(g, num, b.x0 + 0.25, b.y0 + b.h - 0.58, 0.48, { color: C.red });
    icon(g, ic, b.x0 + b.w / 2, b.y0 + b.h * 0.56, 0.95);
    T(g, title, b.x0 + b.w / 2, b.y0 + 0.78, 0.44, { align: 'center', maxW: b.w - 0.3 });
    T(g, sub, b.x0 + b.w / 2, b.y0 + 0.28, 0.3, { align: 'center', weight: 600, family: 'Source Sans 3', color: '#4a4a5a', maxW: b.w - 0.3 });
  });
} });
// a logo card: a white (or navy) plate with the logo printed at its own proportions + optional caption
const logoCard = (img, { w = 5.2, h = 2.6, legH = 1.0, dark = false, cap = null, sub = null, frame = C.wood } = {}) => board(w, h, { legH, frame, bg: dark ? C.navy : C.white, rim: 0.14, content: (P, b) => P.draw((g) => {
  const capH = cap ? 0.9 : 0;
  fitIM(g, img, b.x0 + b.w / 2, b.y0 + capH + (b.h - capH) / 2, b.w - 0.5, b.h - capH - 0.35);
  if (cap) { T(g, cap, b.x0 + b.w / 2, b.y0 + 0.5, 0.4, { align: 'center', color: dark ? C.paper : C.navy, maxW: b.w - 0.3 }); if (sub) T(g, sub, b.x0 + b.w / 2, b.y0 + 0.14, 0.27, { align: 'center', weight: 600, family: 'Source Sans 3', color: dark ? '#d8d2c2' : '#4a4a5a', maxW: b.w - 0.3 }); }
}) });
// a folded paper document: dog-eared corner, printed page thumbnail, a red PDF tab, title band
function docSheet(img, title, { w = 4.6, h = 6.2, legH = 0.5 } = {}) {
  const e = 0.9, pts = P2.roughen([[-0.5, 0], [0.5, 0], [0.5, legH], [w / 2, legH], [w / 2, legH + h - e], [w / 2 - e, legH + h], [-w / 2, legH + h], [-w / 2, legH], [-0.5, legH]], rnd, { amp: 0.015 });
  const paint = (P) => {
    P.fill('#e9e2d2'); P.felt(0.3);
    P.layer((g) => D.poly(g, [[-0.5, 0], [0.5, 0], [0.5, legH + 0.1], [-0.5, legH + 0.1]]), C.woodD, { lip: 0.3 });
    P.draw((g) => { IM(g, img, -w / 2 + 0.2, legH + 1.3, w - 0.4 - 0.25, (w - 0.65) * 702 / 496 * 0.92); });
    P.layer((g) => D.poly(g, [[w / 2 - e, legH + h], [w / 2 - e, legH + h - e], [w / 2, legH + h - e]]), '#d6cdb8', { lip: 0.8, shadow: 1 });
    P.layer((g) => rrect(g, w / 2 - 1.55, legH + h - 1.75, 1.3, 0.62, 0.06), C.red, { lip: 0.6, shadow: 0.8 });
    P.layer((g) => rrect(g, -w / 2, legH, w, 1.25, 0.02), C.navy, { lip: 0.5, shadow: 0.6 });
    P.draw((g) => { T(g, 'PDF', w / 2 - 0.9, legH + h - 1.6, 0.38, { align: 'center', color: C.paper }); T(g, title, 0, legH + 0.48, 0.46, { align: 'center', color: C.paper, maxW: w - 0.4 }); });
    P.innerShade('#3a2010', { alpha: 0.2 });
  };
  return [pts, paint];
}
function calendarPage(season, wk, d0, { mcr = false } = {}) {
  const head = mcr ? C.red : season === 'Jaro' ? '#6f8a3a' : C.amber;
  return board(5.6, 5.0, { legH: 0.7, frame: C.woodD, bg: C.paper, rim: 0.12, header: { h: 1.25, color: head }, content: (P, b) => {
    P.draw((g) => {
      g.fillStyle = '#3a3a3a'; for (let k = 0; k < 7; k++) D.ell(g, b.x0 + 0.45 + k * (b.w - 0.9) / 6, b.y0 + b.h - 0.08, 0.09, 0.15);
      T(g, season.toUpperCase(), b.x0 + 0.3, b.y0 + b.h - 0.62, 0.42, { color: C.paper });
      T(g, wk, b.x0 + b.w - 0.3, b.y0 + b.h - 0.62, 0.36, { align: 'right', color: C.paper, weight: 800 });
      T(g, season === 'Jaro' ? 'březen – duben' : 'říjen', b.x0 + 0.3, b.y0 + b.h - 1.05, 0.28, { color: P2.shade(head, 0.6), weight: 600, family: 'Source Sans 3' });
      g.strokeStyle = 'rgba(28,42,90,0.18)'; g.lineWidth = 0.03;
      for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) g.strokeRect(b.x0 + 0.2 + c * (b.w - 0.4) / 7, b.y0 + 0.2 + r * 0.82, (b.w - 0.4) / 7, 0.82);
    });
    [0, 1].forEach((k) => {
      const cw = (b.w - 0.4) / 7, x = b.x0 + 0.2 + (3.6 + k * 1.75) * cw;
      P.layer((g) => rrect(g, x - cw * 0.3, b.y0 + 0.45, cw * 1.5, 2.3, 0.12), mcr ? C.red : C.navy, { lip: 0.7, shadow: 1 });
      P.draw((g) => { T(g, String(d0 + k), x + cw * 0.45, b.y0 + 1.45, 0.95, { align: 'center', color: C.paper }); T(g, `den ${k + 1}`, x + cw * 0.45, b.y0 + 0.75, 0.3, { align: 'center', color: C.paper, weight: 800 }); });
    });
  } });
}

// ---- 7. placing pieces on a station -----------------------------------------------------------------------------------------
let CUR = null;
function register(h, o) {
  const st = CUR, dz = o.dz ?? 0;
  h.st = st;
  h.riseT = st.a + (o.at ?? (0.35 + clamp((14 - dz) * 0.028, 0, 0.75) + rnd() * 0.12));
  h.fallT = o.fall ?? (st.last ? Infinity : st.b - 1.15 + clamp((dz + 16) * 0.011, 0, 0.42));
  st.pieces.push(h);
  return h;
}
function put(pts, paint, o = {}) {
  const h = H.popup(pts, paint, { ...o, x: CUR.x + (o.dx ?? 0), z: CUR.z + (o.dz ?? 0) });
  return register(h, o);
}
function putNode(node, o = {}) {
  const h = H.popup(null, null, { ...o, node, x: CUR.x + (o.dx ?? 0), z: CUR.z + (o.dz ?? 0) });
  return register(h, o);
}
function bush(dx, dz, { scale = 1, at } = {}) {
  const w = between(3.6, 5.2), col = pick([C.olive, C.rust, '#8a8a46', C.amber]);
  const accents = col === C.olive || col === '#8a8a46' ? [C.red, C.gold] : [C.cream, P2.shade(C.olive, -0.1)];
  const body = (P) => { P.gradient(P2.shade(col, 0.05), P2.shade(col, -0.22), 0.4); P.felt(0.5); P.marks('leaf', { color: P2.shade(col, -0.3), alpha: 0.5, size: 0.14 }); P.innerShade(P2.shade(col, -0.6), { alpha: 0.35 }); };
  const inner = (P) => { const c2 = P2.mix(col, '#f2d9a0', 0.35); P.gradient(P2.shade(c2, 0.1), P2.shade(c2, -0.1), 0.4); P.felt(0.4);
    P.layer((g) => { for (let i = 0; i < 12; i++) { g.fillStyle = i % 3 ? accents[1] : accents[0]; P2.fillLeaf(g, (P.r() - 0.5) * w * 0.6, P.r() * w * 0.22, w * 0.12, 0.6 + P.r() * 1.9, 0.33); } }, accents[1]);
    P.marks('dot', { color: accents[0], alpha: 0.85, size: 0.08, density: 0.25 }); };
  const x = CUR.x + dx, z = CUR.z + dz;
  const node = layeredCard([{ pts: mound(w, w * 0.45, 6, 0.2), paint: body }, { pts: mound(w * 0.72, w * 0.32, 5, 0.15), paint: inner, z: 0.4 }], H.cardOpts(x, z, scale));
  return putNode(node, { dx, dz, height: w * 0.45, scale, sway: 0.5, at });
}
function tree(kind, dx, dz, s = 1, o = {}) {
  if (kind === 'pine') return put(...conifer({ h: between(9, 12), w: between(4.8, 6) }), { dx, dz, cross: true, sway: 0.4, scale: s, ...o });
  if (kind === 'birch') return put(...broadleaf({ h: between(9, 11.5), w: between(3.8, 4.8), crown: rnd() < 0.5 ? C.gold : '#d99a32', accents: [rnd() < 0.5 ? C.amber : '#f0c860', P2.shade(C.olive, 0.1)], bark: C.bark, lobes: 8 }), { dx, dz, cross: true, sway: 0.8, scale: s, ...o });
  if (kind === 'blossom') return put(...broadleaf({ h: between(7.5, 9), w: between(5, 6), crown: C.blossom, accents: ['#fbe8ec', '#e48ea0'] }), { dx, dz, cross: true, sway: 0.7, scale: s, ...o });
  if (kind === 'spring') return put(...broadleaf({ h: between(8, 10), w: between(4.6, 5.6), crown: C.spring, accents: ['#c8d27a', '#f3ead6'] }), { dx, dz, cross: true, sway: 0.7, scale: s, ...o });
  return put(...broadleaf({ h: between(7.5, 9), w: between(5, 6.2), crown: rnd() < 0.5 ? C.amber : C.rust, accents: [rnd() < 0.5 ? C.red : C.gold, P2.shade(C.olive, -0.05)] }), { dx, dz, cross: true, sway: 0.7, scale: s, ...o });
}
// a back row of trees + bushes, staying clear of the given rectangle of the diorama
function backdrop(seed, { z0 = -15, z1 = -11, x0 = -26, x1 = 26, kinds = ['birch', 'pine', 'rowan', 'birch', 'rowan', 'pine'], step = 5.2, bushes = 0.6 } = {}) {
  rnd = P2.rng(seed); let k = 0;
  for (let x = x0; x <= x1; x += step * between(0.85, 1.15)) {
    tree(kinds[k++ % kinds.length], x, between(z0, z1), between(0.85, 1.1));
    if (rnd() < bushes) bush(x + between(-1.5, 1.5), between(z1 + 1.5, z1 + 3.5), { scale: 0.75 });
  }
}

// the paper billboard: a folded frame on two posts, cream mat, red sill, the TA logo card on top; the screen itself
// is a printed sheet (paperMaterial: lit like the rest) whose print is swapped on the fixed clock (real footage,
// re-styled as paper by scripts/screen_frames.py). program: [{ t0, t1 (s into the scene), clip, fps, kb: [z0, z1], focus: [fx, fy] }]
const SCREENS = [];
function bigScreen(dx, dz, { w = 12, legH = 3.0, at, yaw = 0, program = [] } = {}) {
  const h = w * 9 / 16, x = CUR.x + dx, z = CUR.z + dz, rim = 0.55, ax = w / 2 - 1.6, lw = 0.55, top = legH + h + rim * 2, cw = 4.4, ch = 1.7;
  const pts = [[-ax - lw / 2, 0], [-ax + lw / 2, 0], [-ax + lw / 2, legH], [ax - lw / 2, legH], [ax - lw / 2, 0], [ax + lw / 2, 0], [ax + lw / 2, legH], [w / 2 + rim, legH], [w / 2 + rim, top],
    [cw / 2, top], [cw / 2, top + ch], [-cw / 2, top + ch], [-cw / 2, top], [-w / 2 - rim, top], [-w / 2 - rim, legH], [-ax - lw / 2, legH]];
  const cut = P2.roughen(pts, rnd, { amp: 0.02 });
  const paint = (P) => { P.fill(C.woodD); P.felt(0.35);
    P.layer((g) => rrect(g, -w / 2 - rim + 0.12, legH + 0.12, w + 2 * rim - 0.24, h + 2 * rim - 0.24, 0.12), C.navy, { lip: 0.6, shadow: 0.6 });
    P.layer((g) => rrect(g, -w / 2 - 0.18, legH + rim - 0.18, w + 0.36, h + 0.36, 0.06), C.cream, { lip: 0.5, shadow: 0.7 });
    P.layer((g) => g.fillRect(-w / 2 - rim + 0.12, legH + 0.12, w + 2 * rim - 0.24, 0.18), C.red, { lip: 0.3 });
    P.layer((g) => rrect(g, -cw / 2 + 0.12, top - 0.2, cw - 0.24, ch + 0.08, 0.12), C.navy, { lip: 0.6, shadow: 0.8 });
    P.draw((g) => fitIM(g, IMG.ta, 0, top + ch / 2 - 0.08, cw - 0.6, ch - 0.45));
    P.innerShade('#2a1a10', { alpha: 0.22 }); };
  const card = makeCard(cut, { paint, ...H.cardOpts(x, z, 1, null, 1.6) });
  const tex = new THREE.Texture(); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), paperMaterial({ map: tex })); mesh.receiveShadow = true;
  const base = legH + rim + h / 2; mesh.position.set(0, base, 0.1); mesh.visible = false;
  const node = new THREE.Group(); node.add(card, mesh);
  const hh = putNode(node, { dx, dz, height: top + ch, yaw, at });
  const S = { st: CUR, tex, mesh, program, cur: null, h: hh, base, hgt: h, center: [dx, base, dz], w };
  SCREENS.push(S); return S;
}

// ---- 8. the printed page: the meadow, a track linking the stations, one printed "spread" per station ---------------------------
H.printGround(({ g, ppu, X, Z, rnd: r, washes, torn, bandOf, line, drifts }) => {
  washes([C.wash, C.washB, C.washC, C.washB, '#c2b083']);
  const route = P2.pathLine(STL.map((s) => [s.x, s.z + 18]));
  torn(bandOf(route.pts, 1.3), C.path);
  line(route.pts, 0.5, P2.rgba('#fbf3e0', 0.35));
  drifts((px, py) => {
    if (r() < 0.55) { g.strokeStyle = P2.rgba(r() < 0.5 ? '#8f8a52' : '#a49a5e', 0.7); g.lineWidth = 1.2; g.beginPath(); g.moveTo(px, py); g.lineTo(px + (r() - 0.5) * 2, py - 3 - r() * 3); g.stroke(); }
    else { g.fillStyle = P2.rgba([C.gold, C.amber, C.rust, '#d9b45a'][Math.floor(r() * 4)], 0.8); g.beginPath(); g.ellipse(px, py, 3, 1.6, r() * 3, 0, 7); g.fill(); }
  }, { n: 9000 });
}, { ppu: 9 });

const PAGE_W = 66, PAGE_D = 58;
function stationPage(st, draw, { ppu = 20 } = {}) {
  const k = Math.min(1.4, H.frame.printScale || 1), s = ppu * k, Wp = Math.round(PAGE_W * s), Hp = Math.round(PAGE_D * s);
  const c = document.createElement('canvas'); c.width = Wp; c.height = Hp;
  const g = c.getContext('2d');
  const r = P2.rng(4000 + st.i);
  g.setTransform(s, 0, 0, s, Wp / 2, Hp / 2);                  // local units: x right, z toward the camera
  // torn outline of the spread
  const outline = [], N = 160;
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a), sq = 1 / Math.pow(Math.pow(Math.abs(cs), 4) + Math.pow(Math.abs(sn), 4), 0.25);
    const j = 1 + (r() - 0.5) * 0.02 + 0.015 * Math.sin(a * 7 + st.i); outline.push([cs * sq * (PAGE_W / 2 - 1.6) * j, sn * sq * (PAGE_D / 2 - 1.6) * j]); }
  const path = (pts, kk = 1) => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(x * kk, z * kk) : g.moveTo(x * kk, z * kk))); g.closePath(); };
  path(outline, 1.012); g.fillStyle = '#efe4c8'; g.fill();                  // pale fibrous fringe
  path(outline); g.save(); g.clip();
  g.fillStyle = C.pageBase; g.fillRect(-PAGE_W, -PAGE_D, PAGE_W * 2, PAGE_D * 2);
  for (let i = 0; i < 90; i++) { const x = (r() - 0.5) * PAGE_W, z = (r() - 0.5) * PAGE_D, rr = 2 + r() * 7, gr = g.createRadialGradient(x, z, 0, x, z, rr), col = [C.wash, C.washB, C.washC, '#c2b083'][i % 4];
    gr.addColorStop(0, P2.rgba(col, 0.35)); gr.addColorStop(1, P2.rgba(col, 0)); g.fillStyle = gr; g.fillRect(x - rr, z - rr, rr * 2, rr * 2); }
  for (let i = 0; i < 1600; i++) { const x = (r() - 0.5) * PAGE_W, z = (r() - 0.5) * PAGE_D; g.fillStyle = P2.rgba([C.gold, C.amber, '#8f8a52', '#a49a5e'][i % 4], 0.35); g.beginPath(); g.ellipse(x, z, 0.16, 0.08, r() * 3, 0, 7); g.fill(); }
  draw(g, r);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(H.paper.sheet, 'repeat'); g.fillRect(0, 0, Wp, Hp);
  g.restore();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = paperMaterial({ map: tex, normalMap: H.paper.normalMap.clone(), normalScale: 0.8, alphaTest: 0.5 });
  mat.normalMap.repeat.set(PAGE_W / 5, PAGE_D / 5); mat.normalMap.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(PAGE_W, PAGE_D), mat);
  m.rotation.x = -Math.PI / 2; m.position.set(st.x, 0.006, st.z); m.receiveShadow = true;
  H.scene.add(m); st.page = m;
}
// page print helpers (local units)
function tornFill(g, r, pts, fill, fringe = 'rgba(243,234,214,0.55)') {
  const out = [];
  for (let i = 0; i < pts.length; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % pts.length], L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / 0.25));
    for (let k = 0; k < n; k++) { const t = k / n; out.push([x0 + (x1 - x0) * t + (r() - 0.5) * 0.12, z0 + (z1 - z0) * t + (r() - 0.5) * 0.12]); } }
  if (fringe) { g.fillStyle = fringe; g.beginPath(); out.forEach(([x, z], i) => { const xx = x + (r() - 0.5) * 0.22, zz = z + (r() - 0.5) * 0.22; i ? g.lineTo(xx, zz) : g.moveTo(xx, zz); }); g.closePath(); g.lineWidth = 0.35; g.strokeStyle = fringe; g.stroke(); }
  g.fillStyle = fill; g.beginPath(); out.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.closePath(); g.fill();
}
const ovalPts = (cx, cz, rx, rz, n = 80, wob = 0.05, ph = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, k = 1 + wob * Math.sin(a * 3 + ph) + wob * 0.7 * Math.sin(a * 5 + 2.1 + ph); return [cx + Math.cos(a) * rx * k, cz + Math.sin(a) * rz * k]; });
function pondPrint(g, r, cx, cz, rx, rz, { ring = true, ph = 0 } = {}) {
  if (ring) { tornFill(g, r, ovalPts(cx, cz, rx * 1.6, rz * 1.62, 90, 0.05, ph), P2.rgba(C.bankGrass, 0.6), null); tornFill(g, r, ovalPts(cx, cz, rx * 1.42, rz * 1.45, 90, 0.05, ph), C.path); tornFill(g, r, ovalPts(cx, cz, rx * 1.3, rz * 1.32, 90, 0.05, ph), P2.rgba(C.bankGrass, 0.9), null); }
  tornFill(g, r, ovalPts(cx, cz, rx * 1.09, rz * 1.1, 80, 0.05, ph), C.rim);
  tornFill(g, r, ovalPts(cx, cz, rx, rz, 80, 0.05, ph), C.water);
  tornFill(g, r, ovalPts(cx, cz, rx * 0.6, rz * 0.6, 60, 0.05, ph), P2.rgba(C.deep, 0.5), null);
  rippleMarks(g, r, (a, kk) => { const p = ovalPts(cx, cz, rx * kk, rz * kk, 1, 0, 0)[0]; return [cx + Math.cos(a) * rx * kk, cz + Math.sin(a) * rz * kk]; }, 70);
}
function rippleMarks(g, r, at, n) {
  g.lineCap = 'round';
  for (let k = 0; k < n; k++) { const a = r() * 6.28, kk = 0.12 + Math.sqrt(r()) * 0.75, [x, z] = at(a, kk), l = 0.5 + r() * 1.1, ang = 0.2 + (r() - 0.5) * 0.3;
    g.strokeStyle = k % 4 ? 'rgba(243,234,214,0.55)' : P2.rgba(C.deep, 0.55); g.lineWidth = 0.09;
    g.beginPath(); g.moveTo(x - Math.cos(ang) * l / 2, z - Math.sin(ang) * l / 2); g.quadraticCurveTo(x, z - 0.1, x + Math.cos(ang) * l / 2, z + Math.sin(ang) * l / 2); g.stroke(); }
}
function mat(g, r, x, z, ang = 0) { g.save(); g.translate(x, z); g.rotate(ang); for (let i = -2; i <= 2; i++) { g.fillStyle = P2.shade(C.wood, (i % 2 ? -0.08 : 0.06) + (r() - 0.5) * 0.06); g.fillRect(i * 0.42 - 0.19, -0.95, 0.38, 1.9); } g.restore(); }
function gravelPlaza(g, r, cx, cz, rx, rz) { tornFill(g, r, ovalPts(cx, cz, rx, rz, 80, 0.04), C.path); for (let k = 0; k < 600; k++) { const a = r() * 6.28, kk = Math.sqrt(r()) * 0.95; g.fillStyle = r() < 0.6 ? P2.rgba(P2.shade(C.path, -0.3), 0.5) : 'rgba(255,246,226,0.6)'; g.beginPath(); g.ellipse(cx + Math.cos(a) * rx * kk, cz + Math.sin(a) * rz * kk, 0.09, 0.07, 0, 0, 7); g.fill(); } }
const ellAt = (cx, cz, rx, rz, a, k = 1) => [cx + Math.cos(a) * rx * k, cz + Math.sin(a) * rz * k];

// ---- 9. leaping fish (paper cutouts out of the printed water and back) ------------------------------------------------------
const LEAPS = [];
const leap = (st, t0, dx, dz, o = {}) => LEAPS.push({ st, t0, x: st.x + dx, z: st.z + dz, span: 3.0, h: 2.6, dur: 1.15, kind: 'trout', lure: false, scale: 1.45, ...o });

// ---- 10. HUD -------------------------------------------------------------------------------------------------------------------
const hud = createHud(H);
const TL = (st, items) => { for (const it of items) hud.add({ out: 0.32, ...it, t0: st.a + it.t0, t1: it.t1 != null ? st.a + it.t1 : (st.last ? null : st.b - 0.62) }); };
const L0 = 92;                                    // left margin of the title column

// ---- 11. camera shots -----------------------------------------------------------------------------------------------------------
// per station: yaw / pitch / dist [start, end] and the target offset [start, end] (local); eased over the scene
const SHOT = {};
const shot = (name, o) => { SHOT[name] = { yaw: [0, 0], pitch: [42, 42], dist: [44, 44], off: [[0, 1.5, 0], [0, 1.5, 0]], ...o }; };
function setBuildCamera(st) {   // pieces turn to face this view (autoYaw), so every station is built for its own shot
  const s = SHOT[st.name], yaw = THREE.MathUtils.degToRad((s.yaw[0] + s.yaw[1]) / 2), p = THREE.MathUtils.degToRad((s.pitch[0] + s.pitch[1]) / 2), d = (s.dist[0] + s.dist[1]) / 2;
  const o = s.off[0].map((v, i) => (v + s.off[1][i]) / 2), tx = st.x + o[0], ty = o[1], tz = st.z + o[2];
  H.camera.position.set(tx + Math.sin(yaw) * Math.cos(p) * d, ty + Math.sin(p) * d, tz + Math.cos(yaw) * Math.cos(p) * d);
  H.camera.lookAt(tx, ty, tz); H.camera.updateMatrixWorld();
}

// =========================================== THE SCENES ===========================================================================
const B = (n) => n * BEAT;

// --- 1 HOOK: the trout area at dawn, a trout leaps with a lure; "Rybaření, jak ho neznáš."
shot('hook', { yaw: [-24, 8], pitch: [30, 44], dist: [30, 50], off: [[4, 2.0, 3], [0, 1.2, -1]] });
function pondWorld(st, seed, { rx = 11, rz = 6, cx = 1, cz = -3, pegs = [3.0, 3.6, 4.2, 4.8, 5.4, 5.95, 0.4, 2.45], tent = true, flags = true, trees = true, riseBase = null } = {}) {
  stationPage(st, (g, r) => { pondPrint(g, r, cx, cz, rx, rz, { ph: st.i });
    for (const a of pegs) { const [x, z] = ellAt(cx, cz, rx, rz, a, 1.18); mat(g, r, x, z, Math.atan2(Math.sin(a) * rx, Math.cos(a) * rz) + Math.PI / 2); } });
  rnd = P2.rng(seed);
  const rb = (dz) => (riseBase == null ? undefined : riseBase + clamp((14 - dz) * 0.025, 0, 0.8) + rnd() * 0.1);
  pegs.forEach((a, i) => {
    const [x, z] = ellAt(cx, cz, rx, rz, a, 1.2), dir = x < cx ? 1 : -1;
    put(...angler(i + seed, dir), { dx: x, dz: z, sway: 0.15, at: rb(z) });
    const [px, pz] = ellAt(cx, cz, rx, rz, a - 0.09 * dir, 1.34); put(...pegPost(i, i + 1), { dx: px, dz: pz, at: rb(pz), res: 1.4 });
    const [gx, gz] = ellAt(cx, cz, rx, rz, a - 0.05 * dir, 1.46);
    put(...(i % 2 ? net() : bucket(pick(['#c9c2a8', '#5a7a8a', C.red]))), { dx: gx + 0.8, dz: gz, at: rb(gz) });
  });
  if (tent) { judgeTent(st, cx + rx + 6, cz - 1, rb(cz - 1)); put(...table(), { dx: cx + rx + 3.6, dz: cz + 2.6, at: rb(cz + 2.6) }); }
  if (flags) [[cx + rx + 2, cz - 3], [cx - rx - 3, cz - 4], [cx - 3, cz - rz - 4.5]].forEach(([x, z], k) => put(...flagPole(k), { dx: x, dz: z, at: rb(z) }));
  put(...bunting(), { dx: cx + 4, dz: cz - rz - 5, at: rb(cz - rz - 5) });
  for (const a of [0.95, 1.35, 2.05, 3.3, 4.5, 5.1]) { if (pegs.some((p) => Math.abs(Math.atan2(Math.sin(a - p), Math.cos(a - p))) < 0.22)) continue; const [x, z] = ellAt(cx, cz, rx, rz, a, 1.05); put(...reedsPiece(), { dx: x, dz: z, sway: 0.9, scale: 0.9, at: rb(z) }); }
  for (const [a, k, d] of [[1.2, 0.5, true], [1.45, 0.45, false]]) { const [x, z] = ellAt(cx, cz, rx, rz, a, k); put(...duck(d), { dx: x, dz: z, at: rb(z) }); }
  if (trees) { backdrop(seed + 1, { z0: cz - rz - 12, z1: cz - rz - 8, x0: -24, x1: 24 });
    for (const [x, z] of [[-20, cz + 2], [22, cz + 6], [-22, cz - 4]]) tree(pick(['birch', 'rowan', 'pine']), x, z, 1); }
}
CUR = ST.hook; setBuildCamera(CUR);
pondWorld(CUR, 31, { riseBase: 0.1 });
rnd = P2.rng(32); tree('birch', -13, 15, 1.4, { at: 0.1 }); bush(12, 16, { scale: 1.5, at: 0.1 });
leap(CUR, 1.2, 2, 0, { lure: true, scale: 1.9, h: 3.4, span: 4.2, dur: 1.4 }); leap(CUR, 4.4, -5, -5); leap(CUR, 6.2, 7, -2, { kind: 'char' });
TL(CUR, [
  { t0: BAR(2) - CUR.a, x: L0, y: 610, text: 'Rybaření,', style: 'mega', rot: -1.2 },
  { t0: BAR(2) - CUR.a + B(2), x: L0 + 30, y: 790, text: 'jak ho neznáš.', style: 'mega', variant: 'red', rot: 0.8 },
]);

// --- 2 WHAT: modern lure fishing from Japan; a caster, a sakura, a JP flag, trout and char
shot('what', { yaw: [-12, 4], pitch: [38, 30], dist: [40, 30], off: [[-4, 1.8, -1], [8, 5.0, -10]] });
CUR = ST.what; setBuildCamera(CUR);
stationPage(CUR, (g, r) => { pondPrint(g, r, 4, -2, 9, 5); mat(g, r, -5.5, 2.5, 0.4); mat(g, r, 10, 5, -0.3); });
rnd = P2.rng(41);
put(...angler(2, 1, { pose: 'cast', jacket: C.navy, cap: C.red }), { dx: -6.5, dz: 3.2, at: 0.9 });
put(...angler(5, -1, { pose: 'fight', jacket: C.red, cap: C.navy }), { dx: 13.5, dz: 3.5, at: 1.0 });
put(...net(), { dx: 11.5, dz: 5.5, at: 1.1 }); put(...pegPost(1, 1), { dx: -8.2, dz: 4.4 }); put(...pegPost(2, 2), { dx: 15.5, dz: 4.6 });
tree('blossom', 22, -8, 1.1); tree('blossom', -15, -9, 0.9); put(...nationFlag('jp'), { dx: 20.5, dz: -3 });
bigScreen(12, -10, { w: 12, legH: 2.4, at: 0.9, program: [{ t0: 1.6, t1: 12.5, clip: 'comp' }] }); put(...nationFlag('cz'), { dx: -10, dz: -5 });
backdrop(42, { z0: -17, z1: -13, x0: -22, x1: 6, kinds: ['birch', 'pine', 'rowan'] });
for (const [x, z] of [[-3, 3.6], [8, -7.6], [-4, -6.4]]) put(...reedsPiece(), { dx: x, dz: z, sway: 0.9 });
put(...rock(), { dx: 4, dz: 5.4, scale: 0.7 }); bush(-14, 2); bush(20, 6, { scale: 0.9 });
leap(CUR, 2.4, 4, -2); leap(CUR, 5.0, 1, -1, { kind: 'char' }); leap(CUR, 7.6, 7, -3); leap(CUR, 9.8, 2, -1.5, { kind: 'char' });
TL(CUR, [
  { t0: 0.35, x: L0, y: 150, text: 'Trout Area', style: 'kick', hinge: 'left' },
  { t0: B(1) + 0.3, x: L0, y: 200, text: 'Moderní', style: 'h1', rot: -0.8 },
  { t0: B(2) + 0.3, x: L0 + 14, y: 318, text: 'přívlač', style: 'h1', variant: 'red', rot: 0.6 },
  { t0: B(3) + 0.3, x: L0, y: 450, text: 'Sportovní disciplína z Japonska. Lov pstruhů a sivenů na menších, dobře zarybněných stojatých vodách.', style: 'p', maxW: 560, rot: -0.4 },
]);

// --- 3 GLAD: one-on-one duel across the water, flip-card score 0:0 -> 1:0 -> 1:1 -> 2:1
shot('glad', { yaw: [-8, 4], pitch: [38, 32], dist: [42, 44], off: [[0, 2.0, 1], [3, 3.4, -2]] });
CUR = ST.glad; setBuildCamera(CUR);
stationPage(CUR, (g, r) => { pondPrint(g, r, 0, -2, 8, 4.4); mat(g, r, -10, -1.5, 1.57); mat(g, r, 10, -1.5, 1.57); gravelPlaza(g, r, 0, 7.5, 8, 2.4); });
rnd = P2.rng(51);
put(...angler(0, 1, { jacket: '#2a5bd6', cap: C.navy, bib: '#2a5bd6' }), { dx: -10.3, dz: -1.5, at: 0.6 });
put(...angler(1, -1, { jacket: C.red, cap: '#6e1014', bib: C.red }), { dx: 10.3, dz: -1.5, at: 0.7 });
put(...net(), { dx: -12.5, dz: 0.5 }); put(...net(), { dx: 12.2, dz: 0.6 });
const sideSign = (txt, col) => board(1.9, 1.9, { legH: 1.2, frame: C.woodD, bg: col, rim: 0.12, content: (P, b) => P.draw((g) => T(g, txt, 0, b.y0 + 0.38, 1.1, { align: 'center', color: C.paper })) });
put(...sideSign('A', '#2a5bd6'), { dx: -5.4, dz: 7.2, at: 1.3, res: 1.5 }); put(...sideSign('B', C.red), { dx: 5.4, dz: 7.2, at: 1.4, res: 1.5 });
put(...board(1.0, 1.9, { legH: 1.2, frame: C.woodD, bg: C.paper, rim: 0.1, inset: 0.4, legW: 0.22, content: (P, b) => P.draw((g) => { g.fillStyle = C.navy; D.ell(g, 0, b.y0 + 0.55, 0.15, 0.15); D.ell(g, 0, b.y0 + 1.1, 0.15, 0.15); }) }), { dx: 0, dz: 7.2, at: 1.5 });
const digit = (n, col) => board(1.8, 1.9, { legH: 1.2, frame: C.woodD, bg: C.paper, rim: 0.12, content: (P, b) => P.draw((g) => T(g, String(n), 0, b.y0 + 0.34, 1.2, { align: 'center', color: col })) });
const SCORE = [[0, 'A', 0], [0, 'B', 0], [3.3, 'A', 1], [5.6, 'B', 1], [8.1, 'A', 2]];
SCORE.forEach(([t, side, n], k) => { const nxt = SCORE.slice(k + 1).find((s) => s[1] === side), dz = 7.4 + k * 0.05;
  put(...digit(n, side === 'A' ? '#2a5bd6' : C.red), { dx: side === 'A' ? -2.5 : 2.5, dz, at: t ? t + 0.25 : 1.6, fall: nxt ? CUR.a + nxt[0] : undefined, res: 1.5 }); });
leap(CUR, 2.4, -5, -2, { span: 2.6 }); leap(CUR, 4.7, 5, -2.5, { span: 2.6, kind: 'char' }); leap(CUR, 7.2, -4.5, -1, { span: 2.4 });
leap(CUR, 3.6, -8.6, -0.6, { span: 2.2, h: 1.6, scale: 1.1 }); leap(CUR, 5.9, 8.6, -0.6, { span: 2.2, h: 1.6, scale: 1.1 }); leap(CUR, 8.4, -8.6, -0.4, { span: 2.2, h: 1.6, scale: 1.1 });
backdrop(52, { z0: -21, z1: -18, x0: -22, x1: 22 }); bush(-16, 4); bush(16, 5);
bigScreen(11, -12, { w: 9.5, legH: 2.0, yaw: -0.15, at: 0.9, program: [{ t0: 4.2, t1: 12, clip: 'duel' }] });
TL(CUR, [
  { t0: 0.5, x: L0, y: 150, text: 'Souboj jeden na jednoho', style: 'kick', hinge: 'left' },
  { t0: 0.5 + B(1), x: L0, y: 200, text: '20 minut. Kdo uloví víc, vyhrává.', style: 'h2', rot: -0.5 },
  ...['výhra 3 b.', 'remíza s úlovkem 2 b.', 'remíza 0:0 1 b.', 'prohra 0 b.'].map((t, i) => ({ t0: 6.4 + i * 0.22, x: L0 + [0, 220, 575, 840][i], y: 968, text: t, style: 'chip', variant: i ? 'cream' : 'red', hinge: 'bottom' })),
]);

// --- 4 DUEL: rotation round the pond: odd pegs move one way, even the other; round counter flips 1..4
shot('duel', { yaw: [-16, 14], pitch: [52, 48], dist: [46, 42], off: [[-3, 1.2, 1], [-2, 1.2, 1]] });
CUR = ST.duel; setBuildCamera(CUR);
const RP = { cx: 2, cz: -1, rx: 10.5, rz: 5.6 }, NPEG = 12;
const pegA = (k) => -Math.PI / 2 + (k / NPEG) * Math.PI * 2;
stationPage(CUR, (g, r) => { pondPrint(g, r, RP.cx, RP.cz, RP.rx, RP.rz, { ph: 2 });
  for (let k = 0; k < NPEG; k++) { const a = pegA(k), [x, z] = ellAt(RP.cx, RP.cz, RP.rx, RP.rz, a, 1.2); mat(g, r, x, z, Math.atan2(Math.sin(a) * RP.rx, Math.cos(a) * RP.rz) + Math.PI / 2); }
  const arc = (k, col, a0, a1, dir) => { g.strokeStyle = col; g.lineWidth = 0.42; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = a0 + (a1 - a0) * i / 40, [x, z] = ellAt(RP.cx, RP.cz, RP.rx, RP.rz, a, k); i ? g.lineTo(x, z) : g.moveTo(x, z); } g.stroke();
    const [x1, z1] = ellAt(RP.cx, RP.cz, RP.rx, RP.rz, a1, k), [x0, z0] = ellAt(RP.cx, RP.cz, RP.rx, RP.rz, a1 - 0.08 * dir, k), ang = Math.atan2(z1 - z0, x1 - x0); g.fillStyle = col; g.beginPath(); g.moveTo(x1 + Math.cos(ang) * 0.9, z1 + Math.sin(ang) * 0.9); g.lineTo(x1 + Math.cos(ang + 2.4) * 0.8, z1 + Math.sin(ang + 2.4) * 0.8); g.lineTo(x1 + Math.cos(ang - 2.4) * 0.8, z1 + Math.sin(ang - 2.4) * 0.8); g.fill(); };
  arc(1.72, C.red, 0.4, 2.0, 1); arc(1.72, C.red, 3.5, 5.1, 1); arc(0.62, C.navy, 2.4, 0.9, -1); arc(0.62, C.navy, 5.6, 4.1, -1);
});
rnd = P2.rng(61);
for (let k = 0; k < NPEG; k++) { const [x, z] = ellAt(RP.cx, RP.cz, RP.rx, RP.rz, pegA(k), 1.42); put(...pegPost(k, k + 1), { dx: x, dz: z, res: 1.6 }); }
const ROT = [];
for (let k = 0; k < NPEG; k++) { const [x, z] = ellAt(RP.cx, RP.cz, RP.rx, RP.rz, pegA(k), 1.2); const h = put(...figure(k, { h: 0.78, jacket: k % 2 ? C.navy : C.red, cap: k % 2 ? C.cream : C.navy }), { dx: x, dz: z, at: 0.8 + k * 0.05 }); ROT.push({ h, k0: k, dir: k % 2 === 0 ? 1 : -1 }); }
const ROUND_T = [0, 3.8, 7.6, 11.4];          // round changes (s into the scene); anglers glide 1.3 s after each
put(...board(4.6, 2.2, { legH: 1.6, frame: C.woodD, bg: C.navy, rim: 0.14, content: (P, b) => P.draw((g) => { T(g, 'KOLO', b.x0 + 0.3, b.y0 + 0.62, 0.8, { color: C.paper }); }) }), { dx: 19, dz: 2.5, at: 1.0, res: 1.6 });
ROUND_T.forEach((t, k) => put(...board(1.6, 2.2, { legH: 1.6, frame: C.woodD, bg: C.paper, rim: 0.12, inset: 0.45, legW: 0.22, content: (P, b) => P.draw((g) => T(g, String(k + 1), 0, b.y0 + 0.42, 1.25, { align: 'center', color: C.red })) }), { dx: 22.4, dz: 2.55 + k * 0.05, at: (t || 1.0) + 0.2, fall: ROUND_T[k + 1] != null ? CUR.a + ROUND_T[k + 1] : undefined, res: 1.6 }));
backdrop(62, { z0: -16, z1: -12, x0: -22, x1: 24 }); judgeTent(CUR, -17, -2, undefined, 0.3);
TL(CUR, [
  { t0: 0.35, x: L0, y: 150, text: 'Rotace po rybníku', style: 'kick', hinge: 'left' },
  { t0: 0.35 + B(1), x: L0, y: 200, text: '12 kol. Pořád nový soupeř.', style: 'h2', rot: -0.5 },
  { t0: 4.6, x: L0, y: 900, text: 'Lichá místa: po směru hodin', style: 'chip', variant: 'red', hinge: 'bottom' },
  { t0: 4.85, x: L0 + 445, y: 900, text: 'Sudá místa: proti směru', style: 'chip', variant: 'navy', hinge: 'bottom' },
  { t0: 5.3, x: L0, y: 965, text: 'posun o 2–10 míst podle počtu závodníků (40–50 závodníků: 6–8 míst)', style: 'small', hinge: 'bottom' },
]);

// --- 5 CR: six rule cards rise on the beat
shot('cr', { yaw: [-4, -10], pitch: [36, 34], dist: [44, 44], off: [[0, 3.0, 0], [5, 3.6, -1]] });
CUR = ST.cr; setBuildCamera(CUR);
stationPage(CUR, (g, r) => { gravelPlaza(g, r, 2, 0, 17, 8); pondPrint(g, r, 2, -14, 14, 3.2, { ring: false }); });
rnd = P2.rng(71);
const RULES = [['01', 'lure', 'Umělé nástrahy', 'plandavky, woblery, gumy · dle propozic'], ['02', 'hook', 'Jednoháčky bez protihrotu', 'wobler může mít 2 háčky'], ['03', 'ruler', 'Nástraha min. 18 mm', 'zátěž uvnitř těla'],
  ['04', 'rod', 'Prut max. 2,7 m', 'bez teleskopů a baitcastu'], ['05', 'net', 'Podběrák', 'bezuzlová síťka · max. 2 m · peán'], ['06', 'release', 'Chyť a pusť', 'ryby šetrně zpět do vody']];
RULES.forEach(([num, ic, title, sub], i) => { const row = i < 3 ? 0 : 1, col = i % 3;
  put(...infoCard({ num, ic, title, sub, legH: row ? 0.5 : 3.6 }), { dx: -4 + col * 6.2, dz: row ? 4.2 : -2.2, at: [1.5, 2.4, 3.3, 4.2, 6.2, 7.3][i], res: 2.4, yaw: 0 }); });
bigScreen(18, -7, { w: 10, legH: 2.0, at: 1.2, yaw: -0.15, program: [{ t0: 6.0, t1: 7.6, clip: 'netw', kb: [1.0, 1.06] }, { t0: 7.6, t1: 12, clip: 'release', kb: [1.0, 1.14], focus: [0.6, 0.45] }] });
put(...angler(3, -1, { pose: 'net' }), { dx: 13.5, dz: 5, at: 0.8 }); put(...bucket(C.red), { dx: 15, dz: 6.5 });
backdrop(72, { z0: -22, z1: -18, x0: -22, x1: 24 }); bush(-14, 3); tree('rowan', -16, -7);
TL(CUR, [
  { t0: 0.35, x: L0, y: 150, text: 'Soutěžní a závodní řád', style: 'kick', hinge: 'left' },
  { t0: 0.35 + B(1), x: L0, y: 200, text: 'Jednotná pravidla', style: 'h2', rot: -0.5 },
  { t0: 0.35 + B(2), x: L0 + 10, y: 286, text: 'pro všechny.', style: 'h2', variant: 'red', rot: 0.5 },
]);

// --- 6 ALL: four different anglers, a word sign each on the beat; the tagline
shot('all', { yaw: [8, -6], pitch: [32, 36], dist: [36, 40], off: [[1, 2.8, -3], [1, 2.4, -2]] });
CUR = ST.all; setBuildCamera(CUR);
stationPage(CUR, (g, r) => { pondPrint(g, r, 1, -9, 15, 4.5); for (const x of [-10, -3.5, 3, 9.5]) mat(g, r, x, -2.2, 0); });
rnd = P2.rng(81);
const WORDS = ['Muži', 'Ženy', 'Junioři', 'Začátečníci'];
const FIG = [figure(1, { jacket: '#4f6e72', cap: C.red }), figure(2, { jacket: C.red, hair: '#7a4a2a' }), figure(3, { jacket: '#c98a2e', cap: C.navy, h: 0.8 }), figure(4, { jacket: '#6f7a45', cap: C.cream, arms: 'none' })];
const wordSign = (w, col) => board(w.length * 0.62 + 1.2, 1.6, { legH: 3.2, frame: C.woodD, bg: col, rim: 0.12, inset: 0.5, content: (P, b) => P.draw((g) => T(g, w.toLocaleUpperCase('cs-CZ'), 0, b.y0 + 0.36, 0.85, { align: 'center', color: C.paper, maxW: b.w - 0.3 })) });
[-10, -3.5, 3, 9.5].forEach((x, i) => {
  put(...FIG[i], { dx: x, dz: -1.6, at: B(i * 2) + 0.3, yaw: 0 });
  put(...wordSign(WORDS[i], i % 2 ? C.navy : C.red), { dx: x + 1.2, dz: -3.2, at: B(i * 2) + 0.5, res: 1.8, yaw: 0 });
});
backdrop(82, { z0: -20, z1: -16, x0: -24, x1: 24 }); bush(-17, 0); bush(17, 1);
TL(CUR, [
  { t0: BAR(CUR.bar0 + 2) - CUR.a, x: L0, y: 760, text: 'Jednotná pravidla pro všechny', style: 'kick', hinge: 'left' },
  { t0: BAR(CUR.bar0 + 2) - CUR.a, x: L0, y: 808, text: 'Nerozhoduje síla.', style: 'h2', rot: -0.5 },
  { t0: BAR(CUR.bar0 + 2) - CUR.a + B(2), x: L0 + 10, y: 894, text: 'Rozhoduje cit, taktika a přesnost.', style: 'h2', variant: 'red', rot: 0.4 },
]);

// --- 7 SEASON: calendar pages, spring blossom on the left, autumn on the right
shot('season', { yaw: [-8, 8], pitch: [34, 38], dist: [42, 38], off: [[-1, 3.0, -1], [0, 3.0, -1]] });
CUR = ST.season; setBuildCamera(CUR);
stationPage(CUR, (g, r) => { gravelPlaza(g, r, 2, 0, 19, 6); });
rnd = P2.rng(91);
[['Jaro', 'víkend 1', 1], ['Jaro', 'víkend 2', 3], ['Podzim', 'víkend 3', 5], ['Podzim', 'MČR', 7]].forEach(([s, w, d0], k) =>
  put(...calendarPage(s, w, d0, { mcr: w === 'MČR' }), { dx: -8.5 + k * 6.5, dz: 0, at: B(2) + k * B(2), res: 2.2, yaw: 0 }));
put(...board(6.2, 2.0, { legH: 0.4, frame: C.woodD, bg: C.paper, rim: 0.12, header: { h: 0.75, color: C.navy }, content: (P, b) => P.draw((g) => { T(g, 'VOLNÉ TERMÍNY', b.x0 + 0.25, b.y0 + b.h - 0.55, 0.42, { color: C.paper }); T(g, 'pro další závody doma i v zahraničí', b.x0 + 0.25, b.y0 + 0.3, 0.34, { weight: 600, family: 'Source Sans 3', maxW: b.w - 0.4 }); }) }), { dx: 12, dz: 6.5, at: B(14), res: 2, yaw: -0.15 });
for (const [x, z] of [[-17, -6], [-13, -12], [-20, 1]]) tree('blossom', x, z, 0.95); for (const [x, z] of [[19, -6], [15, -12], [22, 1]]) tree(pick(['birch', 'rowan']), x, z, 1);
backdrop(92, { z0: -18, z1: -15, x0: -8, x1: 10, kinds: ['spring', 'pine', 'birch'] });
TL(CUR, [
  { t0: 0.35, x: L0, y: 150, text: 'Jak probíhá sezóna', style: 'kick', hinge: 'left' },
  { t0: 0.35 + B(1), x: L0, y: 200, text: '4 dvoudenní víkendy.', style: 'h2', rot: -0.5 },
  { t0: 0.35 + B(10), x: L0 + 10, y: 286, text: '8 závodních dnů.', style: 'h2', variant: 'red', rot: 0.5 },
]);

// --- 8 RANK: the season ranking as a stepped stack of row strips (each its own card)
shot('rank', { yaw: [-5, 5], pitch: [30, 32], dist: [38, 36], off: [[1.5, 5.6, -2], [1.5, 5.4, -2]] });
CUR = ST.rank; setBuildCamera(CUR);
stationPage(CUR, (g, r) => { gravelPlaza(g, r, 2, 0, 16, 7); });
rnd = P2.rng(101);
const RK = { A: [3, 2, 3, 2, 6, 5, 3, 10], B: [10, 10, 2, 1, 2, 18, 1, 18], C: [2, 6, 8, 5, 5, 17, 2, 24], D: [18, 5, 5, 10, 11, 12, 18, 1], E: [13, 9, 4, 18, 18, 10, 9, 2] };
const RN = { A: 'Denis Zaikin', B: 'Dominik Švub', C: 'Alexandr Kulaev', D: 'Radim Tosecký', E: 'Miroslav Kučera' };
const worst2 = (v) => v.map((x, i) => [x, i]).sort((a, b) => b[0] - a[0]).slice(0, 2).map(([, i]) => i);
const RW = 19, COLX = (c) => -RW / 2 + 5.9 + c * 1.32;
const strip = (k, cells) => board(RW, 1.25, { legH: 0.6 + (5 - k) * 1.12, frame: C.navy, bg: k === 0 ? C.navy : C.paper, rim: 0.08, inset: 1.6, legW: 0.26, content: (P, b) => P.draw((g) => cells(g, b)) });
put(...strip(0, (g, b) => { for (let c = 0; c < 8; c++) T(g, String(c + 1), COLX(c), b.y0 + 0.3, 0.55, { align: 'center', color: C.paper }); T(g, 'Σ', COLX(8.3), b.y0 + 0.3, 0.62, { align: 'center', color: C.gold }); T(g, 'den', -RW / 2 + 0.5, b.y0 + 0.32, 0.45, { color: '#b8c0d8', weight: 800 }); }), { dx: 1, dz: -3.6, at: 0.6, res: 2.2, yaw: 0 });
Object.keys(RK).forEach((key, k) => {
  const v = RK[key], w2 = worst2(v), sum = v.reduce((a, b) => a + b, 0) - w2.reduce((s, i) => s + v[i], 0);
  const row = (full) => strip(k + 1, (g, b) => {
    T(g, `${k + 1}.`, -RW / 2 + 0.35, b.y0 + 0.3, 0.55, { color: C.red });
    T(g, RN[key], -RW / 2 + 1.25, b.y0 + 0.3, 0.5, { maxW: 4.3 });
    v.forEach((n, c) => { const cut = full && w2.includes(c); T(g, String(n), COLX(c), b.y0 + 0.3, 0.55, { align: 'center', color: cut ? '#9a8f80' : C.navy, weight: cut ? 800 : 900 });
      if (cut) { g.strokeStyle = C.red; g.lineWidth = 0.09; g.beginPath(); g.moveTo(COLX(c) - 0.42, b.y0 + 0.26); g.lineTo(COLX(c) + 0.42, b.y0 + 0.66); g.stroke(); } });
    g.fillStyle = full ? (k === 0 ? C.gold : '#e8dcc0') : '#efe8da'; D.rect(g, COLX(8.3) - 0.72, b.y0 + 0.06, 1.44, b.h - 0.12, 0.08);
    if (full) T(g, String(sum), COLX(8.3), b.y0 + 0.28, 0.62, { align: 'center', color: C.navy });
  });
  // first the plain row (placings = points), then the summed row with the two worst days struck folds up over it
  put(...row(false), { dx: 1, dz: -3.6 + (k + 1) * 0.95, at: B(2) + k * B(2), res: 2.2, yaw: 0 });
  put(...row(true), { dx: 1, dz: -3.6 + (k + 1) * 0.95 + 0.05, at: 7.4 + k * 0.25, res: 2.2, yaw: 0 });
});
put(...board(6.4, 1.3, { legH: 0.3, frame: C.navy, bg: C.paper, rim: 0.1, content: (P, b) => P.draw((g) => { T(g, '×', b.x0 + 0.25, b.y0 + 0.27, 0.7, { color: C.red }); T(g, 'neúčast = počet závodníků + 20 bodů', b.x0 + 0.95, b.y0 + 0.36, 0.36, { weight: 600, family: 'Source Sans 3', maxW: b.w - 1.1 }); }) }), { dx: 7.5, dz: 5.6, at: B(14), res: 2, yaw: -0.1 });
put(...figure(5, { jacket: C.navy, cap: C.red }), { dx: -12, dz: 3.5 }); put(...flagPole(0), { dx: -14.5, dz: 0 }); put(...flagPole(1), { dx: 16.5, dz: 0 });
backdrop(102, { z0: -18, z1: -14, x0: -22, x1: 24 });
TL(CUR, [
  { t0: 0.35, x: L0, y: 120, text: 'Celoroční žebříček', style: 'kick', hinge: 'left' },
  { t0: 0.35 + B(1), x: L0, y: 168, text: 'Umístění = body.', style: 'h2', rot: -0.5 },
  { t0: 6.2, x: L0 + 10, y: 252, text: 'Nejnižší součet vede.', style: 'h2', variant: 'red', rot: 0.5 },
  { t0: B(12), x: L0, y: 900, text: 'Σ = součet umístění, nejnižší vede\nz 8 dnů se 2 nejhorší škrtají · pojistka, když nestihneš víkend', style: 'small', hinge: 'bottom', stripe: C.red },
  { t0: B(16), x: 1830, y: 120, anchor: 'tr', text: 'Skutečný žebříček sezóny 2026 · troutareacz.cz', style: 'small', variant: 'navy', hinge: 'top' },
]);

// --- 9 CHAMP: podium, cup, sunburst, confetti
shot('champ', { yaw: [-6, 6], pitch: [30, 30], dist: [34, 36], off: [[0, 5.5, 0], [-5, 5.2, -1]] });
CUR = ST.champ; setBuildCamera(CUR);
stationPage(CUR, (g, r) => { gravelPlaza(g, r, 0, 1, 14, 6); });
rnd = P2.rng(111);
const podium = P2.drawnPiece((g, ink) => {
  const step = (x, w, h, col) => { g.fillStyle = ink(col); D.rect(g, x - w / 2, 0, w, h, 0.06); };
  step(-3.2, 3.2, 1.6, C.navy); step(3.2, 3.2, 1.1, C.navy); step(0, 3.3, 2.3, C.red);
  const fig = (x, y, jacket, up) => { g.fillStyle = ink('#3c4634'); D.rect(g, x - 0.36, y - 0.08, 0.3, 1.35, 0.06); D.rect(g, x + 0.06, y - 0.08, 0.3, 1.35, 0.06);
    g.fillStyle = ink(jacket); D.rect(g, x - 0.48, y + 1.15, 0.96, 1.1, 0.22); g.fillStyle = ink(P2.shade(jacket, -0.15));
    if (up) { P2.fillLimb(g, x - 0.4, y + 2.05, x - 0.8, y + 2.6, x - 0.55, y + 3.2, 0.2, 0.16); P2.fillLimb(g, x + 0.4, y + 2.05, x + 0.8, y + 2.6, x + 0.55, y + 3.2, 0.2, 0.16); }
    else { P2.fillLimb(g, x - 0.42, y + 2.1, x - 0.62, y + 1.8, x - 0.56, y + 1.4, 0.2, 0.16); P2.fillLimb(g, x + 0.42, y + 2.1, x + 0.7, y + 2.4, x + 0.85, y + 2.9, 0.2, 0.16); }
    g.fillStyle = ink(C.skin); D.ell(g, x, y + 2.52, 0.3, 0.32); g.fillStyle = ink(C.navy); D.rect(g, x - 0.31, y + 2.64, 0.62, 0.26, 0.12);
    g.fillStyle = ink('#2a1608', 'print'); D.ell(g, x - 0.1, y + 2.5, 0.035, 0.045); D.ell(g, x + 0.1, y + 2.5, 0.035, 0.045); };
  fig(-3.2, 1.6, '#4f6e72', false); fig(3.2, 1.1, '#9a5a32', false); fig(0, 2.3, C.red, true);
  g.fillStyle = ink(C.gold); D.poly(g, [[-0.62, 5.6], [0.62, 5.6], [0.4, 6.4], [-0.4, 6.4]]); D.ell(g, 0, 5.55, 0.2, 0.35); D.rect(g, -0.4, 5.05, 0.8, 0.2, 0.05);
  g.fillStyle = ink(P2.shade(C.gold, -0.2)); D.ell(g, -0.75, 6.0, 0.2, 0.25); D.ell(g, 0.75, 6.0, 0.2, 0.25);
  g.fillStyle = ink(C.paper, 'print'); g.font = '900 1px Montserrat';
}, { w: 10, h: 6.8, name: 'podium' });
// numbers printed on the steps (a second pass over the same cut)
const [podPts, podPaint] = podium;
put(podPts, (P) => { podPaint(P); P.draw((g) => { T(g, '2', -3.2, 0.4, 0.9, { align: 'center', color: C.paper }); T(g, '1', 0, 0.75, 1.2, { align: 'center', color: C.gold }); T(g, '3', 3.2, 0.25, 0.75, { align: 'center', color: C.paper }); }); }, { dx: 0, dz: 1.5, at: 0.5, res: 2, yaw: 0 });
const rays = (() => { const pts = [[0, 0]]; for (let i = 0; i <= 24; i++) { const a = Math.PI * (0.06 + 0.88 * i / 24), R = i % 2 ? 7.5 : 9.5; pts.push([Math.cos(a) * R, Math.sin(a) * R]); } pts.push([0, 0]);
  return [P2.roughen(pts.slice(0, -1), rnd, { amp: 0.03 }), (P) => { P.fill(C.gold); P.felt(0.4); P.layer((g) => { for (let i = 0; i < 24; i += 2) { const a0 = Math.PI * (0.06 + 0.88 * i / 24), a1 = Math.PI * (0.06 + 0.88 * (i + 1) / 24); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a0) * 10, Math.sin(a0) * 10); g.lineTo(Math.cos(a1) * 10, Math.sin(a1) * 10); g.fill(); } }, '#f3d68a', { lip: 0.5 }); P.innerShade('#6a3a10', { alpha: 0.3 }); }]; })();
put(...rays, { dx: 0, dz: -3.5, at: 0.3, yaw: 0 });
put(...bunting(), { dx: -9, dz: -2 }); put(...bunting(), { dx: 9.5, dz: -2 });
for (const [x, k] of [[-19, 0], [12.5, 1], [-6.5, 2], [7, 0]]) put(...flagPole(k), { dx: x, dz: 3 + (k % 2) });
bigScreen(-14, -5, { w: 9, legH: 2.0, at: 0.6, yaw: 0.2, program: [{ t0: 2.0, t1: 9, clip: 'podium', kb: [1.0, 1.12], focus: [0.5, 0.55] }] });
backdrop(112, { z0: -16, z1: -12, x0: -22, x1: 22 });
const CONFETTI = [1.1, 1.1 + B(4), 1.1 + B(8), 1.1 + B(12)].map((t) => CUR.a + t);
TL(CUR, [
  { t0: 0.1, x: 960, y: 92, anchor: 'tc', text: 'Vítěz celé sezóny', style: 'kick' },
  { t0: B(1.5), x: 960, y: 140, anchor: 'tc', text: 'Mistr ČR', style: 'h1', rot: -0.6 },
  { t0: B(2.5), x: 960, y: 252, anchor: 'tc', text: 'Trout Area', style: 'h1', variant: 'gold', rot: 0.5 },
  { t0: B(5), x: 960, y: 980, anchor: 'tc', text: 'putovní pohár · vyhlášení nejlepší trojice · zvlášť i kategorie HB', style: 'small', hinge: 'bottom' },
]);

// --- 10 WORLD: a printed map, a door that opens, flags + routes from CZ, three international boards
shot('world', { yaw: [-10, 6], pitch: [38, 34], dist: [48, 47], off: [[-2, 3.0, -2], [1, 3.6, -2]] });
CUR = ST.world; setBuildCamera(CUR);
const FLAGS = [['cz', -6, 3], ['pl', -2, -8], ['sk', 4, -4.5], ['de', -12, -7], ['at', 2, 1.5], ['it', -9, -1], ['hu', 9, -1], ['si', 7, 4], ['jp', 19, -2]];
stationPage(CUR, (g, r) => {
  tornFill(g, r, [[-26, -20], [27, -21], [26, 18], [-25, 19]], '#e8dcbc');
  g.strokeStyle = 'rgba(28,42,90,0.16)'; g.lineWidth = 0.08; for (let x = -24; x <= 24; x += 4) { g.beginPath(); g.moveTo(x, -20); g.lineTo(x + 1.2, 18); g.stroke(); } for (let z = -18; z <= 16; z += 4) { g.beginPath(); g.moveTo(-25, z); g.lineTo(26, z - 0.6); g.stroke(); }
  for (const [x, z, rx, rz] of [[-4, -3, 14, 9], [12, -9, 6, 4], [-16, 8, 5, 4]]) tornFill(g, r, ovalPts(x, z, rx, rz, 50, 0.12, x), P2.rgba('#b9ad84', 0.55), null);
  g.setLineDash([0.5, 0.45]); g.strokeStyle = C.red; g.lineWidth = 0.2; const [, cx, cz] = FLAGS[0];
  for (const [, x, z] of FLAGS.slice(1)) { g.beginPath(); g.moveTo(cx, cz); g.quadraticCurveTo((cx + x) / 2, (cz + z) / 2 - 2.5, x, z); g.stroke(); } g.setLineDash([]);
  g.save(); g.translate(20, 12); g.fillStyle = C.navy; for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -2.2); g.lineTo(0.45, 0); g.lineTo(-0.45, 0); g.fill(); } g.fillStyle = C.red; g.beginPath(); g.moveTo(0, -2.6); g.lineTo(0.5, -0.2); g.lineTo(-0.5, -0.2); g.fill(); g.restore();
});
rnd = P2.rng(121);
FLAGS.forEach(([c, x, z], k) => put(...nationFlag(c, { pole: c === 'cz' ? 5.2 : 3.8, fw: c === 'cz' ? 2.8 : 2.0 }), { dx: x, dz: z, at: 0.8 + k * 0.12, res: 1.3 }));
// the door: a frame card + a red door on its own hinge that swings open
put(...board(4.0, 6.2, { legH: 0, frame: C.cream, bg: '#2a3a6a', rim: 0.35, content: (P, b) => P.draw((g) => { const gr = g.createLinearGradient(0, b.y0, 0, b.y0 + b.h); gr.addColorStop(0, '#f6dca0'); gr.addColorStop(1, '#fff3d6'); g.fillStyle = gr; g.fillRect(b.x0, b.y0, b.w, b.h); }) }), { dx: -15.5, dz: 4, at: 0.5, yaw: 0.25 });
const doorH = put(P2.roughen([[0, 0], [3.25, 0], [3.25, 5.45], [0, 5.45]], rnd, { amp: 0.01 }), (P) => { P.fill(C.red); P.felt(0.4); P.layer((g) => { D.rect(g, 0.35, 0.4, 2.55, 2.1, 0.08); D.rect(g, 0.35, 2.9, 2.55, 2.2, 0.08); }, P2.shade(C.red, -0.12), { lip: 0.6 }); P.layer((g) => D.ell(g, 2.75, 2.7, 0.17, 0.17), C.gold); P.innerShade('#3a1008', { alpha: 0.3 }); }, { dx: -15.5 - 1.6 * Math.cos(0.25), dz: 4.05 + 1.6 * Math.sin(0.25), at: 0.5, yaw: 0.25, self: false });
const WC = [['hb', 'H-Battle', 'evropský pohár na tvrdé nástrahy · dvoudenní'], ['atlas', 'ATLAS', 'mezinárodní unie lig · týmový World Cup'], ['fips', 'Mistrovství světa', 'FIPSed · reprezentace ČR']];
WC.forEach(([k, t, s], i) => put(...logoCard(IMG[k], { w: 5.8, h: 4.4, legH: 1.6, cap: t, sub: s, frame: C.navy }), { dx: -1 + i * 6.6, dz: 7 - i * 0.4, at: [6.6, 8.0, 9.3][i], res: 2.2, yaw: -0.08 }));
bigScreen(11, -14, { w: 10, legH: 2.2, yaw: -0.12, at: 0.8, program: [{ t0: 3.6, t1: 16, clip: 'worldc', kb: [1.0, 1.15], focus: [0.4, 0.5] }] });
backdrop(122, { z0: -24, z1: -21, x0: -24, x1: 26 });
TL(CUR, [
  { t0: 0.35, x: L0, y: 150, text: 'Mezinárodní scéna', style: 'kick', hinge: 'left' },
  { t0: 0.35 + B(1), x: L0, y: 200, text: 'Žebříček otevírá', style: 'h2', rot: -0.5 },
  { t0: 0.35 + B(2), x: L0 + 10, y: 286, text: 'dveře do světa.', style: 'h2', variant: 'red', rot: 0.5 },
]);

// --- 11 NUM: the league ladder is crossed out; one season: ranking -> nomination -> national team
shot('num', { yaw: [-8, 6], pitch: [36, 38], dist: [46, 43], off: [[2, 3.0, -1], [4, 3.0, -1]] });
CUR = ST.num; setBuildCamera(CUR);
stationPage(CUR, (g, r) => { gravelPlaza(g, r, -10, 0, 9, 6);
  const route = P2.pathLine([[-4, 5], [3, 3], [9, 5], [15, 2.5], [21, 4]]); tornFill(g, r, [...route.pts.map(([x, z]) => [x, z - 1.1]), ...route.pts.slice().reverse().map(([x, z]) => [x, z + 1.1])], C.path);
  g.fillStyle = C.red; for (const [x, z] of [[6, 4], [12.5, 3.6]]) { g.beginPath(); g.moveTo(x + 0.9, z); g.lineTo(x - 0.4, z - 0.7); g.lineTo(x - 0.4, z + 0.7); g.fill(); } });
rnd = P2.rng(131);
const stairs = P2.drawnPiece((g, ink) => { [[-3, 1.6, '#8a8058'], [0, 3.2, '#6f7a45'], [3, 4.8, '#4f6e72']].forEach(([x, h, c]) => { g.fillStyle = ink(c); D.rect(g, x - 1.55, 0, 3.1, h, 0.05); }); }, { w: 9.6, h: 5.0, name: 'stairs' });
put(stairs[0], (P) => { stairs[1](P); P.draw((g) => { [['Krajská', 'liga', -3, 1.6], ['2.', 'liga', 0, 3.2], ['1.', 'liga', 3, 4.8]].forEach(([a, b2, x, h]) => { T(g, a, x, h - 0.65, 0.42, { align: 'center', color: C.paper, maxW: 2.9 }); T(g, b2, x, h - 1.15, 0.42, { align: 'center', color: C.paper }); }); }); }, { dx: -11, dz: -1, at: B(0.5), res: 2, yaw: 0 });
put(P2.roughen([[-5.4, 0], [-4.4, 0], [5.4, 4.6], [5.4, 5.6], [4.4, 5.6], [-5.4, 1.0]], rnd, { amp: 0.02 }), (P) => { P.fill(C.red); P.felt(0.4); P.innerShade('#3a1008', { alpha: 0.3 }); }, { dx: -11, dz: 1.2, at: B(3), yaw: 0 });
put(...figure(6, { jacket: C.navy, cap: C.red }), { dx: -4, dz: 5.6, at: B(5) });
['Žebříček', 'Nominace', 'Reprezentace'].forEach((w, k) => put(...board(4.6, 1.6, { legH: 2.2, frame: C.woodD, bg: k === 2 ? C.red : C.navy, rim: 0.12, inset: 0.8, content: (P, b) => P.draw((g) => T(g, w.toLocaleUpperCase('cs-CZ'), 0, b.y0 + 0.4, 0.62, { align: 'center', color: C.paper, maxW: b.w - 0.3 })) }), { dx: 3 + k * 6.6, dz: 1.2 + (k % 2) * 0.6, at: B(7) + k * B(0.5), res: 2, yaw: -0.05 }));
backdrop(132, { z0: -17, z1: -13, x0: -22, x1: 24 }); bush(18, -5);
TL(CUR, [
  { t0: 0.35, x: L0, y: 150, text: 'Nominace', style: 'kick', hinge: 'left' },
  { t0: B(4.5), x: L0, y: 200, text: 'Jedna sezóna', style: 'h1', rot: -0.6 },
  { t0: B(5.5), x: L0 + 10, y: 312, text: 'stačí.', style: 'h1', variant: 'red', rot: 0.6 },
]);

// --- 12 NOMR: the nomination rules as a folded document with a red PDF tab + three international medallions
shot('nomr', { yaw: [-8, 6], pitch: [32, 34], dist: [40, 37], off: [[4, 4.6, 0], [5, 4.6, 0]] });
CUR = ST.nomr; setBuildCamera(CUR);
stationPage(CUR, (g, r) => { gravelPlaza(g, r, 3, 0, 13, 6); });
rnd = P2.rng(141);
put(...docSheet(IMG.docNR, 'Nominační řád', { w: 6.2, h: 8.4, legH: 0.6 }), { dx: 1, dz: -1, at: 1.8, res: 2.2, yaw: 0 });
const medal = (img) => [P2.roughen([[-0.12, 0], [0.12, 0], [0.12, 1.4], ...Array.from({ length: 40 }, (_, i) => { const a = -Math.PI / 2 + 0.12 + i / 39 * (Math.PI * 2 - 0.24); return [Math.cos(a) * 1.5, 2.9 + Math.sin(a) * 1.5]; }), [-0.12, 1.4]], rnd, { amp: 0.01 }),
  (P) => { P.fill(C.woodD); P.layer((g) => D.ell(g, 0, 2.9, 1.42, 1.42), C.white, { lip: 0.6 }); P.draw((g) => fitIM(g, img, 0, 2.9, 2.2, 2.2)); P.innerShade('#3a2010', { alpha: 0.2 }); }];
['hb', 'atlas', 'fips'].forEach((k, i) => put(...medal(IMG[k]), { dx: 8.5 + i * 3.6, dz: 2.5 + (i % 2) * 0.8, at: 3.6 + i * 0.25, res: 2.4, yaw: -0.1 }));
put(...figure(7, { jacket: '#4f6e72', cap: C.navy }), { dx: -7, dz: 3 });
backdrop(142, { z0: -17, z1: -13, x0: -22, x1: 24 }); tree('rowan', -15, -4); bush(-13, 4);
TL(CUR, [
  { t0: 0.35, x: L0, y: 150, text: 'Nominace na mezinárodní závody', style: 'kick', hinge: 'left' },
  { t0: 0.35 + B(1), x: L0, y: 200, text: 'Jak se nominuje?', style: 'h1', rot: -0.5 },
  { t0: 2.6, x: L0, y: 900, text: 'Nominační řád\nzákladem je žebříček · troutareacz.cz › Dokumenty', style: 'p', hinge: 'bottom', stripe: C.red },
]);

// --- 13 SYS: an open system: a paper laptop with an abstract site, a phone, paper trout gliding in a stream
shot('sys', { yaw: [8, -6], pitch: [34, 38], dist: [36, 34], off: [[-3, 3.2, -1], [-2, 3.2, -1]] });
CUR = ST.sys; setBuildCamera(CUR);
const STREAM = { z: 6.5 };
stationPage(CUR, (g, r) => { gravelPlaza(g, r, 4, -2, 12, 5); const pts = []; for (let i = 0; i <= 30; i++) { const x = -28 + i * 2; pts.push([x, STREAM.z - 2.2 + Math.sin(i * 0.5) * 0.5]); } for (let i = 30; i >= 0; i--) { const x = -28 + i * 2; pts.push([x, STREAM.z + 2.4 + Math.sin(i * 0.5 + 1) * 0.5]); } tornFill(g, r, pts, C.water); rippleMarks(g, r, (a, k) => [-26 + ((a * 9) % 52), STREAM.z + Math.sin(a * 5) * 1.6 * k], 40); });
rnd = P2.rng(151);
const laptop = board(9.2, 5.8, { legH: 0.5, legW: 1.4, inset: 2.4, frame: '#3a3f4a', bg: '#f4f1ea', rim: 0.32, round: 0.05, content: (P, b) => {
  P.layer((g) => D.rect(g, b.x0, b.y0 + b.h - 0.7, b.w, 0.7), C.navy, { lip: 0.4, shadow: 0.5 });
  P.layer((g) => D.rect(g, b.x0 + 0.3, b.y0 + 2.4, b.w * 0.55, b.h - 3.4, 0.08), C.water, { lip: 0.5 });
  P.draw((g) => { g.fillStyle = C.red; D.rect(g, b.x0 + 0.25, b.y0 + b.h - 0.48, 0.9, 0.26, 0.05); g.fillStyle = '#c9cfe0'; for (let k = 0; k < 4; k++) D.rect(g, b.x0 + b.w - 3.4 + k * 0.8, b.y0 + b.h - 0.45, 0.55, 0.2, 0.05);
    g.fillStyle = '#c9c6a6'; D.ell(g, b.x0 + 0.3 + b.w * 0.275, b.y0 + 2.4 + (b.h - 3.4) / 2, 1.3, 0.38); g.fillStyle = '#6f7a4a'; D.ell(g, b.x0 + 0.3 + b.w * 0.275, b.y0 + 2.55 + (b.h - 3.4) / 2, 1.1, 0.16);
    for (let k = 0; k < 3; k++) { g.fillStyle = '#e4e0d4'; D.rect(g, b.x0 + 0.3 + k * 2.85, b.y0 + 0.3, 2.6, 1.8, 0.1); g.fillStyle = [C.red, C.navy, C.gold][k]; D.rect(g, b.x0 + 0.5 + k * 2.85, b.y0 + 1.5, 1.2, 0.3, 0.05); g.fillStyle = '#b9b4a6'; D.rect(g, b.x0 + 0.5 + k * 2.85, b.y0 + 0.9, 2.1, 0.2); D.rect(g, b.x0 + 0.5 + k * 2.85, b.y0 + 0.55, 1.6, 0.2); }
    g.fillStyle = '#d4cfc2'; for (let k = 0; k < 5; k++) D.rect(g, b.x0 + b.w * 0.62, b.y0 + 4.2 - k * 0.42, b.w * 0.32, 0.22, 0.05); });
} });
put(...laptop, { dx: 3, dz: -3, at: 1.0, res: 2, yaw: 0 });
put(P2.roughen([[-5.2, 0], [5.2, 0], [4.6, 1.0], [-4.6, 1.0]], rnd, { amp: 0.01 }), (P) => { P.fill('#4a505c'); P.layer((g) => { for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) D.rect(g, -4.3 + c * 0.73 + r * 0.1, 0.12 + r * 0.29, 0.6, 0.22, 0.04); }, '#6a707c', { lip: 0.3 }); }, { dx: 3, dz: -1.6, at: 0.8, yaw: 0 });
put(...board(2.3, 4.2, { legH: 0.2, legW: 0.5, inset: 0.6, frame: '#2a2e36', bg: '#f4f1ea', rim: 0.18, round: 0.2, content: (P, b) => P.draw((g) => { g.fillStyle = C.navy; D.rect(g, b.x0, b.y0 + b.h - 0.5, b.w, 0.5); for (let k = 0; k < 4; k++) { g.fillStyle = k ? '#e4e0d4' : C.red; D.rect(g, b.x0 + 0.15, b.y0 + 0.3 + k * 0.82, b.w - 0.3, 0.62, 0.08); } }) }), { dx: 10.5, dz: 0.5, at: 1.6, res: 2, yaw: -0.2 });
put(...figure(8, { jacket: C.red, cap: C.navy }), { dx: -6.5, dz: 1 }); put(...figure(9, { jacket: '#6f7a45', hair: '#3a2a1a', arms: 'none' }), { dx: -9, dz: 2 });
backdrop(152, { z0: -16, z1: -12, x0: -22, x1: 24 });
const SWIM = Array.from({ length: 6 }, (_, i) => ({ x0: -24 + i * 8.5, sp: 2.2 + (i % 3) * 0.7, dir: i % 2 ? -1 : 1, dz: STREAM.z - 0.8 + (i % 3) * 0.8 }));
TL(CUR, [
  { t0: 0.35, x: L0, y: 150, text: 'Otevřený systém', style: 'kick', hinge: 'left' },
  { t0: 0.35 + B(1), x: L0, y: 200, text: 'Přihlásit se', style: 'h1', rot: -0.6 },
  { t0: 0.35 + B(2), x: L0 + 10, y: 312, text: 'může každý.', style: 'h1', variant: 'red', rot: 0.5 },
  ...['Registrace a platba online', 'Losování automaticky', 'Výsledky a žebříček online', 'MČR: nejlepší ze žebříčku'].map((t, i) => ({ t0: 0.35 + B(4) + i * B(1), x: L0, y: 455 + i * 64, text: t, style: 'chip', icon: 'check', hinge: 'left' })),
]);

// --- 14 START: basic kit on four cards, two anglers chatting by the tent
shot('start', { yaw: [-6, 8], pitch: [34, 38], dist: [38, 35], off: [[-1, 3.0, 0], [0, 3.0, 0]] });
CUR = ST.start; setBuildCamera(CUR);
stationPage(CUR, (g, r) => { gravelPlaza(g, r, 1, 1, 16, 6); pondPrint(g, r, 3, -15, 14, 3.4, { ring: false }); });
rnd = P2.rng(161);
[['Prut', 'do 2,7 m · UL / L', 'rod'], ['Naviják', 'velikost 1000–2000', 'reel'], ['Nástrahy', 'plandavky a woblery', 'lures'], ['Podběrák', 'gumová síťka · peán', 'net']].forEach(([t, s, ic], i) =>
  put(...infoCard({ ic, title: t, sub: s, w: 5.2, h: 4.4, legH: 0.6 }), { dx: -7.5 + i * 5.9, dz: 3, at: 1.5 + i * 0.65, res: 2.4, yaw: 0 }));
judgeTent(CUR, 14, -6, undefined, -0.3);
put(...angler(4, 1, { pose: 'stand', jacket: C.navy, cap: C.red }), { dx: -12, dz: -4 }); put(...angler(6, -1, { pose: 'stand', jacket: '#9a5a32', cap: C.cream }), { dx: -8, dz: -4.5 });
put(...tackle('#4f6e5a'), { dx: -10, dz: -2.5 }); put(...stool(), { dx: -14, dz: -2.6 });
backdrop(162, { z0: -22, z1: -19, x0: -24, x1: 24 }); bush(18, 3);
TL(CUR, [
  { t0: 0.35, x: L0, y: 150, text: 'Jak začít?', style: 'kick', hinge: 'left' },
  { t0: 0.35 + B(1), x: L0, y: 200, text: 'Na začátek stačí základní výbava.', style: 'h2', rot: -0.5 },
  { t0: B(10), x: L0, y: 960, text: 'Přátelská atmosféra. Zkušení rádi poradí.', style: 'chip', variant: 'cream', hinge: 'bottom', stripe: C.red },
]);

// --- 15 DOCS: four documents with red PDF tabs
shot('docs', { yaw: [6, -6], pitch: [32, 35], dist: [36, 33], off: [[1, 3.6, -1], [1, 3.6, -1]] });
CUR = ST.docs; setBuildCamera(CUR);
stationPage(CUR, (g, r) => { gravelPlaza(g, r, 2, 0, 16, 6); });
rnd = P2.rng(171);
[['docZR', 'Závodní řád'], ['docSR', 'Soutěžní řád'], ['docNR', 'Nominační řád'], ['docKZ', 'Kodex závodníka']].forEach(([k, t], i) =>
  put(...docSheet(IMG[k], t, { w: 5.0, h: 6.8, legH: 0.5 }), { dx: -6.6 + i * 5.7, dz: 0.5 + Math.abs(i - 1.5) * 0.8, at: 1.4 + i * 0.45, res: 2.2, yaw: (1.5 - i) * 0.06 }));
put(...figure(10, { jacket: C.navy, hair: '#7a4a2a', arms: 'none' }), { dx: -13, dz: 3 }); put(...flagPole(2), { dx: 15.5, dz: 1 });
backdrop(172, { z0: -16, z1: -12, x0: -22, x1: 24 });
TL(CUR, [
  { t0: 0.35, x: L0, y: 120, text: 'Dokumenty', style: 'kick', hinge: 'left' },
  { t0: 0.35 + B(1), x: L0, y: 168, text: 'Všechna pravidla', style: 'h2', rot: -0.5 },
  { t0: 0.35 + B(2), x: L0 + 10, y: 252, text: 'na webu.', style: 'h2', variant: 'red', rot: 0.5 },
  { t0: B(5), x: 1830, y: 130, anchor: 'tr', text: 'troutareacz.cz › Dokumenty', style: 'chipB', variant: 'white', stripe: C.red, hinge: 'top' },
]);

// --- 16 CRS: the main partner board + three international leagues
shot('crs', { yaw: [-6, 6], pitch: [32, 36], dist: [38, 34], off: [[1, 3.6, -1], [1, 3.6, -1]] });
CUR = ST.crs; setBuildCamera(CUR);
stationPage(CUR, (g, r) => { gravelPlaza(g, r, 1, 0, 16, 6); });
rnd = P2.rng(181);
put(...board(13.5, 5.6, { legH: 2.0, frame: C.navy, bg: C.white, rim: 0.2, content: (P, b) => P.draw((g) => { T(g, 'HLAVNÍ PARTNER', 0, b.y0 + b.h - 0.75, 0.5, { align: 'center', color: C.red, spacing: 2 }); fitIM(g, IMG.crs, 0, b.y0 + (b.h - 0.9) / 2, b.w - 1.0, b.h - 1.6); }) }), { dx: 1, dz: -3.5, at: 0.4, res: 2.0, yaw: 0 });
[['fips', 'FIPSed', 'mistrovství světa'], ['atlas', 'ATLAS', 'týmový World Cup'], ['hb', 'H-Battle', 'evropský pohár HB']].forEach(([k, t, s], i) =>
  put(...logoCard(IMG[k], { w: 4.6, h: 3.8, legH: 0.4, cap: t, sub: s, frame: C.navy }), { dx: -5 + i * 6, dz: 4, at: 2.4 + i * 0.35, res: 2.2, yaw: 0 }));
for (const [x, k] of [[-11, 0], [13, 1]]) put(...flagPole(k), { dx: x, dz: 0 });
put(...nationFlag('cz'), { dx: -13.5, dz: -2 });
backdrop(182, { z0: -16, z1: -12, x0: -22, x1: 24 });
TL(CUR, [
  { t0: 0.1, x: L0, y: 150, text: 'Hlavní partner', style: 'kick', hinge: 'left' },
  { t0: 2.4, x: L0, y: 960, text: 'Svazy a ligy, kam jezdíme', style: 'chipB', variant: 'navy', hinge: 'bottom' },
]);

// --- 17 LAKES: two pond dioramas: Líheň Liběchov (CZ) and Kolorowe Pstrągi, Klonówiec (PL); the camera travels across
shot('lakes', { yaw: [-12, 12], pitch: [32, 32], dist: [40, 40], off: [[-8, 6.6, -2], [8, 6.6, -2]] });
CUR = ST.lakes; setBuildCamera(CUR);
stationPage(CUR, (g, r) => {
  pondPrint(g, r, -12, -1, 7, 4, { ph: 1 });
  gravelPlaza(g, r, 12, -1, 10, 6);
  for (const [x, w] of [[6.5, 3], [10.8, 3.2], [15.2, 3], [19.4, 2.6]]) { tornFill(g, r, [[x - w / 2, -6], [x + w / 2, -6], [x + w / 2, 3.5], [x - w / 2, 3.5]], C.rim); tornFill(g, r, [[x - w / 2 + 0.3, -5.7], [x + w / 2 - 0.3, -5.7], [x + w / 2 - 0.3, 3.2], [x - w / 2 + 0.3, 3.2]], C.water, null); }
  g.setLineDash([0.6, 0.5]); g.strokeStyle = C.red; g.lineWidth = 0.22; g.beginPath(); g.moveTo(-5, 5); g.quadraticCurveTo(0, 9, 5, 5); g.stroke(); g.setLineDash([]);
});
rnd = P2.rng(191);
house(CUR, -17.5, -5.5, { w: 5, d: 3, wall: C.cream, roofC: '#8a3a2a' });
for (const [x, z] of [[-6, -7], [-20, 1], [-9, -9]]) tree('birch', x, z, 0.9);
put(...nationFlag('cz'), { dx: -19, dz: 4 });
put(...logoCard(IMG.libechov, { w: 5.2, h: 5.0, legH: 0.8, cap: 'Líheň Liběchov', sub: 'Česko · sportovní rybník Malý Sporťáček' }), { dx: -9.5, dz: 3.6, at: 1.0, res: 2.2, yaw: 0.05 });
put(...angler(2, 1), { dx: -16.5, dz: 1.5 }); put(...angler(5, -1), { dx: -6, dz: -1.5 });
for (const [x, z] of [[8, -8.5], [13, -9], [18, -8.4]]) house(CUR, x, z, { w: 2.6, d: 2.2, h: 1.8, wall: '#c8442e', roofC: '#5a2a1e', windows: 1, yaw: 0 });
for (const x of [5, 21, 24]) tree('pine', x, -12 + rnd() * 2, 0.9);
put(...nationFlag('pl'), { dx: 23, dz: 2 });
put(...logoCard(IMG.klonowiec, { w: 5.2, h: 5.0, legH: 0.8, cap: 'Kolorowe Pstrągi', sub: 'Polsko · Łowisko Klonówiec u Lešna' }), { dx: 12.5, dz: 4.0, at: 4.4, res: 2.2, yaw: -0.05 });
put(...angler(7, 1), { dx: 8.8, dz: 4.4, at: 4.2 }); put(...angler(3, -1), { dx: 17.3, dz: 4.4, at: 4.3 });
backdrop(192, { z0: -19, z1: -16, x0: -26, x1: -8, kinds: ['birch', 'rowan', 'pine'] });
bigScreen(1, -10, { w: 8, legH: 0.5, at: 0.6, program: [{ t0: 0.9, t1: 4.4, clip: 'libechov' }, { t0: 4.4, t1: 16, clip: 'klon' }] });
leap(CUR, 2.6, -12, -1); leap(CUR, 7.4, 10.8, -2, { span: 2.2, h: 2 }); leap(CUR, 11.0, 15.2, -1, { span: 2.2, h: 2, kind: 'char' });
TL(CUR, [
  { t0: 0.35, x: L0, y: 150, text: 'Naše revíry', style: 'kick', hinge: 'left' },
  { t0: 0.35 + B(1), x: L0, y: 200, text: 'Závodíme doma i v zahraničí.', style: 'h2', rot: -0.5 },
]);

// --- 18 SPON: partner logos on flip boards; Gausse Holler mark with its turning ring (HUD)
shot('spon', { yaw: [-5, 5], pitch: [30, 33], dist: [36, 34], off: [[1, 3.8, -1], [1, 3.8, -1]] });
CUR = ST.spon; setBuildCamera(CUR);
stationPage(CUR, (g, r) => { gravelPlaza(g, r, 1, 0, 16, 6); });
rnd = P2.rng(201);
[['troutshop', 0], ['activefishing', 0], ['bosset', 0], ['jigovky', 1], ['moonky', 1], ['velkaryba', 0]].forEach(([k, dark], i) => { const row = Math.floor(i / 3), col = i % 3;
  put(...logoCard(IMG[k], { w: 5.6, h: 2.9, legH: row ? 0.5 : 3.5, dark: !!dark, frame: C.navy }), { dx: -5 + col * 6.3, dz: row ? 3.2 : -1.5, at: 0.7 + i * 0.42, res: 2.2, yaw: 0 }); });
for (const [x, k] of [[-11.5, 0], [13.5, 1]]) put(...flagPole(k), { dx: x, dz: 0 });
put(...bunting(), { dx: 1, dz: -5.5, at: 0.3 });
backdrop(202, { z0: -16, z1: -12, x0: -22, x1: 24 });
TL(CUR, [
  { t0: 0.35, x: L0, y: 120, text: 'Partneři a sponzoři', style: 'kick', hinge: 'left' },
  { t0: 0.35 + B(1), x: L0, y: 168, text: 'Děkujeme.', style: 'h1', rot: -0.6 },
  { t0: 4.9, x: 960, y: 958, anchor: 'tc', text: 'Otevřeni další spolupráci · pro rozvoj tohoto sportu', style: 'chipB', variant: 'navy', hinge: 'bottom' },
]);
function ghMark(st, t0, t1, x, y, { label = null } = {}) {
  const it = hud.add({ t0, t1, x, y, img: IMG.ghWord, h: 34, fill: BRAND.navy, pad: 18, padL: 96, anchor: 'tc', hinge: 'bottom', out: 0.32 });
  const gear = 58, gx = 20 + gear / 2, gy = (34 + 36) / 2;   // the gear sits in the left margin, the word line right of it
  hud.addChild(it, { img: IMG.ghCore, size: [gear, gear], at: [gx, gy] });
  hud.addChild(it, { img: IMG.ghRing, size: [gear, gear], at: [gx, gy], spin: 360 / 14, center: [256.5 / 512, 257 / 512] });
  return it;
}
ghMark(CUR, CUR.a + 2.8, CUR.b - 0.62, 1500, 112);

// --- 19 CTA: the trout area again with the round TA logo standing over the far bank
shot('cta', { yaw: [-14, 4], pitch: [30, 36], dist: [40, 50], off: [[1, 5.2, -8], [1, 4.4, -5]] });
CUR = ST.cta; setBuildCamera(CUR);
pondWorld(CUR, 211, { tent: false, trees: true, pegs: [3.2, 3.9, 5.5, 6.1, 0.5, 2.6] });
rnd = P2.rng(212);
put(P2.roughen([[-0.35, 0], [0.35, 0], [0.35, 2.4], ...Array.from({ length: 60 }, (_, i) => { const a = -Math.PI / 2 + 0.07 + i / 59 * (Math.PI * 2 - 0.14); return [Math.cos(a) * 4.6, 7.0 + Math.sin(a) * 4.6]; }), [-0.35, 2.4]], rnd, { amp: 0.008 }),
  (P) => { P.fill(C.woodD); P.felt(0.3); P.layer((g) => D.ell(g, 0, 7.0, 4.5, 4.5), C.white, { lip: 0.7, shadow: 1 }); P.draw((g) => fitIM(g, IMG.taRound, 0, 7.0, 8.9, 8.9)); P.innerShade('#3a2010', { alpha: 0.15 }); },
  { dx: 1, dz: -12, at: 0.15, res: 2.0, yaw: 0, scale: 1 });
leap(CUR, 3.0, -3, -3); leap(CUR, 6.0, 5, -2, { kind: 'char' });
TL(CUR, [
  { t0: B(1), x: L0, y: 690, text: 'Přijď si to', style: 'h1', rot: -0.6 },
  { t0: B(2), x: L0 + 10, y: 802, text: 'vyzkoušet.', style: 'h1', variant: 'red', rot: 0.5 },
  { t0: B(4), x: 1830, y: 760, anchor: 'tr', text: 'Pravidla · termíny · výsledky · registrace', style: 'small', variant: 'navy', hinge: 'top' },
  { t0: B(4.5), x: 1830, y: 810, anchor: 'tr', text: 'troutareacz.cz', style: 'h2', variant: 'white', stripe: C.red, rot: -0.4 },
]);
ghMark(CUR, CUR.a + B(10), null, 1480, 965);

// the TA logo bug: the horizontal logo printed on a navy tab, top left, from "what" until the CTA
hud.add({ t0: ST.what.a + 0.25, t1: ST.cta.a - 0.5, x: 40, y: 30, img: IMG.ta, h: 54, fill: BRAND.navy, pad: 12, hinge: 'top', rot: -0.6 });

// ---- 12. cues, visibility, life, leaps, moving parts ---------------------------------------------------------------------------
for (const st of STL) for (const h of st.pieces) { H.cue(h.riseT, () => H.fold(h, true)); if (Number.isFinite(h.fallT)) H.cue(h.fallT, () => H.fold(h, false)); }
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 23, wind: [0.9, 0.3] });
life.fallers({ count: 40, cut: 'leaf', colors: [C.gold, C.amber, C.rust, '#f0c860'], size: [0.2, 0.3], land: 9 });
const splash = life.bursts({ capacity: 90, cut: 'disc', colors: [C.foam, '#cfe2e0', '#9fc8cc'], size: [0.07, 0.12], gravity: 2.2, drag: 1.2 });
const confetti = life.bursts({ capacity: 160, cut: 'disc', colors: [C.red, C.navy, C.gold, C.paper], size: [0.12, 0.2], gravity: 1.6, drag: 1.4 });
life.reset(H.target);
H.onStep((t, dt) => life.update(dt, H.target));
H.onRestart(() => life.reset(H.target));
let confettiN = 0;
H.onRestart(() => { confettiN = 0; });
H.onStep((t) => { while (confettiN < CONFETTI.length && t >= CONFETTI[confettiN]) { const st = ST.champ; for (const dx of [-3, 0, 3]) confetti.spawn([st.x + dx, 6.5, st.z + 1.5], { count: 30, speed: [3, 6], life: [1.2, 2.0], scale: 1 }); confettiN++; } });

const fishCards = {};
const fishCard = (kind, lure) => { const key = kind + lure; if (!fishCards[key]) fishCards[key] = fishPiece({ kind, lure }); return fishCards[key]; };
const ringMat = () => new THREE.MeshBasicMaterial({ color: '#a9d2cf', transparent: true, opacity: 0, depthWrite: false });
for (const L of LEAPS) {
  const [pts, paint] = fishCard(L.kind, L.lure);
  L.t0 += L.st.a;
  L.pivot = new THREE.Group();
  L.card = makeCard(pts, { paint, paper: H.paper, thickness: 0.06, edgeWidth: 0.05, pxPerUnit: 64, seed: 900 + Math.round(L.t0 * 10), back: 'mirror', folds: [], contact: { amount: 0, height: 0.1 } });
  L.card.scale.setScalar(L.scale); L.card.position.y = -0.6;
  L.pivot.add(L.card); L.pivot.position.set(0, -5, 0); H.scene.add(L.pivot);
  L.rings = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.84, 1, 48), ringMat()); m.rotation.x = -Math.PI / 2; m.position.set(0, -1, 0); H.scene.add(m); return m; });
  L.fx = { out: false, in: false };
}
const camNow = new THREE.Vector3();
H.onRestart(() => { for (const L of LEAPS) { L.pivot.position.y = -5; L.fx.out = L.fx.in = false; for (const m of L.rings) m.material.opacity = 0; } });
H.onStep((t) => {
  H.camera.getWorldPosition(camNow);
  for (const L of LEAPS) {
    const s = (t - L.t0) / L.dur, yaw = Math.atan2(camNow.x - L.x, camNow.z - L.z), ux = Math.cos(yaw), uz = -Math.sin(yaw);
    if (s < 0 || s > 1.05) L.pivot.position.y = -5;
    else { const u = Math.min(1, s), dx = (u - 0.5) * L.span, y = -1.6 + 4 * (L.h + 1.6) * u * (1 - u);
      L.pivot.position.set(L.x + ux * dx, y, L.z + uz * dx); L.pivot.rotation.set(0, yaw, 0);
      L.card.rotation.z = Math.atan(4 * (L.h + 1.6) * (1 - 2 * u) / L.span) * 0.85 + Math.sin(t * 22) * 0.06; }
    const sx = (k) => [L.x + ux * (k - 0.5) * L.span, L.z + uz * (k - 0.5) * L.span];
    if (!L.fx.out && s >= 0.12 && s < 1.5) { L.fx.out = true; [L.ox, L.oz] = sx(0.12); splash.spawn([L.ox, 0.1, L.oz], { count: 14, speed: [1.2, 2.4], life: [0.5, 0.9], scale: 1 }); }
    if (!L.fx.in && s >= 0.9 && s < 1.5) { L.fx.in = true; [L.ix, L.iz] = sx(0.9); splash.spawn([L.ix, 0.1, L.iz], { count: 18, speed: [1.4, 2.8], life: [0.5, 1.0], scale: 1 }); }
    L.rings.forEach((m, j) => { const t1 = L.t0 + L.dur * (j ? 0.9 : 0.12), a = (t - t1) / 2.2;
      if (a < 0 || a > 1 || !(j ? L.fx.in : L.fx.out)) { m.material.opacity = 0; return; }
      m.position.set(j ? L.ix : L.ox, 0.04, j ? L.iz : L.oz); m.scale.set(0.4 + a * 2.6, 0.4 + a * 2.6, 1); m.material.opacity = 0.45 * (1 - a) * Math.min(1, a * 8); });
  }
});
// stations far from the clock are hidden (their pieces lie flat anyway): the frame only pays for what it can show
H.onRestart(() => { for (const st of STL) st.vis = null; });
// a piece that rises late in its scene (a score digit, a summed row, a word sign) lies hidden until just before its cue,
// so the flat stack never gives the story away; a piece folded mid-scene (an old score digit) goes once it lies flat
const pieceVis = (h, t) => (h.riseT - h.st.a < 2.5 || t >= h.riseT - 0.04) && (h.fallT >= h.st.b - 1.5 || t < h.fallT + 0.9);
H.onStep((t) => { for (const st of STL) { const v = t >= st.a - 1.8 && t <= st.b + 1.8; st.vis = v; for (const h of st.pieces) h.group.visible = v && pieceVis(h, t); } });
// rotation round the pond: every round odd pegs move +2, even -2 (ROT[k].dir), gliding along the bank
H.onStep((t) => {
  const st = ST.duel, ts = t - st.a;
  if (ts < -2 || ts > st.b - st.a + 2) return;
  let shift = 0; for (let k = 1; k < ROUND_T.length; k++) shift += clamp((ts - ROUND_T[k] - 0.15) / 1.3, 0, 1) ** 1 * 0 + ease((ts - ROUND_T[k] - 0.15) / 1.3);
  for (const R of ROT) { const a = pegA(R.k0) + R.dir * shift * 2 * (Math.PI * 2 / NPEG), [x, z] = ellAt(RP.cx, RP.cz, RP.rx, RP.rz, a, 1.2);
    R.h.group.position.set(st.x + x, R.h.group.position.y, st.z + z); R.h.group.rotation.y = Math.atan2(camNow.x - (st.x + x), camNow.z - (st.z + z)); }
});
// the door to the world swings open; sys: paper trout gliding along the stream
H.onStep((t) => {
  const st = ST.world, u = ease((t - st.a - 3.2) / 1.6);
  doorH.group.rotation.y = 0.25 + 1.9 * u;
});
{ const st = ST.sys, [fp, fpaint] = fishCard('trout', false);
  for (const F of SWIM) { F.card = makeCard(fp, { paint: fpaint, paper: H.paper, thickness: 0.06, edgeWidth: 0.05, pxPerUnit: 56, seed: 1200 + Math.round(F.x0), back: 'mirror', folds: [], contact: { amount: 0, height: 0.1 } });
    F.g = new THREE.Group(); F.g.add(F.card); F.card.rotation.x = -Math.PI / 2; F.card.position.y = 0.12; F.g.visible = false; H.scene.add(F.g); st.extra.push(F.g); }
  H.onStep((t) => { const ts = t - st.a, vis = ts > 0.6 && ts < st.b - st.a - 0.9;
    for (const F of SWIM) { F.g.visible = vis; if (!vis) continue; const L = 52, x = ((F.x0 + 28 + F.dir * F.sp * ts) % L + L) % L - 26;
      F.g.position.set(st.x + x, 0, st.z + F.dz + Math.sin(ts * 1.3 + F.x0) * 0.4); F.g.rotation.y = F.dir > 0 ? 0 : Math.PI; F.card.rotation.z = Math.sin(ts * 6 + F.x0) * 0.08; } }); }

// the billboard prints: frame by frame on the fixed clock (videos at 12 fps: a stop-motion cadence), stills pan slowly
H.onStep((t) => {
  for (const S of SCREENS) {
    const rel = t - S.st.a, seg = S.program.find((p) => rel >= p.t0 && rel < p.t1);
    if (!seg || !S.h.group.visible) { S.mesh.visible = false; continue; }
    const c = SCREEN[seg.clip], u = rel - seg.t0; if (!c) continue;
    const img = c.kind === 'video' ? c.frames[Math.min(c.n - 1, Math.floor(u * (seg.fps || 12)))] : c.frames[0];
    if (!img) continue;
    S.mesh.visible = true;
    if (S.cur !== img) { S.tex.image = img; S.tex.needsUpdate = true; S.cur = img; }
    if (c.kind === 'photo') { const k = clamp(u / (seg.t1 - seg.t0), 0, 1), zz = lerp(seg.kb?.[0] ?? 1, seg.kb?.[1] ?? 1.12, ease(k)), r = 1 / zz, f = seg.focus || [0.5, 0.5];
      S.tex.repeat.set(r, r); S.tex.offset.set((1 - r) * f[0], (1 - r) * (1 - f[1])); } else { S.tex.repeat.set(1, 1); S.tex.offset.set(0, 0); }
    const sy = clamp(u / 0.35, 0, 1), e = 1 - (1 - sy) ** 3;            // each new print unrolls from the top of the frame
    S.mesh.scale.y = Math.max(0.001, e); S.mesh.position.y = S.base + S.hgt / 2 * (1 - e);
  }
});
H.onRestart(() => { for (const S of SCREENS) S.cur = null; });

// ---- 13. the camera: per-station shots, crane moves between stations on the bar lines ---------------------------------------
const TA = 0.4, TB = 0.6;
function shotAt(i, t) {
  const st = STL[i], s = SHOT[st.name], u = ease((t - st.a) / (st.b - st.a));
  const o = s.off[0].map((v, k) => lerp(v, s.off[1][k], u));
  return { tx: st.x + o[0], ty: o[1], tz: st.z + o[2], yaw: lerp(s.yaw[0], s.yaw[1], u), pitch: lerp(s.pitch[0], s.pitch[1], u), dist: lerp(s.dist[0], s.dist[1], u) };
}
function camAt(t) {
  let c = null;
  for (let i = 0; i < STL.length - 1; i++) { const b = STL[i].b; if (t >= b - TA && t <= b + TB) {
    const A = shotAt(i, b - TA), Bc = shotAt(i + 1, b + TB), u = (t - (b - TA)) / (TA + TB), e = u * u * u * (u * (u * 6 - 15) + 10), arc = Math.sin(Math.PI * e);
    c = {}; for (const k of Object.keys(A)) c[k] = lerp(A[k], Bc[k], e);
    c.dist += 16 * arc; c.pitch += 8 * arc; c.ty += 1.5 * arc; break; } }
  if (!c) { let i = STL.findIndex((s) => t < s.b); if (i < 0) i = STL.length - 1; c = shotAt(i, t); }
  const yaw = THREE.MathUtils.degToRad(c.yaw + Math.sin(t * 0.21) * 0.4), p = THREE.MathUtils.degToRad(c.pitch + Math.sin(t * 0.17) * 0.3);
  return { tgt: [c.tx, c.ty, c.tz], pos: [c.tx + Math.sin(yaw) * Math.cos(p) * c.dist, c.ty + Math.sin(p) * c.dist, c.tz + Math.cos(yaw) * Math.cos(p) * c.dist] };
}
if (!H.flags.TEST) H.setCameraController((t, dt, ctx) => {
  const c = camAt(t);
  ctx.target.set(...c.tgt); ctx.camera.position.set(...c.pos); ctx.camera.lookAt(ctx.target); ctx.setFocus(...c.tgt);
  ctx.fitShadow(ctx.lights, ctx.target);
});
const visAt = (t) => { for (const st of STL) { const v = t >= st.a - 1.8 && t <= st.b + 1.8; st.vis = v; for (const h of st.pieces) h.group.visible = v && pieceVis(h, t); } };
visAt(0);
window.__nabor = { H, ST, STL, hud, camAt, SCENES, DUR };
H.start();
