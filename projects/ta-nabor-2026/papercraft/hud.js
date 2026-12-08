// hud.js: the brand titles as cut paper cards over the diorama, drawn into the SAME WebGL canvas after the lens pass
// (harness.js local patch: H.onOverlay), so capture.py keeps its fast WebCodecs path and the cards never blur.
// Every card hangs on a hinge (top / left / bottom edge) and flips in with a damped spring (a small overshoot), flips
// back out on its hinge; a soft contact shadow fades in as it lands. Deterministic: a pure function of the film clock.
import * as THREE from 'three';

const W = 1920, HGT = 1080;                    // design space (px); the HUD camera maps it onto any 16:9 canvas
export const BRAND = { navy: '#1c2a5a', red: '#d42a2a', cream: '#f3ead6', paper: '#f7f0e2', gold: '#e2a634', ink: '#22263a', core: '#f4e6c8' };

// seeded noise for fibres and cut jitter
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const STYLE = {
  kick: { font: '900 26px Montserrat', pad: [11, 18], fill: BRAND.red, ink: BRAND.paper, upper: true, spacing: 3 },
  h1: { font: '900 88px Montserrat', pad: [12, 26], fill: BRAND.navy, ink: BRAND.paper, upper: true, spacing: 0 },
  h2: { font: '900 58px Montserrat', pad: [10, 22], fill: BRAND.navy, ink: BRAND.paper, upper: true, spacing: 0 },
  mega: { font: '900 132px Montserrat', pad: [14, 34], fill: BRAND.navy, ink: BRAND.paper, upper: true, spacing: 0 },
  p: { font: '600 31px "Source Sans 3"', pad: [14, 20], fill: BRAND.paper, ink: BRAND.navy, upper: false, spacing: 0, lh: 1.22 },
  chip: { font: '800 27px Montserrat', pad: [10, 16], fill: BRAND.paper, ink: BRAND.navy, upper: false, spacing: 0 },
  chipB: { font: '900 30px Montserrat', pad: [12, 20], fill: BRAND.paper, ink: BRAND.navy, upper: true, spacing: 1 },
  small: { font: '600 24px "Source Sans 3"', pad: [8, 14], fill: BRAND.paper, ink: BRAND.navy, upper: false, spacing: 0, lh: 1.2 },
};
const VARIANT = {
  red: { fill: BRAND.red, ink: BRAND.paper }, navy: { fill: BRAND.navy, ink: BRAND.paper }, cream: { fill: BRAND.paper, ink: BRAND.navy },
  gold: { fill: BRAND.gold, ink: BRAND.navy }, white: { fill: '#fbf7ee', ink: BRAND.navy },
};

// a cut outline: a rectangle whose sides are scissor cuts (a few straight runs at tiny angles), corners slightly off
function cutOutline(w, h, r) {
  const pts = [], j = (a) => (r() - 0.5) * a;
  const side = (x0, y0, x1, y1, n) => { for (let i = 0; i < n; i++) { const t = i / n; pts.push([x0 + (x1 - x0) * t + (i ? j(1.6) : j(2.5)), y0 + (y1 - y0) * t + (i ? j(1.6) : j(2.5))]); } };
  const nx = Math.max(2, Math.round(w / 260)), ny = Math.max(1, Math.round(h / 160));
  side(0, 0, w, 0, nx); side(w, 0, w, h, ny); side(w, h, 0, h, nx); side(0, h, 0, 0, ny);
  return pts;
}
function tracePts(g, pts, ox = 0, oy = 0) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + ox, y + oy) : g.moveTo(x + ox, y + oy))); g.closePath(); }

// paper print: colour, a gentle light falloff, fibres and mottle, the cut edge showing the paper core
function paperFill(g, pts, w, h, fill, r) {
  g.save(); tracePts(g, pts); g.clip();
  g.fillStyle = fill; g.fillRect(-4, -4, w + 8, h + 8);
  const gr = g.createLinearGradient(0, 0, w * 0.25, h);
  gr.addColorStop(0, 'rgba(255,250,235,0.10)'); gr.addColorStop(1, 'rgba(40,20,10,0.10)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0, n = Math.round(w * h / 900); i < n; i++) {            // mottle
    const x = r() * w, y = r() * h, rr = 6 + r() * 26;
    g.fillStyle = r() < 0.5 ? 'rgba(255,248,230,0.035)' : 'rgba(30,20,10,0.035)';
    g.beginPath(); g.ellipse(x, y, rr * 1.6, rr, r() * 3, 0, 7); g.fill();
  }
  g.lineCap = 'round';
  for (let i = 0, n = Math.round(w * h / 140); i < n; i++) {            // fibres
    const x = r() * w, y = r() * h, L = 3 + r() * 11, a = r() * 6.28;
    g.strokeStyle = r() < 0.55 ? 'rgba(255,250,236,0.09)' : 'rgba(20,12,6,0.07)'; g.lineWidth = 0.7 + r() * 0.6;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.6) * L * 0.5, y + Math.sin(a + 0.6) * L * 0.5, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
  }
  g.restore();
}
function cutEdge(g, pts, fill) {
  // the core of coloured stock shows as a thin pale line at the cut; a cream card gets a faint warm line instead
  const light = fill === BRAND.paper || fill === '#fbf7ee';
  g.save(); tracePts(g, pts); g.clip();
  g.lineJoin = 'round';
  g.strokeStyle = light ? 'rgba(150,110,70,0.35)' : 'rgba(244,230,200,0.75)'; g.lineWidth = light ? 2.2 : 3.2; tracePts(g, pts); g.stroke();
  g.strokeStyle = 'rgba(30,15,5,0.18)'; g.lineWidth = 1.2; tracePts(g, pts.map(([x, y]) => [x + 1.2, y + 1.6])); g.stroke();
  g.restore();
}

function measureLines(g, lines, st) {
  g.font = st.font; if ('letterSpacing' in g) g.letterSpacing = `${st.spacing || 0}px`;
  const m = lines.map((s) => g.measureText(s));
  const size = parseFloat(st.font.match(/(\d+)px/)[1]);
  return { widths: m.map((x) => x.width), size, lineH: size * (st.lh || 1.08) };
}
function wrap(g, text, st, maxW) {
  if (!maxW) return text.split('\n');
  g.font = st.font; if ('letterSpacing' in g) g.letterSpacing = `${st.spacing || 0}px`;
  const out = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) { const t = line ? line + ' ' + word : word; if (g.measureText(t).width > maxW && line) { out.push(line); line = word; } else line = t; }
    out.push(line);
  }
  return out;
}

/** A text card: { text, style, variant, maxW, align } -> { canvas, w, h, pts } (px). Czech: non-breaking spaces kept. */
function makeTextCard(spec, seed) {
  const st = { ...STYLE[spec.style || 'h2'], ...(VARIANT[spec.variant] || {}), ...(spec.font ? { font: spec.font } : {}) };
  const r = rng(seed);
  const tmp = document.createElement('canvas').getContext('2d');
  const raw = st.upper ? spec.text.toLocaleUpperCase('cs-CZ') : spec.text;
  const lines = wrap(tmp, raw, st, spec.maxW);
  const { widths, size, lineH } = measureLines(tmp, lines, st);
  const [py, px] = st.pad, tw = Math.max(...widths), th = lineH * (lines.length - 1) + size * 0.78;
  const w = Math.ceil(tw + px * 2 + (spec.icon ? size * 1.1 : 0)), h = Math.ceil(th + py * 2 + size * 0.14);
  const M = 4, cv = document.createElement('canvas'); cv.width = w + M * 2; cv.height = h + M * 2;
  const g = cv.getContext('2d'); g.translate(M, M);
  const pts = cutOutline(w, h, r);
  paperFill(g, pts, w, h, st.fill, r);
  if (spec.stripe) { g.save(); tracePts(g, pts); g.clip(); g.fillStyle = spec.stripe; g.fillRect(0, 0, 9, h); g.restore(); }
  g.font = st.font; if ('letterSpacing' in g) g.letterSpacing = `${st.spacing || 0}px`;
  g.fillStyle = st.ink; g.textBaseline = 'alphabetic';
  let x0 = px + (spec.icon ? size * 1.1 : 0);
  if (spec.icon === 'check') {                                 // a red paper check box
    const s = size * 0.82, y = py + size * 0.05;
    g.fillStyle = BRAND.red; g.fillRect(px, y, s, s); g.strokeStyle = BRAND.paper; g.lineWidth = s * 0.16; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(px + s * 0.22, y + s * 0.52); g.lineTo(px + s * 0.43, y + s * 0.73); g.lineTo(px + s * 0.8, y + s * 0.28); g.stroke();
    g.fillStyle = st.ink;
  }
  lines.forEach((s, i) => {
    const y = py + size * 0.80 + i * lineH;
    const x = spec.align === 'center' ? (w - widths[i]) / 2 : x0;
    if (spec.ink2 && spec.ink2Index === i) g.fillStyle = spec.ink2; else g.fillStyle = st.ink;
    g.fillText(s, x, y);
  });
  cutEdge(g, pts, st.fill);
  return { canvas: cv, w, h, M, pts };
}

/** An image card: a paper card of `fill` with the image printed inside at its own proportions. */
function makeImageCard(spec, seed) {
  const r = rng(seed), im = spec.img, ar = im.naturalWidth / im.naturalHeight;
  const ih = spec.h, iw = ih * ar, pad = spec.pad ?? 16;
  const padL = spec.padL ?? pad, w = Math.ceil(iw + padL + pad + (spec.extraW || 0)), h = Math.ceil(ih + pad * 2 + (spec.extraH || 0));
  const M = 4, cv = document.createElement('canvas'); cv.width = w + M * 2; cv.height = h + M * 2;
  const g = cv.getContext('2d'); g.translate(M, M);
  const pts = spec.round ? Array.from({ length: 64 }, (_, i) => { const a = i / 64 * Math.PI * 2, k = 1 + (r() - 0.5) * 0.006; return [w / 2 + Math.cos(a) * w / 2 * k, h / 2 + Math.sin(a) * h / 2 * k]; }) : cutOutline(w, h, r);
  paperFill(g, pts, w, h, spec.fill || BRAND.paper, r);
  g.drawImage(im, padL, pad, iw, ih);
  if (spec.draw) spec.draw(g, w, h, pad, iw, ih);
  cutEdge(g, pts, spec.fill || BRAND.paper);
  return { canvas: cv, w, h, M, pts };
}
function makeShadow(card, blur = 10) {
  const S = 28, cv = document.createElement('canvas'); cv.width = card.w + S * 2; cv.height = card.h + S * 2;
  const g = cv.getContext('2d'); g.filter = `blur(${blur}px)`; g.fillStyle = 'rgba(28,16,8,0.55)'; tracePts(g, card.pts, S, S); g.fill();
  return { canvas: cv, S };
}

const springIn = (u) => (u <= 0 ? 0 : 1 - Math.exp(-7.5 * u) * (Math.cos(12.5 * u) + (7.5 / 12.5) * Math.sin(12.5 * u)));
const easeIn = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (2.2 - 1.2 * u));

export function createHud(H) {
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, W / HGT, 10, 20000);
  const D = (HGT / 2) / Math.tan(THREE.MathUtils.degToRad(15));
  cam.position.set(W / 2, -HGT / 2, D); cam.lookAt(W / 2, -HGT / 2, 0); cam.updateMatrixWorld();
  const items = [];
  let seed = 101;
  const tex = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
  const mat = (cv) => new THREE.MeshBasicMaterial({ map: tex(cv), transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });

  /**
   * add(card spec): { t0, t1, x, y (top-left px; anchor 'tl' | 'tc' | 'tr' | 'c'), hinge 'top' | 'left' | 'bottom' | 'right',
   * rot (deg, the card's resting tilt), text/style/variant/maxW | img/h/fill, dur (flip-in time scale), out (s) }
   */
  function add(spec) {
    const card = spec.img ? makeImageCard(spec, seed++) : makeTextCard(spec, seed++);
    const shadow = makeShadow(card);
    const root = new THREE.Group(), pivot = new THREE.Group(), body = new THREE.Group();
    const geo = new THREE.PlaneGeometry(card.w + card.M * 2, card.h + card.M * 2);
    const mesh = new THREE.Mesh(geo, mat(card.canvas));
    const sGeo = new THREE.PlaneGeometry(card.w + shadow.S * 2, card.h + shadow.S * 2);
    const sMesh = new THREE.Mesh(sGeo, mat(shadow.canvas)); sMesh.renderOrder = 0; mesh.renderOrder = 1;
    const anchor = spec.anchor || 'tl';
    let x = spec.x, y = spec.y;
    if (anchor === 'tc' || anchor === 'c') x -= card.w / 2; if (anchor === 'tr') x -= card.w; if (anchor === 'c') y -= card.h / 2; if (anchor === 'bl') y -= card.h;
    const hingeK = spec.hinge || 'top';
    // the pivot sits on the hinge edge; the card hangs from it
    const hp = { top: [x + card.w / 2, y], bottom: [x + card.w / 2, y + card.h], left: [x, y + card.h / 2], right: [x + card.w, y + card.h / 2] }[hingeK];
    root.position.set(hp[0], -hp[1], 0);
    const cx = x + card.w / 2 - hp[0], cy = -(y + card.h / 2) + hp[1];
    mesh.position.set(cx, cy, 0);
    sMesh.position.set(cx + 7, cy - 10, -2);
    root.rotation.z = THREE.MathUtils.degToRad(spec.rot || 0);
    pivot.add(mesh); body.add(pivot); root.add(sMesh, body); scene.add(root);
    const it = { ...spec, root, pivot, mesh, sMesh, hingeK, w: card.w, h: card.h, children: [] };
    items.push(it);
    return it;
  }
  /** A child plane on a card (e.g. a rotating ring): { img, size [w,h], at [x,y] (px in the card), spin (deg/s, clockwise) } */
  function addChild(it, { img, size, at, spin = 0, center = [0.5, 0.5] }) {
    const g = new THREE.PlaneGeometry(size[0], size[1]);
    g.translate((0.5 - center[0]) * size[0], -(0.5 - center[1]) * size[1], 0);
    const cv = document.createElement('canvas'); cv.width = img.naturalWidth; cv.height = img.naturalHeight; cv.getContext('2d').drawImage(img, 0, 0);
    const m = new THREE.Mesh(g, mat(cv)); m.renderOrder = 2;
    const cardX = it.mesh.position.x - it.w / 2, cardY = it.mesh.position.y + it.h / 2;
    m.position.set(cardX + at[0], cardY - at[1], 0.5);
    it.pivot.add(m); it.children.push({ m, spin });
    return m;
  }

  function update(t) {
    for (const it of items) {
      const dur = it.dur || 1, outD = it.out ?? 0.32;
      const visible = t >= it.t0 && t < (it.t1 ?? 1e9) + outD;
      it.root.visible = visible;
      if (!visible) continue;
      let open = springIn((t - it.t0) / dur);
      let ang;                                        // 0 = flat on the frame, + = swung away from the viewer
      if (it.t1 != null && t >= it.t1) { const u = easeIn((t - it.t1) / outD); ang = u * Math.PI * 0.52; open = 1; }
      else ang = (1 - open) * Math.PI * 0.5;          // rises from edge-on behind its hinge (open > 1: a small overshoot past flat)
      const s = it.hingeK === 'top' || it.hingeK === 'left' ? 1 : -1;
      if (it.hingeK === 'top' || it.hingeK === 'bottom') { it.pivot.rotation.x = s * ang; it.pivot.rotation.y = 0; }
      else { it.pivot.rotation.y = s * ang; it.pivot.rotation.x = 0; }
      const flat = Math.max(0, Math.cos(Math.min(Math.PI / 2, Math.abs(ang))));
      it.sMesh.material.opacity = 0.85 * flat * flat;
      for (const c of it.children) if (c.spin) c.m.rotation.z = -THREE.MathUtils.degToRad(c.spin) * (t - it.t0);
      if (it.pulse) { const k = it.pulse(t); it.root.scale.setScalar(k); }
    }
  }
  const r = H.renderer;
  H.onOverlay((t) => {
    update(t);
    const ac = r.autoClear; r.autoClear = false; r.setRenderTarget(null); r.clearDepth();
    r.render(scene, cam); r.autoClear = ac;
  });
  return { add, addChild, items, update };
}
