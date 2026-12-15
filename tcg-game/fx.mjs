// Packaging des boosters, effet d'ouverture et animation d'ajout des nouvelles cartes à la collection.
// Visuels 100 % originaux (CSS/SVG) : aucun visuel officiel de booster n'est reproduit. Seules l'illustration
// d'une carte de l'extension (déjà affichée par le jeu) et le logo de l'extension servent d'habillage.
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
const markAdded = card => { if (card.classList.contains('added')) return; card.classList.add('added'); card.append(h('span', { class: 'added-tag' }, '✓ Ajoutée')); };
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Couleurs par ère (inspirées de l'époque, sans reprendre de visuel) ; légère variation par extension.
const ERA = {
  wotc: ['#1f4fbf', '#f4c430', 'Wizards'], lc: ['#23307f', '#d9b44a', 'Legendary'], ecard: ['#0f6b5c', '#8fe3c4', 'e-Card'],
  ex: ['#8e1b2d', '#f5a524', 'EX'], dp: ['#262c6e', '#8fb4ff', 'Diamant & Perle'], bwxy: ['#1b2433', '#9fb6d8', 'Noir & Blanc · XY'],
  sm: ['#d4561a', '#ffd27a', 'Soleil & Lune'], swsh: ['#4d23ad', '#e23a8c', 'Épée & Bouclier'], sv: ['#5a1fae', '#f0592a', 'Écarlate & Violet'],
};
const hash = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
export const eraLabel = profile => ERA[profile]?.[2] || '';

// Bord déchiré commun à la bande supérieure et au corps du booster (dents régulières, légèrement aléatoires).
function tearEdge(seed, y = 13) {
  const pts = [];
  let r = hash(seed);
  for (let x = 0; x <= 100; x += 5) { r = (r * 1103515245 + 12345) >>> 0; pts.push([x, y + ((x / 5) % 2 ? 1.6 : -1.2) + ((r % 100) / 100 - .5)]); }
  return pts;
}
const poly = pts => `polygon(${pts.map(([x, y]) => `${x}% ${y.toFixed(2)}%`).join(',')})`;

// Rang des raretés pour choisir les Pokémon mis en avant sur le packaging.
const ART_RANK = [[/Special illustration/i, 9], [/^Illustration rare/i, 8], [/Hyper|Secret|Gold|Rainbow/i, 6], [/Ultra|VMAX|VSTAR|EX|GX|LV\.X|LEGEND|PRIME|Star|Holo Rare V|ex$/i, 5], [/Holo|Double/i, 4], [/Rare/i, 2]];
const artRank = r => (ART_RANK.find(([re]) => re.test(r || '')) || [null, 0])[1];

/** Choisit jusqu'à `max` cartes Pokémon illustrées, les plus marquantes de l'extension, sans doublon de Pokémon. */
export function featuredCards(set, max = 3) {
  const cands = (set.cards || []).filter(c => c._img && c.category === 'Pokemon' && artRank(c.rarity) >= 2);
  cands.sort((a, b) => artRank(b.rarity) - artRank(a.rarity) || hash(set.id + a.id) - hash(set.id + b.id));
  const seen = new Set(); const out = [];
  for (const c of cands) { const k = (c.dexId || [])[0] ?? c.name?.en; if (seen.has(k)) continue; seen.add(k); out.push(c); if (out.length >= max) break; }
  return out;
}

/**
 * Booster original : ruban crénelé, film métallisé coloré selon l'ère, logo de l'extension, fenêtre d'illustration.
 * @param {{setId:string,title:string,logo?:string|null,art?:string|null,profile?:string,packSize?:number,size?:'lg'|'sm'}} o
 */
export function packEl(o) {
  const [a, b] = ERA[o.profile] || ['#1f4fbf', '#76cfff'];
  const shift = (hash(o.setId) % 50) - 25;
  const edge = tearEdge(o.setId);
  const face = () => h('div', { class: 'pk-face' },
    h('div', { class: 'pk-foil' }), h('div', { class: 'pk-crimp t' }),
    h('div', { class: 'pk-head' }, o.logo ? h('img', { class: 'pk-logo', src: o.logo, alt: '', onerror: e => { e.target.replaceWith(h('b', { class: 'pk-name' }, o.title)); } }) : h('b', { class: 'pk-name' }, o.title)),
    h('div', { class: 'pk-window' }, o.art ? h('div', { class: 'pk-art', style: `background-image:url("${encodeURI(o.art)}")` }) : h('div', { class: 'pk-emblem' })),
    h('div', { class: 'pk-band' }, h('span', {}, 'BOOSTER'), h('small', {}, [o.packSize ? `${o.packSize} cartes` : null, eraLabel(o.profile)].filter(Boolean).join(' · '))),
    h('div', { class: 'pk-crimp b' }));
  const strip = h('div', { class: 'pk-part pk-strip', style: `clip-path:${poly([[0, 0], [100, 0], ...edge.slice().reverse()])}` }, face());
  const rest = h('div', { class: 'pk-part pk-rest', style: `clip-path:${poly([...edge, [100, 100], [0, 100]])}` }, face());
  return h('div', { class: `pk ${o.size || 'lg'}`, style: `--pa:${a};--pb:${b};--shift:${shift}deg`, 'data-set': o.setId },
    rest, strip, h('div', { class: 'pk-tearline', style: `top:${edge[0][1]}%` }), h('div', { class: 'pk-gloss' }));
}

/**
 * Scène d'ouverture plein écran. L'utilisateur déchire le haut du booster (glisser, toucher, Entrée ou bouton) ;
 * « Passer » termine immédiatement. Les cartes sont déjà tirées et sauvegardées avant cette scène.
 * @returns {Promise<void>}
 */
export function playOpening({ pack, count = 1, skip = false }) {
  if (skip || reducedMotion()) return Promise.resolve();
  return new Promise(resolve => {
    let done = false, torn = false;
    const big = pack.cloneNode(true);
    big.classList.remove('sm'); big.classList.add('lg', 'pk-live');
    big.tabIndex = 0; big.setAttribute('role', 'button'); big.setAttribute('aria-label', 'Déchirer le haut du booster');
    const ghosts = Array.from({ length: Math.min(count, 6) - 1 }, (_, i) => { const g = pack.cloneNode(true); g.classList.remove('sm'); g.classList.add('lg', 'pk-ghost'); g.style.setProperty('--i', i + 1); return g; });
    const cards = h('div', { class: 'op-cards' }, Array.from({ length: 5 }, (_, i) => h('div', { class: 'op-back', style: `--i:${i}` })));
    const burst = h('div', { class: 'op-burst' });
    const stage = h('div', { class: 'op-stage' }, ghosts.reverse(), h('div', { class: 'op-holder' }, cards, big), burst,
      count > 1 ? h('span', { class: 'op-count' }, `×${count}`) : null);
    const hint = h('p', { class: 'op-hint' }, count > 1 ? `Déchirez le haut du booster pour ouvrir les ${count} boosters` : 'Glissez le long du haut du booster pour le déchirer, ou touchez-le');
    const tearBtn = h('button', { class: 'cta alt', onclick: () => tear() }, 'Déchirer');
    const skipBtn = h('button', { class: 'icon-btn', onclick: () => finish() }, 'Passer');
    const ov = h('div', { class: 'op-ov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Ouverture du booster' }, stage, hint, h('div', { class: 'row op-actions' }, tearBtn, skipBtn));
    document.body.append(ov);
    requestAnimationFrame(() => ov.classList.add('in'));
    big.focus({ preventScroll: true });
    const finish = () => { if (done) return; done = true; removeEventListener('keydown', onKey); ov.classList.add('out'); setTimeout(() => { ov.remove(); resolve(); }, 220); };
    const onKey = e => { if (e.key === 'Escape') finish(); else if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === big) { e.preventDefault(); tear(); } };
    addEventListener('keydown', onKey);
    // Geste : glisser horizontalement sur le haut du booster ; la ligne de déchirure suit le doigt.
    let start = null;
    big.addEventListener('pointerdown', e => { if (torn) return; start = { x: e.clientX, y: e.clientY, w: big.getBoundingClientRect().width }; big.setPointerCapture?.(e.pointerId); });
    big.addEventListener('pointermove', e => { if (!start || torn) return; const p = Math.min(1, Math.abs(e.clientX - start.x) / start.w); big.style.setProperty('--tear', p.toFixed(3)); if (p > .55) tear(); });
    big.addEventListener('pointerup', e => { if (!start || torn) return; const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y); start = null; if (moved < 8) tear(); else big.style.setProperty('--tear', '0'); });
    big.addEventListener('pointercancel', () => { start = null; big.style.setProperty('--tear', '0'); });
    async function tear() {
      if (torn || done) return; torn = true;
      tearBtn.disabled = true; hint.textContent = count > 1 ? `Ouverture de ${count} boosters…` : 'Ouverture…';
      big.style.setProperty('--tear', '1');
      stage.classList.add('torn'); await wait(420);
      stage.classList.add('burst'); await wait(380);
      stage.classList.add('rise'); await wait(count > 1 ? 900 : 780);
      finish();
    }
  });
}

/**
 * Animation de fin d'ouverture : chaque nouvelle carte visible s'envole vers la collection, le compteur et la
 * progression de l'extension avancent. Les cartes hors écran sont comptées sans animation.
 * @param {{dock:HTMLElement, cards:HTMLElement[], before:number, after:number, total:number, skip?:boolean}} o
 */
export async function animateCollectionAdd({ dock, cards, before, after, total, skip = false }) {
  const bar = dock.querySelector('.dock-bar i'), count = dock.querySelector('.dock-count'), plus = dock.querySelector('.dock-plus');
  const show = (owned, added) => {
    bar.style.width = `${(100 * owned / Math.max(1, total)).toFixed(1)}%`;
    count.textContent = `${owned} / ${total} cartes différentes`;
    plus.textContent = `+${added}`;
  };
  const finalize = () => { show(after, cards.length); for (const c of cards) markAdded(c); dock.classList.add('done'); };
  show(before, 0);
  if (skip || reducedMotion() || !cards.length) { finalize(); return; }
  let stop = false;
  const skipBtn = dock.querySelector('.dock-skip');
  if (skipBtn) { skipBtn.hidden = false; skipBtn.onclick = () => { stop = true; }; }
  const vh = innerHeight;
  const visible = cards.filter(c => { const r = c.getBoundingClientRect(); return r.bottom > 0 && r.top < vh && r.width > 0; }).slice(0, 30);
  const step = Math.max(70, Math.min(200, 2600 / Math.max(1, visible.length)));
  await wait(450);
  let added = 0;
  const flights = [];
  for (const card of visible) {
    if (stop) break;
    const from = card.getBoundingClientRect(), to = dock.querySelector('.dock-icon').getBoundingClientRect();
    const ghost = card.cloneNode(true);
    ghost.classList.add('fly'); ghost.removeAttribute('aria-label');
    Object.assign(ghost.style, { position: 'fixed', left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px`, margin: 0, zIndex: 60, pointerEvents: 'none' });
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
}

/** Bandeau « collection » de l'écran de fin, cible des cartes qui s'envolent. */
export function collectionDock({ title, href }) {
  return h('div', { class: 'dock', role: 'status', 'aria-live': 'polite' },
    h('a', { class: 'dock-icon', href, 'aria-label': `Ouvrir la collection ${title}` },
      h('span', { class: 'binder', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), h('span', { class: 'dock-plus' }, '+0')),
    h('div', { class: 'dock-info' }, h('strong', {}, `Collection · ${title}`), h('div', { class: 'progress dock-bar' }, h('i')), h('small', { class: 'dock-count' })),
    h('button', { class: 'icon-btn dock-skip', hidden: true }, 'Passer'));
}
