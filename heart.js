'use strict';
/*  ♥∞  heart × infinity
    ASCII art animé dans un <canvas> : un cœur rouge et une lemniscate blanche,
    sur toute la page.
    Quatre scènes en boucle : spark → fill → pulse → finale.               */
{
// ---------------------------------------------------------------- réglages
const LOOP = 24;                                   // durée d'une boucle (s)
const T_DRAW = 3.6, T_FILL = 4, T_PULSE = 8.5, T_FIN = 17, T_FADE = 22;
const BPM = 72, PERIOD = 60 / BPM;

// la grille de caractères couvre tout l'écran ; sa taille est calculée dans resize()
const CW = 0.5, CH = CW / 0.6;                     // une case est plus haute que large
const BOX_W = 51, BOX_H = 34, BOX_Y = -2.8;        // zone (unités du monde) qui doit tenir à l'écran
let COLS = 100, ROWS = 42, N = 0, X0 = 0, Y_TOP = 0;
const IA = 23, IY = 2.5;                           // taille et hauteur de l'infini
const S = 360;                                     // points par courbe
const TAU = Math.PI * 2;

const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------------------------------------------------------------- courbes
function heartCurve(th) {                          // le cœur classique
  const c = Math.cos, s = Math.sin(th);
  return [16 * s * s * s, 13 * c(th) - 5 * c(2 * th) - 2 * c(3 * th) - c(4 * th)];
}

function infCurve(t) {                             // lemniscate de Bernoulli
  const s = Math.sin(t), c = Math.cos(t), d = 1 + s * s;
  return [IA * c / d, IA * s * c / d + IY];
}

const HP = [], IP = [], HQ = new Float32Array(S), IQ = new Float32Array(S);
for (let k = 0; k < S; k++) {
  const a = k / S * TAU;
  HP.push(heartCurve(a));
  IP.push(infCurve(a));
  HQ[k] = a <= Math.PI ? a / Math.PI : (TAU - a) / Math.PI;   // deux têtes, symétriques
  IQ[k] = (a % Math.PI) / Math.PI;                            // deux têtes, une par boucle
}

// ---------------------------------------------------------------- champ de distance du cœur
// texture précalculée : distance signée (négative dedans) + index du point le plus proche
const GX0 = -30, GY0 = -26, GR = 0.25, GW = 240, GH = 184;
const HSD = new Float32Array(GW * GH), HID = new Uint16Array(GW * GH);

function inside(px, py, P) {                       // ce point est-il dans le polygone ?
  let ins = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, yi] = P[i], [xj, yj] = P[j];
    if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}

function nearest(px, py, P) {
  let best = 1e9, bi = 0;
  for (let k = 0; k < P.length; k++) {
    const dx = P[k][0] - px, dy = P[k][1] - py, d = dx * dx + dy * dy;
    if (d < best) { best = d; bi = k; }
  }
  return [Math.sqrt(best), bi];
}

for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
  const px = GX0 + i * GR, py = GY0 + j * GR, [d, k] = nearest(px, py, HP);
  HSD[j * GW + i] = inside(px, py, HP) ? -d : d;
  HID[j * GW + i] = k;
}

// ---------------------------------------------------------------- grille
let CX, CY, ID, II, RED, WHT, LQ, STARS;
function buildGrid(cols, rows) {
  COLS = cols; ROWS = rows; N = COLS * ROWS;
  X0 = -COLS * CW / 2;
  Y_TOP = BOX_Y + ROWS * CH / 2;
  CX = new Float32Array(N); CY = new Float32Array(N);
  ID = new Float32Array(N); II = new Uint16Array(N);          // distance à l'infini
  RED = new Float32Array(N); WHT = new Float32Array(N); LQ = new Uint8Array(N);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = r * COLS + c;
    CX[i] = X0 + (c + 0.5) * CW;
    CY[i] = Y_TOP - (r + 0.5) * CH;
    if (Math.abs(CY[i] - IY) < 11 && Math.abs(CX[i]) < IA + 3) {
      const [d, k] = nearest(CX[i], CY[i], IP);
      ID[i] = d; II[i] = k;
    } else ID[i] = 99;
  }
  STARS = Array.from({ length: Math.round(N / 60) }, () => ({ i: (Math.random() * N) | 0, ph: rnd(0, TAU), sp: rnd(1, 3) }));
}

// ---------------------------------------------------------------- battement
function beat(t) {                                 // double impulsion « lub-dub »
  if (t < T_PULSE) return 0;
  const ph = (t - T_PULSE) % PERIOD;
  return Math.exp(-(((ph - 0.1) / 0.07) ** 2)) + 0.55 * Math.exp(-(((ph - 0.3) / 0.07) ** 2));
}

// ---------------------------------------------------------------- particules
const parts = [];
function spawn(x, y, vx, vy, life, white) {
  if (parts.length < 450) parts.push({ x, y, vx, vy, life, age: 0, white });
}

function burstFromHeart(n, speed, white) {
  for (let k = 0; k < n; k++) {
    const a = rnd(0, TAU), [x, y] = heartCurve(a), [x2, y2] = heartCurve(a + 0.01);
    let nx = y2 - y, ny = -(x2 - x); const l = Math.hypot(nx, ny) || 1;  // normale extérieure
    nx /= l; ny /= l;
    const v = rnd(0.4, 1) * speed;
    spawn(x, y, nx * v + rnd(-1, 1), ny * v + rnd(-1, 1), rnd(0.8, 2.2), white);
  }
}

function stepParts(dt) {
  for (let k = parts.length - 1; k >= 0; k--) {
    const p = parts[k];
    p.age += dt;
    if (p.age > p.life) { parts.splice(k, 1); continue; }
    p.vx *= 0.985; p.vy = p.vy * 0.985 + 1.6 * dt;               // les braises montent
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
}

// ---------------------------------------------------------------- caractères et couleurs
const DENSE = '&8#H%W@$', MID = 'x?o*+/', LOW = '-=:;~', LIQ = 'xo?%/*#x=';
const LEVELS = 24;
const lerp = (a, b, t) => a.map((v, k) => Math.round(v + (b[k] - v) * t));
function palette(lo, mid, hi) {
  return Array.from({ length: LEVELS }, (_, l) => {
    const t = (l + 1) / LEVELS;
    const c = t < 0.6 ? lerp(lo, mid, t / 0.6) : lerp(mid, hi, (t - 0.6) / 0.4);
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  });
}
const PAL = [palette([60, 4, 4], [255, 38, 18], [255, 215, 190]),   // 0 rouge
             palette([40, 40, 46], [228, 228, 236], [255, 255, 255])]; // 1 blanc

function glyph(lum, h, liquid) {
  if (liquid) return lum > 0.9 ? DENSE[h % DENSE.length] : LIQ[h % LIQ.length];
  if (lum > 0.62) return DENSE[h % DENSE.length];
  if (lum > 0.38) return MID[h % MID.length];
  if (lum > 0.2) return LOW[h % LOW.length];
  return lum > 0.11 ? ':' : '.';
}
const hash = (i, s) => (Math.imul(i, 2654435761) ^ Math.imul(s + 1, 40503)) >>> 7;

// ---------------------------------------------------------------- une image
const buckets = Array.from({ length: 2 * LEVELS }, () => []);
const info = {};

function field(t) {
  const p = smooth(t / T_DRAW);                       // avancement du tracé
  const f = smooth((t - T_FILL) / 3.5);               // remplissage
  const b = beat(t);
  const s = 1 + 0.045 * b;                            // le cœur grossit à chaque battement
  const finale = smooth((t - T_FIN) / 1.5);
  const step = Math.floor(t * 7);

  // têtes lumineuses : pendant le tracé, puis deux têtes qui tournent sur l'infini
  const heads = [];
  if (t < T_DRAW + 0.3) {
    const a = p * Math.PI;
    for (const th of [a, TAU - a]) heads.push([...heartCurve(th), 0, 1.4]);
    for (const u of [a, Math.PI + a]) heads.push([...infCurve(u), 1, 1.6]);
  } else {
    const u = (t - T_DRAW) * (0.9 + 0.8 * finale);
    for (const o of [0, Math.PI]) heads.push([...infCurve(u + o), 1, 1.1 + finale]);
  }

  // anneaux émis par les battements
  const rings = [];
  if (t >= T_PULSE && t < T_FADE) {
    const k1 = Math.floor((t - T_PULSE) / PERIOD);
    for (let k = Math.max(0, k1 - 2); k <= k1; k++) {
      const age = t - (T_PULSE + k * PERIOD + 0.1);
      if (age > 0 && age < 2.4) rings.push(age);
    }
  }

  const level = -17.5 + 31 * f;
  for (let i = 0; i < N; i++) {
    const x = CX[i], y = CY[i];
    let red = 0, wht = 0, liq = 0;

    // --- cœur
    const u = Math.round((x / s - GX0) / GR), v = Math.round((y / s - GY0) / GR);
    let sd = 99, hk = 0;
    if (u >= 0 && u < GW && v >= 0 && v < GH) { sd = HSD[v * GW + u] * s; hk = HID[v * GW + u]; }

    if (sd > -1.6 && sd < 1.6 && HQ[hk] <= p) red = Math.exp(-((sd / 0.55) ** 2));

    if (sd < 0 && f > 0) {                             // le liquide écarlate monte
      const lv = level + 0.8 * Math.sin(x * 0.55 + t * 4) * (1 - f);
      if (y < lv) {
        const spec = Math.exp(-(((x + 6.5) / 4) ** 2) - (((y - 5) / 3) ** 2));
        let l = 0.36 + 0.3 * Math.min(1, -sd / 6) + 0.35 * spec;
        l += 0.6 * Math.exp(-(((y - lv) / 0.6) ** 2)) * (1 - f);
        l += 0.18 * b * Math.min(1, -sd / 3);
        if (l > red) { red = l; liq = 1; }
      }
    }

    if (sd > 0) {                                      // halo et anneaux à l'extérieur
      if (f > 0.4) red = Math.max(red, 0.13 * f * Math.exp(-sd / 2.2));
      for (const age of rings) {
        const r = 0.8 + age * 6.5;
        red = Math.max(red, 0.42 * Math.exp(-(((sd - r) / 0.55) ** 2)) * Math.exp(-age / 0.9));
      }
    }

    // --- infini
    const di = ID[i], ik = II[i];
    if (di < 1.8 && IQ[ik] <= p) {
      wht = Math.exp(-((di / 0.55) ** 2)) * (0.85 + 0.15 * Math.sin(ik / S * TAU * 2 - t * 3));
      // tissage : l'infini passe tantôt dessus, tantôt dessous le contour du cœur
      if (red > 0.3 && !liq) {
        if (Math.sin(ik / S * TAU * 3 + 0.5) > 0) red *= 0.2; else wht *= 0.15;
      }
    }
    if (liq) red *= 1 - 0.55 * Math.max(0, Math.exp(-((di / 1.2) ** 2)) - wht);   // ombre sous les brins

    // --- têtes
    for (const [hx, hy, w, k] of heads) {
      const g = k * Math.exp(-(((x - hx) ** 2) + ((y - hy) ** 2) * 1.6) / 0.9);
      if (w) wht += g; else red += g;
    }

    RED[i] = red; WHT[i] = wht; LQ[i] = liq;
  }

  // --- étoiles
  const starA = 0.12 + 0.35 * finale;
  for (const st of STARS) WHT[st.i] = Math.max(WHT[st.i], starA * (0.5 + 0.5 * Math.sin(t * st.sp + st.ph)));

  // --- particules
  for (const q of parts) {
    const c = Math.floor((q.x - X0) / CW), r = Math.floor((Y_TOP - q.y) / CH);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) continue;
    const l = 1.3 * (1 - q.age / q.life), i = r * COLS + c;
    if (q.white) WHT[i] += l; else RED[i] += l;
  }

  Object.assign(info, { p, f, b, step, rings: rings.length, finale });
}

// ---------------------------------------------------------------- rendu
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const glow = [2, 4, 8, 16].map(() => document.createElement('canvas'));
let W = 0, H = 0, cellW = 0, cellH = 0, dpr = 1, ox = 0, oy = 0;

function resize() {                                // la grille couvre toute la page
  dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const vw = innerWidth, vh = innerHeight;
  const k = Math.min(vw / BOX_W, vh / (BOX_H * 1.0));     // pixels par unité : le dessin est le plus grand possible
  const cw = k * CW, ch = cw / 0.6;                         // taille d'une case en pixels
  const cols = Math.ceil(vw / cw), rows = Math.ceil(vh / ch);
  if (cols !== COLS || rows !== ROWS || !N) buildGrid(cols, rows);
  cellW = cw * dpr; cellH = ch * dpr;
  W = cv.width = Math.round(vw * dpr);
  H = cv.height = Math.round(vh * dpr);
  cv.style.width = vw + 'px';
  cv.style.height = vh + 'px';
  ox = (W - cellW * COLS) / 2; oy = (H - cellH * ROWS) / 2;  // centrage
  glow.forEach((g, k) => { g.width = Math.max(1, W >> (k + 1)); g.height = Math.max(1, H >> (k + 1)); });
}

function draw(fade) {
  for (const b of buckets) b.length = 0;
  let glyphs = 0;
  for (let i = 0; i < N; i++) {
    const red = RED[i] * fade, wht = WHT[i] * fade;
    const white = wht > 0.06 && wht >= red * 0.85;
    const l = white ? wht : red;
    if (l < 0.06) continue;
    const lv = Math.min(LEVELS - 1, Math.floor(l * (LEVELS - 1) / 1.15));
    buckets[(white ? LEVELS : 0) + lv].push(i);
    glyphs++;
  }

  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  ctx.font = `${(cellH * 0.98).toFixed(2)}px ui-monospace, Menlo, Consolas, "Liberation Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const st = info.step;
  for (let k = 0; k < buckets.length; k++) {
    const list = buckets[k];
    if (!list.length) continue;
    const white = k >= LEVELS, lv = k % LEVELS;
    ctx.fillStyle = PAL[white ? 1 : 0][lv];
    for (const i of list) {
      const c = i % COLS, r = (i / COLS) | 0;
      const l = (white ? WHT[i] : RED[i]) * fade;
      const h = hash(i, LQ[i] ? st : st >> 3);
      ctx.fillText(glyph(l, h, LQ[i] && !white), ox + (c + 0.5) * cellW, oy + (r + 0.5) * cellH);
    }
  }

  // halo : on réduit l'image par moitiés successives, puis on l'ajoute en mode « lighter »
  let src = cv;
  for (const g of glow) {
    const gx = g.getContext('2d');
    gx.globalCompositeOperation = 'copy';
    gx.drawImage(src, 0, 0, g.width, g.height);
    src = g;
  }
  ctx.globalCompositeOperation = 'lighter';
  ctx.imageSmoothingEnabled = true;
  ctx.globalAlpha = 0.45; ctx.drawImage(glow[1], 0, 0, W, H);
  ctx.globalAlpha = 0.7;  ctx.drawImage(glow[2], 0, 0, W, H);
  ctx.globalAlpha = 0.9;  ctx.drawImage(glow[3], 0, 0, W, H);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  return glyphs;
}

// ---------------------------------------------------------------- boucle
let clock = 0, prevT = 0, last = performance.now(), paused = false;
let beatsSeen = -1, burstDone = false;
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!paused) clock += dt;
  const t = clock % LOOP;

  if (t < prevT) { parts.length = 0; beatsSeen = -1; burstDone = false; }  // nouvelle boucle
  prevT = t;

  if (!paused) {
    // émission des particules selon la scène
    if (t < T_DRAW) {
      const a = smooth(t / T_DRAW) * Math.PI;
      for (const th of [a, TAU - a]) { const [x, y] = heartCurve(th); spawn(x, y, rnd(-2, 2), rnd(-2, 2), rnd(0.3, 0.8), false); }
      for (const u of [a, Math.PI + a]) { const [x, y] = infCurve(u); spawn(x, y, rnd(-2, 2), rnd(-2, 2), rnd(0.3, 0.8), true); }
    }
    if (t >= T_PULSE && t < T_FADE) {
      const k = Math.floor((t - T_PULSE) / PERIOD);
      if (k !== beatsSeen) { beatsSeen = k; burstFromHeart(5, 3, false); }
    }
    if (t >= T_FIN && !burstDone) { burstDone = true; burstFromHeart(160, 9, true); burstFromHeart(90, 6, false); }
    if (t >= T_FIN && t < T_FADE && Math.random() < 0.6) burstFromHeart(2, 5, Math.random() < 0.5);
    stepParts(dt);
  }

  field(t);
  const fade = t > T_FADE ? 1 - smooth((t - T_FADE) / 1.6) : 1;
  const glyphs = draw(fade);

  requestAnimationFrame(tick);
}

// ---------------------------------------------------------------- contrôles
// toucher l'écran (ou Espace) met en pause, sans rien afficher
const setPaused = v => { paused = v; };
addEventListener('click', () => setPaused(!paused));
addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); setPaused(!paused); } });

addEventListener('resize', resize);
resize();
if (matchMedia('(prefers-reduced-motion: reduce)').matches) { clock = T_PULSE + 3; setPaused(true); }
requestAnimationFrame(t => { last = t; tick(t); });
}
