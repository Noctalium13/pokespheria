import { mysteries, mission, mysteryPage, reward } from './mysteries.mjs';
// Interface du jeu de collection virtuelle. Module autonome : ne charge ni ne modifie les modules TCG existants.
// Les données (catalogue, définitions de boosters, images) sont chargées à la demande, jamais en bloc au démarrage.
import { albumIndex, albumRows } from './album.mjs';
import { openPack, createRng, expectedRates, packVariants, ENGINE_VERSION } from './engine/booster-engine.mjs';
import { emptySave, applyOpening, newOperationId, exportSave, importSave, verifyIntegrity, grantDailyPacks, saveGame, resetSave, reviveSave, syncSignature, adoptSynced, STORAGE_KEY, POCKET_STORAGE_KEY } from './engine/collection-store.mjs';
import { hasSession, currentUser, syncGame, accountImageServer, rememberImageServer } from './cloud.mjs';
import { wilson } from './engine/stats.mjs';
import { noteOpening } from './reveal-skip.mjs';
import { flagNew } from './new-flags.mjs';
import { packEl, clonePack, officialPackArts, privateImage, privatePocketCard, privateCdnCard, privatePocketLogo, tcgdexLogo, checkPocketImages, pocketImagesReady, checkPocketVisuals, pocketVisualsReady, privateServer, setPrivateServer, privateServerStatus, applyRealCardBack, playOpening, revealStack, animateCollectionAdd, collectionDock, placeInCollection, reducedMotion } from './fx.mjs';

const DATA = '../data';
const $ = (sel, root = document) => root.querySelector(sel);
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

// --- Données (cache mémoire, chargement à la demande) ---
const cache = new Map();
const getJson = path => {
  if (!cache.has(path)) cache.set(path, fetch(`${DATA}/${path}`).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status} ${path}`); return r.json(); }).catch(e => { cache.delete(path); throw e; }));
  return cache.get(path);
};
const hex = s => [...new TextEncoder().encode(s)].map(b => b.toString(16).padStart(2, '0')).join('');
// Deux jeux indépendants : le JCC physique (#/…) et TCG Pocket (#/pocket/…), chacun avec ses données et sa sauvegarde.
const GAMES = {
  jcc: { id: 'jcc', key: STORAGE_KEY, prefix: '', index: () => getJson('tcg-game/boosters/index.json'), profiles: () => getJson('tcg-game/boosters/era-profiles.json'), definition: id => getJson(`tcg-game/boosters/sets/${id}.json`), cards: id => jccCards(id) },
  pocket: { id: 'pocket', key: POCKET_STORAGE_KEY, prefix: '/pocket', index: () => getJson('tcg-game/pocket/index.json'), profiles: () => getJson('tcg-game/pocket/series.json'), definition: id => getJson(`tcg-game/pocket/sets/${id}.json`), cards: id => getJson(`tcg-game/pocket/catalog/${id}.json`) },
};
let G = GAMES.jcc;
const isPocket = () => G.id === 'pocket';
/** Adresse d'une page dans le jeu courant (#/eras → #/pocket/eras). */
const href = path => (G.prefix ? (path === '/' ? `#${G.prefix}` : `#${G.prefix}${path}`) : `#${path}`);
const boosterIndex = () => G.index();
const profiles = () => G.profiles();
const definition = id => G.definition(id);
const catalogSet = id => getJson(`tcg-game/catalog/sets/intl/${id}.json`);
const localizedSets = () => getJson('tcg-sets.json').catch(() => ({ sets: [] }));
const packArt = () => getJson('tcg-game/boosters/pack-art.json').catch(() => ({ sets: {} }));
// Métadonnées des visuels officiels (Poképédia) : les images elles-mêmes ne viennent que du serveur privé.
const officialVisuals = () => getJson('tcg-game/boosters/pokepedia-visuals.json').catch(() => ({ sets: {}, eras: {} }));
// TCG Pocket : visuels français (Poképédia, copie privée) des boosters, logos et dos des cartes, et noms français.
const pocketVisuals = () => (isPocket() ? getJson('tcg-game/pocket/pokepedia-visuals.json').catch(() => ({ sets: {} })) : Promise.resolve({ sets: {} }));
const setTitle = (id, l, obj, pv) => l?.fr?.name || (isPocket() && pv?.sets?.[id]?.name) || name(obj, id);
// Vrai booster Pocket (visuel français copié sur le serveur privé), ou null : le booster reconstitué reste affiché.
// La disponibilité du booster demandé ne dépend pas du délai de réponse du booster témoin.
const pocketOfficial = (pv, setId, packId) => (isPocket() && pv?.sets?.[setId]?.packs?.[packId] ? privateImage(`pocket-boosters/${setId}/${packId}`) : null);
// Logo d'une extension : TCGdex, ou la copie privée pour les extensions sans logo TCGdex utilisable.
// Pocket : copie privée du logo TCGdex quand le serveur d'images répond (11 extensions copiées), sinon le logo TCGdex ; sans logo, le nom de l'extension s'affiche.
// Pocket : logo français (copie privée Poképédia) en premier quand le serveur d'images le sert.
const jccCover = (vis,id) => !isPocket() && vis.sets[id]?.packs?.length ? privateImage(`boosters/${id}/1`) : null;
const setLogo = (id, l, vis, pv) => (vis.sets[id]?.logo && privateImage(`logos/${id}`)) || (isPocket() && pv?.sets?.[id]?.logo && privateImage(`pocket-logos/${id}`)) || (isPocket() && pocketImagesReady() && privatePocketLogo(l?.fr?.logo || l?.en?.logo)) || tcgdexLogo(l?.fr?.logo || l?.en?.logo);
async function imagesFor(setId) {
  const map = new Map();
  try {
    const d = await getJson(`tcg-cards/set-${hex(setId)}.json`);
    for (const lang of ['en', 'fr']) for (const c of d.languages?.[lang]?.cards || []) if (c.image) map.set(c.id, c.image); // fr prioritaire
  } catch {}
  // Cartes sans image TCGdex (18/12/2026) : l'image déjà affichée par le module Cartes (build-card-image-fallbacks.mjs).
  const extra = await getJson('tcg-game/boosters/card-image-fallbacks.json').catch(() => null);
  // Scans choisis à la main (19/12/2026, ex. Dedenne GX 195a français) : copie privée seulement (`priv`), jamais un site tiers.
  map.priv = new Map();
  for (const [id, e] of Object.entries(extra?.cards || {})) if (id.startsWith(setId + '-') && !map.has(id)) { if (e.priv) map.priv.set(id, e.priv); else map.set(id, e.img); }
  return map;
}
function asset(url, size = 'low') {
  if (!url) return null;
  try { const u = new URL(url); if (u.protocol !== 'https:') return null; if (u.hostname === 'assets.tcgdex.net' && !/\.(webp|png|jpe?g)$/i.test(u.pathname)) u.pathname = `${u.pathname.replace(/\/$/, '')}/${size}.webp`; return u.href; } catch { return null; }
}
// Image d'une carte. Pocket : copie privée du serveur d'images quand il sert les images Pocket (test au premier
// affichage, puis les images déjà affichées sont remplacées), sinon TCGdex ; en cas d'erreur, la source suivante, puis la fiche.
// Cartes sans image TCGdex (`_priv`, images flibustier) : uniquement depuis le serveur privé, jamais depuis un site tiers.
const privateCardUrl = obj => privatePocketCard(obj?._img ?? obj?.img) || privateCdnCard(obj?._img ?? obj?.img) || (obj?._priv ?? obj?.priv ? privateImage(obj._priv ?? obj.priv) : null);
function cardImage(card, size, attrs = {}, fallback = null) {
  const pub = asset(card._img, size), priv = privateCardUrl(card);
  if (!pub && !priv) return null;
  const now = priv && ((!pub && !isPocket()) || card._printing || pocketImagesReady() || privateCdnCard(card._img)) ? priv : pub;
  const element = h('img', { ...attrs, src: now, hidden: !now, 'data-priv': priv, alt: name(card.name), decoding: 'async', onerror: e => {
    const img = e.target; img.removeAttribute('data-priv');
    img.style.removeProperty('object-view-box'); img.style.removeProperty('aspect-ratio');
    if (pub && img.getAttribute('src') !== pub) img.src = pub; else if (fallback) img.replaceWith(fallback()); else img.remove();
  } });
  if (card._inset && now === priv) {
    const [top,right,bottom,left] = card._inset;
    element.style.setProperty('object-view-box', `inset(${top}% ${right}% ${bottom}% ${left}%)`);
    element.style.aspectRatio = '63 / 88';
  }
  return element;
}
function usePrivatePocketImages() {
  checkPocketImages().then(ok => { if (ok) for (const img of document.querySelectorAll('img[data-priv]')) if (img.getAttribute('src') !== img.dataset.priv) { img.src = img.dataset.priv; img.hidden = false; } });
}
const cardImageUrl = card => (((!card?._img && !isPocket()) || card?._printing || pocketImagesReady() || privateCdnCard(card?._img)) && privateCardUrl(card)) || asset(card?._img);
// Illustration d'un booster reconstitué Pocket : copie privée quand le serveur répond, sinon TCGdex (rien pour `priv` seul).
const packArtUrl = (a, size) => (pocketImagesReady() && privateCardUrl(a)) || asset(a?.img, size);
const name = (obj, fallback = '') => obj?.fr || obj?.en || Object.values(obj || {})[0] || fallback;

// --- Sauvegardes locales : une par jeu, chacune sous sa propre clé (jamais mélangées) ---
function loadSave(g) {
  try { const s = JSON.parse(localStorage.getItem(GAMES[g].key) || 'null'); if (s?.schema && saveGame(s) === g) return { ...emptySave(g), ...s, settings: { ...emptySave(g).settings, ...s.settings } }; } catch {}
  return emptySave(g);
}
const today = () => new Date().toISOString().slice(0, 10);
const saves = {};
function getSave(g) {
  if (!saves[g]) { saves[g] = loadSave(g); if (grantDailyPacks(saves[g], today())) persist(); }
  return saves[g];
}
function persist({ sync = true } = {}) {
  try { for (const [g, s] of Object.entries(saves)) localStorage.setItem(GAMES[g].key, JSON.stringify(s)); }
  catch (e) { toast('Sauvegarde locale impossible : exportez votre collection.'); console.error(e); }
  if (sync) scheduleSync();
}

// --- Sauvegarde en ligne (compte PokéSpheria, voir cloud.mjs) : au démarrage, après chaque changement, au retour sur
// l'onglet, à la reconnexion et chaque minute. Sans compte connecté, rien n'est chargé et le jeu reste local.
const cloud = { status: hasSession() ? 'waiting' : 'signed-out', email: '', at: null, message: '' };
let syncTimer = null, syncing = null, syncAgain = false;
function scheduleSync(delay = 3000) {
  clearTimeout(syncTimer);
  if (hasSession()) syncTimer = setTimeout(() => syncNow(), delay);
}
async function syncNow() {
  if (syncing) { syncAgain = true; return syncing; }
  clearTimeout(syncTimer);
  syncing = (async () => {
    let changed = false;
    try {
      for (const g of Object.keys(GAMES)) {
        getSave(g);
        const res = await syncGame(g, () => saves[g]);
        cloud.status = res.status; cloud.email = res.email || '';
        if (res.status !== 'ok') break;
        // Une ouverture (ou un autre changement) faite pendant l'échange avec le serveur est gardée, puis envoyée ensuite.
        const kept = adoptSynced(saves[g], res.save);
        if (syncSignature(kept.save) !== syncSignature(saves[g])) changed = true;
        if (kept.again) syncAgain = true;
        saves[g] = kept.save; if (G.id === g) save = kept.save;
      }
      if (cloud.status === 'ok') { cloud.at = new Date(); cloud.message = ''; persist({ sync: false }); }
    } catch (e) { cloud.status = 'error'; cloud.message = e.message || String(e); console.error(e); }
    showCloud();
    // Nouvelles cartes venues d'un autre appareil : la page est redessinée, sauf pendant une ouverture.
    if (changed && !/\/(reveal|summary)$/.test(location.hash) && !document.querySelector('.op-ov')) render();
  })().finally(() => { syncing = null; if (syncAgain) { syncAgain = false; scheduleSync(500); } });
  return syncing;
}
const CLOUD_TEXT = {
  'signed-out': 'Non connecté : la collection est gardée sur cet appareil. Connectez-vous à votre compte dans PokéSpheria (Paramètres › Sauvegarde en ligne) pour la retrouver sur tous vos appareils.',
  waiting: 'Connexion au compte…',
  'not-ready': 'Compte connecté, mais la sauvegarde en ligne du jeu n’est pas encore activée sur le serveur.',
  'other-account': 'Cette collection a été synchronisée avec un autre compte : elle n’est pas envoyée sur celui-ci.',
  error: 'Synchronisation impossible pour le moment (réseau ?) : nouvel essai automatique.'
};
function cloudLine() {
  if (cloud.status === 'ok') return `Sauvegardée en ligne sur le compte ${cloud.email}${cloud.at ? ` · ${cloud.at.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : ''}.`;
  return CLOUD_TEXT[cloud.status] || '';
}
function showCloud() { for (const el of document.querySelectorAll('.cloud-status')) { el.textContent = cloudLine(); el.dataset.state = cloud.status; } }
// Serveur d'images : gardé dans le compte. Un appareil sans adresse prend celle du compte ; un appareil qui en a une
// la donne au compte s'il n'en a pas. L'adresse n'est jamais écrite dans le dépôt.
async function adoptAccountImageServer() {
  try {
    const user = await currentUser();
    if (!user) return;
    const mine = privateServer(), theirs = accountImageServer(user);
    if (!mine && theirs && setPrivateServer(theirs)) {
      applyRealCardBack(undefined, G.id);
      if (isPocket()) { usePrivatePocketImages(); checkPocketVisuals(undefined, { force: true }); }
      render();
    } else if (mine && !theirs) await rememberImageServer(mine);
  } catch (e) { console.error(e); }
}
if (hasSession()) { adoptAccountImageServer(); setTimeout(() => syncNow(), 800); }
addEventListener('online', () => scheduleSync(500));
document.addEventListener('visibilitychange', () => { if (!document.hidden) scheduleSync(500); });
// Une carte ou un booster ne se « glisse » pas comme une image (Firefox ignore -webkit-user-drag).
document.addEventListener('dragstart', e => { if (e.target instanceof Element && e.target.closest('.card, .cback, .pk, .op-ov, .rv, .shelf, .card-zoom, .zoom-btn')) e.preventDefault(); });
setInterval(() => { if (!document.hidden && navigator.onLine) scheduleSync(0); }, 60000);
let save = getSave('jcc');
// Préférences communes aux deux jeux (thème, animations) : gardées dans la sauvegarde du JCC, lue aussi par index.html.
const prefs = () => getSave('jcc').settings;

// Reprise d'une ouverture interrompue : même graine → mêmes cartes, appliquées une seule fois.
async function resumeInterrupted() {
  const p = save.inProgress;
  if (!p || save.appliedOps[p.opId]) { delete save.inProgress; return; }
  const def = await definition(p.setId);
  const pack = openPack(def, { edition: p.edition, rng: createRng(p.seed), custom: p.custom });
  applyOpening(save, { ...pack, opId: p.opId, mode: p.mode, dataVersion: def.profile, openedAt: p.startedAt });
  delete save.inProgress; persist();
  toast('Une ouverture interrompue a été restaurée.');
}

// --- Rendu des cartes ---
const RARITY_CLASS = r => /Secret|Hyper|Gold|Mega Hyper|Shiny Ultra/i.test(r) ? 'secret' : /Ultra|Special illustration|Illustration|Double|V$|VMAX|VSTAR|LV\.X|LEGEND|PRIME|Radiant|Amazing|ACE/i.test(r) ? 'ultra' : /Holo|Rare/i.test(r) ? 'holo' : '';
// Raretés TCG Pocket (codes de ptcgp-data) : niveau d'effet à la révélation et ordre de tri.
const POCKET_TIER = { C: '', U: '', R: 'holo', RR: 'holo', AR: 'ultra', SR: 'ultra', SAR: 'ultra', S: 'ultra', SSR: 'ultra', IM: 'secret', UR: 'secret' };
const POCKET_RANK = Object.fromEntries(Object.keys(POCKET_TIER).map((r, i) => [r, i]));
const POCKET_STAR = new Set(['AR', 'SR', 'SAR', 'IM', 'S', 'SSR', 'UR']);
const tierOf = card => POCKET_TIER[card?.rarity] ?? RARITY_CLASS(card?.rarity || '');
const TIER_RANK = { '': 0, holo: 1, ultra: 2, secret: 3 };
function cardEl(card, variant, { qty, isNew, missing, onclick, reveal } = {}) {
  if (!isPocket() && variant && !card._printing) card = printingCard(card, card.id+'|'+variant);
  const img = cardImage(card, 'low', { loading: reveal ? 'eager' : 'lazy' });
  const finish = (variant || '').split(/[~+@#]/)[0];
  const glow = tierOf(card);
  const el = h('button', { class: `card ${finish === 'holo' || finish === 'foil' ? 'holo' : ''} ${finish === 'reverse' ? 'reverse' : ''} ${missing ? 'missing' : ''} ${reveal ? 'reveal' : ''} ${reveal && glow ? `glow-${glow}` : ''}`, 'aria-label': `${name(card.name)} — ${rarityLabel(card.rarity)} — ${variantLabel(variant)}`, onclick },
    h('div', { class: 'ph' }, h('b', {}, name(card.name)), h('small', {}, `${card.localId} · ${rarityLabel(card.rarity)}`), h('small', {}, variantLabel(variant))),
    img, qty ? h('span', { class: 'qty' }, `×${qty}`) : null, isNew ? h('span', { class: 'new' }, 'NOUVEAU') : null);
  el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.setProperty('--hx', `${((e.clientX - r.left) / r.width) * 100}%`); el.style.setProperty('--hy', `${((e.clientY - r.top) / r.height) * 100}%`); el.style.setProperty('--tilt', `${((e.clientX - r.left) / r.width - .5) * 40}deg`); });
  return el;
}
const RARITY_FR = { Common: 'Commune', Uncommon: 'Peu commune', Rare: 'Rare', 'Rare Holo': 'Rare holo', 'Holo Rare': 'Rare holo', 'Double rare': 'Double rare', 'Ultra Rare': 'Ultra rare', 'Illustration rare': 'Illustration rare', 'Special illustration rare': 'Illustration spéciale rare', 'Hyper rare': 'Hyper rare', 'Secret Rare': 'Rare secrète', 'ACE SPEC Rare': 'ACE SPEC', 'Shiny rare': 'Chromatique rare', 'Shiny Ultra Rare': 'Chromatique ultra rare', 'Mega Hyper Rare': 'Méga hyper rare', 'Radiant Rare': 'Radieuse', 'Amazing Rare': 'Magnifique', 'Rare PRIME': 'Prime', 'LEGEND': 'LÉGENDE', 'Rare Holo LV.X': 'Niv.X', 'Holo Rare V': 'V', 'Holo Rare VMAX': 'VMAX', 'Holo Rare VSTAR': 'VSTAR',
  // TCG Pocket (symboles du jeu : losanges, étoiles, chromatiques, couronne)
  C: '◆ Commune', U: '◆◆ Peu commune', R: '◆◆◆ Rare', RR: '◆◆◆◆ Double rare', AR: '★ Art rare', SR: '★★ Super rare', SAR: '★★ Art spécial rare', IM: '★★★ Immersive', S: '✦ Chromatique', SSR: '✦✦ Chromatique super rare', UR: '♛ Couronne' };
const rarityLabel = r => RARITY_FR[r] || r || 'rareté inconnue';
function variantLabel(v = '') {
  const [base] = v.split(/[~+@#]/);
  const lbl = { normal: 'Normale', holo: 'Holo', reverse: 'Reverse', metal: 'Métal', lenticular: 'Lenticulaire', foil: 'Brillante' }[base] || base;
  return lbl + (v.includes('~unlimited') ? ' · Illimitée' : '') + (v.includes('red-cheek') ? ' · joues rouges' : '') + (v.includes('1st-edition') ? ' · 1re édition' : '') + (v.includes('~shadowless') && !v.includes('1st-edition') ? ' · sans ombre' : '');
}
const RELIABILITY_LABEL = { official: 'Officiel', reconstructed: 'Reconstitué', community: 'Taux communautaires', observed: 'Observé', statistical: 'Estimé statistiquement', market: 'Estimé par le marché', hypothesis: 'Hypothèse de simulation', unknown: 'Inconnu', custom: 'Personnalisé' };
const RELIABILITY_TITLE = { community: 'Taux affichés dans le jeu, retranscrits par la communauté : ce ne sont pas des taux officiels.' };
const badge = rel => h('span', { class: `badge ${rel}`, title: RELIABILITY_TITLE[rel] }, RELIABILITY_LABEL[rel] || rel);
const pct = (x, d = 2) => `${(x * 100).toFixed(d).replace('.', ',')} %`;

async function jccCards(setId) {
  const vintage = /^(base[1235]|gym[12]|neo[1234])$/.test(setId);
  const [set, imgs, scans] = await Promise.all([catalogSet(setId), imagesFor(setId),
    vintage ? getJson('tcg-game/boosters/edition-scans.json').catch(() => null) : null]);
  for (const c of set.cards) {
    c._img ??= imgs.get(c.id) || null;
    if (!c._img && imgs.priv?.has(c.id)) c._priv ??= imgs.priv.get(c.id);
    if (vintage) c._editionScans = scans?.images || {};
  }
  return set;
}
const cardsWithImages = setId => G.cards(setId);
// Libellé d'une édition (JCC) ou d'un booster (Pocket : Dracaufeu, Mewtwo, Vol. 1…).
const edLabel = (def, ed) => (def.editions[ed]?.label ? name(def.editions[ed].label, ed) : ed === 'unlimited' ? 'Illimitée' : '1re édition');
const VARIANT_FR = { normal: 'Booster normal', plus1: 'Booster +1', rare: 'Booster rare', themed: 'Booster rare à thème' };

// Carte agrandie par-dessus la fiche (demande de l'utilisateur du 17/12/2026) : toucher, clic ou Échap pour revenir à la fiche.
function zoomCard(dlg, card, variant) {
  const big = cardImage(card, 'high', { class: 'zoom-img' }, () => cardEl(card, variant)) || cardEl(card, variant);
  const ov = h('div', { class: 'card-zoom', role: 'button', tabindex: '0', 'aria-label': 'Réduire la carte' }, big, h('span', { class: 'zoom-hint' }, 'Toucher pour revenir à la fiche'));
  const esc = e => { e.preventDefault(); close(); };
  const close = () => { ov.remove(); dlg.removeEventListener('cancel', esc); dlg.querySelector('.zoom-btn')?.focus(); };
  ov.addEventListener('click', e => { e.stopPropagation(); close(); });
  ov.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); close(); } });
  dlg.addEventListener('cancel', esc);
  dlg.append(ov); ov.focus();
}
function printingName(key, index, def) {
  const label = variantLabel(key.split('|')[1]);
  if (index.editions.size < 2) return label;
  const ed = [...(index.owners.get(key) || [])].map(e=>edLabel(def,e)).join(' / ');
  return ed && !label.includes(ed) ? ed+' · '+label : label;
}
// Only use an edition-specific scan if the catalogue links it to this exact printing.
function printingCard(card, key) {
  const scan = card._editionScans?.[key];
  const image = card.variantImages?.[key.split('|')[1]] ??
    (scan?.inset && !CSS.supports('object-view-box', 'inset(5%)') ? scan.legacy : scan);
  if (image?.priv && privateImage(image.priv)) return {...card,_priv:image.priv,_printing:true,_inset:image.inset,_reconst:!!scan?.reconstitution};
  return image?.img ? {...card,_img:image.img} : card;
}
async function showCard(setId, key) {
  const [cardId, variant] = key.split('|');
  const set = await cardsWithImages(setId);
  const baseCard = set.cards.find(c => c.id === cardId);
  const card = isPocket() ? baseCard : printingCard(baseCard,key);
  const mystery=mission(G.id,cardId);
  const def = mystery && !isPocket() ? null : await definition(setId).catch(() => null);
  const dlg = $('#cardDialog');
  dlg.replaceChildren();
  const rows = [];
  if (def) for (const ed of Object.keys(def.editions)) {
    const e = expectedRates(def, { edition: ed }).get(key);
    if (e) rows.push(h('tr', {}, h('td', {}, edLabel(def, ed)), h('td', { class: 'num' }, pct(e.pAtLeastOne, 3)), h('td', { class: 'num' }, e.packsForOne ? Math.round(e.packsForOne).toLocaleString('fr-FR') : '—'), h('td', {}, badge(e.category))));
  }
  const owned = save.collection[key]?.qty || 0;
  const fav = !!save.favorites[key];
  const album = !isPocket() && def ? albumIndex(def) : null;
  const printings = [...(album?.all.get(cardId) || [])];
  const generic = 'Visuel générique · Le tampon peut différer de l’édition sélectionnée.';
  const scanNote = h('small', {}, generic);
  const picker = printings.length > 1 ? h('div',{class:'print-picker',role:'group','aria-label':'Versions de la carte'},
    printings.map(k=>{
      const qty=save.collection[k]?.qty || 0;
      return h('button',{class:qty?'':'not-owned','aria-pressed':String(k===key),onclick:()=>showCard(setId,k)},
        h('span',{},printingName(k,album,def)),h('b',{},qty?'×'+qty:'Manquante'));
    }),
    baseCard._editionScans ? scanNote : card===baseCard || card._printing ? h('small',{},'L’image peut être commune aux versions. Vérifie l’édition sélectionnée.') : null) : null;
  dlg.append(h('div', { class: 'sheet-card' },
    h('div', {}, (() => { const img = cardImage(card, 'high', { style: 'width:100%;border-radius:10px',
        onload: e => {
          // Carte reconstituée en français (jamais sortie en France) : pas de mention « Scan vérifié ».
          scanNote.textContent = card._printing && e.target.getAttribute('src') === e.target.dataset.priv
            ? (card._reconst ? '' : 'Scan vérifié · ') + (variant.includes('1st-edition') ? 'Tampon Édition 1' : 'Édition illimitée') : generic;
        } }, () => cardEl(card, variant));
      return img ? h('button', { class: 'zoom-btn', type: 'button', 'aria-label': 'Agrandir la carte', title: 'Agrandir la carte', onclick: () => zoomCard(dlg, card, variant) }, img, h('span', { class: 'zoom-ico', 'aria-hidden': 'true' }, '⤢')) : cardEl(card, variant); })()),
    h('div', {}, h('h2', { style: 'margin-top:0' }, name(card.name)),
      h('p', { class: 'note' }, `${name(set.name)} · n° ${card.localId} · ${rarityLabel(card.rarity)} · ${variantLabel(variant)}`),
      picker,
      card.illustrator ? h('p', { class: 'note' }, `Illustration : ${card.illustrator}`) : null,
      h('p', {}, owned ? `Possédée en ${owned} ${plural(owned, 'exemplaire', 'exemplaires')} dans la collection virtuelle.` : 'Pas encore obtenue.'),
      mystery ? h('a',{href:href('/mysteries/'+cardId),onclick:()=>dlg.close()},'Mystère · '+mystery.title) : rows.length ? h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, isPocket() ? 'Booster' : 'Édition'), h('th', { class: 'num' }, '≥ 1 par booster'), h('th', { class: 'num' }, 'Boosters en moyenne'), h('th', {}, 'Fiabilité'))), h('tbody', {}, rows)) : h('p', { class: 'note' }, 'Taux inconnu : carte hors des emplacements documentés de ce booster.'),
      !mystery && h('p', { class: 'note' }, isPocket() ? 'Probabilités par booster, toutes variantes comprises (normal, +1, rare). Taux affichés dans le jeu, retranscrits par la communauté : ce ne sont pas des taux officiels.' : 'Probabilités par booster standard. Une estimation n’est jamais un taux officiel.'),
      h('div', { class: 'row' }, h('button', { class: 'cta alt', onclick: () => { if (fav) delete save.favorites[key]; else save.favorites[key] = true; persist(); dlg.close(); } }, fav ? '★ Retirer des favoris' : '☆ Favori'), h('button', { class: 'icon-btn', onclick: () => dlg.close() }, 'Fermer')))));
  if (!dlg.open) dlg.showModal();
  else dlg.querySelector('.print-picker [aria-pressed=true]')?.focus({preventScroll:true});
}
$('#cardDialog').addEventListener('click', e => { if (e.target.id === 'cardDialog') e.target.close(); });

// --- Vues ---
const view = $('#view');
const routes = [];
const route = (re, fn) => routes.push([re, fn]);
let toastTimer;
function toast(msg) { let t = $('#toast'); if (!t) { t = h('div', { id: 'toast', class: 'foot', role: 'status' }); document.body.append(t); } t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 3500); }

route(/^#?\/?$/, async () => {
  const idx = await boosterIndex();
  const owned = Object.values(save.collection).filter(e => e.qty > 0).length;
  const dupes = Object.values(save.collection).reduce((a, e) => a + Math.max(0, e.qty - 1), 0);
  const last = save.openings.findLast(o=>o.mode!=='mystery');
  const pocket = isPocket();
  const [loc, arts, vis, pv] = await Promise.all([localizedSets(),packArt(),officialVisuals(),pocketVisuals()]);
  const picks = idx.sets.filter(s => !s.promo && s.playable !== false && s.releaseDate)
    .sort((a,b) => b.releaseDate.localeCompare(a.releaseDate)).slice(0,4);
  const local = new Map(loc.sets.map(s => [s.id,s.localized]));
  const titleOf = s => setTitle(s.id, local.get(s.id), s.name, pv);
  const displayPack = s => {
    const art = pocket ? s.packs?.[0]?.art : arts.sets[s.id]?.[0];
    const options = {setId:s.id, title:titleOf(s), logo:setLogo(s.id,local.get(s.id),vis,pv),
      profile:s.profile, packSize:s.packSize, size:'md', art:pocket ? packArtUrl(art) : asset(art?.img),
      artFull:art?.full, official:jccCover(vis,s.id)||pocketOfficial(pv,s.id,s.packs?.[0]?.id)};
    const wrap = h('span',{class:'club-pack','aria-hidden':'true'},packEl(options));
    return wrap;
  };
  const setLink = s => href('/set/'+encodeURIComponent(s.id));
  const recent = last && idx.sets.find(s=>s.id===last.setId);
  const spotlight = recent || (pocket && idx.sets.find(s=>!s.promo && s.packs?.length>=3 && s.packs.every(p=>p.art?.img))) || picks[0];
  const fan = pocket && spotlight?.packs?.length>=3 ? spotlight.packs.slice(0,3).map(pack=>({...spotlight,packs:[pack]})) : spotlight ? [picks.find(s=>s.id!==spotlight.id),spotlight,picks.filter(s=>s.id!==spotlight.id)[1]].filter(Boolean) : [];
  return [
    h('section',{class:'club-banner'},
      h('div',{class:'club-copy'},
        h('span',{class:'club-kicker'},pocket?'TCG Pocket':'JCC Pokémon','  ·  ',idx.sets.length,' extensions'),
        h('h2',{},recent?'Reprendre ma collection':save.stats.packs?'Mon prochain booster':'Mon premier booster'),
        h('p',{},spotlight ? titleOf(spotlight) : 'Choisis une extension pour commencer.'),
        h('div',{class:'club-actions'},
          h('a',{class:'cta',href:spotlight?setLink(spotlight):href('/eras')},recent?'Continuer →':'Choisir mon booster →'),
          h('a',{href:href('/eras')},pocket?'Toutes les séries':'Toutes les ères'))),
      h('div',{class:'club-fan','aria-hidden':'true'},fan.map(displayPack))),
    h('div',{class:'club-heading'},h('h2',{},'Ma collection'),h('a',{href:href('/collection')},'Mes cartes →')),
    h('div', { class: 'stats' },
      stat(save.stats.packs, ['booster ouvert', 'boosters ouverts']), stat(save.stats.cards, ['carte obtenue', 'cartes obtenues']), stat(owned, ['carte différente', 'cartes différentes']), stat(dupes, ['doublon', 'doublons']),
      save.settings.mode === 'progression' ? stat(save.progression.tokens, ['booster gratuit disponible', 'boosters gratuits disponibles']) : null),
    picks.length ? h('div',{class:'club-heading'},h('h2',{},'Dernières extensions'),h('a',{href:href('/eras')},'Tout voir →')) : null,
    h('div',{class:'club-picks'},picks.map(s=>{
      const total=s.coverage?.cards||0, n=ownedCardIds(s.id).size;
      return h('a',{class:'club-set',href:setLink(s)},displayPack(s),
        h('div',{},h('small',{},s.releaseDate.slice(0,4)),h('strong',{},titleOf(s)),
          total?h('progress',{value:n,max:total,'aria-label':'Cartes obtenues'}):null,
          h('span',{},total ? n+' / '+total+' cartes' : n+' cartes obtenues')));
    })),
    h('p', { class: 'note' }, pocket ? 'Collection Pocket entièrement virtuelle, séparée de celle du JCC physique et de vos collections réelles Pocket. Aucun achat, aucune publicité.' : 'Collection entièrement virtuelle et séparée de vos collections physique, Pocket et Live. Aucun achat, aucune publicité.'),
  ];
});
/** Accord en nombre à la française : 0 et 1 au singulier (« 1 booster », « 0 doublon »). */
const plural = (n, one, many) => (Math.abs(Number(n)) < 2 ? one : many);
const stat = (v, l) => h('div', { class: 'stat' }, h('b', {}, Number(v).toLocaleString('fr-FR')), h('span', {}, Array.isArray(l) ? plural(v, ...l) : l));

route(/^#\/eras$/, async () => {
  const [idx, prof, vis, loc] = await Promise.all([boosterIndex(), profiles(), officialVisuals(), localizedSets()]);
  const localized=new Map(loc.sets.map(s=>[s.id,s.localized]));
  const tiles = Object.entries(prof.profiles).map(([pid, p]) => {
    const sets = idx.sets.filter(s => s.profile === pid);
    if (!sets.length) return null;
    const years = sets.map(s => (s.releaseDate || '').slice(0, 4)).filter(Boolean).sort();
    const logos = isPocket() ? [] : (vis.eras[pid]?.logos || []).map((_, i) => privateImage(`logos/era-${pid}-${i + 1}`)).filter(Boolean);
    const example = sets.find(s=>!s.promo && (localized.get(s.id)?.fr?.logo || localized.get(s.id)?.en?.logo));
    const exampleLogo = example && tcgdexLogo(localized.get(example.id)?.fr?.logo||localized.get(example.id)?.en?.logo);
    const exampleTitle=example && setTitle(example.id,localized.get(example.id),example.name,null);
    return h('a', { class: 'tile tile-era', href: href(`/era/${pid}`) }, logos.length ? h('div', { class: 'era-logos' }, logos.map(u => h('img', { src: u, alt: '', loading: 'lazy', onerror: e => e.target.remove() }))) : exampleLogo ? h('div',{class:'era-logos',title:'Exemple · '+exampleTitle},h('img',{src:exampleLogo,alt:exampleTitle,loading:'lazy',onerror:e=>e.target.parentElement?.remove()})) : null, h('strong', {}, p.label), h('small', {}, `${sets.length} ${plural(sets.length, 'extension', 'extensions')}${years.length ? ` · ${years[0]}–${years.at(-1)}` : ''}`), h('div', { class: 'row' }, badge(p.reliability)));
  });
  return isPocket()
    ? [h('h2', {}, 'Choisir une série'), h('p', { class: 'lead' }, 'Les séries suivent l’histoire de TCG Pocket ; les promos regroupent les volumes de cartes promotionnelles. Taux affichés dans le jeu, retranscrits par la communauté.'), h('div', { class: 'grid' }, tiles)]
    : [h('h2', {}, 'Choisir une ère'), h('p', { class: 'lead' }, 'Les ères suivent l’histoire du JCC physique ; la fiabilité indique la qualité des compositions connues.'), h('div', { class: 'grid' }, tiles)];
});

route(/^#\/era\/([\w-]+)$/, async ([, pid]) => {
  const [idx, prof, loc, arts, vis, pv] = await Promise.all([boosterIndex(), profiles(), localizedSets(), packArt(), officialVisuals(), pocketVisuals()]);
  const locById = new Map(loc.sets.map(s => [s.id, s.localized]));
  const sets = idx.sets.filter(s => s.profile === pid);
  const packSize = prof.profiles[pid]?.packSize;
  // Rayon de boosters : un clic (ou toucher) sur un booster le choisit.
  const shelf = h('div', { class: 'shelf' }, sets.map((s, i) => {
    const l = locById.get(s.id);
    const logo = setLogo(s.id, l, vis, pv);
    const ownedSet = ownedCardIds(s.id).size;
    const title = setTitle(s.id, l, s.name, pv);
    const a = isPocket() ? s.packs[0]?.art : arts.sets[s.id]?.[0];
    const pk = packEl({ setId: s.id, title, logo, profile: s.profile, packSize: s.packSize || packSize, art: isPocket() ? packArtUrl(a) : asset(a?.img), artFull: a?.full, official: jccCover(vis,s.id) || pocketOfficial(pv, s.id, s.packs?.[0]?.id), size: 'md', tilt: true });
    return h('a', { class: 'shelf-item', href: href(`/set/${encodeURIComponent(s.id)}`), style: `--d:${Math.min(i, 24)}`, 'aria-label': `Choisir le booster ${title}`, onclick: e => { e.currentTarget.querySelector('.pk').style.viewTransitionName = 'pk-active'; } }, pk,
      h('strong', {}, title), h('small', {}, `${(s.releaseDate || '').slice(0, 4) || (s.promo ? 'promos' : 'date inconnue')} · ${s.coverage.cards} cartes${s.packs?.length > 1 ? ` · ${s.packs.length} boosters` : ''}`),
      h('span', { class: 'shelf-meta' }, badge(s.observed ? 'observed' : s.reliability), ownedSet ? h('small', {}, `${ownedSet} / ${s.coverage.cards}`) : null));
  }));
  return [h('h2', {}, prof.profiles[pid]?.label || pid), h('p', { class: 'lead' }, 'Touchez un booster pour le choisir.'), shelf];
});

route(/^#\/set\/(.+)$/, async ([, raw]) => {
  const id = decodeURIComponent(raw);
  const [def, loc, set, artIdx, vis, pv] = await Promise.all([definition(id), localizedSets(), cardsWithImages(id).catch(() => null), packArt(), officialVisuals(), pocketVisuals()]);
  const l = loc.sets.find(s => s.id === id)?.localized;
  const title = setTitle(id, l, def.name, pv);
  const editions = Object.keys(def.editions);
  let edition = editions.includes('unlimited') ? 'unlimited' : editions[0];
  let count = 1;
  const again = againOpen?.game === G.id && againOpen.setId === id ? againOpen : null;
  againOpen = null;
  if (again) { if (editions.includes(again.edition)) edition = again.edition; if ((isPocket() ? [1, 10] : [1, 10, 36]).includes(again.count)) count = again.count; }
  const logo = setLogo(id, l, vis, pv);
  const byId = new Map((set?.cards || []).map(c => [c.id, c]));
  // Pocket : un tirage par booster. JCC : plusieurs emballages, une même édition de tirage.
  const pocket = isPocket();
  const packName = ed => (!def.editions[ed]?.label?.fr && pv.sets?.[id]?.packs?.[ed]?.label) || edLabel(def, ed);
  const localArts = (artIdx.sets[id] || []).map(a => ({ label:name(byId.get(a.card)?.name,a.card), art:asset(a.img,'high'), full:a.full }));
  const covers = vis.sets[id]?.packs || [];
  const normalize = label => String(label).toLowerCase().replace(/[-‐‑ ]/g,'').replace(/(téracristal|ex|vmax|vstar|gx)$/,'');
  const variants = pocket ? editions.map(ed=>{
    const a=def.editions[ed]?.art;
    return {ed,label:packName(ed),art:packArtUrl(a,'high'),full:a?.full,official:pocketOfficial(pv,id,ed)};
  }) : covers.length ? covers.map((cover,i)=>{
    const label=cover.label || ('Visuel '+(i+1));
    const key=normalize(label);
    const art=localArts.find(v=>normalize(v.label)===key);
    const card=set?.cards.find(c=>c._img && [c.name?.fr,c.name?.en].some(n=>n && normalize(n)===key));
    return {label,byEdition:cover.byEdition,official:privateImage(`boosters/${id}/${i+1}`),art:art?.art || asset(card?._img,'high'),full:art?.full};
  }) : localArts.length ? localArts : [{label:title}];
  const multi=variants.length>1;
  const makePack=(v,i)=>{
    const pk=packEl({setId:pocket ? id+'/'+v.ed : id,title:multi ? title+' · '+v.label : title,logo,profile:def.profile,
      packSize:def.normalSize || def.packSize,art:v.art,artFull:v.full,
      official:v.byEdition?.[edition] ? privateImage(v.byEdition[edition]) : v.official,tilt:true});
    pk.style.viewTransitionName=i===0?'pk-active':'none';
    pk.tabIndex=0;
    pk.setAttribute('role','button');
    pk.setAttribute('aria-label',packHint(v.label));
    const choose=()=>open(pocket ? v.ed : edition,pk);
    pk.addEventListener('click',choose);
    pk.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose()}});
    return pk;
  };

  const seg = (opts, get, set) => h('div', { class: 'seg', role: 'group' }, opts.map(([v, label]) => h('button', { 'aria-pressed': String(get() === v), onclick: e => { set(v); for (const b of e.currentTarget.parentNode.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); } }, label)));
  const relCounts = {};
  for (const v of packVariants(def.editions[edition])) for (const s of v.slots) for (const o of s.outcomes) relCounts[o.reliability] = (relCounts[o.reliability] || 0) + 1;
  const mode = save.settings.mode;
  const canOpen = () => mode !== 'progression' || save.progression.tokens >= count;
  const hintText = () => (multi ? (count === 1 ? 'Touchez un booster pour l’ouvrir' : `Touchez un booster pour en ouvrir ${count}`) : count === 1 ? 'Touchez le booster pour l’ouvrir' : `Touchez les boosters pour en ouvrir ${count}`);
  const packHint = label => multi ? label+' · '+(count===1?'Ouvrir un booster':'Ouvrir '+count+' boosters') : hintText();
  let busy = false;
  // Le booster lui-même est le bouton : un clic, un toucher, Entrée ou Espace l'ouvre.
  async function open(ed = edition, pk = pack) {
    if (busy) return; // un double clic n'ouvre pas deux fois
    edition = ed; pack = pk;
    if (!canOpen()) { toast('Plus de boosters gratuits aujourd’hui : ils se rechargent chaque jour.'); pack.classList.remove('nope'); void pack.offsetWidth; pack.classList.add('nope'); return; }
    busy = true; pack.classList.add('picked');
    // Tirage préparé avant la scène, mais enregistré seulement à la déchirure : « Retour » sur la scène annule l'ouverture
    // sans rien enregistrer ni consommer (demande de l'utilisateur du 19/12/2026). Aucun indice du contenu (lumière colorée,
    // vibration, « Booster rare ») n'apparaît avant la déchirure, pour qu'on ne puisse pas retirer jusqu'à un bon booster.
    const draw = await drawOpening(id, edition, count);
    preloadResultImages(id, draw.packs.map(d => d.pack)); // les images se chargent pendant la scène : pas de carte vide à la révélation
    const tier = (draw.packs.flatMap(d => d.pack.cards).map(c => tierOf(byId.get(c.cardId))).sort((x, y) => TIER_RANK[y] - TIER_RANK[x]))[0] || '';
    const rare = draw.packs.filter(d => /^(rare|themed)$/.test(d.pack.packVariant || '')).length;
    const commit = () => {
      commitOpening(draw, title);
      lastResult.again = { edition, count, variant: Math.max(0, choices.findIndex(c => c.pack === pk)) };
      if (rare) toast(rare > 1 ? `${rare} boosters rares !` : 'Booster rare : uniquement des cartes étoilées !');
    };
    // La scène montre le premier paquet du lot. Sans animation, l'ouverture est enregistrée tout de suite.
    const opened = await playOpening({ pack, count, cardCount: draw.packs[0].pack.cards.length, skip: prefs().skipAnimations, tier: rare ? 'secret' : tier, onTear: commit });
    if (!opened) { busy = false; pack.classList.remove('picked'); pack.focus?.({ preventScroll: true }); return; }
    location.hash = href('/reveal');
  }
  const choices = variants.map((v,i)=>({label:v.label,pack:makePack(v,i),stack:h('div',{class:'pk-stack','data-count':'1'})}));
  let pack=choices[0].pack;
  const stack=choices[0].stack;

  const hint = h('p', { class: 'pk-hint' }, hintText());
  // Booster reconstitué à la place du vrai : dire pourquoi et comment l'afficher (jamais d'image chargée depuis un site tiers).
  const srvNote = h('p', { class: 'pk-srv', hidden: true });
  const editionControl = !pocket && editions.length>1 ? h('div',{class:'edition-control'},
    h('div',{class:'row'},h('strong',{},'Édition du tirage'),
      seg(editions.map(e=>[e,edLabel(def,e)]),()=>edition,v=>{
        if (busy) return;
        edition=v;
        choices.forEach((c,i)=>{
          if (!variants[i].byEdition) return;
          const next=makePack(variants[i],i);
          c.pack.replaceWith(next);
          c.pack=next;
        });
        pack=choices[0].pack;
        markEdition();
        drawStack();
      }))) : null;
  function markEdition(){
    if(!editionControl) return;
    choices.forEach(c=>{
      c.pack.querySelector('.pack-edition')?.remove();
      const tag=h('span',{class:'pack-edition'},edLabel(def,edition));
      c.pack.append(tag);
      c.pack.setAttribute('aria-description',tag.textContent);
    });
    editionControl.querySelector('small')?.remove();
    if(variants.some(v=>!v.byEdition?.[edition])) editionControl.append(h('small',{},
      'Pochettes illustratives. L’édition sélectionnée détermine les cartes obtenues.'));
  }
  markEdition();
  const packSlot = multi
    ? h('div', { class: 'pk-choices' }, h('div', { class: `pk-row${!pocket ? ' jcc-row n'+choices.length : choices.length > 3 ? ' many' : ''}`, style: `--n:${choices.length}` }, choices.map(c => h('div', { class: 'pk-choice' }, h('div', { class: 'pk-slot' }, c.stack, c.pack), h('strong', {}, c.label)))), hint, srvNote)
    : h('div', { class: 'pk-slot' }, stack, pack, hint, srvNote);
  // 10 ou 36 boosters : une pile de boosters derrière celui du dessus (derrière chacun quand ils sont côte à côte).
  const backsOf = pk => Array.from({ length: count === 1 ? 0 : count === 10 ? 3 : 5 }, (_, i) => { const g = clonePack(pk); g.className = `pk ${multi ? 'md' : 'lg'} pk-back`; g.style.viewTransitionName = 'none'; g.removeAttribute('role'); g.removeAttribute('tabindex'); g.removeAttribute('aria-label'); g.setAttribute('aria-hidden', 'true'); g.style.setProperty('--i', i + 1); return g; });
  const drawStack = () => {for(const c of choices){c.stack.dataset.count=String(count);c.stack.replaceChildren(...backsOf(c.pack));c.pack.setAttribute('aria-label',packHint(c.label));}};
  officialPackArts(id, vis.sets[id]?.packs).then(async list => {

    if (!list.length && (vis.sets[id]?.packs?.length || (isPocket() && Object.keys(pv.sets?.[id]?.packs || {}).length && !pocketVisualsReady())) && pack.parentNode) {
      const st = await privateServerStatus();
      if (st === 'ok') return; // la note fait partie de la page, même si elle n'est pas encore affichée
      srvNote.replaceChildren(st === 'none' ? 'Booster reconstitué : le vrai visuel s’affiche depuis votre serveur d’images privé, à régler dans ' : 'Booster reconstitué : serveur d’images privé injoignable (Tailscale est-il connecté sur cet appareil ?). Vérifier dans ', h('a', { href: href('/settings') }, 'Paramètres'), '.');
      srvNote.hidden = false;
    }
  });
  // Pocket : variantes du booster choisi (normal, +1, rare…) avec leur fréquence.
  const variantNote = h('p', { class: 'note' });
  const drawVariants = () => { const vs = packVariants(def.editions[edition]); variantNote.hidden = vs.length < 2; variantNote.replaceChildren(...(vs.length < 2 ? [] : ['Variantes : ', vs.map((v, i) => [i ? ' · ' : '', h('b', {}, VARIANT_FR[v.id] || v.id), ` (${v.size} ${plural(v.size, 'carte', 'cartes')}) ${pct(v.weight, v.weight < .01 ? 3 : 2)}`])]).flat(Infinity)); };
  drawVariants();
  const sizeText = isPocket() ? `Booster de ${def.normalSize} ${plural(def.normalSize, 'carte', 'cartes')}` : `Booster de ${def.packSize} cartes${def.fillers.length ? ` (+ ${def.fillers.map(f => f === 'code-card' ? 'carte code' : 'Énergie de base').join(' et ')}, non collectionnées)` : ''}`;
  // Nombre de boosters en haut de la page (demande de l'utilisateur du 19/12/2026).
  const countControl = h('div', { class: 'row count-control' }, h('strong', {}, 'Nombre'), seg(isPocket() ? [[1, '1'], [10, '10']] : [[1, '1'], [10, '10'], [36, '36 (boîte)']], () => count, v => { count = v; drawStack(); hint.textContent = hintText(); }));
  if (again) {
    drawStack();
    const c = choices[again.variant] || choices[0], v = variants[choices.indexOf(c)];
    const here = location.hash;
    (async () => { await afterTransition(); if (location.hash === here && c.pack.isConnected) open(pocket ? v.ed : edition, c.pack); })();
  }
  return [
    h('h2', {}, title),
    h('p', { class: 'lead' }, `${sizeText}. Sortie : ${def.releaseDate || (def.promo ? 'promos, sans date unique' : 'inconnue')}.`),
    countControl, editionControl, packSlot,
    h('div', { class: 'panel' },


      isPocket() ? variantNote : null,
      h('p', { class: 'note' }, 'Fiabilité des emplacements : ', Object.keys(relCounts).map(r => [badge(r), ' ']), mode === 'custom' ? badge('custom') : null),
      h('p', { class: 'note' }, isPocket()
        ? 'Vrais boosters (visuels français, copie privée) affichés depuis votre serveur d’images privé ; ailleurs, booster reconstitué par PokéSpheria avec l’illustration d’une carte qu’il contient. Images des cartes : TCGdex, quand elles existent. Taux affichés dans le jeu, retranscrits par la communauté (ptcgp-data) : ce ne sont pas des taux officiels. Le visuel n’influence pas le contenu du booster.'
        : 'Visuels officiels des boosters affichés depuis votre serveur d’images privé ; ailleurs, booster reconstitué par PokéSpheria (illustration d’une carte et logo de l’extension). Aucune image n’est chargée depuis un site tiers pour les boosters. Le visuel choisi n’influence pas le contenu du booster.')),
    h('div', { class: 'row' }, h('a', { class: 'cta', href: href(`/collection/${encodeURIComponent(id)}`), style: 'border:1px solid var(--edge)' }, 'Voir la collection')),
    mode === 'progression' ? h('p', { class: 'note' }, `Mode progression : ${save.progression.tokens} ${plural(save.progression.tokens, 'booster gratuit disponible', 'boosters gratuits disponibles')}.`) : null,
  ];
});

// Attend que la nouvelle page soit affichée (fin de la transition entre pages) avant de mesurer les positions.
async function afterTransition() {
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  for (let t = 0; t < 40 && document.documentElement.classList.contains('vt-running'); t++) await new Promise(r => setTimeout(r, 50));
}
let lastResult = null;
let pendingPlacement = null; // ouverture dont les nouvelles cartes doivent être rangées à l'arrivée sur la collection
// « Ouvrir encore » (demande de l'utilisateur du 19/12/2026) : relance directement l'ouverture du même booster
// (même extension, édition, visuel et nombre) ; la page du booster s'affiche seulement le temps de lancer la scène.
let againOpen = null;
const againLink = res => res?.again ? h('a', { class: 'cta alt', href: href(`/set/${encodeURIComponent(res.setId)}`), onclick: () => { againOpen = { game: res.game, setId: res.setId, ...res.again }; } }, 'Ouvrir encore') : null;
function preloadResultImages(setId, packs) {
  cardsWithImages(setId).then(set => {
    const byId = new Map(set.cards.map(c => [c.id, c]));
    const keys = new Set(packs.flatMap(p => p.cards.map(c => c.key)));
    for (const key of [...keys].slice(0, 60)) {
      const card = byId.get(key.split('|')[0]);
      if (!card) continue;
      const u = cardImageUrl(isPocket() ? card : printingCard(card, key));
      if (u) { const img = new Image(); img.decoding = 'async'; img.src = u; }
    }
  }).catch(() => {});
}
// Cartes différentes (toutes variantes) possédées dans une extension.
const ownedCardIds = setId => new Set(Object.entries(save.collection).filter(([, e]) => e.setId === setId && e.qty > 0).map(([k]) => k.split('|')[0]));
// Tirage d'un lot, sans rien enregistrer : chaque booster a sa graine (même graine → mêmes cartes).
async function drawOpening(setId, edition, count) {
  const def = await definition(setId);
  const custom = save.settings.mode === 'custom' ? save.settings.customWeights || {} : undefined;
  const packs = Array.from({ length: count }, () => {
    const opId = newOperationId(), seed = `${opId}`;
    return { opId, seed, pack: openPack(def, { edition, rng: createRng(seed), custom }) };
  });
  return { game: G.id, setId, edition, count, def, custom, packs };
}
// Enregistrement du lot tiré (à la déchirure, ou tout de suite sans animation).
function commitOpening({ game, setId, edition, count, def, custom, packs }, title = setId) {
  if (game !== G.id) return;
  const beforeIds = ownedCardIds(setId), before = beforeIds.size;
  const results = [];
  for (const { opId, seed, pack } of packs) {
    save.inProgress = { opId, setId, edition, seed, mode: save.settings.mode, custom, startedAt: new Date().toISOString() };
    persist(); // checkpoint avant application : une coupure ne fait ni perdre ni doubler l'ouverture (resumeInterrupted)
    const r = applyOpening(save, { ...pack, opId, mode: save.settings.mode, dataVersion: def.profile, openedAt: save.inProgress.startedAt });
    if (save.settings.mode === 'progression') save.progression.tokens -= 1;
    delete save.inProgress;
    results.push({ pack, ...r });
  }
  persist();
  unlockAchievements();
  const afterIds = ownedCardIds(setId);
  // Bouton de la révélation : seulement si la dernière ouverture du même nombre n'a donné aucune nouvelle carte.
  const canSkip = noteOpening(G.id, count, results.some(r => r.newCards.length > 0));
  lastResult = { game: G.id, setId, edition, results, title, before, after: afterIds.size, newIds: [...afterIds].filter(c => !beforeIds.has(c)), animated: false, placed: false, canSkip };
}

route(/^#\/reveal$/, async () => {
  if (!lastResult || lastResult.game !== G.id) { location.hash = href('/eras'); return []; }
  const { setId, results } = lastResult;
  const set = await cardsWithImages(setId);
  const byId = new Map(set.cards.map(c => [c.id, c]));
  const order = c => ({ common: 0, uncommon: 1, reverse: 2, 'reverse-or-hit': 3, rare: 4 }[c.slot] ?? 2);
  // JCC et Pocket partagent la même pile interactive, quel que soit le nombre de boosters.
  if (!prefs().skipAnimations) {
    // Révélation : pile face cachée ; un toucher retourne la carte, le suivant la range ; « Tout révéler » pour passer.
    const summary = () => { if (location.hash === href('/reveal')) location.hash = href('/summary'); };
    const multi = results.length > 1;
    const packNo = multi ? h('span', { class: 'rv-pack', role: 'status' }) : null;
    const holder = h('div', { class: 'rv-holder' });
    const showPack = k => {
      if (k >= results.length) { summary(); return; }
      if (packNo) { packNo.textContent = `${k + 1}/${results.length}`; packNo.setAttribute('aria-label', `Booster ${k + 1} sur ${results.length}`); }
      const cards = [...results[k].pack.cards].sort((a, b) => order(a) - order(b));
      // Une nouvelle carte en plusieurs exemplaires : badge « NOUVEAU » sur le premier révélé seulement (new-flags.mjs).
      const fresh = flagNew(cards, results[k].newCards);
      const stage = revealStack({ onDone: () => showPack(k + 1), cards: cards.map((c, j) => ({ tier: tierOf(byId.get(c.cardId)), isNew: fresh[j], el: () => cardEl(byId.get(c.cardId), c.variant, { reveal: true, isNew: fresh[j] }) })) });
      if (k) stage.classList.add('rv-next');
      holder.replaceChildren(stage);
    };
    showPack(0);
    // « Passer » (plusieurs boosters) ou « Tout révéler » (un booster) : seulement si lastResult.canSkip (reveal-skip.mjs).
    const skipBtn = lastResult.canSkip ? (multi ? h('button', { class: 'rv-skip', onclick: summary }, 'Passer') : h('button', { class: 'icon-btn', onclick: summary }, 'Tout révéler')) : null;
    return [h('div', { class: 'rv-head' }, h('h2', {}, 'Ouverture'), multi ? h('div', { class: 'rv-right' }, skipBtn, packNo) : skipBtn), holder];
  }
  location.hash = href('/summary');
  return [];
});

route(/^#\/summary$/, async () => {
  if (!lastResult || lastResult.game !== G.id) { location.hash = href('/eras'); return []; }
  const { setId, results } = lastResult;
  const set = await cardsWithImages(setId);
  const byId = new Map(set.cards.map(c => [c.id, c]));
  // Un seul exemplaire « NOUVEAU » par nouvelle carte ; les autres exemplaires comptent comme doublons.
  const all = results.flatMap(r => { const fresh = flagNew(r.pack.cards, r.newCards); return r.pack.cards.map((c, j) => ({ ...c, isNew: fresh[j] })); });
  const news = new Set(results.flatMap(r => r.newCards));
  const hits = all.filter(c => (isPocket() ? POCKET_STAR.has(c.outcome.split('-')[0]) : /group:|other-hits|ultra|secret|prime|lvx|legend/.test(c.outcome)));
  const rarePacks = results.filter(r => /^(rare|themed)$/.test(r.pack.packVariant || '')).length, plusPacks = results.filter(r => r.pack.packVariant === 'plus1').length;
  const basis = [...new Set(results.map(r => r.pack.basis))];
  const res = lastResult;
  const clue=mysteries[G.id].map(([key])=>mission(G.id,key)).find(m=>!save.appliedOps[m.opId]);
  const dock = collectionDock({ title: res.title || name(set.name, setId), href: href(`/collection/${encodeURIComponent(setId)}`) });
  // Le classeur ouvre la collection ; tant que les nouvelles cartes n'y sont pas rangées, il lance le rangement animé.
  dock.querySelector('.dock-icon').addEventListener('click', () => { if (!res.placed && res.newIds?.length) pendingPlacement = res; });
  // Une seule animation par ouverture : revenir sur le résumé affiche directement l'état final.
  const replay = !res.animated && !prefs().skipAnimations && !reducedMotion(); res.animated = true;
  const grid = h('div', { class: `cards${replay ? ' deal' : ''}` }, all.sort((a, b) => Number(b.isNew) - Number(a.isNew)).map((c, i) => { const el = cardEl(byId.get(c.cardId), c.variant, { isNew: c.isNew, qty: save.collection[c.key]?.qty, onclick: () => showCard(setId, c.key) }); el.style.setProperty('--d', Math.min(i, 30)); if (c.isNew) el.classList.add('incoming'); const t = tierOf(byId.get(c.cardId)); if (t && t !== 'holo') el.classList.add(`glow-${t}`); return el; }));
  const placing = h('p', { class: 'note placing-hint', hidden: true }, 'Rangement des nouvelles cartes dans la collection…');
  (async () => {
    await afterTransition();
    if (replay) await new Promise(r => setTimeout(r, Math.min(all.length, 30) * 35 + 250)); // les cartes finissent d'être distribuées
    const played = await animateCollectionAdd({ dock, cards: [...grid.querySelectorAll('.card.incoming')], before: res.before ?? res.after ?? 0, after: res.after ?? 0, total: set.cards.length, skip: !replay, steady: isPocket() });
    // Puis le classeur s'ouvre : les nouvelles cartes vont se ranger à leur emplacement dans la collection.
    if (played && res.newIds?.length && !res.placed && location.hash === href('/summary')) {
      placing.hidden = false; dock.classList.add('opening');
      await new Promise(r => setTimeout(r, 900));
      if (location.hash === href('/summary')) { pendingPlacement = res; location.hash = href(`/collection/${encodeURIComponent(setId)}`); }
    }
  })();
  return [
    h('h2', {}, results.length > 1 ? `${results.length} boosters ouverts` : 'Résumé de l’ouverture'),
    h('div', { class: 'row again-row' }, againLink(res) || h('a', { class: 'cta alt', href: href(`/set/${encodeURIComponent(setId)}`) }, 'Ouvrir encore'), h('a', { class: 'cta', href: href(`/collection/${encodeURIComponent(setId)}`), style: 'border:1px solid var(--edge)' }, 'Collection de l’extension')),
    h('div', { class: 'stats' }, stat(all.length, ['carte', 'cartes']), stat(news.size, ['nouvelle carte', 'nouvelles cartes']), stat(all.length - all.filter(c => c.isNew).length, ['doublon', 'doublons']), stat(hits.length, ['carte d’exception', 'cartes d’exception'])),
    rarePacks || plusPacks ? h('p', { class: 'note' }, [rarePacks ? `${plural(rarePacks, 'Booster rare', 'Boosters rares')} : ${rarePacks}. ` : '', plusPacks ? `${plural(plusPacks, 'Booster +1', 'Boosters +1')} (6 cartes) : ${plusPacks}.` : '']) : null,
    h('p', { class: 'note' }, 'Base de tirage : ', basis.map(b => [badge(b === 'authentic' ? (isPocket() ? 'community' : 'observed') : b === 'custom' ? 'custom' : 'hypothesis'), ' ']), basis.includes('hypothetical') ? 'Certains emplacements reposent sur des hypothèses documentées : ces ouvertures sont comptées à part dans les statistiques.' : ''),
    dock,
    clue && h('a',{class:'my-trail',href:href('/mysteries/'+clue.id)},'✦  '+clue.signal+' Explorer →'),
    placing,
    grid,
  ];
});

route(/^#\/mysteries(?:\/([\w-]+))?$/, ([,id])=>{
  const game=G, epoch=save.epoch;
  const valid=()=>game===G && epoch===save.epoch;
  return mysteryPage({h,game:game.id,id,href,
    owned:m=>!!save.appliedOps[m.opId],
    read:m=>save.progression.mysteries?.[m.id],
    write:(m,value)=>{
      if(!valid())return;
      (save.progression.mysteries??={})[m.id]=value;
      persist({sync:false});
    },
    show:async m=>{
      const set=await game.cards(m.setId);
      const card=set.cards.find(c=>c.id===m.id);
      if(!card || !valid())throw Error('Carte indisponible');
      const el=cardEl(card,m.variant,{onclick:()=>showCard(m.setId,m.id+'|'+m.variant)});
      return el;
    },
    claim:m=>{
      if(!valid())throw Error('Collection modifiée');
      const next=structuredClone(save);
      const {applied}=applyOpening(next,reward(m,new Date().toISOString()));
      if(!applied)return false;
      if(next.progression.mysteries)delete next.progression.mysteries[m.id];
      localStorage.setItem(game.key,JSON.stringify(next));
      saves[game.id]=save=next;
      scheduleSync();
      return true;
    }
  });
});

route(/^#\/collection$/, async () => {
  const idx = await boosterIndex();
  const bySet = {};
  for (const [k, e] of Object.entries(save.collection)) if (e.qty > 0) { const s = (bySet[e.setId] ||= new Set()); s.add(k.split('|')[0]); }
  const started = idx.sets.filter(s => bySet[s.id]);
  if (!isPocket()) {
    const promoSets = new Set(mysteries.jcc.map(([id])=>mission('jcc',id).setId));
    for (const id of promoSets) if (bySet[id] && !idx.sets.some(s=>s.id===id)) {
      const promos = await catalogSet(id);
      started.push({id,name:promos.name,coverage:{cards:promos.cards.length}});
    }
  }
  const loc = await localizedSets(), names = new Map(loc.sets.map(s=>[s.id,s.localized]));
  return [h('h2', {}, isPocket() ? 'Ma collection Pocket' : 'Ma collection JCC'), h('p', { class: 'lead' }, isPocket() ? 'Progression par extension TCG Pocket. Votre collection Pocket réelle n’est jamais modifiée.' : 'Progression par extension (cartes différentes, toutes variantes confondues). Les cartes physiques ne sont jamais modifiées.'),
    started.length ? h('div', { class: 'grid' }, started.map(s => {
      const n = bySet[s.id].size, total = s.coverage.cards;
      return h('a', { class: 'tile', href: href(`/collection/${encodeURIComponent(s.id)}`) }, h('strong', {}, setTitle(s.id,names.get(s.id),s.name,null)), h('small', {}, `${n} / ${total} cartes`), h('div', { class: 'progress' }, h('i', { style: `width:${(100 * n / total).toFixed(1)}%` })));
    })) : h('section',{class:'club-empty'},h('h2',{},'La première page de mon album'),h('p',{},'Les cartes obtenues seront classées ici par extension.'),h('a',{class:'cta alt',href:href('/eras')},'Choisir mon premier booster →')),
    h('p', { class: 'note' }, h('a', { href: href('/eras') }, 'Parcourir toutes les extensions'))];
});

route(/^#\/collection\/(.+)$/, async ([, raw]) => {
  const id = decodeURIComponent(raw);
  const set = await cardsWithImages(id);
  const promoOnly = !isPocket() && mysteries.jcc.some(([key])=>mission('jcc',key).setId===id);
  const def = promoOnly ? null : await definition(id).catch(() => null);
  const index = albumIndex(def || {editions:{}});
  const jcc = !isPocket() && !!def;
  const rowsFor = mode => albumRows(set.cards,index,mode,save.collection);
  const all = rowsFor('all');
  const modes = new Map([['all',all]]);
  if(jcc) {
    if(index.editions.size>1) for(const ed of index.editions.keys()) modes.set(ed,rowsFor(ed));
    modes.set('complete',rowsFor('complete'));
  }
  const score = rows => rows.filter(r=>r.copies>0).length;
  let mode='all', filter='all', query='', sort='number';
  const place = pendingPlacement?.setId === id && pendingPlacement.game === G.id ? pendingPlacement : null;
  pendingPlacement = null;
  const incoming = new Set(place ? place.newIds : []);
  const grid = h('div', { class: 'cards' });
  const sentinel = h('div', { class: 'sentinel' });
  const empty = h('p',{class:'empty',hidden:true},'Aucune carte pour ces critères.');
  const topBar=h('i');
  const topNote=h('p',{class:'note','aria-live':'polite'});
  const progress=()=>{
    const rows=modes.get(mode);
    const n=Math.max(0,score(rows)-(mode==='all'?incoming.size:0));
    topBar.style.width=(100*n/Math.max(1,rows.length)).toFixed(1)+'%';
    topNote.textContent=n+' / '+rows.length+(mode==='complete'?' variantes obtenues':' cartes différentes')+
      (mode==='all' && def?.unreachable?.length?' · '+def.unreachable.length+' hors booster':'');
  };
  const nav=jcc?h('div',{class:'album-nav',role:'group','aria-label':'Vue de la collection'},
    [...modes].map(([value,rows])=>h('button',{'data-mode':value,'aria-pressed':String(value===mode),
      onclick:e=>{
        mode=value;
        for(const b of nav.children)b.setAttribute('aria-pressed',String(b===e.currentTarget));
        refresh();
      }}, h('span',{},value==='all'?'Toutes':value==='complete'?'Collection complète':edLabel(def,value)),
      h('b',{},score(rows)+' / '+rows.length)))):null;
  let list=[],shown=0;
  function tile({card:c,keys,copies,selected}) {
    const key=filter==='fav'?keys.find(k=>save.favorites[k] && save.collection[k]?.qty) || selected:selected;
    const variant=key.split('|')[1];
    const el=cardEl(c,variant,{qty:copies,missing:!copies,isNew:incoming.has(c.id),
      onclick:()=>showCard(id,key)});
    el.dataset.card=c.id;
    if(incoming.has(c.id)) el.classList.add('missing','pending');
    if(!jcc) return el;
    const simple=mode==='all' && index.editions.size>1 && keys.length===index.editions.size &&
      keys.every(x=>index.owners.get(x).size===1 && index.editions.get([...index.owners.get(x)][0]).get(c.id).size===1);
    const lines=keys.map(k=>{
      const qty=save.collection[k]?.qty || 0;
      const label=simple
        ? edLabel(def,[...index.owners.get(k)][0]) : printingName(k,index,def);
      return h('span',{class:qty?'':'not-owned','data-key':k},
        h('span',{},label),h('b',{},'×'+qty));
    });
    const details=h('div',{class:'print-counts'},lines.length?lines:'Hors booster');
    el.setAttribute('aria-label',[name(c.name),...lines.map(l=>l.textContent)].join(' · '));
    return h('div',{class:'album-tile'},el,details);
  }
  const more=()=>{
    const slice=list.slice(shown,shown+48);
    shown+=slice.length;
    grid.append(...slice.map(tile));
  };
  function refresh(){
    const q=query.trim().toLowerCase();
    list=modes.get(mode).filter(({card:c,copies,duplicate,keys})=>
      (!q || Object.values(c.name || {}).some(n=>String(n).toLowerCase().includes(q)) || c.localId===q) &&
      (filter==='all' || (filter==='owned'?copies>0:filter==='missing'?!copies:filter==='dupes'?
        (jcc?duplicate:copies>1):keys.some(k=>save.collection[k]?.qty && save.favorites[k]))));
    if(sort==='name') list.sort(({card:a},{card:b})=>name(a.name).localeCompare(name(b.name),'fr'));
    else if(sort==='rarity') list.sort(({card:a},{card:b})=>(POCKET_RANK[a.rarity]??-1)-(POCKET_RANK[b.rarity]??-1) ||
      (a.rarity||'').localeCompare(b.rarity||'') || a.localId.localeCompare(b.localId,'en',{numeric:true}));
    grid.replaceChildren();
    shown=0;
    more();
    empty.hidden=!!list.length;
    progress();
  }
  const observer=new IntersectionObserver(es=>{
    if(!sentinel.isConnected) return observer.disconnect();
    if(es.some(e=>e.isIntersecting) && shown<list.length) more();
  },{rootMargin:'600px'});
  observer.observe(sentinel);
  const owned=score(all),total=set.cards.length;
  refresh();
  let placeBar = null;
  if (place) {
    place.placed = true;
    while (shown < list.length && [...incoming].some(c => !grid.querySelector(`[data-card="${CSS.escape(c)}"]`))) more(); // tous les emplacements visés existent
    const slots = list.map(r=>r.card).filter(c => incoming.has(c.id)).map(c => ({ card: c, el: grid.querySelector(`[data-card="${CSS.escape(c.id)}"]`), tier: tierOf(c) })).filter(x => x.el);
    const pileCard = k => { const c = slots[k].card; const k2 = all.find(r=>r.card===c)?.selected || `${c.id}|normal`; const el = cardEl(c, k2.split('|')[1], {}); el.tabIndex = -1; el.setAttribute('aria-hidden', 'true'); return el; };
    placeBar = h('div', { class: 'place-bar', role: 'status', 'aria-live': 'polite' }, h('div', { class: 'place-pile' }),
      h('div', { class: 'place-info' }, h('strong', {}, 'Rangement dans la collection'), h('div', { class: 'progress' }, h('i')), h('small', { class: 'place-count' })),
      h('button', { class: 'icon-btn place-skip' }, 'Passer'));
    (async () => {
      await afterTransition();
      await placeInCollection({ slots, pileCard, bar: placeBar, before: owned - incoming.size, total, skip: prefs().skipAnimations, steady: isPocket() });
      incoming.clear();
      progress();
      controls.inert=false;
      setTimeout(() => placeBar.classList.add('gone'), 2200);
    })();
  }
  const controls=h('div',{inert:!!place},nav,h('div',{class:'progress'},topBar),topNote,
    h('div', { class: 'toolbar' }, h('input', { type: 'search', placeholder: 'Rechercher (nom, numéro)', 'aria-label': 'Rechercher', oninput: e => { query = e.target.value; refresh(); } }),
      h('select', { 'aria-label': 'Filtrer', onchange: e => { filter = e.target.value; refresh(); } }, [['all', 'Toutes'], ['owned', 'Obtenues'], ['missing', 'Manquantes'], ['dupes', 'Doublons'], ['fav', 'Favoris']].map(([v, l]) => h('option', { value: v }, l))),
      h('select', { 'aria-label': 'Trier', onchange: e => { sort = e.target.value; refresh(); } }, [['number', 'Numéro'], ['name', 'Nom'], ['rarity', 'Rareté']].map(([v, l]) => h('option', { value: v }, l)))),
  );
  // Arrivée depuis une ouverture (rangement des nouvelles cartes) : « Ouvrir encore » en haut.
  const again=place && againLink(place);
  return [h('h2',{},name(set.name,id)),again && h('div',{class:'row again-row stick'},again),controls,grid,empty,sentinel,placeBar];
});

route(/^#\/binders$/, async () => {
  const form = h('form', { class: 'toolbar', onsubmit: e => { e.preventDefault(); const n = new FormData(e.target).get('name').trim(); if (!n) return; save.binders.push({ id: crypto.randomUUID(), name: n.slice(0, 80), cards: [], createdAt: new Date().toISOString() }); persist(); render(); } }, h('input', { name: 'name', placeholder: 'Nom du nouveau classeur', maxlength: 80 }), h('button', { class: 'cta alt' }, 'Créer'));
  const favs = Object.keys(save.favorites);
  return [h('h2', {}, 'Classeurs'), h('p', { class: 'lead' }, 'Classeurs personnalisables (version initiale : création, favoris). L’organisation par pages sera ajoutée après validation des maquettes.'), form,
    save.binders.length ? h('div', { class: 'grid' }, save.binders.map(b => h('div', { class: 'tile' }, h('strong', {}, b.name), h('small', {}, `${b.cards.length} cartes`)))) : h('p', { class: 'empty' }, 'Aucun classeur.'),
    h('h2', {}, `Favoris (${favs.length})`), favs.length ? h('ul', {}, favs.map(k => h('li', {}, k))) : h('p', { class: 'note' }, 'Ajoutez des favoris depuis la fiche d’une carte.')];
});

// Pocket : variantes de booster puis raretés, théorie (cartes par booster) contre vos ouvertures, par booster.
async function pocketStatBlocks() {
  const byPack = {};
  for (const o of save.openings) if(o.mode!=='mystery') (byPack[`${o.setId}|${o.edition}`] ||= []).push(o);
  const blocks = [];
  for (const [k, ops0] of Object.entries(byPack).slice(0, 12)) {
    const [setId, ed] = k.split('|');
    const def = await definition(setId).catch(() => null);
    if (!def?.editions[ed]) continue;
    const ops = ops0.filter(o => o.mode !== 'custom');
    const variants = packVariants(def.editions[ed]);
    const rows = [];
    for (const v of variants) {
      if (v.id === 'normal') continue;
      const k2 = ops.filter(o => o.packVariant === v.id).length;
      const [lo, hi] = wilson(k2, ops.length);
      rows.push(h('tr', {}, h('td', {}, VARIANT_FR[v.id] || v.id), h('td', { class: 'num' }, pct(v.weight, 3)), h('td', { class: 'num' }, ops.length ? pct(k2 / ops.length, 3) : '—'), h('td', { class: 'num' }, ops.length ? `${pct(lo, 2)} – ${pct(hi, 2)}` : '—'), h('td', {}, badge('community'))));
    }
    // Nombre moyen de cartes de chaque rareté par booster, toutes variantes comprises.
    const theory = {};
    for (const v of variants) for (const sl of v.slots) for (const o of sl.outcomes) theory[o.rarity] = (theory[o.rarity] || 0) + v.weight * o.weight * sl.count;
    const cardsSeen = ops.reduce((a, o) => a + o.cards.length, 0);
    for (const r of Object.keys(theory).sort((a, b) => POCKET_RANK[a] - POCKET_RANK[b])) {
      const k2 = ops.reduce((a, o) => a + o.cards.filter(([, , out]) => out.split('-')[0] === r).length, 0);
      const [lo, hi] = wilson(k2, cardsSeen), per = ops.length ? cardsSeen / ops.length : 0;
      const fmt = x => x.toLocaleString('fr-FR', { maximumFractionDigits: x < .1 ? 4 : 2 });
      rows.push(h('tr', {}, h('td', {}, rarityLabel(r)), h('td', { class: 'num' }, fmt(theory[r])), h('td', { class: 'num' }, ops.length ? fmt(k2 / ops.length) : '—'), h('td', { class: 'num' }, ops.length ? `${fmt(lo * per)} – ${fmt(hi * per)}` : '—'), h('td', {}, badge('community'))));
    }
    blocks.push(h('div', { class: 'panel' }, h('h3', { style: 'margin-top:0' }, `${name(def.name, setId)} · ${edLabel(def, ed)} — ${ops.length} ${plural(ops.length, 'booster', 'boosters')} (hors mode personnalisé)`),
      h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Issue'), h('th', { class: 'num' }, 'Théorie'), h('th', { class: 'num' }, 'Vos résultats'), h('th', { class: 'num' }, 'IC 95 %'), h('th', {}, 'Fiabilité'))), h('tbody', {}, rows)),
      h('p', { class: 'note' }, 'Variantes : part des boosters. Raretés : nombre moyen de cartes par booster.')));
  }
  return blocks;
}

route(/^#\/stats$/, async () => {
  const bySet = {};
  for (const o of save.openings) if(o.mode!=='mystery') (bySet[o.setId] ||= []).push(o);
  const blocks = isPocket() ? await pocketStatBlocks() : [];
  for (const [setId, ops] of isPocket() ? [] : Object.entries(bySet).slice(0, 12)) {
    const def = await definition(setId).catch(() => null);
    if (!def) continue;
    const auth = ops.filter(o => o.mode !== 'custom');
    const rows = [];
    for (const s of def.editions[auth[0]?.edition || Object.keys(def.editions)[0]].slots) for (const o of s.outcomes) {
      if (o.basis === 'remainder' || /^(common|uncommon)$/.test(o.id)) continue;
      const k = auth.reduce((a, op) => a + op.cards.filter(([, slot, out]) => slot === s.id && out === o.id).length, 0);
      const n = auth.length * s.count;
      const [lo, hi] = wilson(k, n);
      rows.push(h('tr', {}, h('td', {}, o.id.replace('group:', '')), h('td', { class: 'num' }, pct(o.weight)), h('td', { class: 'num' }, n ? pct(k / n) : '—'), h('td', { class: 'num' }, n ? `${pct(lo, 1)} – ${pct(hi, 1)}` : '—'), h('td', {}, badge(o.reliability))));
    }
    blocks.push(h('div', { class: 'panel' }, h('h3', { style: 'margin-top:0' }, `${name(def.name, setId)} — ${auth.length} ${plural(auth.length, 'booster', 'boosters')} (hors mode personnalisé)`), h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Issue'), h('th', { class: 'num' }, 'Théorie'), h('th', { class: 'num' }, 'Vos résultats'), h('th', { class: 'num' }, 'IC 95 %'), h('th', {}, 'Fiabilité'))), h('tbody', {}, rows))));
  }
  const modes = Object.entries(save.stats.byMode).map(([m, n]) => stat(n, `${plural(n, 'booster', 'boosters')} en mode ${({ authentic: 'authentique', unlimited: 'illimité', progression: 'progression', custom: 'personnalisé' })[m] || m}`));
  return [h('h2', {}, isPocket() ? 'Statistiques Pocket' : 'Statistiques'), h('div', { class: 'stats' }, stat(save.stats.packs, ['booster', 'boosters']), stat(save.stats.cards, ['carte', 'cartes']), modes), h('p', { class: 'note' }, 'Comparaison entre probabilités théoriques et vos ouvertures, avec intervalle de confiance de Wilson : un écart à l’intérieur de l’intervalle est normal.'), blocks.length ? blocks : h('p', { class: 'empty' }, 'Aucune ouverture pour l’instant.')];
});

// --- Succès (exclusivement virtuels) ---
const ACHIEVEMENTS = [
  ['first-pack', 'Premier booster', s => s.stats.packs >= 1],
  ['packs-10', '10 boosters', s => s.stats.packs >= 10],
  ['packs-100', '100 boosters', s => s.stats.packs >= 100],
  ['packs-1000', '1 000 boosters', s => s.stats.packs >= 1000],
  ['first-holo', 'Premier holo', s => Object.keys(s.collection).some(k => k.split('|')[1].startsWith('holo'))],
  ['first-hit', 'Première carte d’exception', s => s.openings.some(o => o.cards.some(([, , out]) => /group:(special-illustration|hyper|gold|mega-hyper|rainbow)|secret/.test(out)))],
  ['first-edition', 'Une 1re édition', s => Object.keys(s.collection).some(k => k.includes('1st-edition'))],
  ['sets-5', 'Cinq extensions commencées', s => new Set(Object.values(s.collection).map(e => e.setId)).size >= 5],
  ['cards-500', '500 cartes différentes', s => Object.keys(s.collection).length >= 500],
];
// Succès Pocket : propres à la collection Pocket (sauvegarde séparée).
const POCKET_ACHIEVEMENTS = [
  ACHIEVEMENTS[0], ACHIEVEMENTS[1], ACHIEVEMENTS[2], ACHIEVEMENTS[3],
  ['first-star', 'Première carte étoilée', s => s.openings.some(o => o.cards.some(([, , out]) => POCKET_STAR.has(out.split('-')[0])))],
  ['first-crown', 'Première carte Couronne', s => s.openings.some(o => o.cards.some(([, , out]) => out.split('-')[0] === 'UR'))],
  ['plus-one', 'Un booster +1', s => s.openings.some(o => o.packVariant === 'plus1')],
  ['rare-pack', 'Un booster rare', s => s.openings.some(o => /^(rare|themed)$/.test(o.packVariant || ''))],
  ACHIEVEMENTS[7], ACHIEVEMENTS[8],
];
const achievements = () => (isPocket() ? POCKET_ACHIEVEMENTS : ACHIEVEMENTS);
function unlockAchievements() {
  for (const [id, , test] of achievements()) if (!save.achievements[id] && test(save)) save.achievements[id] = { unlockedAt: new Date().toISOString() };
  persist();
}
route(/^#\/achievements$/, async () => [h('h2', {}, isPocket() ? 'Succès Pocket' : 'Succès'), h('p', { class: 'lead' }, 'Récompenses exclusivement virtuelles et gratuites.'), h('div', { class: 'grid' }, achievements().map(([id, label]) => {
  const u = save.achievements[id];
  return h('div', { class: `tile achv ${u ? '' : 'locked'}` }, h('div', { class: 'medal' }, u ? '★' : '?'), h('div', {}, h('strong', {}, label), h('small', { style: 'display:block' }, u ? `Obtenu le ${new Date(u.unlockedAt).toLocaleDateString('fr-FR')}` : 'À débloquer')));
}))]);

// Serveur d'images privé (Tailscale) : seule source des vrais boosters et logos ; même réglage que le reste de PokéSpheria.
// Pocket : source prioritaire des images des cartes (copie privée des images TCGdex), TCGdex sinon.
const SRV_TEXT = {
  jcc: { title: 'Vrais boosters', note: 'Les visuels officiels des boosters, les logos et le dos des cartes sont une copie privée sur votre serveur d’images (Tailscale) : ils ne sont jamais chargés depuis un site tiers. Sans ce serveur, le jeu affiche des boosters reconstitués. Le réglage est commun avec PokéSpheria.',
    ok: 'Connecté : les vrais boosters, logos et dos de cartes s’affichent.', none: 'Aucun serveur réglé sur cet appareil : boosters reconstitués.', unreachable: 'Serveur injoignable : vérifiez que Tailscale est connecté sur cet appareil et que le serveur est allumé. Boosters reconstitués en attendant.' },
  pocket: { title: 'Images des cartes', note: 'Les images des cartes Pocket s’affichent depuis la copie privée de votre serveur d’images (Tailscale) quand il répond, sinon depuis TCGdex. Les cartes sans image restent affichées sous forme de fiche. Les vrais boosters, les logos français des extensions et le dos des cartes viennent aussi de ce serveur (copie privée) ; sans lui, le jeu affiche des boosters reconstitués. Le réglage est commun avec le JCC et PokéSpheria.',
    ok: 'Connecté : les images des cartes viennent de votre serveur d’images.', none: 'Aucun serveur réglé sur cet appareil : images chargées depuis TCGdex.', unreachable: 'Serveur injoignable ou images Pocket absentes : vérifiez que Tailscale est connecté. Images chargées depuis TCGdex en attendant.' },
};
function serverPanel(pocket = false) {
  const text = SRV_TEXT[pocket ? 'pocket' : 'jcc'];
  const status = h('p', { class: 'srv-status', 'aria-live': 'polite' });
  const input = h('input', { type: 'url', inputmode: 'url', placeholder: 'https://machine.nom-du-reseau.ts.net', value: privateServer(), 'aria-label': 'Adresse HTTPS Tailscale du serveur d’images', class: 'srv-input' });
  const show = async () => {
    status.className = 'srv-status checking'; status.textContent = 'Test du serveur…';
    const st = !pocket ? await privateServerStatus() : !privateServer() ? 'none' : await checkPocketImages(undefined, { force: true }) ? 'ok' : 'unreachable';
    status.className = `srv-status ${st}`;
    status.textContent = text[st];
  };
  const save = () => {
    let base;
    try { base = setPrivateServer(input.value); } catch { toast('Impossible d’enregistrer le serveur sur cet appareil.'); return; }
    if (base === null) { toast('Adresse invalide : https://… .ts.net, sans chemin.'); return; }
    input.value = base; toast(base ? 'Serveur d’images enregistré.' : 'Serveur d’images retiré.'); show();
    rememberImageServer(base).catch(e => console.error(e)); // gardé dans le compte : les autres appareils le reprennent
    if (pocket) { usePrivatePocketImages(); checkPocketVisuals(undefined, { force: true }); }
    applyRealCardBack(undefined, pocket ? 'pocket' : 'jcc');
  };
  show();
  return h('div', { class: 'panel' }, h('h3', { style: 'margin-top:0' }, text.title),
    h('p', { class: 'note' }, text.note),
    h('div', { class: 'row srv-row' }, input, h('button', { class: 'cta alt', onclick: save }, 'Enregistrer'), h('button', { class: 'cta alt', onclick: show }, 'Tester')),
    status);
}
// Réinitialisation d'une collection : l'ancienne sauvegarde reste sur cet appareil pour pouvoir annuler.
const backupKey = g => `${GAMES[g].key}.avant-reinitialisation`;
function readBackup(g) { try { const b = JSON.parse(localStorage.getItem(backupKey(g)) || 'null'); return b?.schema && saveGame(b) === g ? b : null; } catch { return null; } }
function resetPanel(game) {
  const label = game === 'pocket' ? 'Pocket' : 'du JCC physique';
  const backup = readBackup(game);
  const reset = () => {
    const online = cloud.status === 'ok' ? ', sur cet appareil et dans la sauvegarde en ligne (tous vos appareils)' : '';
    if (!confirm(`Réinitialiser la collection ${label} ?\n\nCartes, ouvertures, statistiques, succès et classeurs de cette collection seront effacés${online}. Les réglages sont gardés.\n\nVous pourrez annuler depuis cet appareil.`)) return;
    try { localStorage.setItem(backupKey(game), JSON.stringify(saves[game])); }
    catch { if (!confirm('Impossible de garder une copie pour annuler (mémoire de l’appareil pleine). Réinitialiser quand même ? Exportez d’abord la collection si vous voulez la garder.')) return; }
    saves[game] = resetSave(saves[game]); grantDailyPacks(saves[game], today());
    if (G.id === game) save = saves[game];
    persist(); scheduleSync(0); toast('Collection réinitialisée.'); render();
  };
  const undo = () => {
    const b = readBackup(game); if (!b) return;
    saves[game] = reviveSave(b, saves[game]);
    if (G.id === game) save = saves[game];
    persist(); scheduleSync(0);
    try { localStorage.removeItem(backupKey(game)); } catch {}
    toast('Réinitialisation annulée : la collection est revenue.'); render();
  };
  return h('div', { class: 'panel' }, h('h3', { style: 'margin-top:0' }, 'Recommencer'),
    h('p', { class: 'note' }, `Repartir d’une collection ${label} vide. L’autre collection n’est pas touchée.`),
    h('div', { class: 'row' }, h('button', { class: 'icon-btn danger', onclick: reset }, 'Réinitialiser la collection…'),
      backup ? h('button', { class: 'icon-btn', onclick: undo }, `Annuler la réinitialisation (${backup.stats?.packs || 0} ${plural(backup.stats?.packs || 0, 'booster', 'boosters')})`) : null));
}
route(/^#\/settings$/, async () => {
  // Mode de jeu : propre à chaque collection ; thème et animations : communs aux deux jeux.
  const COMMON = new Set(['theme', 'skipAnimations']);
  const target = k => (COMMON.has(k) ? prefs() : save.settings);
  const set = (k, v) => { target(k)[k] = v; if(k==='skipAnimations')document.documentElement.classList.toggle('club-still',!!v); persist(); };
  const radio = (k, opts) => h('div', { class: 'seg', role: 'radiogroup' }, opts.map(([v, l]) => h('button', { 'aria-pressed': String(target(k)[k] === v), onclick: e => { set(k, v); if (k === 'theme') location.reload(); for (const b of e.target.parentNode.children) b.setAttribute('aria-pressed', String(b === e.target)); } }, l)));
  const game = G.id;
  const fileInput = h('input', { type: 'file', accept: 'application/json', hidden: true, onchange: async e => { try { const restored = await importSave(await e.target.files[0].text(), { game }); saves[game] = restored; if (G.id === game) save = restored; persist(); toast('Collection restaurée et vérifiée.'); render(); } catch (err) { toast(`Restauration refusée : ${err.message}`); } } });
  const integrity = verifyIntegrity(save);
  const hitIds = isPocket() ? [...POCKET_STAR].flatMap(r => [r, ...Array.from({ length: 6 }, (_, i) => `${r}-${i + 1}`)]) : ['group:double-rare', 'group:ultra-rare', 'group:illustration-rare', 'group:special-illustration-rare', 'group:hyper-rare', 'group:mega-hyper-rare', 'group:pokemon-v', 'group:pokemon-vmax', 'group:gold-rare', 'group:rainbow-rare', 'other-hits', 'rare-holo', 'ultra', 'secret', 'lvx', 'legend', 'prime'];
  return [h('h2', {}, isPocket() ? 'Paramètres · Pocket' : 'Paramètres'),
    h('div', { class: 'panel' }, h('h3', { style: 'margin-top:0' }, 'Mode de jeu'), radio('mode', [['authentic', 'Authentique'], ['unlimited', 'Illimité'], ['progression', 'Progression'], ['custom', 'Personnalisé']]),
      h('p', { class: 'note' }, 'Authentique et illimité utilisent les mêmes probabilités documentées (l’illimité ne compte pas les boosters). Progression : boosters gratuits rechargés chaque jour. Personnalisé : multiplicateurs par issue, sans jamais modifier le référentiel ; ces ouvertures sont séparées dans les statistiques.')),
    save.settings.mode === 'custom' ? h('div', { class: 'panel' }, h('h3', { style: 'margin-top:0' }, 'Taux personnalisés'), h('label', {}, isPocket() ? 'Multiplicateur des cartes étoilées, chromatiques et Couronne ' : 'Multiplicateur des cartes d’exception (rare, holo et mieux) ', h('input', { type: 'number', min: 0, max: 50, step: 0.5, value: save.settings.customHitBoost ?? 1, onchange: e => { const v = Math.max(0, Math.min(50, +e.target.value || 1)); save.settings.customHitBoost = v; save.settings.customWeights = Object.fromEntries(hitIds.map(k => [k, v])); persist(); } }))) : null,
    h('div', { class: 'panel' }, h('h3', { style: 'margin-top:0' }, 'Affichage'), radio('theme', [['auto', 'Comme PokéSpheria'], ['light', 'Clair'], ['dark', 'Sombre']]),
      h('p', {}, h('label', {}, h('input', { type: 'checkbox', checked: prefs().skipAnimations, onchange: e => set('skipAnimations', e.target.checked) }), ' Passer les animations d’ouverture')),
      isPocket() ? h('p', { class: 'note' }, 'Thème et animations sont communs aux collections JCC et Pocket.') : null),
    serverPanel(isPocket()),
    h('div', { class: 'panel' }, h('h3', { style: 'margin-top:0' }, isPocket() ? 'Sauvegarde de la collection Pocket' : 'Sauvegarde'), h('p', { class: 'note' }, `Sauvegarde automatique après chaque ouverture, sur cet appareil et en ligne avec votre compte PokéSpheria. Intégrité de l’historique : ${integrity.ok ? 'vérifiée' : `${integrity.problems.length} ${plural(integrity.problems.length, 'écart', 'écarts')}`}. ${isPocket() ? 'Fichier distinct de celui du JCC physique : chaque collection refuse le fichier de l’autre.' : 'Collections JCC et Pocket sauvegardées séparément.'}`),
      h('p', { class: 'cloud-status', 'aria-live': 'polite', 'data-state': cloud.status }, cloudLine()),
      h('div', { class: 'row' }, h('button', { class: 'cta alt', onclick: async () => { const blob = new Blob([await exportSave(save)], { type: 'application/json' }); const a = h('a', { href: URL.createObjectURL(blob), download: `pokespheria-collection-virtuelle${isPocket() ? '-pocket' : ''}-${today()}.json` }); a.click(); URL.revokeObjectURL(a.href); } }, 'Exporter'), h('button', { class: 'icon-btn', onclick: () => fileInput.click() }, 'Restaurer…'), fileInput,
        hasSession() ? h('button', { class: 'icon-btn', onclick: () => { cloud.status = 'waiting'; showCloud(); syncNow(); } }, 'Synchroniser') : h('a', { class: 'icon-btn', href: '../' }, 'Se connecter dans PokéSpheria'))),
    resetPanel(game),
    h('p', { class: 'note' }, isPocket()
      ? `Moteur ${ENGINE_VERSION}. Sources : Vociferix/ptcgp-data (MIT, révision eb6ce58 : taux affichés dans le jeu, retranscrits par la communauté, non officiels), TCGdex (MIT) pour les noms français et les images (copie privée sur votre serveur d’images quand il est réglé). Pokémon et les noms associés sont des marques de leurs détenteurs ; projet privé non commercial.`
      : `Moteur ${ENGINE_VERSION}. Sources : TCGdex (MIT), Poké Life (CC BY 4.0), recherche de composition documentée. Pokémon et les noms associés sont des marques de leurs détenteurs ; projet privé non commercial.`)];
});

// Bandeau, onglets et dos des cartes du jeu courant (les onglets gardent leur chemin, préfixé par #/pocket en Pocket).
const SUBTITLE = { jcc: 'Boosters du JCC physique · usage privé, gratuit', pocket: 'Boosters de TCG Pocket · usage privé, gratuit' };
function updateChrome() {
  $('.club-settings').href=href('/settings');
  const sub = $('#title .sub');
  if (sub) sub.textContent = SUBTITLE[G.id];
  document.title = `PokéSpheria · Booster Club${isPocket() ? ' Pocket' : ''}`;
  document.documentElement.classList.toggle('game-pocket', isPocket());
  for (const a of document.querySelectorAll('nav.tabs a')) { a.dataset.path ??= a.getAttribute('href').slice(1) || '/'; a.setAttribute('href', href(a.dataset.path)); }
  for (const a of document.querySelectorAll('.game-switch a')) if (a.dataset.game === G.id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  // Vrai dos copié sur le serveur privé : celui du JCC physique, ou celui de TCG Pocket.
  document.documentElement.classList.remove('real-back'); document.documentElement.style.removeProperty('--cback-img');
  applyRealCardBack(undefined, G.id);
}

let vtCount = 0, pocketWaited = false;
async function render() {
  const full = location.hash || '#/';
  const pm = full.match(/^#\/pocket(?=\/|$)/);
  const gid = pm ? 'pocket' : 'jcc';
  if (G.id !== gid || !document.documentElement.dataset.game) {
    G = GAMES[gid]; save = getSave(gid); document.documentElement.dataset.game = gid;
    updateChrome();
    await resumeInterrupted().catch(e => console.error(e));
  }
  // Première page Pocket : laisse au serveur d'images un court délai pour répondre (illustrations des boosters).
  if (pm && !pocketWaited) { pocketWaited = true; await Promise.race([Promise.all([checkPocketImages(), checkPocketVisuals()]), new Promise(r => setTimeout(r, 1500))]); }
  const hash = pm ? `#${full.slice(pm[0].length) || '/'}` : full;
  document.documentElement.classList.toggle('club-still',!!prefs().skipAnimations);
  for (const a of document.querySelectorAll('.game-switch a')) {
    const prefix=GAMES[a.dataset.game].prefix;
    a.href='#'+(hash.startsWith('#/mysteries')?prefix+'/mysteries':prefix||'/');
  }
  const home = href('/');
  for (const a of document.querySelectorAll('nav.tabs a')) { const t = a.getAttribute('href'); a.toggleAttribute('aria-current', full === t || (a.dataset.path==='/eras' && /^#\/(era|set|summary|reveal)(\/|$)/.test(hash)) || (t !== home && full.startsWith(t))); }
  for (const a of document.querySelectorAll('nav.tabs a[aria-current]')) a.setAttribute('aria-current', 'page');
  for (const [re, fn] of routes) {
    const m = hash.match(re);
    if (!m) continue;
    try {
      const nodes = await fn(m);
      if (location.hash === full || (!location.hash && full === '#/')) {
        const swap = () => { view.replaceChildren(...[nodes].flat(Infinity).filter(Boolean)); window.scrollTo(0, 0); };
        // Transition animée entre les pages (le booster choisi glisse d'une page à l'autre) quand le navigateur le permet.
        if (hash!=='#/reveal' && document.startViewTransition && view.childElementCount && !prefs().skipAnimations && !reducedMotion() && !document.querySelector('.op-ov')) {
          // Une transition qui en interrompt une autre : la classe reste tant qu'au moins une est en cours.
          vtCount++; document.documentElement.classList.add('vt-running');
          const vt = document.startViewTransition(swap);
          vt.ready.catch(() => {}); // transition abandonnée (ex. rotation de l'écran) : la page est quand même affichée
          vt.finished.catch(() => {}).finally(() => { if (--vtCount === 0) document.documentElement.classList.remove('vt-running'); });
          await vt.updateCallbackDone.catch(() => {});
        } else swap();
        if (pm) usePrivatePocketImages();
      }
    } catch (e) { console.error(e); view.replaceChildren(h('p', { class: 'empty' }, `Chargement impossible : ${e.message}`)); window.scrollTo(0, 0); }
    return;
  }
  location.hash = href('/');
}

addEventListener('hashchange', render);
render(); // choisit le jeu d'après l'adresse, reprend une ouverture interrompue, puis affiche la page
