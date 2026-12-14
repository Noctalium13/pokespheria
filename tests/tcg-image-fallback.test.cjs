// A card with no picture in the chosen language shows the English picture of the same card, marked as such; Pocket keeps
// requiring a French picture (index.html checks imageLanguage).
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function load(){
 const fetch=async u=>{const f=path.join(process.cwd(),String(u).replace(/^\.?\//,'').split('?')[0]);if(!fs.existsSync(f))return {ok:false,status:404,json:async()=>{throw Error('404 '+u)}};const t=fs.readFileSync(f,'utf8');return {ok:true,status:200,json:async()=>JSON.parse(t)}};
 const context=vm.createContext({fetch,URL,setTimeout,clearTimeout,localStorage:{getItem:()=>null}});
 vm.runInContext(fs.readFileSync('tcg-catalog.js','utf8'),context);return context.LivingDexTCGCatalog;
}
test('French cards without a French picture show the English one, marked; French pictures stay first',async()=>{
 const C=load();let fallback=0,french=0,none=0,sample=null;
 for(const s of await C.sets('physical','fr',false)){
  let fr,en;try{fr=await C.cards(s.id,'fr','physical')}catch{continue}
  for(const c of fr.cards){
   if(!c.image){none++;assert.equal(c.imageFallback,false);continue}
   if(c.imageFallback){fallback++;assert.equal(c.imageLanguage,'en');if(!sample)sample=[s.id,c]}
   else{french++;assert.equal(c.imageLanguage,'fr')}
  }
 }
 assert.ok(fallback>1500,'English pictures fill the gaps: '+fallback);assert.ok(french>15000,'French pictures kept: '+french);
 const en=await C.cards(sample[0],'en','physical');
 assert.equal(sample[1].image,en.cards.find(c=>c.id===sample[1].id).image,'same card, English picture');
 for(const s of (await C.sets('physical','en',false)).slice(0,40)){let d;try{d=await C.cards(s.id,'en','physical')}catch{continue}for(const c of d.cards)assert.notEqual(c.imageFallback,true,'English cards never fall back')}
});
test('the page says when a picture is English or the normal-size promo picture of a Jumbo card',()=>{
 const b=fs.readFileSync('tcg-browser.js','utf8');
 assert.match(b,/if\(c\.imageFallback\|\|c\.imageBaseCard\|\|c\.imageOriginCard\)\{const note=make\('small',c\.imageBaseCard\?\(c\.imageFallback\?'Format normal, en anglais':'Image au format normal'\):c\.imageOriginCard\?\(c\.imageFallback\?'Carte d\u2019origine, en anglais':'Image de la carte d\u2019origine'\):'Image en anglais'\)/);
 assert.match(b,/if\(c\.imageOriginCard\)detail\.append\(make\('p','Image de la carte d\u2019origine \('/);
 assert.match(b,/if\(c\.imageBaseCard\)detail\.append\(make\('p','Image de la carte promo au format normal/);
 assert.match(b,/if\(c\.imageFallback\)detail\.append\(make\('p','Image en anglais : aucune illustration disponible dans cette langue\.'\)\)/);
 assert.match(fs.readFileSync('index.html','utf8'),/match\?\.image&&match\.imageLanguage===lang\)/,'Pocket still requires a picture in the shown language');
});
// Cards with no picture anywhere else: data/tcg-private-image-overlay.json (Limitless pictures copied to Oracle, pokemontcg.io Unown).
test('the private overlay gives a picture to cards that had none, in the card language first, and wins over a TCGdex 404',async()=>{
 const C=load(),find=async(set,lang,id)=>(await C.cards(set,lang,'physical')).cards.find(c=>c.id===id);
 const mepFr=await find('mep','fr','mep-001');
 assert.deepEqual([mepFr.image,mepFr.imageLanguage,mepFr.imageFallback],['https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_001_R_FR_LG.png','fr',undefined]);
 const mepEn=await find('mep','en','mep-001');assert.equal(mepEn.image,'https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_001_R_EN_LG.png');
 const unownFr=await find('exu','fr','exu-!');
 assert.deepEqual([unownFr.image,unownFr.imageLanguage,unownFr.imageFallback],['https://images.pokemontcg.io/ex10/!_hires.png','en',true],'English picture, marked');
 const mew=await find('30th','fr','30th-B');assert.equal(mew.image,'https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/30C/30C_B_R_FR_LG.png','TCGdex has no file for it (404)');
 const overlay=JSON.parse(fs.readFileSync('data/tcg-private-image-overlay.json','utf8'));
 for(const [set,cards] of Object.entries(overlay.sets))for(const [id,byLang] of Object.entries(cards))for(const [lang,url] of Object.entries(byLang)){
  assert.ok(['fr','en'].includes(lang),set+' '+id);
  assert.match(url,/^https:\/\/(limitlesstcg\.nyc3\.cdn\.digitaloceanspaces\.com\/tpci\/[A-Z0-9]+\/[A-Za-z0-9_]+_(EN|FR)_LG\.png|images\.pokemontcg\.io\/ex10\/[A-Za-z!]+_hires\.png|images-manuelles\.invalid\/cartes\/[A-Za-z0-9.-]+-(fr|en)\.(webp|png|jpe?g))$/,url);
  // A short source tag may sit between the card and the language (-pkp: Poképédia, replacing a watermarked picture).
  if(url.includes('images-manuelles'))assert.match(url,new RegExp('/cartes/'+id.replace(/[.]/g,'\\.')+'(-[a-z]{2,8})?-'+lang+'\\.(webp|png|jpe?g)$'),'hand-made picture named after its card and language: '+url);
  if(url.includes('limitless'))assert.equal(url.includes('_'+lang.toUpperCase()+'_LG'),true,'picture language = card language: '+url);
 }
});
test('a Jumbo card with no picture of its own shows its promo card picture, marked, in the card language when possible',async()=>{
 const C=load(),jumbo=(await C.cards('jumbo','fr','physical')).cards;
 const shown=jumbo.filter(c=>c.imageBaseCard);
 assert.ok(shown.length>=150,'nearly every French Jumbo card now has a picture: '+shown.length);
 for(const c of shown){
  const base=[...(await C.cards(c.baseSet,'fr','physical',true)).cards].find(x=>x.id===c.baseId)||(await C.cards(c.baseSet,'fr','physical',true)).candidates.find(x=>x.id===c.baseId);
  assert.equal(c.image,base.image,c.id);assert.equal(c.imageLanguage,base.imageLanguage,c.id);assert.equal(c.imageFallback,!!base.imageFallback,c.id);
 }
 const darkrai=jumbo.find(c=>c.id==='jumbo-fr-dpp-DP24');assert.equal(darkrai.imageBaseCard,true);
 for(const c of jumbo.filter(c=>!c.imageBaseCard))assert.equal(c.image,null,c.id+': no promo picture either, placeholder');
});
test('a reprint with no picture (trainer kit, McDonald\'s) shows the picture of the card it reprints, marked, and its own picture wins',async()=>{
 const C=load(),origin=JSON.parse(fs.readFileSync('data/tcg-reprint-origin.json','utf8'));
 let n=0;const all=Object.entries(origin.sets).flatMap(([set,cards])=>Object.entries(cards).map(([id,o])=>[set,id,o]));
 assert.equal(all.length,origin.counts.sure+origin.counts.probable);
 for(const [set,id,o] of all){assert.ok(['sure','probable'].includes(o.match),id);assert.ok(o.set!==set||/^ecard\d$/.test(set),id+': same set only for e-Card holo prints');assert.notEqual(o.id,id);assert.ok(o.id.startsWith(o.set+'-'),id)}
 for(const set of ['tk-xy-n','tk-hs-r','2019sm-fr','2014xy','ecard3'])for(const lang of ['fr','en']){
  let d;try{d=await C.cards(set,lang,'physical')}catch{continue}
  for(const c of d.cards){const o=origin.sets[set]?.[c.id];if(!c.imageOriginCard){if(o&&!c.image)assert.fail(c.id+' '+lang+': linked but no picture');continue}
   n++;assert.equal(c.originSet,o.set);assert.equal(c.originId,o.id);assert.equal(c.originMatch,o.match);
   const b=await C.cards(o.set,lang,'physical',true),x=[...b.cards,...b.candidates].find(y=>y.id===o.id);
   assert.equal(c.image,x.image,c.id);assert.equal(c.imageFallback,!!x.imageFallback,c.id);}
 }
 assert.ok(n>=40,'kit and McDonald\'s cards now show a picture: '+n);
 // In English the kit card still shows the card it reprints; in French its own picture (Poképédia) wins over the reprint link.
 const arbok=(await C.cards('tk-xy-n','en','physical')).cards.find(c=>c.id==='tk-xy-n-3');
 assert.equal(arbok.imageOriginCard,true);assert.equal(arbok.originId,'xy1-48');assert.equal(arbok.originMatch,'probable');
 const arbokFr=(await C.cards('tk-xy-n','fr','physical')).cards.find(c=>c.id==='tk-xy-n-3');
 assert.equal(arbokFr.image,'https://images-manuelles.invalid/cartes/tk-xy-n-3-pkp-fr.webp');assert.equal(arbokFr.imageOriginCard,undefined);
 // In English: the French kit pictures were added by hand.
 const energies=(await C.cards('tk-bw-e','en','physical')).cards.filter(c=>c.imageOriginCard&&origin.sets['tk-bw-e'][c.id]?.basis==='basic-energy');
 assert.ok(energies.length>=10,'kit basic energies show the era base set energy: '+energies.length);for(const c of energies){assert.equal(c.originSet,'bw1');assert.equal(c.originMatch,'probable')}
});
test('the physical card screen links to the temporary list of cards without a picture',()=>{
 const b=fs.readFileSync('tcg-browser.js','utf8');
 assert.match(b,/\{const missingList=make\('p','Images de cartes à récupérer à la main \(cartes sans image, avec l’image de la carte d’origine ou avec un filigrane\) : '\)/);
 assert.match(b,/missingLink\.href='assets\/outils\/cartes-sans-image\.html#'\+collection;missingLink\.target='_blank';missingLink\.rel='noopener'/);
 assert.ok(fs.existsSync('assets/outils/cartes-sans-image.html'),'the list is served with the assets');
 assert.match(fs.readFileSync('index.html','utf8'),/<p class="tcg-missing-list">[^<]*<a href="assets\/outils\/cartes-sans-image\.html#pocket" target="_blank" rel="noopener">liste à cocher<\/a>/,'Pocket screen links its own tab');
 const page=fs.readFileSync('assets/outils/cartes-sans-image.html','utf8');
 for(const p of ['physical-sans-image','physical-origine','pocket-sans-image','pocket-origine','live-sans-image','live-origine'])assert.match(page,new RegExp('id="'+p+'"'),p);
 for(const c of ['physical','pocket','live'])assert.match(page,new RegExp('data-c="'+c+'"'),c);
 for(const l of ['fr','en'])assert.match(page,new RegExp('class="lang" data-l="'+l+'"'),'language switch '+l);
 // Pictures dropped by hand with the Pokécardex watermark are listed for replacement while the site still shows them.
 const wm=JSON.parse(fs.readFileSync('data/tcg-manual-image-watermarks.json','utf8')).fr;
 const ov=JSON.parse(fs.readFileSync('data/tcg-private-image-overlay.json','utf8')).sets;
 for(const id of wm)assert.match(ov[id.replace(/-[^-]+$/,'')]?.[id]?.fr||'',/^https:\/\/images-manuelles\.invalid\/cartes\//,id+': a hand-dropped picture');
 assert.match(page,new RegExp('id="physical-filigrane"'),'watermark tab');
 for(const id of wm)assert.ok(page.includes('physical:watermark:'+id+'@fr'),id+' listed');
 assert.doesNotMatch(page,/<code>[^<]*-fr\.jpg<\/code><br><code>/,'one file, one language per row');
});
test('a picture downloaded by hand wins over the origin card picture',async()=>{
 const C=load(),M='https://images-manuelles.invalid/cartes/',kit=(await C.cards('tk-bw-e','fr','physical')).cards;
 for(const set of ['tk-bw-e','tk-bw-z','tk-hs-g','tk-hs-r']){const kit=(await C.cards(set,'fr','physical')).cards;for(let k=1;k<=30;k++){const n=String(k),c=kit.find(x=>x.id===set+'-'+n);assert.equal(c.image,M+set+'-'+n+'-pkp-fr.webp',c.id);assert.equal(c.imageOriginCard,undefined,c.id+': its own picture');assert.equal(c.imageLanguage,'fr');assert.ok(!c.imageFallback)}}
 {const kit=(await C.cards('tk-sm-l','fr','physical')).cards;assert.equal(kit.length,18);for(const c of kit){assert.equal(c.image,M+c.id+'-fr.png',c.id);assert.equal(c.imageOriginCard,undefined,c.id)}}
 {const kit=(await C.cards('tk-dp-m','fr','physical')).cards;for(let k=1;k<=12;k++){const c=kit.find(x=>x.id==='tk-dp-m-'+k);assert.equal(c.image,M+'tk-dp-m-'+k+'-pkp-fr.webp',c.id);assert.equal(c.imageOriginCard,undefined,c.id)}}
 // Cards with no picture anywhere, found on Poképédia (one per set and kind: XY kits, McDonald's, old sets with a TCGdex 404, promos).
 for(const [set,id] of [['tk-xy-n','tk-xy-n-1'],['tk-xy-p','tk-xy-p-4'],['2019sm-fr','2019sm-fr-1'],['2018sm-fr','2018sm-fr-3'],['2013bw','2013bw-1'],['2024sv','2024sv-8'],['base3','base3-1'],['sv08','sv08-102'],['svp','svp-190'],['swshp','swshp-SWSH300'],['hgssp','hgssp-HGSS18'],['xy1','xy1-125'],['tk-sm-r','tk-sm-r-2']]){
  const c=(await C.cards(set,'fr','physical')).cards.find(x=>x.id===id);assert.equal(c.image,M+id+'-pkp-fr.webp',id);assert.equal(c.imageOriginCard,undefined,id)}
 {const kit=(await C.cards('tk-dp-l','fr','physical')).cards;for(let k=1;k<=11;k++){const n=String(k),c=kit.find(x=>x.id==='tk-dp-l-'+n);assert.equal(c.image,M+'tk-dp-l-'+n+(k>=4&&k<=7?'-fr.png':'-pkp-fr.webp'),c.id);assert.equal(c.imageOriginCard,undefined,c.id);assert.equal(c.imageLanguage,'fr')}}
});
test('Pocket fallback pictures use the TCGdex card picture address ({base}/low.webp), not {base}.png which answers 404',()=>{
 const h=fs.readFileSync('index.html','utf8');
 assert.match(h,/apply\('https:\/\/assets\.tcgdex\.net\/'\+actual\+'\/tcgp\/'\+id\+'\/low\.webp',actual\)/);
 assert.match(h,/apply\(d\.image\+'\/low\.webp',actual\)/);
 assert.doesNotMatch(h,/'\/tcgp\/'\+id\+'\.png'|apply\(d\.image\+'\.png'/);
 assert.match(h,/function pocketDexSet\(set\)\{return set==='PROMO-A'\?'P-A':set\}/,'PROMO-A is P-A on TCGdex');
 for(const k of ["encodeURIComponent(pocketDexSet(c.set))+'/'","api.cards(pocketDexSet(c.set),lang,'pocket')","encodeURIComponent(pocketDexSet(c.set)+'-'","d.set?.id!==pocketDexSet(c.set)"])assert.ok(h.includes(k),k);
});
