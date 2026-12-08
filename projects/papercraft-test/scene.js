// papercraft-test / scene.js: a pop-up trout "area" (Czech put-and-take competition pond) on an autumn morning.
// Own world, own pieces, own palette; harness.js and lib/ are the papercraft kit's plumbing (MIT), kept as they are.
//
// PAPER SPEC (filled before code; README.md carries the same block)
// BRIEF    Czech trout area, autumn morning (~8 am, low warm sun, cool air, a breath of mist on the water); a
//          competition: pegs along an oval pond, small anglers with bent rods, red / white / navy flags, a judge tent.
//          Must: no text, no logos, no real people. A film: 16:9, ~15 s, pieces rise on hinges, camera glide round the
//          pond, a fish leap or two, a wide settled end frame.
// SUBJECT  the pond and its ring of anglers; the twist: paper trout leaping out of PRINTED water. First read: the
//          teal oval with the anglers around it.
// STOCK    smooth cardstock for every piece, fibre 1 (kit default), ground = watercolour sheet; no kraft fronts.
// PALETTE  ground light #d6cba6 / dark wash #b6ad84 (dewy straw meadow, authored a step greyer); lead family = autumn
//          birch gold #e2a634 / larch amber #cf7a2e / rowan rust #b8552c; pines #52704a; water teal #3a8c9c, deep
//          #276879, bank clay #e2d3ae; accents red #d42a2a and navy #1c2a5a (flags, tent, one cap, a jacket); cream
//          #f3ead6; ink #3a2414; shadow leak #8e5634 (warm amber, a little cooler than noon); haze #d8d2bf.
// LIGHT    key #ffd6a2 x3.0 from the left-front (azimuth ~ -60 deg off the camera, elevation ~38 deg: a morning sun),
//          cool fill #c8d0d8 x0.75 (~0.25), sky #f2ead8 x0.4 over #9c8a68; leak #8e5634.
// LENS     fov 26, pitch 44-52, sharp band ~40 % (focusBand 0.3, ramp 0.32), maxBlur 16 px @1080; near-bank birches
//          and reeds blur across the bottom edge.
// FORMAT   1920x1080 16:9, 30 fps, 15 s, MP4 H.264 + AAC (felt-piano score + paper flaps), YouTube / FB.
// GROUND   pale straw meadow with dew washes, fallen-leaf drifts, a gravel bank path round the pond, a gravel track
//          in from the lower right to the judge tent; printed plank mats at every peg; the pond itself printed.
// LAYOUT   pond in the middle (rx 12, rz 7); 8 pegs round the bank (anglers + peg posts + gear); judge tent and
//          flags on the right bank where the track arrives; bunting along the far bank; pines and birches in a
//          ring behind, rowans and bushes between; low reeds, tufts and rocks on the near bank. ~20 kinds.
// MOTION   world rises 0.7-2.4 s nearest first (stagger ~0.03 s / unit), the competition layer (pegs, anglers,
//          flags, tent) 2.3-3.6 s; idle sway 0.5-1.2 deg on plants; one continuous camera glide (orbit ~55 deg,
//          dolly in, crane back out) with holds of 0.6 s and ~1.8 s; trout leaps at 4.9 / 7.6 / 10.4 s.
// LIFE     falling birch and larch leaves, a breath of mist over the pond, mallards floating, a grey heron perched
//          in the shallows, trout leaping (5 kinds; a crossing flock was tried and cut: it blurred into slashes).
// TYPES    trees = full crosses (crossTurn 40 for the orbit), bushes = layered cards, reeds = fan pairs, anglers /
//          posts / gear / heron / ducks / trout = drawn facing cards, judge tent = prism fold with a pyramid roof,
//          bunting = a facing card, water / paths / plank mats = printed into the page.
// SOUND    flaps (kit, 'warm') on every rise + a small flap per trout leap; felt-piano score 80 bpm, D major, music
//          leads (paper 18 dB under).
// BANNED   look.md 12 + sky / horizon, text, logos, saturated green, grey shadows, glossy water, a mirror reflection.
// QA       time=1.4 (rise), 5.2 (leap), 8.5 (mid glide), 14.5 (end); timeline=15,30 --audio.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard, prismFold } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { glideSchedule, polarCameraPos, checkContinuity } from 'papercraft/lib/paper-motion.js';
import { renderScoreOffline } from 'papercraft/lib/paper-music.js';
import { createHarness } from './harness.js';

// ---- 1. palette (derived from the brief) ---------------------------------------------------------------------------
const C = {
  ground: '#d6cba6', wash: '#b6ad84', washB: '#c7bb90', washC: '#d9cca2', path: '#ebdfc4', bankGrass: '#b3ad7f',
  water: '#3a8c9c', deep: '#276879', rim: '#e2d3ae', foam: '#f3ead6',
  gold: '#e2a634', amber: '#cf7a2e', rust: '#b8552c', olive: '#7d7f3a', pine: '#52704a', pineB: '#456244',
  bark: '#efe6d2', trunk: '#6e4428', red: '#d42a2a', navy: '#1c2a5a', cream: '#f3ead6', ink: '#3a2414',
  stone: '#a99a84', wood: '#a26a3e', skin: '#ecc9a2', reed: '#8c8a4a', reedB: '#a69a58', cattail: '#6a3f24',
};
const POND = { x: 0, z: -2, rx: 12, rz: 7 };
const pondR = (a) => 1 + 0.05 * Math.sin(a * 3 + 0.7) + 0.035 * Math.sin(a * 5 + 2.1);
const pondPt = (a, k = 1) => [POND.x + Math.cos(a) * POND.rx * k * pondR(a), POND.z + Math.sin(a) * POND.rz * k * pondR(a)];
const pondPts = (k, n = 72) => Array.from({ length: n }, (_, i) => pondPt(i / n * Math.PI * 2, k));
const ellK = (x, z) => Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz);   // 1 = the water's edge (about)
const PEGS = [3.0, 3.6, 4.2, 4.8, 5.4, 5.95, 0.4, 2.45].map((a, i) => ({ a, i }));   // angles round the bank (far side: sin < 0)
const track = P2.pathLine([[34, 44], [27, 30], [22, 20], [19, 11], [17, 4]]);       // the gravel track: lower right -> tent

const H = createHarness({
  ground: C.ground, autoOpen: false, roam: true, crossTurn: 40,
  bounds: { x0: -84, x1: 84, z0: -84, z1: 66 },
  view: { pitch: 47, dist: 60, target: [0, 1.2, -1] },
  testView: { dist: 30, target: [0, 1.5, 0] },
  light: { key: '#ffd6a2', keyIntensity: 3.0, keyDir: [-0.85, 0.72, 0.6], fill: '#c8d0d8', fillIntensity: 0.75, fillDir: [0.4, 0.5, 1.0],
    sky: '#f2ead8', ground: '#9c8a68', skyIntensity: 0.4, leak: '#8e5634', shadowExtent: 60 },
  lens: { greenDesat: 0.1, focusBand: 0.3, ramp: 0.32, maxBlur: 16, haze: '#d8d2bf', highlightBoost: 0.1 },
});
const { flags } = H;
const D = P2.draw2;
let rnd = P2.rng(11);
const between = (a, b) => a + rnd() * (b - a);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

// every piece remembers WHEN it rises: the film's cue folds them up on that schedule
const ALL = [];
const popup = (pts, paint, o = {}) => { const h = H.popup(pts, paint, o); h.riseAt = o.riseAt ?? 0.7 + Math.max(0, (40 - (o.z ?? 0))) * 0.024; ALL.push(h); return h; };

// ---- 2. the printed ground --------------------------------------------------------------------------------------------
let insidePond = () => false;
H.printGround(({ g, ppu, X, Z, rnd: r, washes, torn, bandOf, line, drifts }) => {
  washes([C.wash, C.washB, C.washC, C.washB, '#c2b083']);
  // the mown bank: a slightly greener torn ring round the pond
  torn(pondPts(1.62), P2.rgba(C.bankGrass, 0.55), 'rgba(0,0,0,0)');
  // gravel bank path (a closed torn band) and the track in from the lower right
  const ring = pondPts(1.36, 90); ring.push(ring[0]);
  torn(bandOf(ring, 0.95), C.path);
  torn(bandOf(track.pts, (u) => 1.25 + 0.15 * Math.sin(u * 9)), C.path);
  for (const pts of [ring, track.pts]) line(pts, 0.5, P2.rgba('#fbf3e0', 0.35));
  for (let k = 0; k < 2600; k++) {                     // grit inside both paths
    const useRing = r() < 0.7, src = useRing ? ring : track.pts, p = src[Math.floor(r() * src.length)];
    const x = p[0] + (r() - 0.5) * 1.8, z = p[1] + (r() - 0.5) * 1.8, rr = (0.05 + r() * 0.06) * ppu;
    g.fillStyle = r() < 0.6 ? P2.rgba(P2.shade(C.path, -0.32), 0.5) : P2.rgba('#fff6e2', 0.65);
    g.beginPath(); g.ellipse(X(x), Z(z), rr * 1.3, rr, r() * 3, 0, 7); g.fill();
  }
  // the pond, printed by hand: a torn clay rim, the teal water, a deeper middle (no fringe line), long pale ripple marks
  torn(pondPts(1.09), C.rim);
  torn(pondPts(1.0), C.water, 'rgba(243,234,214,0.45)');
  torn(pondPts(0.6), P2.rgba(C.deep, 0.5), 'rgba(0,0,0,0)');
  torn(pondPts(0.32), P2.rgba(C.deep, 0.35), 'rgba(0,0,0,0)');
  g.lineCap = 'round';
  for (let k = 0; k < 150; k++) {
    const a = r() * 6.28, kk = 0.12 + Math.sqrt(r()) * 0.78, [x, z] = pondPt(a, kk), l = (0.5 + r() * 1.2) * ppu, ang = 0.2 + (r() - 0.5) * 0.3;
    g.strokeStyle = k % 4 ? 'rgba(243,234,214,0.55)' : P2.rgba(C.deep, 0.55); g.lineWidth = (k % 4 ? 0.1 : 0.08) * ppu;
    g.beginPath(); g.moveTo(X(x) - Math.cos(ang) * l / 2, Z(z) - Math.sin(ang) * l / 2); g.quadraticCurveTo(X(x), Z(z) - 0.1 * ppu, X(x) + Math.cos(ang) * l / 2, Z(z) + Math.sin(ang) * l / 2); g.stroke();
  }
  // two broken ripple rings where fish rose (arcs, not targets)
  for (const [a, kk] of [[5.0, 0.35], [1.9, 0.55]]) {
    const [x, z] = pondPt(a, kk);
    g.strokeStyle = 'rgba(243,234,214,0.5)'; g.lineWidth = 0.09 * ppu;
    for (const [R, a0] of [[0.7, 0.3], [1.25, 1.4]]) for (let s2 = 0; s2 < 3; s2++) { g.beginPath(); g.ellipse(X(x), Z(z), R * ppu, R * 0.62 * ppu, 0, a0 + s2 * 2.1, a0 + s2 * 2.1 + 1.3); g.stroke(); }
  }
  insidePond = (x, z) => ellK(x, z) < 1;
  // plank mats at the pegs (the anglers' stands), printed into the page
  for (const peg of PEGS) {
    const [x, z] = pondPt(peg.a, 1.17), ca = Math.cos(peg.a), sa = Math.sin(peg.a);
    g.save(); g.translate(X(x), Z(z)); g.rotate(Math.atan2(sa * POND.rx, ca * POND.rz) + Math.PI / 2);
    for (let i = -2; i <= 2; i++) {
      g.fillStyle = P2.shade(C.wood, (i % 2 ? -0.08 : 0.06) + (r() - 0.5) * 0.06);
      g.fillRect((i * 0.42 - 0.19) * ppu, -0.95 * ppu, 0.38 * ppu, 1.9 * ppu);
      g.fillStyle = P2.rgba(C.ink, 0.35); g.fillRect((i * 0.42 + 0.19) * ppu, -0.95 * ppu, 0.04 * ppu, 1.9 * ppu);
    }
    g.restore();
  }
  // fallen leaves and grass ticks gathered in drifts (never on the water or the paths)
  drifts((px, py) => {
    const x = px / ppu + H.bounds.x0, z = py / ppu + H.bounds.z0;
    if (ellK(x, z) < 1.12 || track.dist(x, z) < 1.6) return;
    if (r() < 0.55) { g.strokeStyle = P2.rgba(r() < 0.5 ? '#8f8a52' : '#a49a5e', 0.7); g.lineWidth = 1.5; g.beginPath(); g.moveTo(px, py); g.lineTo(px + (r() - 0.5) * 3, py - 5 - r() * 4); g.stroke(); }
    else { g.fillStyle = P2.rgba([C.gold, C.amber, C.rust, '#d9b45a'][Math.floor(r() * 4)], 0.8); g.beginPath(); g.ellipse(px, py, 4.2, 2.2, r() * 3, 0, 7); g.fill(); }
  }, { n: 14000 });
});

// ---- 3. the pieces: outlines + layered prints for THIS world ----------------------------------------------------------
// a broadleaf crown on a trunk: a crossed card. The print: crown 2-tone + felt, the branch tree as a cut layer, fat
// leaves in two contrasting accents, an inner shade. Birches: a cream bark with ink dashes, a narrow golden crown.
function broadleaf({ h, w, crown, accents, bark = null, lobes = 9 }) {
  const trunkW = Math.max(0.42, w * 0.11), crownY = h * 0.6, ry = h * 0.36;
  const pts = P2.roughen(P2.shape.radial(rnd, { cx: 0, cy: crownY, rx: w / 2, ry, lobes, depth: 0.16, stalk: { w: trunkW, base: 0 } }), rnd);
  const seedL = Math.floor(rnd() * 1e6);
  const paint = (P) => {
    const r = P2.rng(seedL), { box } = P;
    P.gradient(P2.shade(crown, 0.12), P2.shade(crown, -0.14), 0.5); P.felt(0.5);
    P.layer((g) => {                                               // trunk + limbs
      g.fillStyle = bark || C.trunk;
      P2.fillLimb(g, 0, 0, 0.02 * w, crownY * 0.6, 0.03 * w, crownY + ry * 0.35, trunkW * 1.15, trunkW * 0.45);
      for (let i = 0; i < 6; i++) {
        const y0 = crownY - ry * 0.4 + i * ry * 0.16, s = i % 2 ? 1 : -1, x1 = s * w * (0.2 + r() * 0.18), y1 = y0 + ry * (0.35 + r() * 0.3);
        P2.fillLimb(g, 0, y0, s * w * 0.08, y0 + ry * 0.2, x1, y1, trunkW * 0.45, trunkW * 0.16);
      }
    }, bark || C.trunk, { lip: 0.8 });
    if (bark) P.draw((g) => {                                     // birch: ink dashes on the white bark
      g.fillStyle = P2.rgba(C.ink, 0.75);
      for (let y = 0.25; y < crownY + ry * 0.2; y += 0.38 + r() * 0.3) { const ww = trunkW * (0.35 + r() * 0.45); g.fillRect((r() - 0.5) * trunkW * 0.4 - ww / 2, y, ww, 0.07 + r() * 0.05); }
    });
    P.layer((g) => {                                               // the leaves: 16-24 fat almonds, accents first
      const n = 16 + Math.floor(r() * 8);
      for (let i = 0; i < n; i++) {
        const a = r() * 6.283, k = Math.sqrt(0.15 + r() * 0.85) * 0.86, x = Math.cos(a) * w / 2 * k, y = crownY + Math.sin(a) * ry * k;
        g.fillStyle = i < n * 0.6 ? accents[0] : i < n * 0.9 ? accents[1] : P2.shade(crown, -0.25);
        P2.fillLeaf(g, x, y, w / 7.5, a + (r() - 0.5) * 1.2, 0.32);
      }
    }, accents[0], { lip: 0.9 });
    P.innerShade(P2.shade(crown, -0.6), { alpha: 0.35, blurPx: 10 });
  };
  return [pts, paint];
}
// a conifer: 5 scalloped tiers laid bottom up, each a cut layer with an even pale edge; needle dashes; a bark stub
function conifer({ h, w }) {
  const tiers = 5, trunkH = h * 0.1, pts = [[w * 0.06, 0]];
  const tierY = (k) => trunkH + (h - trunkH) * k / tiers;
  const right = [];
  for (let k = 0; k < tiers; k++) { const hw = w / 2 * (1 - k / tiers * 0.82); right.push([hw, tierY(k)], [hw * 0.42, tierY(k) + (h - trunkH) / tiers * 0.82]); }
  pts.push([w * 0.06, trunkH], ...right, [0, h], ...right.slice().reverse().map(([x, y]) => [-x, y]), [-w * 0.06, trunkH], [-w * 0.06, 0]);
  const outline = P2.roughen(pts, rnd), seedL = Math.floor(rnd() * 1e6), col = rnd() < 0.5 ? C.pine : C.pineB;
  const paint = (P) => {
    const r = P2.rng(seedL);
    P.gradient(P2.shade(col, 0.08), P2.shade(col, -0.2), 0.3); P.felt(0.45);
    P.layer((g) => { g.fillStyle = C.trunk; g.fillRect(-w * 0.06, 0, w * 0.12, trunkH * 1.3); }, C.trunk);
    for (let k = 0; k < tiers; k++) {
      const hw = w / 2 * (1 - k / tiers * 0.82), y0 = tierY(k), y1 = y0 + (h - trunkH) / tiers * 1.25, tone = P2.shade(col, 0.04 + k * 0.045);
      P.layer((g) => { g.beginPath(); g.moveTo(-hw * 0.98, y0); for (let s = 0; s <= 6; s++) { const x = -hw + s * hw / 3; g.quadraticCurveTo(x - hw / 6, y0 - 0.12, x, y0 + 0.02); } g.lineTo(0, Math.min(h, y1 + 0.4)); g.closePath(); g.fill(); }, tone, { rim: 0.8, lip: 0.7 });
    }
    P.marks('tick', { color: P2.shade(col, 0.35), alpha: 0.45, size: 0.05, angle: 0.6 });
    P.marks('tick', { color: P2.shade(col, -0.4), alpha: 0.35, size: 0.04, angle: -0.5, density: 0.7 });
    if (r() < 0.6) P.marks('dot', { color: C.amber, alpha: 0.6, size: 0.05, density: 0.12 });   // a few rusty cones
  };
  return [outline, paint];
}
const mound = (w, h, lobes = 7, depth = 0.18) => P2.roughen(P2.shape.mound(rnd, { w, h, lobes, depth }), rnd);
// a bush: darker scalloped body card + a lighter inner card with berries / autumn leaves (two cards, one hinge)
function bush(x, z, { scale = 1, riseAt } = {}) {
  const w = between(3.6, 5.2), col = pick([C.olive, C.rust, '#8a8a46', C.amber]);
  const accents = col === C.olive || col === '#8a8a46' ? [C.red, C.gold] : [C.cream, P2.shade(C.olive, -0.1)];
  const body = (P) => { P.gradient(P2.shade(col, 0.05), P2.shade(col, -0.22), 0.4); P.felt(0.5); P.marks('leaf', { color: P2.shade(col, -0.3), alpha: 0.5, size: 0.14 }); P.innerShade(P2.shade(col, -0.6), { alpha: 0.35 }); };
  const inner = (P) => {
    const c2 = P2.mix(col, '#f2d9a0', 0.35);
    P.gradient(P2.shade(c2, 0.1), P2.shade(c2, -0.1), 0.4); P.felt(0.4);
    P.layer((g) => { for (let i = 0; i < 12; i++) { g.fillStyle = i % 3 ? accents[1] : accents[0]; P2.fillLeaf(g, (P.r() - 0.5) * w * 0.6, P.r() * w * 0.22, w * 0.12, 0.6 + P.r() * 1.9, 0.33); } }, accents[1]);
    P.marks('dot', { color: accents[0], alpha: 0.85, size: 0.08, density: 0.25 });
  };
  const node = layeredCard([{ pts: mound(w, w * 0.45, 6, 0.2), paint: body }, { pts: mound(w * 0.72, w * 0.32, 5, 0.15), paint: inner, z: 0.4 }], H.cardOpts(x, z, scale));
  return popup(null, null, { node, height: w * 0.45, x, z, scale, sway: 0.5, riseAt });
}
// reeds and cattails: a low clump with fat blades fanning out and a few brown heads, one facing card
function reeds(x, z, { scale = 1, riseAt } = {}) {
  const n = 7 + Math.floor(rnd() * 3), seedL = Math.floor(rnd() * 1e6), H0 = between(2.0, 2.7);
  const blades = []; { const r = P2.rng(seedL); for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.5; blades.push({ x: u * 1.5, a: Math.PI / 2 - u * 1.25 + (r() - 0.5) * 0.2, L: H0 * (0.6 + r() * 0.4) * (1 - Math.abs(u) * 0.5), tail: r() < 0.4 && Math.abs(u) < 0.35 }); } }
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(P2.shade(C.reed, -0.12)); D.ell(g, 0, 0.36, 1.1, 0.36);
    for (const b of blades) { g.fillStyle = ink(b.tail ? C.reedB : (b.x > 0 ? C.reed : '#9a9450')); P2.fillLeaf(g, b.x, 0.15, b.L, b.a, 0.15); }
    for (const b of blades) if (b.tail) { const tx = b.x + Math.cos(b.a) * b.L * 0.75, ty = 0.15 + Math.sin(b.a) * b.L * 0.75; g.fillStyle = ink(C.cattail); D.rect(g, tx - 0.13, ty - 0.32, 0.26, 0.55, 0.12); }
    g.fillStyle = ink(C.gold, 'print'); D.ell(g, -0.5, 0.3, 0.12, 0.06); D.ell(g, 0.6, 0.22, 0.1, 0.05);
  }, { w: 4.2, h: H0 + 0.6, name: 'reeds' });
  return popup(pts, paint, { x, z, scale, sway: 0.9, riseAt });
}
const tuft = () => [mound(2.6, 1.5, 8, 0.42), (P) => { P.gradient('#a8a066', '#7e7a46', 0.3); P.felt(0.4); P.marks('tick', { color: '#5f5c34', alpha: 0.5, size: 0.12, angle: 0.2 }); P.marks('dot', { color: pick([C.gold, C.cream]), alpha: 0.8, size: 0.06, density: 0.2 }); }];
const rock = () => { const w = between(2.4, 3.6), col = P2.shade(C.stone, (rnd() - 0.5) * 0.12); return [mound(w, w * 0.52, 4, 0.1), (P) => { const { box } = P; P.gradient(P2.shade(col, 0.12), P2.shade(col, -0.15), 0.6); P.felt(0.5);
  P.layer((g) => { g.beginPath(); g.moveTo(box.x0 + box.w * 0.55, box.y0); g.lineTo(box.x1, box.y0); g.lineTo(box.x1, box.y1 * 0.6); g.lineTo(box.x0 + box.w * 0.62, box.y1); g.closePath(); g.fill(); }, P2.shade(col, -0.2), { lip: 0.6 });
  P.layer((g) => { D.ell(g, box.x0 + box.w * 0.35, box.y1 * 0.88, box.w * 0.22, box.h * 0.12); }, '#8a8f52', { lip: 0.7 });            // a cap of moss
  P.marks('dot', { color: P2.shade(col, -0.4), alpha: 0.35, size: 0.04, density: 0.5 }); }]; };
const mushroom = () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#efe2c6'); D.rect(g, -0.14, 0, 0.28, 0.7, 0.08); g.fillStyle = ink(C.rust); D.ell(g, 0, 0.75, 0.5, 0.3); g.fillStyle = ink(C.cream, 'print'); D.ell(g, -0.18, 0.86, 0.07, 0.05); D.ell(g, 0.15, 0.8, 0.06, 0.05); D.ell(g, 0.02, 0.95, 0.05, 0.04); }, { w: 1.2, h: 1.1, name: 'mushroom' });
const log = () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#7a4e30'); D.rect(g, -1.4, 0, 2.8, 0.62, 0.28); g.fillStyle = ink('#d6b48a'); D.ell(g, 1.3, 0.31, 0.22, 0.3); g.fillStyle = ink('#a07a52', 'print'); D.ell(g, 1.3, 0.31, 0.1, 0.14); g.fillStyle = ink('#8a8f52'); D.ell(g, -0.6, 0.6, 0.5, 0.14); }, { w: 3.1, h: 0.9, name: 'log' });

// the competition: an angler in profile with a bent rod (no real person: a toy figure), facing +x or -x
const JACKETS = ['#6f7a45', C.navy, '#9a5a32', '#8a8058', '#4f6e72', C.red, '#5d6a3a', '#7a6a4a'];
const CAPS = [C.red, '#e8dcc0', C.navy, '#c98a2e', '#4a5a3a', C.cream, C.red, '#2f3a2a'];
function angler(i, dir) {
  const jacket = JACKETS[i % JACKETS.length], cap = CAPS[i % CAPS.length], bend = 0.75 + (i % 3) * 0.2, vest = i % 2 === 0;
  return P2.drawnPiece((g, ink) => {
    g.save(); g.scale(dir, 1);
    g.fillStyle = ink('#3c4634'); D.rect(g, -1.5, 0.12, 0.27, 1.3, 0.06);                  // back leg (waders)
    g.fillStyle = ink('#46523c'); D.rect(g, -1.17, 0.12, 0.27, 1.3, 0.06);                 // front leg
    g.fillStyle = ink('#2d2a22'); D.rect(g, -1.56, 0, 0.4, 0.2, 0.06); D.rect(g, -1.22, 0, 0.44, 0.2, 0.06);   // boots
    g.fillStyle = ink(jacket); D.rect(g, -1.64, 1.22, 0.72, 1.06, 0.2);                    // jacket
    if (vest) { g.fillStyle = ink(P2.mix(jacket, '#d8c8a0', 0.45)); D.rect(g, -1.5, 1.35, 0.46, 0.7, 0.1); }   // a fishing vest
    g.fillStyle = ink(P2.shade(jacket, -0.3), 'print'); D.rect(g, -1.42, 1.5, 0.16, 0.12, 0.03); D.rect(g, -1.2, 1.5, 0.16, 0.12, 0.03);
    g.fillStyle = ink(C.skin); D.ell(g, -1.26, 2.52, 0.25, 0.27);                          // head
    g.fillStyle = ink(cap); D.rect(g, -1.53, 2.62, 0.54, 0.24, 0.11); D.rect(g, -1.08, 2.64, 0.32, 0.08, 0.04);   // cap + brim
    g.fillStyle = ink('#2a1608', 'print'); D.ell(g, -1.12, 2.5, 0.035, 0.045);            // eye
    g.fillStyle = ink(P2.shade(jacket, -0.12)); P2.fillLimb(g, -1.3, 2.08, -1.0, 1.95, -0.74, 1.78, 0.22, 0.18);   // arm
    // the rod, bent by a fighting trout: butt under the forearm, the tip curving down toward the water
    g.fillStyle = ink('#2b2218'); P2.fillLimb(g, -1.05, 1.52, 0.55 + bend * 0.4, 3.25, 2.25, 2.05 - bend * 0.5, 0.13, 0.07);
    g.fillStyle = ink('#c9a46a', 'print'); P2.fillLimb(g, -1.05, 1.52, -0.9, 1.66, -0.72, 1.82, 0.13, 0.12);   // cork grip
    g.fillStyle = ink('#9aa0a0'); D.ell(g, -0.86, 1.62, 0.12, 0.1);                       // reel
    g.fillStyle = ink(C.skin); D.ell(g, -0.72, 1.8, 0.11, 0.1);                            // hand
    g.restore();
  }, { w: 4.8, h: 2.95, name: `angler ${i}` });
}
const pegPost = (i) => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink('#9a6a40'); D.rect(g, -0.13, 0, 0.26, 1.7, 0.04);
  for (let k = 0; k < 3; k++) { g.fillStyle = ink(k % 2 ? C.cream : (i % 2 ? C.red : C.navy), 'print'); D.rect(g, -0.13, 1.1 + k * 0.2, 0.26, 0.2); }
  g.fillStyle = ink(C.cream); D.rect(g, -0.32, 0.55, 0.64, 0.44, 0.05);                  // the peg plate (no number: no text)
  g.fillStyle = ink(i % 2 ? C.navy : C.red, 'print'); D.ell(g, 0, 0.77, 0.12, 0.12);
}, { w: 0.8, h: 1.8, name: 'peg' });
const net = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink('#3a3428'); P2.fillLimb(g, -1.1, 0.05, -0.4, 0.9, 0.25, 1.55, 0.1, 0.09);
  g.fillStyle = ink('#4c5a42'); D.ell(g, 0.6, 1.78, 0.52, 0.42);
  g.strokeStyle = P2.rgba('#e8dcc0', 0.55); g.lineWidth = 0.035;
  for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(0.6 + k * 0.14 - 0.3, 1.4); g.lineTo(0.6 + k * 0.14 + 0.3, 2.15); g.stroke(); g.beginPath(); g.moveTo(0.6 + k * 0.14 + 0.3, 1.4); g.lineTo(0.6 + k * 0.14 - 0.3, 2.15); g.stroke(); }
  g.fillStyle = ink('#2a2a22', 'print'); D.rect(g, 0.06, 1.74, 0.1, 0.08);
}, { w: 2.5, h: 2.3, name: 'net' });
const bucket = (col) => P2.drawnPiece((g, ink) => { g.fillStyle = ink(col); D.poly(g, [[-0.42, 0], [0.42, 0], [0.5, 0.82], [-0.5, 0.82]]); g.fillStyle = ink(P2.shade(col, -0.25)); D.rect(g, -0.52, 0.72, 1.04, 0.14, 0.04); g.fillStyle = ink(C.cream, 'print'); D.rect(g, -0.44, 0.3, 0.88, 0.1); }, { w: 1.2, h: 0.95, name: 'bucket' });
const tackle = (col) => P2.drawnPiece((g, ink) => { g.fillStyle = ink(col); D.rect(g, -0.7, 0, 1.4, 0.7, 0.08); g.fillStyle = ink(P2.shade(col, -0.25)); D.rect(g, -0.72, 0.58, 1.44, 0.18, 0.05); g.fillStyle = ink('#d9c27a', 'print'); D.rect(g, -0.1, 0.42, 0.2, 0.14, 0.03); g.fillStyle = ink('#2a2a22'); D.rect(g, -0.25, 0.74, 0.5, 0.1, 0.05); }, { w: 1.6, h: 0.9, name: 'tackle box' });
const stool = () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#6a6a5a'); P2.fillLimb(g, -0.45, 0, -0.1, 0.4, 0.4, 0.75, 0.08, 0.08); P2.fillLimb(g, 0.45, 0, 0.1, 0.4, -0.4, 0.75, 0.08, 0.08); g.fillStyle = ink('#3f5a4a'); D.rect(g, -0.55, 0.7, 1.1, 0.16, 0.05); }, { w: 1.3, h: 0.95, name: 'stool' });
const flagPole = (k) => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink('#8a6a48'); D.rect(g, -0.08, 0, 0.16, 4.3, 0.06);
  const [a, b] = [[C.red, C.navy], [C.navy, C.red], [C.red, '#e6d8bc']][k % 3];
  g.fillStyle = ink('#e6d8bc'); D.poly(g, [[0.0, 3.25], [1.8, 3.72], [0.0, 4.2]]);          // a plain pennant (no notch)
  g.fillStyle = ink(a); D.poly(g, [[0.0, 3.25], [1.8, 3.72], [0.0, 3.56]]);
  g.fillStyle = ink(b); D.poly(g, [[0.0, 3.88], [1.8, 3.72], [0.0, 4.2]]);
  g.fillStyle = ink('#c99a4a'); D.ell(g, 0, 4.32, 0.14, 0.14);
}, { w: 3.8, h: 4.5, name: 'flag' });
const bunting = () => P2.drawnPiece((g, ink) => {
  const sag = (x) => 2.8 - 0.35 * (1 - (x / 4) ** 2);
  g.fillStyle = ink('#6a5a44');                                                      // the cord: a band of overlapping dabs
  for (let i = 0; i <= 40; i++) { const x = -3.95 + i * 0.1975; D.ell(g, x, sag(x), 0.11, 0.09); }
  g.fillStyle = ink('#8a6a48'); D.rect(g, -4.1, 0, 0.2, 3.1, 0.06); D.rect(g, 3.9, 0, 0.2, 3.1, 0.06);
  g.fillStyle = ink('#c99a4a'); D.ell(g, -4.0, 3.15, 0.15, 0.15); D.ell(g, 4.0, 3.15, 0.15, 0.15);
  const cols = [C.red, '#e6d8bc', C.navy];
  for (let i = 0; i < 9; i++) { const x0 = -3.65 + i * 0.83, x1 = x0 + 0.66, xm = (x0 + x1) / 2; g.fillStyle = ink(cols[i % 3]); D.poly(g, [[x0, sag(x0)], [x1, sag(x1)], [xm, sag(xm) - 0.72]]); }
}, { w: 8.6, h: 3.4, name: 'bunting' });
const table = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink('#8a6a48'); D.rect(g, -1.1, 0, 0.12, 1.0); D.rect(g, 0.98, 0, 0.12, 1.0);
  g.fillStyle = ink(C.cream); D.rect(g, -1.25, 0.85, 2.5, 0.3, 0.04);
  g.fillStyle = ink(C.navy); D.rect(g, -1.25, 0.55, 2.5, 0.32, 0.03);                    // a navy cloth hanging down
  g.fillStyle = ink(C.red, 'print'); D.rect(g, -1.25, 0.58, 2.5, 0.05);
  g.fillStyle = ink('#9aa0a0'); D.rect(g, 0.25, 1.1, 0.6, 0.3, 0.06); g.fillStyle = ink('#5f6a6a'); D.ell(g, 0.55, 1.45, 0.2, 0.08);   // a weighing scale
  g.fillStyle = ink('#e8dcc0'); D.rect(g, -0.85, 1.12, 0.6, 0.06, 0.02);                  // the score sheets (blank)
}, { w: 2.7, h: 1.6, name: 'judge table' });
const heron = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink('#8a7a5a'); D.rect(g, -0.12, 0, 0.1, 1.3, 0.04); D.rect(g, 0.1, 0, 0.1, 1.25, 0.04);   // legs
  g.fillStyle = ink('#9ea2a6'); D.ell(g, 0, 1.6, 0.72, 0.42, 0.25);                       // body
  g.fillStyle = ink('#6f7680'); D.ell(g, -0.15, 1.58, 0.6, 0.28, 0.32);                   // folded wing
  g.fillStyle = ink('#c6c8c8'); P2.fillLimb(g, 0.5, 1.75, 0.95, 2.1, 0.62, 2.55, 0.3, 0.2);   // S neck
  g.fillStyle = ink('#e8e6e0'); D.ell(g, 0.68, 2.65, 0.24, 0.17);                         // head
  g.fillStyle = ink('#d9a43a'); D.poly(g, [[0.85, 2.7], [1.5, 2.6], [0.86, 2.56]]);       // bill
  g.fillStyle = ink('#2a2a2e', 'print'); D.rect(g, 0.45, 2.7, 0.35, 0.07, 0.03); D.ell(g, 0.78, 2.66, 0.035, 0.035);   // crest + eye
  g.fillStyle = ink('#3a3e44', 'print'); for (let k = 0; k < 3; k++) D.ell(g, 0.72 + k * 0.04, 2.3 - k * 0.18, 0.03, 0.06);
}, { w: 3.2, h: 3.0, name: 'heron' });
const duck = (drake) => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(drake ? '#b8aa92' : '#a8865a'); D.ell(g, 0, 0.32, 0.62, 0.3);
  g.fillStyle = ink(drake ? '#6a5a4a' : '#7a5a3a'); D.poly(g, [[-0.5, 0.4], [-0.86, 0.62], [-0.6, 0.25]]);
  g.fillStyle = ink(drake ? '#2f6a4a' : '#8a6a44'); D.ell(g, 0.42, 0.72, 0.2, 0.2);
  g.fillStyle = ink('#e3a83a'); D.poly(g, [[0.58, 0.7], [0.86, 0.64], [0.6, 0.6]]);
  if (drake) { g.fillStyle = ink(C.cream, 'print'); D.rect(g, 0.28, 0.52, 0.26, 0.05); }
  g.fillStyle = ink(drake ? '#3a4a7a' : '#5a6a8a', 'print'); D.rect(g, -0.25, 0.35, 0.34, 0.08, 0.03);
  g.fillStyle = ink('#1e140c', 'print'); D.ell(g, 0.48, 0.77, 0.03, 0.03);
}, { w: 1.9, h: 1.0, name: 'duck' });
const trout = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink('#7a8452'); D.poly(g, [[-1.0, 0.42], [-1.42, 0.72], [-1.35, 0.42], [-1.42, 0.1]]);   // tail
  g.fillStyle = ink('#c9c6a6'); D.ell(g, 0, 0.42, 1.08, 0.33);                                          // body (silver)
  g.fillStyle = ink('#6f7a4a'); D.ell(g, 0.02, 0.58, 0.98, 0.18);                                       // olive back
  g.fillStyle = ink('#d9867a'); D.ell(g, -0.05, 0.4, 0.86, 0.08);                                       // the pink band
  g.fillStyle = ink('#7a8452'); D.poly(g, [[-0.2, 0.7], [0.12, 0.92], [0.22, 0.7]]);                     // dorsal fin
  g.fillStyle = ink('#c98a6a'); D.poly(g, [[0.35, 0.25], [0.1, 0.06], [0.0, 0.22]]);
  g.fillStyle = ink('#2a2418', 'print'); for (let k = 0; k < 14; k++) D.ell(g, -0.8 + (k * 0.137) % 1.5, 0.48 + ((k * 7) % 5) * 0.05, 0.03, 0.03);
  g.fillStyle = ink('#f3ead6', 'print'); D.ell(g, 0.82, 0.48, 0.07, 0.07); g.fillStyle = ink('#1e140c', 'print'); D.ell(g, 0.84, 0.48, 0.035, 0.035);
}, { w: 2.9, h: 1.0, name: 'trout' });
// the judge tent: a prism fold on a square plan with a pyramid roof in red and cream stripes, canvas walls with an
// open front (a dark interior printed, a scalloped valance)
function judgeTent(x, z, riseAt) {
  const S = 4.4, h = 2.7;
  const canvas = (open) => (P) => {
    const { box } = P;
    P.gradient(P2.shade(C.cream, 0.04), P2.shade(C.cream, -0.12), 0.3); P.felt(0.4);
    if (open) P.layer((g) => { D.rect(g, box.x0 + box.w * 0.12, 0, box.w * 0.76, box.h * 0.72); }, '#4a3a2c', { lip: 0.5 });
    P.layer((g) => { g.beginPath(); g.moveTo(box.x0, box.y1); g.lineTo(box.x1, box.y1); g.lineTo(box.x1, box.y1 - box.h * 0.16); for (let s = 8; s >= 0; s--) { const xx = box.x0 + s * box.w / 8; g.quadraticCurveTo(xx + box.w / 16, box.y1 - box.h * 0.3, xx, box.y1 - box.h * 0.16); } g.closePath(); g.fill(); }, C.red, { lip: 0.8 });
    P.layer((g) => { D.rect(g, box.x0, box.y1 - box.h * 0.07, box.w, box.h * 0.07); }, C.navy);
    P.innerShade('#4a3020', { alpha: 0.3 });
  };
  const roof = (P) => { const { box } = P; P.fill(C.cream); P.layer((g) => { for (let s = 0; s < 8; s += 2) D.rect(g, box.x0 + s * box.w / 8, 0, box.w / 8, box.h); }, C.red, { lip: 0.7 }); P.layer((g) => D.rect(g, box.x0, 0, box.w, box.h * 0.1), C.navy); P.felt(0.35); P.innerShade('#4a2010', { alpha: 0.3 }); };
  const node = prismFold([[-S / 2, 0], [S / 2, 0], [S / 2, -S], [-S / 2, -S]], { h, roof: 'pyramid', roofH: 1.9, paper: H.paper, seed: 501, paints: { wall: [canvas(true), canvas(false), canvas(false), canvas(false)], roof }, print: H.cardOpts(x, z) });
  return popup(null, null, { node, height: h + 1.9, x, z, yaw: -0.35, solid: 2.2, riseAt });
}

// ---- 4. ?test: the material on a few cards under the final light and lens ------------------------------------------
const LIFE = { ducks: [], heron: null };
if (flags.TEST) {
  popup(...broadleaf({ h: 10, w: 4.6, crown: C.gold, accents: [C.amber, '#f0c860'], bark: C.bark }), { x: -6, z: -4, cross: true, sway: 0.8, riseAt: 0.2 });
  popup(...conifer({ h: 10, w: 5 }), { x: 5, z: -6, cross: true, sway: 0.4, riseAt: 0.2 });
  popup(...angler(0, 1), { x: -1, z: 1, riseAt: 0.2 });
  popup(...pegPost(0), { x: 1.4, z: 1.4, riseAt: 0.2 });
  bush(4, 1, { riseAt: 0.2 });
  popup(...trout(), { x: 0.5, z: 4, riseAt: 0.2 });
} else buildWorld();

// ---- 5. the world --------------------------------------------------------------------------------------------------
function buildWorld() {
  const keep = [];
  const mark = (x, z, r) => keep.push([x, z, r]);
  const free = (x, z, m = 0) => ellK(x, z) > 1.5 && track.dist(x, z) > 1.8 + m && keep.every(([kx, kz, r]) => Math.hypot(x - kx, z - kz) > r + m);
  const T_COMP = 2.3;   // the competition layer rises after the world
  // the pegs: angler on his plank mat, a peg post, his gear behind him (4 different pieces per peg)
  rnd = P2.rng(77);
  for (const { a, i } of PEGS) {
    const [x, z] = pondPt(a, 1.17), dir = x < POND.x ? 1 : -1, t0 = T_COMP + (z + 12) * 0.03 + i * 0.04;
    popup(...angler(i, dir), { x, z, riseAt: t0 + 0.06, sway: 0.15 });
    const [px, pz] = pondPt(a + 0.09 * dir * -1, 1.3); popup(...pegPost(i), { x: px, z: pz, riseAt: t0 });
    const [gx, gz] = pondPt(a - 0.05 * dir, 1.42);
    const gear = [[net, 0.9], [() => bucket(pick(['#c9c2a8', '#5a7a8a', C.red])), 1], [() => tackle(pick(['#4f6e5a', '#6a5a8a', '#8a6a3a'])), 1], [stool, 1]];
    const g1 = gear[i % 4], g2 = gear[(i + 1) % 4];
    popup(...g1[0](), { x: gx - 0.9, z: gz - 0.3, scale: g1[1], riseAt: t0 + 0.12 });
    popup(...g2[0](), { x: gx + 0.8, z: gz + 0.2, scale: g2[1], riseAt: t0 + 0.18 });
    mark(x, z, 2.4);
  }
  // the judge tent, its table and flags on the right bank where the track arrives
  const TX = 18.5, TZ = -4;
  judgeTent(TX, TZ, T_COMP + 0.2); mark(TX, TZ, 4.6);
  popup(...table(), { x: TX - 2.2, z: TZ + 3.4, riseAt: T_COMP + 0.45 }); mark(TX - 2.2, TZ + 3.4, 1.8);
  [[TX - 4.6, TZ - 1.5], [TX + 2.6, TZ + 3.2], [-15.5, -10.5], [-4, -12.6], [9.5, -12]].forEach(([x, z], k) => { popup(...flagPole(k), { x, z, riseAt: T_COMP + 0.55 + k * 0.08 }); mark(x, z, 1.4); });
  popup(...bunting(), { x: 2.5, z: -13.6, riseAt: T_COMP + 0.9 }); mark(2.5, -13.6, 4.6);
  // the heron in the far shallows; mallards on the water
  { const [x, z] = pondPt(1.75, 0.95); LIFE.heron = popup(...heron(), { x, z, riseAt: T_COMP + 1.0 }); }
  for (const [a, k, drake, s] of [[1.2, 0.55, true, 1.0], [1.45, 0.5, false, 0.92], [4.6, 0.35, true, 0.95]]) { const [x, z] = pondPt(a, k); LIFE.ducks.push(popup(...duck(drake), { x, z, scale: s, riseAt: T_COMP + 0.7 })); }
  // reeds along the shallows (never in front of a peg), rocks and tufts on the bank
  rnd = P2.rng(91);
  for (const a of [0.95, 1.35, 2.05, 3.3, 4.5, 5.1, 5.7]) {
    if (PEGS.some((p) => Math.abs(Math.atan2(Math.sin(a - p.a), Math.cos(a - p.a))) < 0.2)) continue;
    const [x, z] = pondPt(a, 1.05 + rnd() * 0.06); reeds(x, z, { scale: 0.85 + rnd() * 0.3 });
  }
  for (const a of [1.1, 2.1, 4.0, 5.6]) { const [x, z] = pondPt(a, 1.25); popup(...rock(), { x, z, scale: 0.7 }); }

  // a ring of woods behind the far bank and down the sides: birches, rowans and pines, two staggered rows
  rnd = P2.rng(611);
  const ringTree = (x, z, kind, s) => {
    if (kind === 'pine') return popup(...conifer({ h: between(9.5, 12.5), w: between(4.8, 6) }), { x, z, cross: true, sway: 0.4, scale: s });
    if (kind === 'birch') return popup(...broadleaf({ h: between(9.5, 12), w: between(3.8, 4.8), crown: rnd() < 0.5 ? C.gold : '#d99a32', accents: [rnd() < 0.5 ? C.amber : '#f0c860', P2.shade(C.olive, 0.1)], bark: C.bark, lobes: 8 }), { x, z, cross: true, sway: 0.8, scale: s });
    return popup(...broadleaf({ h: between(7.5, 9), w: between(5, 6.2), crown: rnd() < 0.5 ? C.amber : C.rust, accents: [rnd() < 0.5 ? C.red : C.gold, P2.shade(C.olive, -0.05)] }), { x, z, cross: true, sway: 0.7, scale: s });
  };
  const KINDS = ['birch', 'rowan', 'pine', 'birch', 'pine', 'rowan', 'birch'];
  let kk = 0;
  for (const [row, k0, step] of [[0, 2.0, 0.36], [1, 2.6, 0.3]]) for (let a = 2.75 + row * 0.15; a < 6.75; a += step) {
    const k = k0 + (rnd() - 0.5) * 0.3, [x, z] = pondPt(a, k);
    if (!free(x, z, 1.2) || z > 6) continue;
    const kind = z < -14 && rnd() < 0.55 ? 'pine' : KINDS[kk++ % KINDS.length];
    ringTree(x, z, kind, 0.9 + rnd() * 0.25); mark(x, z, 2.6);
    if (rnd() < 0.7) { const g = rnd() * 6.28; bush(x + Math.cos(g) * 2.6, z + 1.4, { scale: 0.8 }); }
  }
  // the fill: a ring of woods (pines and birches behind, rowans between), groups of different low pieces, clearings;
  // each cell its own seed. Near the camera (z > 9) only low pieces, so nothing tall hides the pond.
  const cellSeed = (gx, gz, salt) => (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
  rnd = P2.rng(5); const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
  const lush = (x, z) => 0.5 + 0.25 * Math.sin(x * 0.13 + ph[0]) * Math.sin(z * 0.15 + ph[1]) + 0.18 * Math.sin(x * 0.07 - z * 0.11 + ph[2]);
  const trees = [], placed = [];
  const LOW = ['bush', 'rock', 'tuft', 'mushroom', 'log', 'tuft', 'bush'];
  const lowPiece = (k, x, z, s) => {
    if (k === 'bush') return bush(x, z, { scale: s });
    const [pts, paint] = k === 'rock' ? rock() : k === 'tuft' ? tuft() : k === 'mushroom' ? mushroom() : log();
    return popup(pts, paint, { x, z, scale: s, sway: k === 'tuft' ? 0.6 : 0 });
  };
  for (let gz = -40; gz <= 30; gz += 3.9) for (let gx = -44; gx <= 44; gx += 3.9) {
    rnd = P2.rng(cellSeed(gx, gz, 19));
    const x = gx + (rnd() - 0.5) * 2.6, z = gz + (rnd() - 0.5) * 2.6, l = lush(x, z), e = ellK(x, z);
    if (e < 1.62 || !free(x, z, 0.4) || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 3.4)) continue;
    const near = z > 9, far = Math.hypot(x, z + 1.5) > (near ? 30 : 36);
    if (far) continue;
    placed.push([x, z]);
    if (!near && l > 0.5 && e > 1.85 && trees.every(([tx, tz]) => Math.hypot(x - tx, z - tz) > 4.6)) {
      trees.push([x, z]);
      const kind = z < -12 && rnd() < 0.5 ? 'pine' : rnd() < 0.55 ? 'birch' : 'rowan';
      const s = 0.9 + rnd() * 0.25;
      if (kind === 'pine') popup(...conifer({ h: between(9, 12), w: between(4.8, 6) }), { x, z, cross: true, sway: 0.4, scale: s });
      else if (kind === 'birch') popup(...broadleaf({ h: between(9, 11.5), w: between(3.8, 4.8), crown: rnd() < 0.5 ? C.gold : '#d99a32', accents: [rnd() < 0.5 ? C.amber : '#f0c860', P2.shade(C.olive, 0.1)], bark: C.bark, lobes: 8 }), { x, z, cross: true, sway: 0.8, scale: s });
      else popup(...broadleaf({ h: between(7.5, 9), w: between(5, 6.2), crown: rnd() < 0.5 ? C.amber : C.rust, accents: [rnd() < 0.5 ? C.red : C.gold, P2.shade(C.olive, -0.05)] }), { x, z, cross: true, sway: 0.7, scale: s });
    } else if (l > 0.3) {
      const n = near ? 2 : 3 + Math.floor(rnd() * 2), kinds = [];
      while (kinds.length < n) { const k = pick(LOW); if (!kinds.includes(k) || k === 'tuft') kinds.push(k); }
      kinds.forEach((k, j) => { const a = j * 2.1 + rnd(), r = j ? 1.3 + rnd() * 0.9 : 0; const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r * 0.7; if (ellK(px, pz) > 1.55 && track.dist(px, pz) > 1.6) lowPiece(k, px, pz, (near ? 0.85 : 1) * (1 - j * 0.08)); });
    }
  }
  // two big blurred birches and a bush overlapping the bottom corners (miniature scale)
  rnd = P2.rng(303);
  for (const [x, z, s] of [[-20, 24, 1.5], [24, 27, 1.45]]) popup(...broadleaf({ h: 10, w: 4.4, crown: C.gold, accents: [C.amber, '#f0c860'], bark: C.bark }), { x, z, cross: true, scale: s, sway: 0.6 });
  bush(-4, 26, { scale: 1.6 }); reeds(6, 22, { scale: 1.5 });
}

// ---- 6. a living world: leaves, mist on the water, mallards floating, the heron perched -------------
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 23, wind: [0.9, 0.3] });
life.fallers({ count: 70, cut: 'leaf', colors: [C.gold, C.amber, C.rust, '#f0c860'], size: [0.2, 0.3], land: 9 });
life.mist({ count: 6, size: [5, 7], y: 0.35, alpha: 0.09, drift: 0.18, color: '#eef0ea' });
for (const h of LIFE.ducks) life.critter(h.group, { behaviour: 'float', roam: 0.5 });
if (LIFE.heron) life.critter(LIFE.heron.group, { behaviour: 'perch' });
const splash = life.bursts({ capacity: 90, cut: 'disc', colors: [C.foam, '#cfe2e0', '#9fc8cc'], size: [0.07, 0.12], gravity: 2.2, drag: 1.2 });
life.reset(H.target);
H.onStep((t, dt) => life.update(dt, H.target));
H.onRestart(() => life.reset(H.target));

// ---- 7. leaping trout: paper cutouts on their own pivots, out of the printed water and back -------------------------
// The ground sheet hides everything under y = 0, so a fish below the page is invisible and emerges THROUGH the water.
const THREE = H.THREE;
const [tPts, tPaint] = trout();
const LEAPS = [{ t0: 4.9, a: 4.3, k: 0.45, span: 3.0, h: 2.6, dur: 1.15 }, { t0: 7.6, a: 0.5, k: 0.5, span: 3.4, h: 3.0, dur: 1.25 }, { t0: 10.4, a: 2.6, k: 0.4, span: 2.8, h: 2.4, dur: 1.1 }];
const ringMat = () => new THREE.MeshBasicMaterial({ color: '#a9d2cf', transparent: true, opacity: 0, depthWrite: false });
for (const L of LEAPS) {
  L.pivot = new THREE.Group();
  L.card = makeCard(tPts, { paint: tPaint, paper: H.paper, thickness: 0.06, edgeWidth: 0.05, pxPerUnit: 64, seed: 900 + Math.round(L.t0 * 10), back: 'mirror', folds: [], contact: { amount: 0, height: 0.1 } });
  L.card.scale.setScalar(1.45); L.card.position.y = -0.6;                                    // the body's centre on the pivot
  L.pivot.add(L.card); L.pivot.position.set(0, -5, 0); H.scene.add(L.pivot);
  [L.x, L.z] = pondPt(L.a, L.k);
  L.rings = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.84, 1, 48), ringMat()); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.04, 0); H.scene.add(m); return m; });
  L.fx = { out: false, in: false };
}
const camNow = new THREE.Vector3();
H.onRestart(() => { for (const L of LEAPS) { L.pivot.position.y = -5; L.fx.out = L.fx.in = false; for (const m of L.rings) m.material.opacity = 0; } });
H.onStep((t) => {
  for (const L of LEAPS) {
    const s = (t - L.t0) / L.dur;
    if (s < 0 || s > 1.05) { L.pivot.position.y = -5; } else {
      // the card faces the camera; it travels sideways in its own plane along a parabola, nose following the arc
      H.camera.getWorldPosition(camNow);
      const yaw = Math.atan2(camNow.x - L.x, camNow.z - L.z), ux = Math.cos(yaw), uz = -Math.sin(yaw);
      const u = Math.min(1, s), dx = (u - 0.5) * L.span, y = -1.6 + 4 * (L.h + 1.6) * u * (1 - u);
      L.pivot.position.set(L.x + ux * dx, y, L.z + uz * dx); L.pivot.rotation.set(0, yaw, 0);
      const slope = 4 * (L.h + 1.6) * (1 - 2 * u) / L.span;
      L.card.rotation.z = Math.atan(slope) * 0.85 + Math.sin(t * 22) * 0.06;   // a little tail flick
    }
    const sx = (k) => [L.x + Math.cos(Math.atan2(camNow.x - L.x, camNow.z - L.z)) * (k - 0.5) * L.span, L.z - Math.sin(Math.atan2(camNow.x - L.x, camNow.z - L.z)) * (k - 0.5) * L.span];
    if (!L.fx.out && s >= 0.12) { L.fx.out = true; const [x, z] = sx(0.12); L.ox = x; L.oz = z; splash.spawn([x, 0.1, z], { count: 14, speed: [1.2, 2.4], life: [0.5, 0.9], scale: 1 }); H.recordFlap({ size: 0.12, up: true, key: 'fish' + L.t0, seed: Math.round(L.t0 * 100) }); }
    if (!L.fx.in && s >= 0.9) { L.fx.in = true; const [x, z] = sx(0.9); L.ix = x; L.iz = z; splash.spawn([x, 0.1, z], { count: 18, speed: [1.4, 2.8], life: [0.5, 1.0], scale: 1 }); H.recordFlap({ size: 0.16, up: false, key: 'fishin' + L.t0, seed: Math.round(L.t0 * 100) + 1 }); }
    L.rings.forEach((m, j) => {                                    // a widening paper-pale ring where it broke the water
      const t1 = L.t0 + L.dur * (j ? 0.9 : 0.12), a = (t - t1) / 2.2;
      if (a < 0 || a > 1 || !(j ? L.fx.in : L.fx.out)) { m.material.opacity = 0; return; }
      m.position.set(j ? L.ix : L.ox, 0.04, j ? L.iz : L.oz); m.scale.set(0.4 + a * 2.6, 0.4 + a * 2.6, 1); m.material.opacity = 0.45 * (1 - a) * Math.min(1, a * 8);
    });
  }
});

// ---- 8. the film: rises on cue, one camera glide, the score -----------------------------------------------------------
const DUR = 15, TGT = [0, 1.2, -1.5];
const glide = glideSchedule({ duration: DUR, fps: 30, holdStart: 0.6, easeIn: 2.6, easeOut: 2.6, holdEnd: 1.8 });
const cam = (t) => {
  const u = glide(t), b = Math.sin(Math.PI * u);
  const tgt = [TGT[0] + 2.0 * b, TGT[1], TGT[2] + 1.2 * b], azim = -0.5 + 1.0 * u, dist = 64 - 17 * b - 3 * u, pitch = 51 - 6 * b - 2 * u;
  return { tgt, yaw: azim, dist, pitchDeg: pitch, pos: polarCameraPos({ target: tgt, azim, pitchDeg: pitch, dist, time: t, drift: 0.1 }) };
};
const cc = checkContinuity(cam, { duration: DUR, fps: 30, maxPosStep: 1.2, maxDistStep: 1 });
if (!cc.ok) console.warn('camera path jumps', JSON.stringify(cc.issues.slice(0, 5)));
if (!flags.TEST) H.setCameraController((t, dt, ctx) => {
  const c = cam(t);
  ctx.target.set(...c.tgt); ctx.camera.position.set(...c.pos); ctx.camera.lookAt(ctx.target);
  ctx.fitShadow(ctx.lights, ctx.target);
});
H.cue(0.5, () => { for (const h of ALL) H.fold(h, true, Math.max(0, h.riseAt - 0.5)); });
// the score: felt piano, 80 bpm (a bar = 3 s), D major, a descending bass, broken chords up and back; a bell on the
// settled end frame
const arp = (b, v = 0.17) => [[0, b[0], 0.3], [0.5, b[1], v], [1, b[2], v], [1.5, b[3], v], [2.5, b[2], v * 0.9], [3.5, b[1], v * 0.85]];
const SCORE = {
  bpm: 80, seed: 31, gain: 0.6, wet: 0.36, reverbDuration: 2.6, startOffset: 0.15, fadeIn: 0.2, fadeOut: 1.4,
  bars: [
    { beats: 4, bass: arp([38, 45, 50, 54]), melody: [[1, 66, 0.22], [2.5, 64, 0.2]] },
    { beats: 4, bass: arp([37, 45, 49, 52]), melody: [[0, 64, 0.2], [1.5, 61, 0.2], [3, 62, 0.17]] },
    { beats: 4, bass: arp([35, 42, 47, 50]), melody: [[0.5, 62, 0.22], [2, 66, 0.24]] },
    { beats: 4, bass: arp([31, 43, 47, 50]), melody: [[1, 67, 0.24], [2.5, 66, 0.2], [3.25, 64, 0.17]] },
    { beats: 4, bass: arp([38, 45, 50, 54]), melody: [[0, 62, 0.24], [2, 57, 0.16]] },
  ],
  bells: [{ t: 12.15, midi: 74, vel: 0.08 }],
};
H.setMusicRenderer((sec, sr, from) => renderScoreOffline(SCORE, sec, { sampleRate: sr, from }));
window.__trout = { H, ALL };   // inspection hook for review scripts
H.start();
