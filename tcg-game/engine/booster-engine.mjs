// Moteur de simulation des boosters physiques — PokéSpheria, jeu de collection virtuelle privé.
// Entièrement piloté par les données (data/tcg-game/boosters/sets/<id>.json) : aucune probabilité codée ici.
// Module ES sans dépendance, identique dans le navigateur et sous Node (tests statistiques).

// « community » : taux affichés dans un jeu numérique (TCG Pocket), retranscrits par la communauté ; jamais présentés comme officiels.
export const RELIABILITY = ['official', 'reconstructed', 'community', 'observed', 'statistical', 'market', 'hypothesis', 'unknown'];
export const ENGINE_VERSION = '1.1.0'; // 1.1 : variantes de booster (Pocket) ; tirages physiques identiques à 1.0

// --- Générateur pseudo-aléatoire --------------------------------------------------------------
// sfc32 initialisé par xmur3 : rapide, période ~2^128, reproductible à partir d'une graine texte.
function xmur3(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; };
}
function sfc32(a, b, c, d) {
  return () => {
    a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
}
/** Graine texte → générateur déterministe ; sans graine → graine cryptographique (consignée dans le résultat). */
export function createRng(seed) {
  if (seed === undefined || seed === null) {
    const buf = new Uint32Array(4);
    globalThis.crypto.getRandomValues(buf);
    seed = [...buf].map(x => x.toString(16).padStart(8, '0')).join('');
  }
  const s = xmur3(String(seed));
  const rnd = sfc32(s(), s(), s(), s());
  for (let i = 0; i < 12; i++) rnd(); // brassage initial
  rnd.seed = String(seed);
  return rnd;
}

// --- Tirage -----------------------------------------------------------------------------------
function pickWeighted(outcomes, weights, rng) {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < outcomes.length; i++) { r -= weights[i]; if (r < 0) return outcomes[i]; }
  return outcomes[outcomes.length - 1];
}

/**
 * Poids effectifs d'un emplacement. Le mode personnalisé applique des multiplicateurs par issue,
 * sans jamais modifier la définition historique ; la renormalisation garde la composition du booster.
 */
export function slotWeights(slot, custom) {
  return slot.outcomes.map(o => Math.max(0, o.weight * (custom?.[`${slot.id}/${o.id}`] ?? custom?.[o.id] ?? 1)));
}

/**
 * Variantes d'un booster : la plupart des définitions n'en ont qu'une (ses emplacements) ; un booster TCG Pocket
 * en a plusieurs (normal, +1, rare…), tirées d'abord selon leur poids, chacune avec ses propres emplacements.
 */
export const packVariants = spec => spec.variants || [{ id: null, weight: 1, slots: spec.slots }];

/**
 * Ouvre un booster. Ne peut renvoyer qu'un couple carte|variante présent dans les lots de la définition.
 * @returns {{setId, edition, packVariant, seed, cards: Array<{key, cardId, variant, slot, outcome, reliability}>, basis}}
 */
export function openPack(def, { edition, rng, custom } = {}) {
  const ed = edition || Object.keys(def.editions)[0];
  const spec = def.editions[ed];
  if (!spec) throw new Error(`Édition indisponible : ${ed}`);
  rng ||= createRng();
  const cards = [];
  let basis = custom ? 'custom' : 'authentic';
  // Sans variantes, aucun tirage supplémentaire : la suite aléatoire des boosters physiques reste inchangée.
  const variants = packVariants(spec);
  const chosen = variants.length > 1 ? pickWeighted(variants, variants.map(v => v.weight), rng) : variants[0];
  for (const slot of chosen.slots) {
    const weights = slotWeights(slot, custom);
    const seen = new Set();
    for (let n = 0; n < slot.count; n++) {
      const outcome = pickWeighted(slot.outcomes, weights, rng);
      let key;
      if (slot.unique && outcome.pool.length > slot.count) {
        // Tirage sans remise dans l'emplacement (pas de doublon parmi les communes d'un même booster).
        do { key = outcome.pool[Math.floor(rng() * outcome.pool.length)]; } while (seen.has(key));
      } else {
        key = outcome.pool[Math.floor(rng() * outcome.pool.length)];
      }
      seen.add(key);
      const [cardId, variant] = key.split('|');
      cards.push({ key, cardId, variant, slot: slot.id, outcome: outcome.id, reliability: outcome.reliability });
      if (outcome.reliability === 'hypothesis' && basis === 'authentic') basis = 'hypothetical';
    }
  }
  return { setId: def.setId, edition: ed, ...(chosen.id ? { packVariant: chosen.id } : {}), seed: rng.seed, engine: ENGINE_VERSION, cards, basis };
}

// --- Probabilités théoriques ------------------------------------------------------------------
/** Catégorie d'un taux individuel déduit d'une issue (répartition uniforme dans l'issue). */
export function cardRateCategory(outcomeReliability) {
  if (outcomeReliability === 'hypothesis' || outcomeReliability === 'unknown') return 'unknown';
  if (outcomeReliability === 'community') return 'community'; // taux par carte donnés directement par la source
  return 'statistical';
}

/**
 * Pour chaque couple carte|variante : nombre moyen par booster, probabilité d'au moins un exemplaire,
 * détail par emplacement. Emplacements supposés indépendants entre eux (hypothèse documentée) ;
 * dans un emplacement « unique » de k cartes tirées sans remise dans n, P = k/n exactement.
 */
export function expectedRates(def, { edition, custom } = {}) {
  const ed = edition || Object.keys(def.editions)[0];
  const out = new Map();
  // Plusieurs variantes : emplacements indépendants à variante fixée, puis mélange pondéré par la fréquence des variantes.
  const variants = packVariants(def.editions[ed]);
  const vTotal = variants.reduce((a, v) => a + v.weight, 0);
  for (const variant of variants) {
    const vw = variant.weight / vTotal;
    const local = new Map();
    for (const slot of variant.slots) {
      const weights = slotWeights(slot, custom);
      const total = weights.reduce((a, b) => a + b, 0);
      slot.outcomes.forEach((o, i) => {
        const w = weights[i] / total;
        const n = o.pool.length;
        for (const key of o.pool) {
          let mean, pSlot;
          if (slot.unique && slot.outcomes.length === 1 && n > slot.count) { mean = slot.count / n; pSlot = mean; }
          else { const p = w / n; mean = slot.count * p; pSlot = 1 - (1 - p) ** slot.count; }
          const e = local.get(key) || { mean: 0, pNone: 1, slots: {}, reliability: 'official' };
          e.mean += mean; e.pNone *= (1 - pSlot);
          e.slots[slot.id] = (e.slots[slot.id] || 0) + pSlot;
          if (RELIABILITY.indexOf(o.reliability) > RELIABILITY.indexOf(e.reliability)) e.reliability = o.reliability;
          local.set(key, e);
        }
      });
    }
    for (const [key, l] of local) {
      const e = out.get(key) || { mean: 0, pAtLeastOne: 0, slots: {}, reliability: 'official', category: 'statistical' };
      e.mean += vw * l.mean; e.pAtLeastOne += vw * (1 - l.pNone);
      for (const [sid, p] of Object.entries(l.slots)) e.slots[sid] = (e.slots[sid] || 0) + vw * p;
      if (RELIABILITY.indexOf(l.reliability) > RELIABILITY.indexOf(e.reliability)) e.reliability = l.reliability;
      e.category = cardRateCategory(e.reliability);
      out.set(key, e);
    }
  }
  for (const e of out.values()) e.packsForOne = e.pAtLeastOne > 0 ? 1 / e.pAtLeastOne : null;
  return out;
}

/** Contrôle de cohérence d'une définition : poids, lots non vides, taille du booster. */
export function validateDefinition(def) {
  const problems = [];
  for (const [ed, spec] of Object.entries(def.editions)) {
    const variants = packVariants(spec);
    if (spec.variants) {
      const vs = variants.reduce((a, v) => a + v.weight, 0);
      if (Math.abs(vs - 1) > 1e-9) problems.push(`${ed} : somme des variantes ${vs}`);
    }
    for (const variant of variants) {
      const at = variant.id ? `${ed}/${variant.id}` : ed;
      let size = 0;
      for (const slot of variant.slots) {
        size += slot.count;
        const sum = slot.outcomes.reduce((a, o) => a + o.weight, 0);
        if (Math.abs(sum - 1) > 1e-4) problems.push(`${at}/${slot.id} : somme des poids ${sum}`);
        for (const o of slot.outcomes) {
          if (!(o.weight >= 0)) problems.push(`${at}/${slot.id}/${o.id} : poids invalide`);
          if (!o.pool.length) problems.push(`${at}/${slot.id}/${o.id} : lot vide`);
          if (!RELIABILITY.includes(o.reliability)) problems.push(`${at}/${slot.id}/${o.id} : fiabilité inconnue`);
        }
      }
      if (size > def.packSize) problems.push(`${at} : ${size} cartes pour un booster de ${def.packSize}`);
    }
  }
  return problems;
}
