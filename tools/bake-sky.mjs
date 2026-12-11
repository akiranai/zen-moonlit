#!/usr/bin/env node
// Turns the Lunaris sky (tools/sky/) into
// pre-drawn layers a plain style sheet can move: aurora frames, the moon with its halo, star
// layers, and one whole still frame. Needs `chromium` (run headless, offline, no profile).
//   node tools/bake-sky.mjs <outdir> [stillWidth stillHeight]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.argv[2] ?? join(here, '..', 'out');
const W = Number(process.argv[3] ?? 2560), H = Number(process.argv[4] ?? 1440);
mkdirSync(out, { recursive: true });

const model = readFileSync(join(here, 'sky/sky-model.js'), 'utf8').replace(/^export /gm, '');
let sky = readFileSync(join(here, 'sky/sky.js'), 'utf8')
  .replace(/^import \{[\s\S]*?\} from '\.\/sky-model\.js';\n/m, '').replace(/^export /gm, '');
const hook = `window.__sky = { stars, starVis, get twinklers() { return twinklers; }, get col() { return col; }, get pal() { return pal; },
  get moonSprite() { return moonSprite; }, get moon() { return moon; }, get sprites() { return sprites; }, aurora, layerEls, canvas,
  drawAurora, driftRibbons, retint, MOON_ALPHA, MOON_TILT, MOON_R0, rgba };\n  return { get running()`;
if (!sky.includes('return { get running()')) throw new Error('sky.js changed: the hook point is gone');
sky = sky.replace('return { get running()', hook);

const tokens = `--bg:#0B0E20;--bg-glow:#8476E6;--bg-glow-2:#E59AAE;--text:#F1EADB;--accent:#E3B866;--c2:#A9A6FF;--c3:#6FD6B0;--c4:#E59AAE;--c5:#8fd0ff;--c6:#6abfbf;`;
const page = `<!doctype html><meta charset="utf-8"><style>:root{${tokens}}html,body{margin:0;background:#0B0E20}
canvas{position:fixed;inset:0;width:100%;height:100%}.sky-aurora{bottom:auto;height:52vh}</style>
<body><canvas id="c"></canvas><pre id="out"></pre><script>
${model}
${sky}
// Deep night always: the baked sky must not depend on the hour it was built.
history.replaceState(null, '', '?clock=23:00');
startSky(document.getElementById('c'), { area: null, reduced: () => true, onReduce() {} });
const S = window.__sky, r = S.rgba;
const res = { w: innerWidth, h: innerHeight };
// Aurora frames: four moments of the slow colour round (teal, mint, blue, lavender, rose).
res.aurora = [20, 95, 170, 245].map((t) => { S.driftRibbons(t); S.drawAurora(t); return S.aurora.toDataURL('image/webp', 0.9); });
S.retint(); S.drawAurora(42);
// The whole still frame (for apps that can only show a picture).
{ const c = document.createElement('canvas'); c.width = innerWidth; c.height = innerHeight; const x = c.getContext('2d');
  x.drawImage(S.canvas, 0, 0, c.width, c.height); x.drawImage(S.aurora, 0, 0, c.width, c.height * 0.52);
  for (const l of S.layerEls) x.drawImage(l, 0, 0, c.width, c.height);
  res.still = c.toDataURL('image/jpeg', 0.93); }
// The moon alone, with halo, on a clear tile 8 radii wide (centre = the moon's centre).
{ const R = 64, n = R * 8, m = n / 2, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d');
  const L = S.moonSprite.light, hb = 0.35 + 0.65 * Math.sqrt(L.lit);
  const hx = m + L.lx * Math.cos(S.MOON_TILT) * R * 0.55, hy = m + L.lx * Math.sin(S.MOON_TILT) * R * 0.55;
  let g = x.createRadialGradient(hx, hy, 0, hx, hy, R * 3.4);
  g.addColorStop(0, r(S.pal.halo, 0.17 * hb)); g.addColorStop(0.3, r(S.pal.halo, 0.075 * hb)); g.addColorStop(0.6, r(S.pal.halo, 0.022 * hb)); g.addColorStop(1, r(S.pal.halo, 0));
  x.fillStyle = g; x.fillRect(0, 0, n, n);
  g = x.createRadialGradient(m, m, 0, m, m, R);
  g.addColorStop(0, r(S.pal.bg, 0.55)); g.addColorStop(0.9, r(S.pal.bg, 0.5)); g.addColorStop(1, r(S.pal.bg, 0));
  x.fillStyle = g; x.fillRect(m - R, m - R, R * 2, R * 2);
  x.globalAlpha = S.MOON_ALPHA * (1 - 0.42 * L.lit); x.imageSmoothingQuality = 'high';
  const k = R / S.MOON_R0, half = S.moonSprite.width / 2;
  x.drawImage(S.moonSprite, m - half * k, m - half * k, half * 2 * k, half * 2 * k);
  res.moon = c.toDataURL('image/webp', 0.8); }
const tw = new Set(S.twinklers);
res.stars = S.stars.map((s, i) => ({ x: s.x, y: s.y, layer: s.layer, size: s.size, a: s.alpha * (1 - s.tw * 0.25) * S.starVis[i], tint: s.tint, glint: s.glint, tw: tw.has(i) ? s.tw : 0 })).filter((s) => s.a > 0.02);
const mixc = (a, b, f) => a.map((v, i) => Math.round(v + (b[i] - v) * f));
res.tints = [S.col.text, mixc(S.col.text, S.col.lavender, 0.6), mixc(S.col.text, S.col.blue, 0.55), mixc(S.col.text, S.col.gold, 0.6)];
document.getElementById('out').textContent = 'BAKE' + JSON.stringify(res) + 'ENDBAKE';
</script>`;
const tmp = join(tmpdir(), `moonlit-bake-${process.pid}.html`);
writeFileSync(tmp, page);
const dom = execFileSync('chromium', ['--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', `--window-size=${W},${H}`, '--virtual-time-budget=4000', '--dump-dom', `file://${tmp}`], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).toString();
const m = /BAKE(\{[\s\S]*\})ENDBAKE/.exec(dom);
if (!m) throw new Error('The bake page gave nothing back.');
const res = JSON.parse(m[1].replace(/&amp;/g, '&'));
const bin = (u) => Buffer.from(u.split(',')[1], 'base64');
res.aurora.forEach((u, i) => writeFileSync(join(out, `aurora-${i + 1}.webp`), bin(u)));
writeFileSync(join(out, 'moon.webp'), bin(res.moon));
writeFileSync(join(out, 'still.jpg'), bin(res.still));

// Stars as resolution-free pictures: places in percent, sizes in pixels, so they stay round in any window.
const rgb = (c) => `rgb(${c.join(',')})`;
const defs = res.tints.map((c, t) => `<radialGradient id="d${t}"><stop offset="0" stop-color="${rgb(c)}"/><stop offset=".16" stop-color="${rgb(c)}" stop-opacity=".92"/><stop offset=".32" stop-color="${rgb(c)}" stop-opacity=".28"/><stop offset=".6" stop-color="${rgb(c)}" stop-opacity=".06"/><stop offset="1" stop-color="${rgb(c)}" stop-opacity="0"/></radialGradient>`
  + `<linearGradient id="h${t}"><stop offset="0" stop-color="${rgb(c)}" stop-opacity="0"/><stop offset=".5" stop-color="${rgb(c)}" stop-opacity=".9"/><stop offset="1" stop-color="${rgb(c)}" stop-opacity="0"/></linearGradient>`
  + `<linearGradient id="v${t}" x2="0" y2="1"><stop offset="0" stop-color="${rgb(c)}" stop-opacity="0"/><stop offset=".5" stop-color="${rgb(c)}" stop-opacity=".9"/><stop offset="1" stop-color="${rgb(c)}" stop-opacity="0"/></linearGradient>`).join('');
const f = (v) => +v.toFixed(3);
const star = (s) => {
  const x = f(s.x * 100), y = f(s.y * 100), R = f(s.size * 1.7);
  let o = `<circle cx="${x}%" cy="${y}%" r="${R}" fill="url(#d${s.tint})" opacity="${f(s.a)}"/>`;
  if (s.glint) o += `<g opacity="${f(s.a * 0.42)}"><rect x="${x}%" y="${y}%" width="44" height="1" transform="translate(-22 -.5)" fill="url(#h${s.tint})"/><rect x="${x}%" y="${y}%" width="1" height="36" transform="translate(-.5 -18)" fill="url(#v${s.tint})"/></g>`;
  return o;
};
const svg = (list) => `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><defs>${defs}</defs>${list.map(star).join('')}</svg>`;
const still = res.stars.filter((s) => !s.tw), twk = res.stars.filter((s) => s.tw);
const files = { 'stars-far.svg': still.filter((s) => s.layer === 0), 'stars-mid.svg': still.filter((s) => s.layer === 1), 'stars-near.svg': still.filter((s) => s.layer === 2) };
const GROUPS = 4;
for (let g = 0; g < GROUPS; g++) files[`twinkle-${g + 1}.svg`] = twk.filter((s, i) => i % GROUPS === g);
for (const [name, list] of Object.entries(files)) writeFileSync(join(out, name), svg(list));
console.log(`baked into ${out}: ${res.stars.length} stars (${twk.length} twinkle), still ${W}x${H}`);
