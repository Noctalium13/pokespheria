// Badge « NOUVEAU » d'un booster (signalé par l'utilisateur le 20/12/2026) : une carte nouvelle tirée en plusieurs
// exemplaires dans le même booster n'est nouvelle qu'une fois. Le premier exemplaire porte le badge, les suivants
// sont des doublons, comme dans la sauvegarde (applyOpening ne met la clé qu'une fois dans newCards).
/** @returns {boolean[]} pour chaque carte de `cards` (dans l'ordre donné), true si c'est l'exemplaire nouveau. */
export function flagNew(cards, newKeys) {
  const left = new Set(newKeys);
  return cards.map(c => left.delete(c.key));
}
