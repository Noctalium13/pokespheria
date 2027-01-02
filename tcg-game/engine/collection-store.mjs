// Logique de la collection virtuelle, indépendante du stockage (testable sous Node).
// Totalement séparée des collections physique, Pocket et Live : espace de noms et clé de stockage propres.
// Chaque ouverture porte un identifiant d'opération unique : la rejouer n'a aucun effet (idempotence),
// ce qui protège contre les doubles enregistrements, les reprises après coupure et la synchronisation multi-appareils.

export const STORE_SCHEMA = 'pokespheria.tcg-game.save/1';
export const STORAGE_KEY = 'pokespheria.tcgGame.v1'; // ne partage aucune clé avec living_dex_* ni les modules TCG existants
// Collection virtuelle TCG Pocket : sauvegarde distincte (autre clé, champ game), jamais mélangée à celle du JCC physique.
export const POCKET_STORAGE_KEY = 'pokespheria.tcgGame.pocket.v1';
export const GAMES = ['jcc', 'pocket'];
/** Jeu d'une sauvegarde : les sauvegardes antérieures au champ `game` sont celles du JCC physique. */
export const saveGame = save => save?.game || 'jcc';

export function emptySave(game = 'jcc') {
  return { schema: STORE_SCHEMA, ...(game !== 'jcc' ? { game } : {}), collection: {}, openings: [], appliedOps: {}, pending: [], favorites: {}, binders: [], achievements: {}, settings: { mode: 'authentic', skipAnimations: false, theme: 'auto', dailyFreePacks: 6 }, stats: { packs: 0, cards: 0, byMode: {} }, progression: { tokens: 6, lastGrant: null }, updatedAt: null };
}

/** Prépare une ouverture : l'identifiant est créé AVANT le tirage et conservé si l'application s'interrompt. */
export function newOperationId() {
  return globalThis.crypto.randomUUID();
}

/**
 * Applique une ouverture (idempotent). Retourne {applied, newCards, duplicates}.
 * opening = {opId, setId, edition, mode, basis, seed, engine, dataVersion, cards:[{key,cardId,variant,slot,outcome,reliability}], openedAt}
 */
export function applyOpening(save, opening) {
  if (!opening?.opId) throw new Error('opId requis');
  if (save.appliedOps[opening.opId]) return { applied: false, newCards: [], duplicates: [] };
  const newCards = [], duplicates = [];
  for (const c of opening.cards) {
    const entry = save.collection[c.key] || (save.collection[c.key] = { qty: 0, first: opening.openedAt, setId: opening.setId });
    if (entry.qty === 0) newCards.push(c.key); else duplicates.push(c.key);
    entry.qty += 1;
  }
  save.openings.push({ opId: opening.opId, setId: opening.setId, edition: opening.edition, ...(opening.packVariant ? { packVariant: opening.packVariant } : {}), mode: opening.mode, ...(opening.mode==="puzzle" ? {durationMs:opening.durationMs} : {}), basis: opening.basis, seed: opening.seed, engine: opening.engine, dataVersion: opening.dataVersion, openedAt: opening.openedAt, cards: opening.cards.map(c => [c.key, c.slot, c.outcome]) });
  save.appliedOps[opening.opId] = opening.openedAt;
  save.pending.push(opening.opId); // file d'attente de synchronisation
  save.stats.cards += opening.cards.length;
  if (!["mystery","puzzle"].includes(opening.mode)) {
    save.stats.packs += 1;
    save.stats.byMode[opening.mode] = (save.stats.byMode[opening.mode] || 0) + 1;
  }
  save.updatedAt = opening.openedAt;
  return { applied: true, newCards, duplicates };
}

/** Reconstruit la collection à partir de l'historique (contrôle d'intégrité et restauration). */
export function rebuildFromHistory(save) {
  const fresh = emptySave(saveGame(save));
  fresh.settings = save.settings; fresh.favorites = save.favorites; fresh.binders = save.binders; fresh.achievements = save.achievements; fresh.progression = save.progression;
  if (save.epoch) { fresh.epoch = save.epoch; fresh.resetAt = save.resetAt; }
  for (const o of [...save.openings].sort((a, b) => a.openedAt.localeCompare(b.openedAt) || a.opId.localeCompare(b.opId))) {
    applyOpening(fresh, { ...o, cards: o.cards.map(([key, slot, outcome]) => ({ key, slot, outcome })) });
  }
  if (save.puzzles) {
    for (const [id,state] of Object.entries(save.puzzles)) {
      if (!fresh.appliedOps[["puzzle",saveGame(save),id,state.round].join(":")]) (fresh.puzzles ??= {})[id] = structuredClone(state);
    }
  }
  fresh.pending = save.pending.filter(id => fresh.appliedOps[id]);
  return fresh;
}

export function verifyIntegrity(save) {
  const rebuilt = rebuildFromHistory(save);
  const problems = [];
  const keys = new Set([...Object.keys(save.collection), ...Object.keys(rebuilt.collection)]);
  for (const k of keys) if ((save.collection[k]?.qty || 0) !== (rebuilt.collection[k]?.qty || 0)) problems.push(k);
  return { ok: problems.length === 0, problems };
}

/** Fusionne deux sauvegardes (ex. PC et mobile) par union des opérations : sans perte, sans double comptage. */
export function mergeSaves(a, b) {
  const merged = structuredClone(a);
  const known = new Set(a.openings.map(o => o.opId));
  for (const o of b.openings) if (!known.has(o.opId)) merged.openings.push(o);
  merged.pending = [...new Set([...a.pending, ...b.pending])];
  merged.favorites = { ...b.favorites, ...a.favorites };
  for (const [id, v] of Object.entries(b.achievements || {})) if (!merged.achievements[id] || v.unlockedAt < merged.achievements[id].unlockedAt) merged.achievements[id] = v;
  const binderIds = new Set(merged.binders.map(x => x.id));
  for (const binder of b.binders || []) if (!binderIds.has(binder.id)) merged.binders.push(binder);
  // A solved round is a permanent unlock. Concurrent devices contribute their
  // correctly placed pieces. Loose groups and tray order follow the latest move.
  const puzzles = {};
  for (const source of [a.puzzles, b.puzzles]) for (const [id, state] of Object.entries(source || {})) {
    const prev = puzzles[id];
    if (!prev || state.round > prev.round) puzzles[id] = structuredClone(state);
    else if (state.round === prev.round) {
      const latest = state.at > prev.at || (state.at === prev.at && state.move > prev.move) ? state : prev;
      puzzles[id] = { ...structuredClone(latest), ms: Math.max(state.ms, prev.ms),
        placed: [...new Set([...state.placed, ...prev.placed])].sort((a,b)=>a-b) };
    }
  }
  if (Object.keys(puzzles).length) merged.puzzles = puzzles;
  return rebuildFromHistory(merged);
}

/**
 * Réinitialise une collection (demande de l'utilisateur) : collection, historique, succès et classeurs vidés,
 * réglages gardés. La nouvelle « génération » (epoch, resetAt) l'emporte, à la synchronisation, sur les copies
 * antérieures des autres appareils et du cloud : la réinitialisation ne revient pas par fusion.
 */
export function resetSave(save, now = new Date().toISOString(), epoch = newOperationId()) {
  const fresh = emptySave(saveGame(save));
  fresh.settings = structuredClone(save.settings || fresh.settings);
  return { ...fresh, epoch, resetAt: now, updatedAt: now };
}

/**
 * Annule une réinitialisation : l'ancienne sauvegarde, plus ce qui a été ouvert depuis (`current`), devient la génération
 * la plus récente. Les réglages actuels sont gardés.
 */
export function reviveSave(backup, current, now = new Date().toISOString(), epoch = newOperationId()) {
  const merged = mergeSaves(backup, current || emptySave(saveGame(backup)));
  if (current?.settings) merged.settings = structuredClone(current.settings);
  return { ...merged, epoch, resetAt: now };
}

/**
 * Fusion pour la synchronisation en ligne. Même génération : union des opérations (mergeSaves). Générations
 * différentes : la plus récente (resetAt) sert de base ; de l'autre, seules les ouvertures faites après cette
 * réinitialisation sont gardées (appareil resté hors ligne). Les réglages et la progression de `local` sont gardés,
 * ainsi qu'une ouverture en cours.
 */
export function syncMerge(local, cloud) {
  let merged, progressFrom = local;
  if ((local.epoch || '') === (cloud.epoch || '')) merged = mergeSaves(local, cloud);
  else {
    const localNewer = (local.resetAt || '') > (cloud.resetAt || '');
    const base = localNewer ? local : cloud, other = localNewer ? cloud : local;
    const after = (other.openings || []).filter(o => o.openedAt > (base.resetAt || ''));
    merged = mergeSaves(base, { ...emptySave(saveGame(base)), openings: after });
    if (!localNewer) progressFrom = cloud;
  }
  merged.settings = structuredClone(local.settings || merged.settings);
  merged.progression = structuredClone(progressFrom.progression || merged.progression);
  if (local.inProgress) merged.inProgress = local.inProgress;
  return merged;
}

/**
 * Adopte le résultat d'une synchronisation sans perdre ce qui a changé sur l'appareil pendant l'échange avec le serveur
 * (signalé le 20/12/2026 : un lot de 10 boosters Pocket enregistré pendant une synchronisation disparaissait, ses cartes
 * redevenaient grisées). `synced` est la sauvegarde envoyée au serveur, calculée avant l'envoi ; `current` est la
 * sauvegarde de l'appareil maintenant. Retourne la sauvegarde à garder et `again` = il reste des changements à envoyer.
 */
export function adoptSynced(current, synced) {
  const save = syncMerge(current, synced);
  const sent = new Set((synced.openings || []).map(o => o.opId)), kept = new Set((save.openings || []).map(o => o.opId));
  save.pending = (current.pending || []).filter(id => kept.has(id) && !sent.has(id)); // une ouverture écartée (réinitialisation) ne reste pas en attente
  return { save, again: syncSignature(save) !== syncSignature(synced) };
}

/** Empreinte du contenu partagé (sans réglages ni progression, propres à chaque appareil) : envoi seulement s'il change. */
export function syncSignature(save) {
  return JSON.stringify([save.epoch || '', save.resetAt || '', (save.openings || []).map(o => o.opId).sort(), save.achievements || {}, save.binders || [], save.favorites || {}, Object.entries(save.puzzles || {}).sort(([a],[b])=>a.localeCompare(b))]);
}

async function digest(text) {
  const buf = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('');
}

/** Export JSON signé par SHA-256 (détection de corruption à la restauration). */
export async function exportSave(save) {
  const payload = JSON.stringify(save);
  return JSON.stringify({ format: 'pokespheria-tcg-game-export', version: 1, sha256: await digest(payload), payload });
}

const GAME_LABEL = { jcc: 'du JCC physique', pocket: 'de TCG Pocket' };
/** Restaure une sauvegarde exportée ; `game` refuse la sauvegarde de l'autre collection (JCC physique ou Pocket). */
export async function importSave(text, { game = 'jcc' } = {}) {
  const doc = JSON.parse(text);
  if (doc.format !== 'pokespheria-tcg-game-export') throw new Error('Format inconnu');
  if (await digest(doc.payload) !== doc.sha256) throw new Error('Empreinte invalide : fichier altéré');
  const save = JSON.parse(doc.payload);
  if (save.schema !== STORE_SCHEMA) throw new Error(`Schéma non pris en charge : ${save.schema}`);
  if (saveGame(save) !== game) throw new Error(`Ce fichier est la collection ${GAME_LABEL[saveGame(save)] || saveGame(save)}, pas celle ${GAME_LABEL[game] || game}`);
  const check = verifyIntegrity(save);
  if (!check.ok) throw new Error(`Incohérence collection/historique sur ${check.problems.length} carte(s)`);
  return save;
}

/** Mode progression : boosters gratuits rechargés chaque jour, sans aucun achat possible. */
export function grantDailyPacks(save, today) {
  if (save.progression.lastGrant === today) return 0;
  const n = save.settings.dailyFreePacks;
  save.progression.tokens = Math.min(n * 3, save.progression.tokens + n);
  save.progression.lastGrant = today;
  return n;
}
