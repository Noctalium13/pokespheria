# Pokémon TCG booster compositions: research summary (2026-12-15)

The structured data is in `booster-compositions.research.json`, which has 16 era/language entries. Each entry lists its sources, a reliability label and its open questions.

## Method and limits
- I ran about 37 web searches. The network proxy blocked direct page fetches for Bulbapedia, Elite Fourum, PokeBeach, support.pokemon.com and the GitHub wiki mirror, so facts from those sites come from search-result snippets. Those sources are marked `[search-snippet only]` in the JSON.
- Pull rates are labelled with one of these kinds:
  - `official`
  - `observed`: large published tallies, mainly TCGplayer
  - `community_estimate`: Card Codex and fan tables
  - `reconstructed`: derived by subtraction or carried over from the previous era
- The Pokémon Company has never published per-rarity odds.

## Pack layouts (EN, game cards only)
| Era | Cards | Layout | Reliability |
|---|---|---|---|
| WotC, Base Set to Neo Destiny | 11 | 6C + 1 Energy + 3U + 1 Rare (holo ~1/3, community estimate) | reconstructed (sources disagree: 1 or 2 energies) |
| Legendary Collection | 11 | 6C / 3U / 1 reverse holo (first set with one in every pack) / 1R | reconstructed |
| e-Card (Expedition, Aquapolis, Skyridge) | 9 | 5C / 2U / 1 reverse holo / 1 R or Rare Holo | reconstructed (Bulbapedia) |
| EX | 9 | 5C / 2U / 1 reverse holo / 1R (ex odds vary by set, from 1/6 to 1/36) | reconstructed |
| DP and Platinum | 10 | 5C / 3U / 1 reverse holo / 1R; LV.X ~1/18; Platinum shiny cards take the reverse slot (~1/36) | reconstructed |
| HGSS | 10 | same as DP; Prime takes the reverse slot; LEGEND ~1/12 | reconstructed |
| BW, XY | 10 + code card | 5/3/1/1 assumed; ACE SPEC from Boundaries Crossed | hypothesis |
| SM | 10 + Basic Energy + code card | 5C / 3U / 1 reverse holo / 1R | reconstructed (PokeBeach, Bulbapedia) |
| SwSh | 10 + Energy (or VSTAR marker) + code card | 5/3/1/1; Trainer Gallery and Radiant cards come in the reverse slot | reconstructed |
| SV | 10 + Energy + code card | 4C / 3U / 1 reverse / 1 reverse-or-hit slot (IR ~7-8%, SIR ~3%, HR ~2%) / 1 holo rare slot (DR ~13-14%, UR ~6-7%) | official layout; observed rates |
| Mega Evolution (ME) | 10 + Energy + code card (official) | slot split assumed same as SV; me01 IR ~1/9, SIR ~1/101, Mega Hyper Rare ~1/1260 | reconstructed |

## Japanese and French
- **Japanese:**
  - 1996 Base Set packs had 10 cards.
  - HGSS packs had 11 cards: 8 C/U, 1 basic energy, 1 reverse holo and 1 holo.
  - In BW1, a Rare came in only 1 of every 2 packs.
  - SV-era standard packs have 5 cards, 30 packs per box, with box-level hit guarantees.
  - God packs appear in Japanese High Class Packs.
- **French:** Base Set packs had 11 cards and an "Edition 1" print existed. I found no documented composition difference from English, so there is no separate FR entry.

## Biggest open questions
- The energy count in Base Set-era packs.
- Where holo rares sat in e-Card packs.
- Primary sources for the BW and XY slot splits, and whether XY packs contained an energy.
- Confirmation of the ME slot split.
- Exact structures for Ascended Heroes and 30th Celebration.
- Per-set rare-slot distributions for SM and SwSh.
