// Bouton « Passer » / « Tout révéler » de la révélation des cartes (demande de l'utilisateur du 19/12/2026).
// Il n'apparaît que si la dernière ouverture du MÊME nombre de boosters (1, 10, 36) n'a donné aucune nouvelle carte.
// Une ouverture avec au moins une nouvelle carte le retire pour tous les nombres.
// Exemple : 1 booster sans nouvelle carte → bouton à la prochaine ouverture d'1 booster, pas de 10 ;
// puis 10 boosters avec une nouvelle carte → plus de bouton, ni pour 1 ni pour 10.
// Réglage propre à l'appareil et au jeu (JCC, Pocket), hors de la sauvegarde de la collection.
export const REVEAL_SKIP_KEY = 'pokespheria.tcgGame.revealSkip.v1';

/** États après une ouverture de `count` boosters. */
export function nextRevealSkip(flags, count, hasNew) {
  return hasNew ? {} : { ...(flags || {}), [count]: true };
}

/**
 * Enregistre une ouverture et dit si son bouton de révélation s'affiche (d'après les ouvertures précédentes).
 * @returns {boolean}
 */
export function noteOpening(game, count, hasNew, storage = globalThis.localStorage) {
  let all = {};
  try { all = JSON.parse(storage?.getItem(REVEAL_SKIP_KEY) || '{}') || {}; } catch {}
  if (typeof all !== 'object' || Array.isArray(all)) all = {};
  const flags = all[game] && typeof all[game] === 'object' ? all[game] : {};
  const show = flags[count] === true;
  all[game] = nextRevealSkip(flags, count, hasNew);
  try { storage?.setItem(REVEAL_SKIP_KEY, JSON.stringify(all)); } catch {}
  return show;
}
