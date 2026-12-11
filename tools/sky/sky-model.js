// The sums behind the moonlit sky, kept apart from the canvas: a seeded star field, the
// moon's fixed crescent and its place, the aurora ribbons' slow paths, the tint that follows
// the clock, and the odd shooting star. Nothing here touches the page.

/** A small seeded random generator (mulberry32): the same seed gives the same sky every launch. */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;
export const mix = (a, b, f) => a.map((v, i) => Math.round(v + (b[i] - v) * f));

/** `#rgb`, `#rrggbb`, `rgb(…)` or `rgba(…)` as [r, g, b]; null for anything else. */
export function parseColour(text) {
  const s = String(text ?? '').trim();
  let m = /^#([0-9a-f]{3})$/i.exec(s);
  if (m) return [...m[1]].map((c) => parseInt(c + c, 16));
  m = /^#([0-9a-f]{6})$/i.exec(s);
  if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
  if (m) return [m[1], m[2], m[3]].map((v) => Math.round(Math.min(255, Number(v))));
  return null;
}

// ---- the stars ----

/** How far (px) each depth layer follows the pointer: far, middle, near. */
export const PARALLAX = [4, 9, 16];

/**
 * `n` stars, positions 0..1 of the window, so a resize stretches the sky and never reshuffles it.
 * Three depth layers (0 far: many, small, dim; 2 near: few, larger, brighter); about a third sit
 * along a faint diagonal band. `tint`: 0 the text colour, 1 lavender, 2 blue-white, 3 gold.
 * Every third near star carries a four-point glint.
 */
export function makeStars(seed, n = 220) {
  const r = seeded(seed);
  const out = [];
  const far = Math.round(n * 0.6), mid = Math.round(n * 0.28);
  let nearIndex = 0;
  for (let i = 0; i < n; i++) {
    const layer = i < far ? 0 : i < far + mid ? 1 : 2;
    let x = r(), y = r();
    if (r() < 0.34) {
      const along = r();
      const off = Math.sqrt(-2 * Math.log(1 - r() * 0.999)) * Math.cos(TAU * r()) * 0.07;
      x = along + off * 0.45;
      y = 0.92 - along * 0.85 + off;
      x = ((x % 1) + 1) % 1;
      y = Math.min(0.999, Math.max(0, y));
    }
    const k = r();
    const size = [0.8 + k * 0.5, 1.15 + k * 0.5, 1.75 + k * 0.9][layer];
    const alpha = [0.36 + r() * 0.3, 0.45 + r() * 0.3, 0.64 + r() * 0.32][layer];
    const pick = r();
    const sp = 0.35 + r() * 1.3;
    const glint = layer === 2 && nearIndex++ % 3 === 0;
    out.push({
      x, y, layer, size, alpha,
      tint: pick < 0.78 ? 0 : pick < 0.88 ? 1 : pick < 0.96 ? 2 : 3,
      tw: glint ? 0.22 : 0.25 + r() * 0.3,
      sp, sp2: sp * (0.31 + r() * 0.22),
      ph: r() * TAU, ph2: r() * TAU,
      glint,
    });
  }
  return out;
}

/** How bright a star is at time `t` (seconds): two slow waves of its own, so the dips come irregularly. */
export function starAlpha(s, t) {
  const f = (0.5 + 0.5 * Math.sin(t * s.sp + s.ph)) * (0.5 + 0.5 * Math.sin(t * s.sp2 + s.ph2));
  return s.alpha * (1 - s.tw * f);
}

/** The brightness a still (non-twinkling) star is drawn at: its average over the two waves. */
export const staticAlpha = (s) => s.alpha * (1 - s.tw * 0.25);

/** Which stars twinkle (indices): about `n` of the middle and near layers that show, glints first. */
export function pickTwinklers(stars, vis, n = 25) {
  const ok = stars.map((s, i) => i).filter((i) => stars[i].layer > 0 && vis[i] > 0.02);
  const glints = ok.filter((i) => stars[i].glint);
  const rest = ok.filter((i) => !stars[i].glint)
    .sort((a, b) => stars[b].tw * stars[b].alpha * vis[b] - stars[a].tw * stars[a].alpha * vis[a] || a - b);
  return [...glints, ...rest].slice(0, n);
}

/** For the first box, the indices of the other boxes it touches. */
export function touching(first, boxes) {
  const out = [];
  boxes.forEach((b, j) => { if (b.x0 < first.x1 && b.x1 > first.x0 && b.y0 < first.y1 && b.y1 > first.y0) out.push(j); });
  return out;
}

// ---- the moon ----

/** The moon the sky shows: always the same clear waxing crescent (about a sixth lit). */
export const CRESCENT_AGE = 0.14;

/** How the moon is lit at `age` (0 new, 0.5 full): light direction, lit fraction, earthshine. */
export function moonLight(age) {
  const a = ((age % 1) + 1) % 1;
  return {
    lx: Math.sin(TAU * a),
    lz: -Math.cos(TAU * a),
    lit: (1 - Math.cos(TAU * a)) / 2,
    earthshine: ((1 + Math.cos(TAU * a)) / 2) ** 1.5,
  };
}

/** Where the moon sits: near the top right of the page area (the rectangle beside the sidebar). */
export function moonPlace(page, w, h) {
  const pw = Math.max(1, page.right - page.left);
  const r = Math.min(180, Math.max(52, 0.075 * Math.min(pw, 1.5 * h)));
  const x = Math.min(w - r * 1.1, page.right - r - Math.max(0.035 * pw, r * 0.35));
  const y = page.top + r * 0.85 + 0.025 * h;
  return { x, y, r };
}

// ---- the aurora ----

/** The ribbons, in the aurora canvas's own units (0..1 across and down). */
export const RIBBONS = [
  { y: 0.46, tilt: -0.1, bow: 0.1, amp: [0.07, 0.03, 0.01], fq: [0.8, 2.1, 5.3], w: [1 / 97, -1 / 61, 1 / 43], ph: [0.3, 1.9, 4.2], h: 0.42, below: 0.08, alpha: 0.95, env: [0.62, 1 / 131, 0.7] },
  { y: 0.3, tilt: 0.07, bow: 0.06, amp: [0.05, 0.025, 0.009], fq: [1.1, 2.7, 6.1], w: [-1 / 113, 1 / 71, -1 / 53], ph: [2.2, 0.4, 3.3], h: 0.3, below: 0.06, alpha: 0.85, env: [0.9, -1 / 157, 2.4] },
  { y: 0.58, tilt: 0.05, bow: 0.05, amp: [0.04, 0.02, 0.008], fq: [0.6, 1.9, 4.7], w: [1 / 89, 1 / 67, -1 / 47], ph: [4.1, 2.8, 0.9], h: 0.34, below: 0.08, alpha: 0.5, env: [0.45, 1 / 173, 4.4] },
];

/** Ribbon `i` at `u` (0..1 across) and time `t` (seconds): lower edge `y`, brightness `a`, height `h`. */
export function auroraRibbon(i, u, t) {
  const R = RIBBONS[i];
  const c = u - 0.5;
  let y = R.y + R.tilt * c + R.bow * 4 * c * c;
  for (let k = 0; k < 3; k++) y += R.amp[k] * Math.sin(TAU * (R.fq[k] * u + R.w[k] * t) + R.ph[k]);
  const e = (0.5 + 0.5 * Math.sin(TAU * (R.env[0] * u + R.env[1] * t) + R.env[2])) ** 2.2;
  const rays = 0.84 + 0.16 * (0.55 * Math.sin(TAU * 11 * u + t * 0.13 + i)
    + 0.3 * Math.sin(TAU * 23 * u - t * 0.09 + 1 + i)
    + 0.15 * Math.sin(TAU * 37 * u + t * 0.05 + 2 * i));
  return { y, a: clamp01(R.alpha * (0.04 + 0.96 * e) * rays), h: R.h * (0.8 + 0.35 * e) };
}

// ---- the colours, and the time of day ----

/** `c` pushed away from its own grey by `k` (1 keeps it): a warm colour stays clean, never brown. */
export function saturate(c, k) {
  const g = (c[0] + c[1] + c[2]) / 3;
  return c.map((v) => Math.round(Math.min(255, Math.max(0, g + (v - g) * k))));
}

// Four tints blended by the local clock (no location: fixed times). Dawn 05:30–08:00, day to 17:00,
// dusk to 20:00, deep night after. Each change takes an hour, half an hour either side of its time.
const DAWN_AT = 330, DAY_AT = 480, DUSK_AT = 1020, NIGHT_AT = 1200, BLEND_MIN = 30;

/** Deep night: the tint that changes nothing. */
export const NIGHT = Object.freeze({ dawn: 0, day: 0, dusk: 0, night: 1 });

/** The weights (adding up to 1) of dawn, day, dusk and deep night at `minutes` past local midnight. */
export function dayTint(minutes) {
  const m = ((minutes % 1440) + 1440) % 1440;
  const up = (at) => smooth(at - BLEND_MIN, at + BLEND_MIN, m);
  const dawn = up(DAWN_AT) * (1 - up(DAY_AT));
  const day = up(DAY_AT) * (1 - up(DUSK_AT));
  const dusk = up(DUSK_AT) * (1 - up(NIGHT_AT));
  return { dawn, day, dusk, night: Math.max(0, 1 - dawn - day - dusk) };
}

export const localMinutes = (d) => d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
export const TINT_EVERY_MS = 600000;
export const sameTint = (a, b, eps = 0.01) => ['dawn', 'day', 'dusk', 'night'].every((k) => Math.abs(a[k] - b[k]) < eps);

/**
 * The sky's colours from the theme colours `col` (text, bg, glow, glow2, lavender, teal, mint,
 * blue, gold, rose), moved by the tint: three ribbons as [lower edge, top], the glow round the
 * moon, the horizon haze and the moon's halo. The window stays dark at every hour.
 */
export function skyPalette(col, tint = NIGHT) {
  const teal = mix(col.teal, col.mint, 0.15);
  const top = mix(col.lavender, col.blue, 0.15);
  const haze = mix(col.glow2, col.glow, 0.45);
  const base = {
    ribbons: [[teal, col.lavender], [col.lavender, top], [mix(teal, col.lavender, 0.25), col.lavender]],
    halo: mix(col.text, col.lavender, 0.55),
  };
  const t = {
    night: { bg: col.bg, glow: col.glow, haze, hazeGain: 1, hazeTop: 0.62, auroraGain: 1 },
    dawn: { bg: mix(col.bg, col.rose, 0.035), glow: mix(col.glow, col.rose, 0.2), haze: saturate(mix(col.rose, col.lavender, 0.2), 1.15), hazeGain: 1.35, hazeTop: 0.46, auroraGain: 0.8 },
    day: { bg: mix(col.bg, col.blue, 0.05), glow: mix(col.glow, col.blue, 0.25), haze: mix(haze, col.blue, 0.45), hazeGain: 1.2, hazeTop: 0.56, auroraGain: 0.7 },
    dusk: { bg: mix(col.bg, col.rose, 0.025), glow: mix(col.glow, col.rose, 0.18), haze: saturate(mix(col.gold, col.rose, 0.3), 1.35), hazeGain: 1.4, hazeTop: 0.44, auroraGain: 0.9 },
  };
  const names = ['dawn', 'day', 'dusk', 'night'];
  const colour = (key) => [0, 1, 2].map((i) => Math.round(clamp255(names.reduce((s, n) => s + (tint[n] ?? 0) * t[n][key][i], 0))));
  const number = (key) => names.reduce((s, n) => s + (tint[n] ?? 0) * t[n][key], 0);
  return { ...base, bg: colour('bg'), glow: colour('glow'), haze: colour('haze'), hazeGain: number('hazeGain'), hazeTop: number('hazeTop'), auroraGain: number('auroraGain') };
}
const clamp255 = (v) => Math.min(255, Math.max(0, v));

// ---- shooting stars ----

/** Milliseconds until the next shooting star: 40 to 90 seconds. */
export const nextShootIn = (rand) => 40000 + rand() * 50000;

/** Whether the segment (x0,y0)-(x1,y1) crosses or lies in the rectangle (Liang–Barsky). */
export function segmentHitsRect(x0, y0, x1, y1, r) {
  const dx = x1 - x0, dy = y1 - y0;
  let lo = 0, hi = 1;
  for (const [p, q] of [[-dx, x0 - r.left], [dx, r.right - x0], [-dy, y0 - r.top], [dy, r.bottom - y0]]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const t = q / p;
    if (p < 0) { if (t > hi) return false; if (t > lo) lo = t; } else { if (t < lo) return false; if (t < hi) hi = t; }
  }
  return lo <= hi;
}

function segDist(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0;
  const q = clamp01(((px - x0) * dx + (py - y0) * dy) / Math.max(1e-9, dx * dx + dy * dy));
  return Math.hypot(px - (x0 + dx * q), py - (y0 + dy * q));
}

/** A path for one shooting star: starts high, falls shallow, never crosses the page's middle or the moon. */
export function planShoot(rand, w, h, page, moon) {
  const pw = page.right - page.left, ph = page.bottom - page.top;
  const avoid = { left: page.left + 0.2 * pw, top: page.top + 0.2 * ph, right: page.right - 0.2 * pw, bottom: page.bottom };
  for (let i = 0; i < 12; i++) {
    const x0 = w * (0.04 + 0.92 * rand());
    const y0 = h * (0.02 + 0.14 * rand());
    const dir = rand() < 0.5 ? -1 : 1;
    const ang = (14 + 18 * rand()) * Math.PI / 180;
    const len = Math.min(440, w * (0.09 + 0.08 * rand()));
    const x1 = x0 + dir * Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
    const dur = 700 + 600 * rand();
    if (x1 < -40 || x1 > w + 40) continue;
    if (segmentHitsRect(x0, y0, x1, y1, avoid)) continue;
    if (moon && segDist(moon.x, moon.y, x0, y0, x1, y1) < moon.r * 1.4) continue;
    return { x0, y0, x1, y1, dur };
  }
  return null;
}

/** The shooting star `elapsed` ms into its path: head position, brightness, tail length; null outside it. */
export function shootAt(p, elapsed) {
  if (!(elapsed >= 0 && elapsed <= p.dur)) return null;
  const q = elapsed / p.dur;
  const len = Math.hypot(p.x1 - p.x0, p.y1 - p.y0);
  return {
    x: p.x0 + (p.x1 - p.x0) * q,
    y: p.y0 + (p.y1 - p.y0) * q,
    alpha: smooth(0, 0.12, q) * (1 - smooth(0.55, 1, q)),
    tail: len * 0.38 * Math.min(1, 0.15 + q / 0.35),
    angle: Math.atan2(p.y1 - p.y0, p.x1 - p.x0),
  };
}
