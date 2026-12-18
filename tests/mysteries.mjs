import assert from 'node:assert/strict';
import {emptySave, applyOpening, verifyIntegrity, syncMerge, exportSave, importSave} from '../tcg-game/engine/collection-store.mjs';
import {mysteries, mission, reward} from '../tcg-game/mysteries.mjs';
import {albumIndex,albumRows} from '../tcg-game/album.mjs';
import {readFileSync} from 'node:fs';
for (const game of ['jcc','pocket']) {
 const a=emptySave(game),b=emptySave(game);
 for(const [id] of mysteries[game]){
   const m=mission(game,id);
   const path=game==='jcc'?'catalog/sets/intl/':'pocket/catalog/';
   const cards=JSON.parse(readFileSync('data/tcg-game/'+path+m.setId+'.json')).cards;
   assert(cards.some(c=>c.id===id));
   assert(applyOpening(a,reward(m,new Date().toISOString())).applied);
   assert(!applyOpening(a,reward(m,new Date().toISOString())).applied);
   applyOpening(b,reward(m,new Date().toISOString()));
   const row=albumRows(cards,albumIndex({editions:{}}),'all',a.collection).find(x=>x.card.id===id);
   assert.equal(row.copies,1);
 }
 const merged=syncMerge(a,b);
 assert(verifyIntegrity(merged).ok);
 assert.equal(merged.stats.packs,0);
 assert.equal(merged.stats.cards,mysteries[game].length);
 const restored=await importSave(await exportSave(merged),{game});
 assert.deepEqual(restored.collection,merged.collection);
 console.log(game,'OK');
}
