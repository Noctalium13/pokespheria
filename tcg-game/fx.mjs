// Boosters, scène d'ouverture, révélation et rangement animé des nouvelles cartes dans la collection.
// Visuels officiels des boosters : copie privée sur le serveur d'images de l'utilisateur (Tailscale), jamais dans le
// dépôt ni chargée depuis un site tiers. Sans ce serveur, le booster est reconstitué en CSS (film métallisé froissé,
// soudures crantées, illustration d'une carte de l'extension, logo de l'extension).
// Toutes les animations sont passables et respectent « Passer les animations » et prefers-reduced-motion.

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) if (kid !== null && kid !== undefined && kid !== false) el.append(kid.nodeType ? kid : String(kid));
  return el;
};
const wait = ms => new Promise(r => setTimeout(r, ms));
/** Attend que la page ait fini de défiler (défilement doux) : position inchangée pendant 4 images, 1,5 s au plus. */
const scrollSettled = () => new Promise(res => {
  let last = scrollY, still = 0; const end = performance.now() + 1500;
  const tick = () => { if (scrollY === last) still++; else { still = 0; last = scrollY; } if (still >= 4 || performance.now() > end) res(); else requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
});
const frame = () => new Promise(r => requestAnimationFrame(() => r()));
const markAdded = card => { if (card.classList.contains('added')) return; card.classList.add('added'); card.append(h('span', { class: 'added-tag' }, '✓ Ajoutée')); };
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Couleurs de film par ère (inspirées de l'époque) ; légère variation de teinte par extension.
const ERA = {
  wotc: ['#1f4fbf', '#f4c430', 'Wizards'], lc: ['#23307f', '#d9b44a', 'Legendary'], ecard: ['#0f6b5c', '#8fe3c4', 'e-Card'],
  ex: ['#8e1b2d', '#f5a524', 'EX'], dp: ['#262c6e', '#8fb4ff', 'Diamant & Perle'], bwxy: ['#1b2433', '#9fb6d8', 'Noir & Blanc · XY'],
  sm: ['#d4561a', '#ffd27a', 'Soleil & Lune'], swsh: ['#4d23ad', '#e23a8c', 'Épée & Bouclier'], sv: ['#5a1fae', '#f0592a', 'Écarlate & Violet'],
  // TCG Pocket : boosters numériques reconstitués, une teinte par série.
  'pocket-A': ['#1767c9', '#7fd6ff', 'Pocket A'], 'pocket-B': ['#b0124f', '#ff9cc6', 'Pocket B'], 'pocket-C': ['#0b7a6c', '#8ff0d8', 'Pocket C'], 'pocket-P': ['#7a4a12', '#ffd27a', 'Pocket promo'],
};
const hash = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
export const eraLabel = profile => ERA[profile]?.[2] || '';
const TIER_COLORS = { secret: ['#ffd75e', '#fff3c4', '#f5a524'], ultra: ['#ff5fa2', '#ffd1e6', '#b46bff'], holo: ['#8fd3ff', '#d9c2ff', '#ffffff'], '': ['#ffffff', '#cfe6ff', '#9fd0ff'] };

// --- Géométrie du booster : soudures crantées en haut et en bas, ligne de déchirure sous la soudure du haut ---
const TEAR_Y = 9.6;
function teeth(y, dir) { const pts = []; for (let x = 0; x <= 100; x += 2.5) pts.push([x, y + ((x / 2.5) % 2 ? dir * 1.1 : 0)]); return pts; }
function tearEdge(seed) {
  const pts = []; let r = hash(seed);
  for (let x = 0; x <= 100; x += 4) { r = (r * 1103515245 + 12345) >>> 0; pts.push([x, TEAR_Y + ((x / 4) % 2 ? .7 : -.5) + ((r % 100) / 100 - .5) * .9]); }
  return pts;
}
const poly = pts => `polygon(${pts.map(([x, y]) => `${x}% ${y.toFixed(2)}%`).join(',')})`;
const OUTLINE = poly([...teeth(0, 1), ...teeth(100, -1).reverse()]);

// Texture de film froissé, calculée une fois (canvas) : plis verticaux près des soudures, quelques plis obliques, grain.
let crinkleUrl = null;
function crinkle() {
  if (crinkleUrl !== null) return crinkleUrl;
  try {
    const W = 180, H = 320, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, W, H);
    let r = 12345; const rnd = () => ((r = (r * 1103515245 + 12345) >>> 0) % 10000) / 10000;
    const line = (x1, y1, x2, y2, light, a) => { g.strokeStyle = light ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    for (const [y0, y1] of [[H * .1, H * .2], [H * .82, H * .91]]) for (let i = 0; i < 34; i++) { const x = rnd() * W, len = (y1 - y0) * (.4 + rnd() * .6), y = y0 + rnd() * (y1 - y0 - len) , k = (rnd() - .5) * 6; line(x, y, x + k, y + len, true, .35); line(x + 1, y, x + k + 1, y + len, false, .3); }
    for (let i = 0; i < 7; i++) { const x = rnd() * W, y = H * (.25 + rnd() * .5), dx = (rnd() - .5) * W * .8, dy = (rnd() - .5) * H * .25; line(x, y, x + dx, y + dy, true, .18); line(x + 1, y + 1, x + dx + 1, y + dy + 1, false, .14); }
    const img = g.getImageData(0, 0, W, H); for (let i = 0; i < img.data.length; i += 4) { const n = (rnd() - .5) * 18; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; } g.putImageData(img, 0, 0);
    crinkleUrl = c.toDataURL('image/png');
  } catch { crinkleUrl = ''; }
  return crinkleUrl;
}

// Rang des raretés pour choisir les Pokémon mis en avant sur le booster ; les illustrations pleine carte d'abord.
const ART_RANK = [[/Special illustration/i, 9], [/^Illustration rare/i, 8], [/Hyper|Secret|Gold|Rainbow/i, 6], [/Ultra|VMAX|VSTAR|EX|GX|LV\.X|LEGEND|PRIME|Star|Holo Rare V|ex$/i, 5], [/Holo|Double/i, 4], [/Rare/i, 2]];
const artRank = r => (ART_RANK.find(([re]) => re.test(r || '')) || [null, 0])[1];
const FULL_ART = /Special illustration|Illustration rare|Ultra Rare|Hyper|Secret|Rainbow|Gold|Full/i;
export const isFullArt = rarity => FULL_ART.test(rarity || '');

/** Choisit jusqu'à `max` cartes Pokémon illustrées, les plus marquantes de l'extension, sans doublon de Pokémon. */
export function featuredCards(set, max = 3) {
  const cands = (set.cards || []).filter(c => c._img && c.category === 'Pokemon' && artRank(c.rarity) >= 2);
  cands.sort((a, b) => artRank(b.rarity) - artRank(a.rarity) || hash(set.id + a.id) - hash(set.id + b.id));
  const seen = new Set(); const out = [];
  for (const c of cands) { const k = (c.dexId || [])[0] ?? c.name?.en; if (seen.has(k)) continue; seen.add(k); out.push(c); if (out.length >= max) break; }
  return out;
}

// --- Visuels officiels sur le serveur d'images privé (même réglage que le module Cartes, jamais d'adresse publique) ---
const PRIVATE_KEY = 'pokespheria.regionalServer.v1';
/** Origine HTTPS Tailscale valide (même règle que le reste de PokéSpheria), ou chaîne vide. */
export function normalizePrivateServer(value) {
  try {
    const u = new URL(String(value || '').trim());
    return u.protocol === 'https:' && /^[a-z0-9-]+\.[a-z0-9-]+\.ts\.net$/.test(u.hostname) && !u.username && !u.password && !u.port && u.pathname === '/' && !u.search && !u.hash ? u.origin : '';
  } catch { return ''; }
}
export function privateServer() {
  try { return normalizePrivateServer(localStorage.getItem(PRIVATE_KEY) || ''); } catch { return ''; }
}
/** Enregistre l'adresse du serveur d'images sur cet appareil (vide : la retire). Renvoie l'origine retenue, ou null si invalide. */
export function setPrivateServer(value) {
  const base = normalizePrivateServer(value);
  if (String(value || '').trim() && !base) return null;
  if (base) localStorage.setItem(PRIVATE_KEY, base); else localStorage.removeItem(PRIVATE_KEY);
  officialCache.clear();
  pocketCheck = null; pocketOk = false; visualsCheck = null; visualsOk = false;
  return base;
}
/** Adresse d'une image copiée sur le serveur privé (chemin relatif à /images/tcg/, sans extension), ou null. */
export function privateImage(path, base = privateServer()) {
  if (!base || !/^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+){0,2}$/.test(path) || path.split('/').some(x => x === '..' || x === '.')) return null;
  return `${base}/images/tcg/${path.split('/').map(encodeURIComponent).join('/')}.webp`;
}
// Délai généreux : la première connexion Tailscale d'un téléphone qui sort de veille dépasse souvent 2,5 s.
// Le booster reconstitué reste affiché pendant ce temps, puis il est remplacé.
const PROBE_MS = 8000;
const probe = url => new Promise(res => { if (!url) return res(false); const i = new Image(); i.referrerPolicy = 'no-referrer'; const t = setTimeout(() => { i.src = ''; res(false); }, PROBE_MS); i.onload = () => { clearTimeout(t); res(i.naturalWidth > 0); }; i.onerror = () => { clearTimeout(t); res(false); }; i.src = url; });
const officialCache = new Map();
/**
 * Visuels officiels d'une extension copiés sur le serveur privé (liste `packs` du manifeste pokepedia-visuals.json).
 * Vide hors Tailscale ou si les fichiers n'y sont pas : le jeu ne charge jamais ces images depuis un site tiers.
 * @returns {Promise<{url:string,label:string}[]>}
 */
export function officialPackArts(setId, packs = []) {
  if (!packs.length || !privateServer()) return Promise.resolve([]);
  if (!officialCache.has(setId)) officialCache.set(setId, (async () => {
    const list = packs.map((p, i) => ({ url: privateImage(`boosters/${setId}/${i + 1}`), label: p.label || '' })).filter(x => x.url);
    const ok = list.length && await probe(list[0].url);
    if (!ok) setTimeout(() => officialCache.delete(setId), 30000); // un échec n'est pas retenu : nouvel essai à la visite suivante
    return ok ? list : [];
  })());
  return officialCache.get(setId);
}
/**
 * Copie privée d'une image de images.pokemontcg.io (PS-TCG-API-2027, déjà utilisée par le module Cartes) :
 * même chemin sous /images/tcg/pokemontcg-cdn/ du serveur d'images. Null pour toute autre adresse.
 */
const PTCG_PATH = /^\/[a-z0-9]+\/[A-Za-z0-9!_-]+\.png$/;
export function privateCdnCard(url, base = privateServer()) {
  if (!base || !url) return null;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && u.hostname === 'images.pokemontcg.io' && !u.search && !u.hash && PTCG_PATH.test(u.pathname)
      ? `${base}/images/tcg/pokemontcg-cdn${u.pathname}` : null;
  } catch { return null; }
}
/**
 * Copie privée d'une image de carte TCG Pocket publiée par TCGdex : même chemin que sur assets.tcgdex.net,
 * sous /images/tcg/tcgdex/ du serveur d'images, fichier high.webp (seule taille copiée). Null pour toute autre adresse.
 */
const TCGP_PATH = /^\/(fr|en)\/tcgp\/([A-Za-z0-9-]{1,8})\/([0-9]{1,4})\/?$/;
export function privatePocketCard(url, base = privateServer()) {
  if (!base || !url) return null;
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.hostname !== 'assets.tcgdex.net' || u.search || u.hash) return null;
    const m = TCGP_PATH.exec(u.pathname);
    return m ? `${base}/images/tcg/tcgdex/${m[1]}/tcgp/${m[2]}/${m[3]}/high.webp` : null;
  } catch { return null; }
}
/**
 * Copie privée du logo TCGdex d'une extension Pocket (`https://assets.tcgdex.net/<langue>/tcgp/<extension>/logo`) :
 * `/images/tcg/tcgdex/<langue>/tcgp/<extension>/logo.webp` sur le serveur d'images (logo.webp de TCGdex copié à l'identique).
 */
const TCGP_LOGO = /^\/(fr|en)\/tcgp\/([A-Za-z0-9-]{1,8})\/logo\/?$/;
export function privatePocketLogo(url, base = privateServer()) {
  if (!base || !url) return null;
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.hostname !== 'assets.tcgdex.net' || u.search || u.hash) return null;
    const m = TCGP_LOGO.exec(u.pathname);
    return m ? `${base}/images/tcg/tcgdex/${m[1]}/tcgp/${m[2]}/logo.webp` : null;
  } catch { return null; }
}
/**
 * Adresse publique du logo TCGdex d'une extension : la donnée (`https://assets.tcgdex.net/<langue>/<série>/<extension>/logo`)
 * n'a pas d'extension de fichier et TCGdex sert `…/logo.webp` (ou `…/logo.png`), pas `…/logo/low.webp` comme les cartes.
 */
const TCGDEX_LOGO = /^\/[a-z-]{2,5}\/[A-Za-z0-9._-]{1,16}\/[A-Za-z0-9._-]{1,16}\/logo\/?$/;
export function tcgdexLogo(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.hostname !== 'assets.tcgdex.net' || u.search || u.hash || !TCGDEX_LOGO.test(u.pathname)) return null;
    return `https://assets.tcgdex.net${u.pathname.replace(/\/$/, '')}.webp`;
  } catch { return null; }
}
/** Repli d'un logo TCGdex absent en WebP (deux extensions n'ont qu'un PNG) : même logo en PNG, une seule fois. */
const TCGDEX_LOGO_WEBP = /^https:\/\/assets\.tcgdex\.net\/.+\/logo\.webp$/;
let pocketCheck = null, pocketOk = false;
/** Vrai quand le dernier test a montré que le serveur privé sert les images Pocket (lecture immédiate, sans test). */
export const pocketImagesReady = () => pocketOk;
/**
 * Teste une fois que le serveur privé sert les images Pocket (A1 n° 001). Un échec n'est pas retenu :
 * nouvel essai 30 s plus tard. Sans serveur réglé : false, sans requête.
 */
export function checkPocketImages(base = privateServer(), { force = false } = {}) {
  if (force) pocketCheck = null;
  const url = privatePocketCard('https://assets.tcgdex.net/fr/tcgp/A1/001', base);
  if (!url) return Promise.resolve(false);
  if (!pocketCheck) {
    const run = pocketCheck = probe(url).then(ok => {
      if (pocketCheck === run) { pocketOk = ok; if (!ok) setTimeout(() => { if (pocketCheck === run) pocketCheck = null; }, 30000); }
      return ok;
    });
  }
  return pocketCheck;
}
let visualsCheck = null, visualsOk = false;
/** Vrai quand le serveur privé sert les visuels français de TCG Pocket (boosters, logos, dos ; lecture immédiate). */
export const pocketVisualsReady = () => visualsOk;
/**
 * Teste une fois que le serveur privé sert les visuels français de TCG Pocket (copie privée Poképédia : booster
 * Mewtwo de Puissance Génétique). Un échec n'est pas retenu : nouvel essai 30 s plus tard. Sans serveur : false.
 */
export function checkPocketVisuals(base = privateServer(), { force = false } = {}) {
  if (force) visualsCheck = null;
  const url = privateImage('pocket-boosters/A1/mewtwo', base);
  if (!url) return Promise.resolve(false);
  if (!visualsCheck) {
    const run = visualsCheck = probe(url).then(ok => {
      if (visualsCheck === run) { visualsOk = ok; if (!ok) setTimeout(() => { if (visualsCheck === run) visualsCheck = null; }, 30000); }
      return ok;
    });
  }
  return visualsCheck;
}
/**
 * Vrai dos des cartes (copie privée sur le serveur d'images : `backs/jcc` pour le JCC, `backs/pocket` pour TCG Pocket).
 * Sans serveur ou s'il ne répond pas, le dos reconstitué (CSS) reste affiché. Rappelé après un changement de serveur
 * et à chaque changement de jeu (le dernier appel l'emporte).
 */
let keptBack = null, backCall = 0;
export async function applyRealCardBack(base = privateServer(), kind = 'jcc') {
  const call = ++backCall;
  const root = document.documentElement, url = privateImage(`backs/${kind === 'pocket' ? 'pocket' : 'jcc'}`, base);
  const ok = !!url && await probe(url);
  if (call !== backCall) return ok; // un autre jeu a été ouvert entre-temps
  if (ok) {
    // Image décodée et gardée en mémoire : pas de dos vide le temps du décodage à la première révélation.
    keptBack = new Image(); keptBack.src = url; await keptBack.decode().catch(() => {});
    if (call !== backCall) return ok;
    root.style.setProperty('--cback-img', `url("${url}")`);
  } else root.style.removeProperty('--cback-img');
  root.classList.toggle('real-back', ok);
  return ok;
}
/**
 * État du serveur d'images pour les vrais boosters : 'none' (adresse non réglée sur cet appareil),
 * 'ok' (le booster de test s'affiche) ou 'unreachable' (Tailscale déconnecté, serveur arrêté, fichier absent).
 */
export async function privateServerStatus(base = privateServer()) {
  if (!base) return 'none';
  return await probe(privateImage('boosters/base1/1', base)) ? 'ok' : 'unreachable';
}

/** Inclinaison et reflet qui suivent le pointeur (souris ou doigt). */
export function attachTilt(pk) {
  const set = (x, y) => { pk.style.setProperty('--rx', `${((.5 - y) * 16).toFixed(2)}deg`); pk.style.setProperty('--ry', `${((x - .5) * 22).toFixed(2)}deg`); pk.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`); pk.style.setProperty('--my', `${(y * 100).toFixed(1)}%`); };
  pk.addEventListener('pointermove', e => { const r = pk.getBoundingClientRect(); if (!r.width) return; pk.classList.add('tilting'); set(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))); });
  pk.addEventListener('pointerleave', () => { pk.classList.remove('tilting'); for (const k of ['--rx', '--ry', '--mx', '--my']) pk.style.removeProperty(k); });
  return pk;
}

/**
 * Booster réaliste. `official` : visuel officiel privé (remplace la reconstitution) ; sinon illustration `art`
 * (`artFull` : illustration pleine carte, sinon cadrage sur la zone d'illustration) et logo de l'extension.
 * @param {{setId:string,title:string,logo?:string|null,art?:string|null,artFull?:boolean,official?:string|null,profile?:string,packSize?:number,size?:'lg'|'md'|'sm',tilt?:boolean}} o
 */
// cloneNode ne copie pas les gestionnaires d’erreur. Une pile doit conserver le
// même repli que le sachet choisi si le serveur privé se déconnecte.
export function clonePack(source) {
  const copy = source.cloneNode(true);
  for(const image of copy.querySelectorAll('.pk-official')){
    image.addEventListener('load',()=>{
      if(image.naturalWidth)copy.style.aspectRatio=image.naturalWidth+' / '+image.naturalHeight;
    });
    image.addEventListener('error',()=>{
      for(const face of copy.querySelectorAll('.pk-face.official')){
        face.classList.remove('official');
        face.querySelector('.pk-official')?.remove();
      }
      copy.style.removeProperty('aspect-ratio');
    });
  }
  return copy;
}

export function packEl(o) {
  const [a, b] = ERA[o.profile] || ['#1f4fbf', '#76cfff'];
  const shift = (hash(o.setId) % 40) - 20;
  const edge = tearEdge(o.setId);
  const tex = crinkle();
  let pk = null;
  // Vrai booster absent du serveur (fichier manquant) : le booster reconstitué, déjà présent sous l'image, reprend sa place.
  const logoImg = () => h('img', { class: 'pk-logo', src: o.logo, alt: '', draggable: 'false', onerror: e => { const i = e.target; if (TCGDEX_LOGO_WEBP.test(i.src)) { i.src = i.src.replace(/\.webp$/, '.png'); return; } i.replaceWith(h('b', { class: 'pk-name' }, o.title)); } });
  const officialFailed = () => {
    if (!pk) return;
    for (const f of pk.querySelectorAll('.pk-face.official')) { f.classList.remove('official'); f.querySelector('.pk-official')?.remove(); if (o.logo) f.querySelector('.pk-head .pk-name')?.replaceWith(logoImg()); }
    pk.style.removeProperty('aspect-ratio');
  };
  const face = () => h('div', { class: `pk-face${o.official ? ' official' : ''}` },
    h('div', { class: 'pk-film' }),
    // Le vrai booster garde ses proportions (sachet ou blister) : rien n'est rogné ni déformé.
    o.official ? h('img', { class: 'pk-official', referrerpolicy:'no-referrer', src: o.official, alt: '', draggable: 'false', onload: e => { const { naturalWidth: w, naturalHeight: ht } = e.target; if (w && ht && pk) pk.style.aspectRatio = `${w} / ${ht}`; }, onerror: () => officialFailed() }) : null,
    h('div', { class: 'pk-recon' },
      o.art && !o.artFull ? h('div', { class: 'pk-art-blur', style: `background-image:url("${encodeURI(o.art)}")` }) : null,
      o.art ? h('div', { class: `pk-art ${o.artFull ? 'full' : 'win'}`, style: `background-image:url("${encodeURI(o.art)}")` }) : h('div', { class: 'pk-emblem' }),
      h('div', { class: 'pk-vignette' }),
      // Sous un vrai booster, le logo n'est chargé que si ce booster vient à manquer.
      h('div', { class: 'pk-head' }, o.logo && !o.official ? logoImg() : h('b', { class: 'pk-name' }, o.title)),
      h('div', { class: 'pk-foot' }, h('span', {}, o.packSize ? `${o.packSize} ${o.packSize > 1 ? 'cartes' : 'carte'} de jeu` : 'Booster'), h('small', {}, eraLabel(o.profile) || 'JCC')),
      h('div', { class: 'pk-seal t' }), h('div', { class: 'pk-seal b' })),
    tex ? h('div', { class: 'pk-crinkle', style: `background-image:url(${tex})` }) : null,
    h('div', { class: 'pk-edge' }));
  const top = teeth(0, 1), bottom = teeth(100, -1);
  const strip = h('div', { class: 'pk-part pk-strip', style: `clip-path:${poly([...top, ...edge.slice().reverse()])}` }, face());
  const rest = h('div', { class: 'pk-part pk-rest', style: `clip-path:${poly([...edge, ...bottom.reverse()])}` }, face());
  pk = h('div', { class: `pk ${o.size || 'lg'}`, style: `--pa:${a};--pb:${b};--shift:${shift}deg`, 'data-set': o.setId },
    h('div', { class: 'pk-body' }, rest, strip, h('div', { class: 'pk-shine', style: `clip-path:${OUTLINE}` }), h('div', { class: 'pk-tearline', style: `top:${edge[0][1]}%` })));
  if (o.tilt) attachTilt(pk);
  return pk;
}

// --- Éclats (particules DOM animées) ---
export function burst(x, y, { count = 24, colors = TIER_COLORS[''], spread = 160, size = 8, duration = 900, shapes = ['dot', 'foil'] } = {}) {
  if (reducedMotion()) return;
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2, dist = spread * (.35 + Math.random() * .65), s = size * (.5 + Math.random());
    const p = h('i', { class: `spark ${shapes[i % shapes.length]}`, style: `left:${x}px;top:${y}px;width:${s}px;height:${s * (shapes[i % shapes.length] === 'foil' ? 1.8 : 1)}px;background:${colors[i % colors.length]}` });
    document.body.append(p);
    p.animate([
      { transform: 'translate(-50%,-50%) rotate(0) scale(1)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(ang) * dist}px),calc(-50% + ${Math.sin(ang) * dist + spread * .35}px)) rotate(${(Math.random() - .5) * 720}deg) scale(.4)`, opacity: 0 },
    ], { duration: duration * (.7 + Math.random() * .5), easing: 'cubic-bezier(.15,.7,.3,1)', fill: 'forwards' }).finished.then(() => p.remove(), () => p.remove());
  }
}

/**
 * Scène d'ouverture plein écran. Un clic (ou toucher) sur le booster le déchire ; glisser le long du haut aussi.
 * Les cartes sont tirées avant la scène ; `onTear` les enregistre au moment de la déchirure (ou tout de suite sans animation).
 * Avant la déchirure, « Retour » (ou Échap) referme la scène sans rien enregistrer ; après, Échap mène à la révélation.
 * `tier` (meilleure rareté obtenue) colore la lumière et fait vibrer le booster ouvert pour les cartes d'exception :
 * ces indices n'apparaissent qu'après la déchirure, jamais avant.
 * @returns {Promise<boolean>} true si le booster a été ouvert, false si la scène a été quittée par « Retour ».
 */
export function playOpening({ pack, count = 1, cardCount, skip = false, tier = '', onTear = () => {} }) {
  if (skip || reducedMotion()) { onTear(); return Promise.resolve(true); }
  return new Promise(resolve => {
    let done = false, torn = false;
    const fromRect = pack.getBoundingClientRect();
    const big = clonePack(pack);
    big.className = big.className.replace(/\b(sm|md|lg)\b/g, '').trim() + ' lg pk-live';
    big.style.viewTransitionName = 'none';
    big.tabIndex = 0; big.setAttribute('role', 'button'); big.setAttribute('aria-label', 'Déchirer le booster');
    attachTilt(big);
    const ghosts = Array.from({ length: Math.min(count, 6) - 1 }, (_, i) => { const g = clonePack(pack); g.className = 'pk lg pk-ghost'; g.style.viewTransitionName = 'none'; g.style.setProperty('--i', i + 1); return g; });
    // L'éventail va de -20° à +20° au maximum. Une carte seule reste verticale.
    const spacing = Math.min(10, 40 / Math.max(1, cardCount - 1));
    const cards = h('div', { class: 'op-cards', 'aria-hidden': 'true' }, Array.from({ length: cardCount }, (_, i) => {
      const angle = (i - (cardCount - 1) / 2) * spacing;
      return h('div', { class: 'cback', style: `--fan-angle:${angle}deg` });
    }));
    const glow = h('div', { class: 'op-glow' });
    const stage = h('div', { class: 'op-stage tier-base' }, h('div', { class: 'op-rays' }), ghosts.reverse(), h('div', { class: 'op-holder' }, cards, big, glow),
      count > 1 ? h('span', { class: 'op-count' }, `×${count}`) : null);
    const hint = h('p', { class: 'op-hint' }, count > 1 ? `Touchez le booster pour ouvrir les ${count} boosters` : 'Touchez le booster pour le déchirer, ou glissez le long du haut');
    // Pas de bouton « Passer » pendant l'animation d'ouverture : seul celui de la révélation reste. « Retour » ramène au choix
    // du booster et du nombre de boosters, sans rien ouvrir (demandes de l'utilisateur du 19/12/2026).
    const backBtn = h('button', { class: 'op-back', type: 'button', onclick: () => back() }, '← Retour');
    const ov = h('div', { class: 'op-ov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Ouverture du booster' }, backBtn, stage, hint);
    document.body.append(ov);
    pack.classList.add('pk-away');
    // Le booster quitte sa place et vient au centre de l'écran (transition FLIP).
    const to = big.getBoundingClientRect();
    if (fromRect.width && to.width) big.animate([{ transform: `translate(${fromRect.left - to.left + (fromRect.width - to.width) / 2}px,${fromRect.top - to.top + (fromRect.height - to.height) / 2}px) scale(${fromRect.width / to.width})` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
    requestAnimationFrame(() => ov.classList.add('in'));
    big.focus({ preventScroll: true });
    const finish = (opened = true) => { if (done) return; done = true; removeEventListener('keydown', onKey); ov.classList.add('out'); setTimeout(() => { ov.remove(); pack.classList.remove('pk-away'); resolve(opened); }, 240); };
    const back = () => { if (!torn) finish(false); };
    const onKey = e => { if (e.key === 'Escape') { if (torn) finish(); else back(); } else if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === big) { e.preventDefault(); tear(); } };
    addEventListener('keydown', onKey);
    // Geste : glisser horizontalement le long du haut ; la ligne de déchirure suit le doigt. Un simple toucher déchire aussi.
    let start = null;
    big.addEventListener('pointerdown', e => { if (torn) return; start = { x: e.clientX, y: e.clientY, w: big.getBoundingClientRect().width }; big.setPointerCapture?.(e.pointerId); });
    big.addEventListener('pointermove', e => { if (!start || torn) return; const p = Math.min(1, Math.abs(e.clientX - start.x) / start.w); big.style.setProperty('--tear', p.toFixed(3)); if (p > .55) tear(); });
    big.addEventListener('pointerup', e => { if (!start || torn) return; const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y); start = null; if (moved < 10) tear(); else big.style.setProperty('--tear', '0'); });
    big.addEventListener('pointercancel', () => { start = null; big.style.setProperty('--tear', '0'); });
    async function tear() {
      if (torn || done) return; torn = true;
      backBtn.remove();
      onTear(); // enregistrement du tirage
      // Indices de rareté, seulement maintenant : lumière colorée et vibration du booster ouvert.
      stage.classList.replace('tier-base', `tier-${tier || 'base'}`);
      if (tier === 'ultra' || tier === 'secret') stage.classList.add('charged');
      hint.textContent = count > 1 ? `Ouverture de ${count} boosters…` : 'Ouverture…';
      big.style.setProperty('--tear', '1');
      const r = big.getBoundingClientRect();
      stage.classList.add('torn');
      const colors = TIER_COLORS[tier] || TIER_COLORS[''];
      burst(r.left + r.width / 2, r.top + r.height * TEAR_Y / 100, { count: 28, colors: [getComputedStyle(big).getPropertyValue('--pa').trim() || '#fff', '#ffffff', '#c9d6e6', ...colors], spread: r.width * .9, size: 7 });
      await wait(290); if(done)return;
      stage.classList.add('glow'); await wait(300); if(done)return;
      stage.classList.add('rise');
      if (tier === 'ultra' || tier === 'secret') burst(r.left + r.width / 2, r.top + r.height * .25, { count: 40, colors, spread: r.width * 1.3, size: 9, duration: 1300 });
      await wait(count > 1 ? 1000 : 880);
      finish();
    }
  });
}

/**
 * Révélation carte par carte d'un booster : une pile face cachée ; un clic retourne la carte du dessus,
 * le suivant la range dans la rangée des cartes vues. Les cartes d'exception s'annoncent (lueur, tremblement, éclats).
 * @param {{cards:{el:()=>HTMLElement,tier:string,isNew:boolean}[], onDone:()=>void}} o
 */
export function revealStack({ cards, onDone }) {
  let i = 0, faceUp = false, busy = false;
  const top = h('div', { class: 'rv-top', role: 'button', tabindex: '0', 'aria-label': 'Retourner la carte' });
  const pile = h('div', { class: 'rv-pile' }, Array.from({ length: Math.min(4, cards.length - 1) }, (_, k) => h('div', { class: 'cback', style: `--i:${k}` })));
  const spread = h('div', { class: 'rv-spread', 'aria-label': 'Cartes révélées' });
  const counter = h('p', { class: 'note rv-count' });
  const meter = h('progress',{class:'rv-meter',max:cards.length,value:0,'aria-label':'Cartes révélées'});
  const stage = h('div', { class: 'stage rv' }, h('div', { class: 'rv-table' }, pile, top), counter, meter, spread);
  const showBack = () => {
    const c = cards[i];
    top.replaceChildren(h('div', { class: `cback rv-back ${c.tier ? `pre-${c.tier}` : ''}` }));
    top.setAttribute('aria-label', `Retourner la carte ${i + 1} sur ${cards.length}`);
    counter.textContent = `Carte ${i + 1} / ${cards.length} — touchez pour retourner`;
    const left = cards.length - i - 1; for (const [k, b] of [...pile.children].entries()) b.hidden = k >= left;
  };
  const flip = async () => {
    const c = cards[i];
    if (c.tier === 'ultra' || c.tier === 'secret') { top.firstChild?.classList.add('shake'); await wait(reducedMotion() ? 0 : 520); }
    const back = top.firstChild;
    if (back && !reducedMotion()) { back.classList.remove('shake'); back.classList.add('rv-out'); await new Promise(r => { back.addEventListener('animationend', r, { once: true }); setTimeout(r, 260); }); }
    const el = c.el(); el.classList.add('rv-face'); el.tabIndex = -1; el.draggable = false;
    top.replaceChildren(el);
    meter.value=i+1;
    top.setAttribute('aria-label','Ranger la carte '+(i+1)+' sur '+cards.length);
    if (!top.isConnected) return;
    if (c.tier) { const r = top.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, { count: c.tier === 'holo' ? 16 : 34, colors: TIER_COLORS[c.tier], spread: r.width * (c.tier === 'holo' ? .9 : 1.4), size: c.tier === 'holo' ? 6 : 9 }); }
    counter.textContent = `Carte ${i + 1} / ${cards.length} — touchez pour continuer`;
    faceUp = true;
  };
  const stash = async () => {
    const el = top.firstChild; const slot = h('div', { class: 'rv-mini' });
    spread.append(slot);
    if (!reducedMotion() && el) {
      const from = el.getBoundingClientRect(), to = slot.getBoundingClientRect();
      const ghost = el.cloneNode(true); ghost.classList.remove('reveal', 'rv-face'); Object.assign(ghost.style, { animation: 'none', position: 'fixed', left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px`, margin: 0, zIndex: 40, pointerEvents: 'none' });
      document.body.append(ghost); top.replaceChildren();
      const dx=to.left-from.left+(to.width-from.width)/2, dy=to.top-from.top+(to.height-from.height)/2;
      ghost.style.transformOrigin='center';
      await ghost.animate([{transform:'none'},
        {transform:`translate(${dx*.42}px,${dy*.30-16}px) rotate(${dx<0?-7:7}deg) scale(.8)`,offset:.4},
        {transform:`translate(${dx}px,${dy}px) scale(${to.width/from.width},${to.height/from.height})`}
      ],{duration:415,easing:'cubic-bezier(.35,.03,.24,1)',fill:'forwards'}).finished.catch(()=>{});
      ghost.remove();
    }
    if (el) { el.classList.remove('rv-face', 'reveal'); slot.append(el); }
    faceUp = false; i++;
    if (i >= cards.length) { onDone(); return; }
    showBack();
  };
  const step = async () => { if (busy) return; busy = true; try { if (faceUp) await stash(); else await flip(); } finally { busy = false; } };
  top.addEventListener('click', step);
  top.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); step(); } });
  showBack();
  queueMicrotask(() => top.focus({ preventScroll: true }));
  return stage;
}

/**
 * Animation de fin d'ouverture : chaque nouvelle carte visible s'envole vers le classeur, le compteur et la
 * progression de l'extension avancent. Les cartes hors écran sont comptées sans animation.
 * @param {{dock:HTMLElement, cards:HTMLElement[], before:number, after:number, total:number, skip?:boolean, steady?:boolean}} o
 */
export async function animateCollectionAdd({ dock, cards, before, after, total, skip = false, steady = false }) {
  const bar = dock.querySelector('.dock-bar i'), count = dock.querySelector('.dock-count'), plus = dock.querySelector('.dock-plus');
  const show = (owned, added) => {
    bar.style.width = `${(100 * owned / Math.max(1, total)).toFixed(1)}%`;
    count.textContent = `${owned} / ${total} cartes différentes`;
    plus.textContent = `+${added}`;
  };
  const finalize = () => { show(after, cards.length); for (const c of cards) markAdded(c); dock.classList.add('done'); };
  show(before, 0);
  if (skip || reducedMotion() || !cards.length) { finalize(); return false; }
  let stop = false;
  const skipBtn = dock.querySelector('.dock-skip');
  if (skipBtn) { skipBtn.hidden = false; skipBtn.onclick = () => { stop = true; }; }
  const vh = innerHeight;
  const visible = cards.filter(c => { const r = c.getBoundingClientRect(); return r.bottom > 0 && r.top < vh && r.width > 0; }).slice(0, 30);
  // `steady` (TCG Pocket) : même rythme quel que soit le nombre de boosters ouverts, celui d'un seul booster.
  const step = steady ? 200 : Math.max(70, Math.min(200, 2600 / Math.max(1, visible.length)));
  await wait(450);
  let added = 0;
  const flights = [];
  for (const card of visible) {
    if (stop) break;
    const from = card.getBoundingClientRect(), to = dock.querySelector('.dock-icon').getBoundingClientRect();
    const ghost = card.cloneNode(true);
    ghost.classList.add('fly'); ghost.removeAttribute('aria-label');
    Object.assign(ghost.style, { position: 'fixed', left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px`, margin: 0, zIndex: 60, pointerEvents: 'none', animation: 'none' });
    document.body.append(ghost);
    card.classList.add('lifting');
    const dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height / 2 - (from.top + from.height / 2);
    const anim = ghost.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: 'translate(0,-22px) scale(1.08) rotate(-3deg)', opacity: 1, offset: .25 },
      { transform: `translate(${dx}px,${dy}px) scale(${Math.max(.08, to.width / from.width * .9)}) rotate(-12deg)`, opacity: .35 },
    ], { duration: 720, easing: 'cubic-bezier(.55,.05,.65,.95)', fill: 'forwards' });
    flights.push(anim.finished.then(() => {
      ghost.remove(); card.classList.remove('lifting'); markAdded(card);
      added++;
      const owned = Math.round(before + (after - before) * added / Math.max(1, visible.length));
      show(Math.min(after, owned), added);
      dock.classList.remove('bump'); void dock.offsetWidth; dock.classList.add('bump');
    }).catch(() => ghost.remove()));
    await wait(step);
  }
  await Promise.all(flights);
  if (skipBtn) skipBtn.hidden = true;
  finalize();
  return !stop;
}

/** Bandeau « collection » de l'écran de fin, cible des cartes qui s'envolent. */
export function collectionDock({ title, href }) {
  return h('div', { class: 'dock', role: 'status', 'aria-live': 'polite' },
    h('a', { class: 'dock-icon', href, 'aria-label': `Ouvrir la collection ${title}` },
      h('span', { class: 'binder', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), h('span', { class: 'dock-plus' }, '+0')),
    h('div', { class: 'dock-info' }, h('strong', {}, `Collection · ${title}`), h('div', { class: 'progress dock-bar' }, h('i')), h('small', { class: 'dock-count' })),
    h('button', { class: 'icon-btn dock-skip', hidden: true }, 'Passer'));
}

/**
 * Rangement : chaque nouvelle carte part de la pile et se place à son emplacement (numéro) dans la grille de la
 * collection ; l'emplacement vide se remplit, s'illumine, et la progression avance.
 * @param {{slots:{el:HTMLElement,tier:string}[], pileCard:(i:number)=>HTMLElement, bar:HTMLElement, before:number, total:number, skip?:boolean, steady?:boolean}} o
 */
export async function placeInCollection({ slots, pileCard, bar, before, total, skip = false, steady = false }) {
  const prog = bar.querySelector('.progress i'), label = bar.querySelector('.place-count'), skipBtn = bar.querySelector('.place-skip');
  const pile = bar.querySelector('.place-pile');
  const show = n => { prog.style.width = `${(100 * (before + n) / Math.max(1, total)).toFixed(1)}%`; label.textContent = `${n} / ${slots.length} nouvelles cartes rangées · ${before + n} / ${total}`; };
  const land = s => { s.el.classList.remove('missing', 'pending'); s.el.classList.add('placed'); if (s.tier) s.el.classList.add(`glow-${s.tier}`); };
  const finalize = () => { for (const s of slots) land(s); show(slots.length); bar.classList.add('done'); if (skipBtn) skipBtn.hidden = true; pile.replaceChildren(); };
  show(0);
  if (skip || reducedMotion() || !slots.length) { finalize(); return; }
  let stop = false;
  if (skipBtn) skipBtn.onclick = () => { stop = true; };
  const n = slots.length;
  // `steady` (TCG Pocket) : chaque carte se range au rythme d'un seul booster, même après 10 ouvertures.
  const step = steady ? 420 : Math.max(110, Math.min(420, 4200 / n)), dur = steady || n <= 30 ? 680 : 520;
  const flights = [];
  await wait(350);
  for (let k = 0; k < n && !stop; k++) {
    const s = slots[k];
    const r0 = s.el.getBoundingClientRect();
    if (r0.top < 90 || r0.bottom > innerHeight - 150) {
      // Les cartes en vol sont placées dans la page (et non dans l'écran) : elles suivent ce défilement.
      // On repart une fois la page immobile, pour que la carte suivante parte vers un emplacement visible.
      s.el.scrollIntoView({ block: 'center', behavior: n > 30 && !steady ? 'auto' : 'smooth' });
      await scrollSettled();
    }
    pile.replaceChildren(pileCard(k + 1 < n ? k + 1 : k));
    pile.classList.remove('deal'); void pile.offsetWidth; pile.classList.add('deal');
    const from = pile.getBoundingClientRect(), to = s.el.getBoundingClientRect();
    const ghost = pileCard(k); ghost.classList.add('fly', 'placing-card');
    // Coordonnées de la page (et non de l'écran) : si la page défile pendant le vol (doigt, molette), la carte suit son emplacement.
    Object.assign(ghost.style, { position: 'absolute', left: `${from.left + scrollX}px`, top: `${from.top + scrollY}px`, width: `${from.width}px`, height: `${from.height}px`, margin: 0, zIndex: 60, pointerEvents: 'none' });
    document.body.append(ghost);
    s.el.classList.add('target');
    const sx = to.width / Math.max(1, from.width), dx = to.left - from.left, dy = to.top - from.top;
    const anim = ghost.animate([
      { transform: 'translate(0,0) rotate(0) scale(1)', transformOrigin: '0 0' },
      { transform: `translate(${dx * .5}px,${dy * .5 - 60}px) rotate(${k % 2 ? 8 : -8}deg) scale(${(1 + sx) / 2 * 1.15})`, transformOrigin: '0 0', offset: .55 },
      { transform: `translate(${dx}px,${dy}px) rotate(0) scale(${sx})`, transformOrigin: '0 0' },
    ], { duration: dur, easing: 'cubic-bezier(.5,.05,.3,1)', fill: 'forwards' });
    flights.push(anim.finished.then(() => {
      ghost.remove(); s.el.classList.remove('target'); land(s);
      const r = s.el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, { count: s.tier ? 18 : 8, colors: TIER_COLORS[s.tier] || TIER_COLORS[''], spread: r.width * .8, size: 6, duration: 700 });
      show(slots.filter(x => x.el.classList.contains('placed')).length);
    }).catch(() => ghost.remove()));
    await wait(step);
  }
  await Promise.all(flights);
  finalize();
}
