(function(){
'use strict';
const style=document.createElement('style');style.textContent=`
.tcg-view .tcg-scan-picker{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:14px}
.tcg-view .tcg-scan-picker strong{margin-right:5px}
.tcg-view .tcg-scan-picker button{flex:1 1 auto;padding:9px 7px;min-height:42px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:inherit;font:inherit;cursor:pointer}
.tcg-view .tcg-scan-picker button[aria-pressed=true]{background:#86d9ff;border-color:#42bffb;color:#08243c;font-weight:750}
.tcg-view .tcg-print-frame{display:grid;place-items:center}
.tcg-view .tcg-print-frame img{width:min(100%,240px);border-radius:5%/3.5%}
.tcg-view .tcg-tile small{font-size:12px;line-height:1.35}
@media(max-width:600px){.tcg-scan-picker strong{flex-basis:100%}}

.tcg-view{box-sizing:border-box;position:fixed;inset:0;margin:auto;width:min(100%,960px);height:100%;height:100dvh;max-width:100%;max-height:100%;padding:0;border:0;background:var(--bg);color:var(--ink);overflow:auto;overscroll-behavior:contain}
.tcg-view::backdrop{background:#0009}.tcg-view *{box-sizing:border-box}.tcg-view [hidden]{display:none!important}
.tcg-head{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;padding:12px 14px;background:var(--card);border-bottom:1px solid var(--line)}
.tcg-head h2{font-size:18px;margin:0;flex:1;line-height:1.25}.tcg-view button{min-height:44px;white-space:normal}.tcg-head button{font-size:13px;padding:8px 10px}
.tcg-body{padding:14px;display:grid;gap:12px;min-width:0}.tcg-controls{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}.tcg-controls select,.tcg-controls input{width:100%;min-width:0;margin:0;font-size:14px;min-height:44px}.tcg-set{grid-column:1/-1}.tcg-search{grid-column:1/-1;display:flex;gap:6px;min-width:0}.tcg-search input{flex:1}.tcg-search button{flex:none;padding:8px 12px}
.tcg-stats{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px;display:grid;gap:6px}.tcg-stats p,.tcg-body>p{margin:0;font-size:13px;line-height:1.4;color:var(--muted)}.tcg-stats p:first-child{color:var(--ink);font-weight:700}.tcg-track{height:7px;border-radius:8px;background:var(--line);overflow:hidden}.tcg-track span{display:block;height:100%;background:#32a574;border-radius:8px}
.tcg-backup{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px}.tcg-backup summary{cursor:pointer;font-size:14px;font-weight:600;min-height:28px}.tcg-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding-top:10px}.tcg-actions button{font-size:12px;padding:8px;min-width:0}.tcg-actions label,.tcg-actions p,.tcg-actions section{grid-column:1/-1;margin:0;font-size:13px}.tcg-actions label{display:flex;align-items:center;gap:8px;min-height:44px}.tcg-actions label input{width:20px;height:20px;margin:0;flex:none}.tcg-actions section button{margin:4px}
.tcg-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.tcg-view .tcg-tile{display:flex;flex-direction:column;align-items:stretch;text-align:left;gap:5px;padding:9px;min-width:0;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:13px;overflow:hidden}.tcg-tile img,.tcg-placeholder{width:100%;aspect-ratio:5/7;object-fit:contain;border-radius:7px;background:var(--bg)}.tcg-placeholder{display:grid;place-items:center;text-align:center;padding:8px;color:var(--muted);font-size:11px}.tcg-image-lang{display:block;color:var(--muted);font-size:11px;margin-top:2px}.tcg-tile strong{font-size:13px;overflow-wrap:anywhere}.tcg-tile p{font-size:11px;margin:0;color:var(--muted)}.tcg-tile[data-owned=true]{border-color:#32a574}.tcg-tile[data-owned=true] p:last-child{color:#32a574;font-weight:700}
.tcg-detail{padding:14px;background:var(--card);border:1px solid var(--line);border-radius:14px;display:grid;gap:10px}.tcg-detail h3,.tcg-detail p{margin:0}.tcg-detail img{justify-self:center}.tcg-zoomable{cursor:zoom-in}dialog.tcg-zoom{padding:0;border:0;background:transparent;max-width:96vw;max-height:96dvh;overflow:visible;cursor:zoom-out}dialog.tcg-zoom::backdrop{background:rgba(0,0,0,.78)}dialog.tcg-zoom img{display:block;width:min(92vw,600px,calc(90dvh * 600 / 825));height:auto;border-radius:4.5%/3.3%;box-shadow:0 10px 40px rgba(0,0,0,.6)}.tcg-zoom-close{position:absolute;top:-14px;right:-14px;width:40px;height:40px;border-radius:50%;border:0;background:#fff;color:#111;font-size:26px;line-height:1;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.4)}.tcg-detail label{display:grid;gap:6px}.tcg-detail input{width:100%}
@media(min-width:650px){.tcg-view{height:94dvh;border-radius:18px}.tcg-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.tcg-body{padding:20px}.tcg-controls{grid-template-columns:1fr 2fr 1fr}.tcg-set{grid-column:auto}.tcg-head h2{font-size:22px}}

.tcg-view{inset:0;margin:auto;max-width:100%;overflow-x:hidden}
.tcg-body{grid-template-columns:minmax(0,1fr);width:100%;max-width:960px;margin-inline:auto}
.tcg-body>*{min-width:0;max-width:100%}
.tcg-head h2{min-width:0;overflow-wrap:anywhere}
.tcg-detail img{max-width:100%;height:auto}
@media(max-width:600px){.tcg-body{padding:12px}.tcg-controls input,.tcg-controls select{font-size:16px}.tcg-head{padding-inline:12px}}

/* Midnight collection interface */
.tcg-head{background:linear-gradient(120deg,#101d32,#192b46);border-bottom:2px solid #d83b50;padding-top:max(12px,env(safe-area-inset-top))}
.tcg-head button{background:var(--dex-secondary);color:var(--ink);border:1px solid var(--line);border-radius:12px}
.tcg-body{padding-bottom:max(20px,env(safe-area-inset-bottom))}
.tcg-controls,.tcg-stats,.tcg-backup{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px}
.tcg-view .tcg-tile{border-radius:16px;box-shadow:var(--shadow)}
.tcg-view .tcg-tile[data-owned=true]{border:2px solid #32a574}
.tcg-grid>button:not(.tcg-tile){border-radius:14px;min-width:0;overflow-wrap:anywhere}
.tcg-detail img{width:auto;max-height:65dvh;object-fit:contain}
@media(max-width:600px){.tcg-body{padding-inline:10px}.tcg-grid{gap:8px}.tcg-controls{padding:8px}.tcg-controls input,.tcg-controls select,.tcg-detail input{font-size:16px}}
`;document.head.append(style);
// French collection marks. Keep the text labels and the original artwork as fallbacks.
const collectionMarks=[
 "https://shop.loufoque.fr/cdn/shop/files/pokemonjcc.png?v=1756485266",
 "https://tcgpocket.pokemon.com/_images/announcement/logos/tcgpocketlogo_fr.webp",
 "https://www.pokepedia.fr/images/thumb/a/a4/JCC_Pok%C3%A9mon_Live_Logo.png/600px-JCC_Pok%C3%A9mon_Live_Logo.png"
];
// Only series with a matching mark. Jungle and EX Rubis & Saphir are individual expansions.
const eraMarks={
 "3": "https://assets.tcgdex.net/fr/dp/dp1/logo.webp",
 "4": "https://assets.tcgdex.net/fr/pl/pl1/logo.webp",
 "5": "https://assets.tcgdex.net/fr/hgss/hgss1/logo.webp",
 "6": "https://assets.tcgdex.net/fr/bw/bw1/logo.webp",
 "7": "https://assets.tcgdex.net/fr/xy/xy1/logo.webp",
 "8": "https://assets.tcgdex.net/fr/sm/sm1/logo.webp",
 "9": "https://assets.tcgdex.net/fr/swsh/swsh1/logo.webp",
 "10": "https://assets.tcgdex.net/fr/sv/sv01/logo.webp",
 "11": "https://assets.tcgdex.net/fr/me/me01/logo.webp"
};
function mark(src,fallback){
 if(!src)return fallback();
 const img=document.createElement('img');
 img.className='album-mark';img.alt='';img.decoding='async';img.referrerPolicy='no-referrer';
 img.onerror=()=>img.replaceWith(fallback());
 img.src=src;
 return img;
}
function albumMascot(number){
 const img=document.createElement('img');
 img.className='album-mascot';img.alt='';img.decoding='async';
 img.onerror=()=>img.remove();
 img.src='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/'+number+'.png';
 return img;
}
function foilArt(i){
 const art=document.createElement('span');art.className='foil-art';art.setAttribute('aria-hidden','true');
 const symbol=[
  'M0 -15C-1 -10 -11 0 -11 5A11 11 0 0 0 11 5C11 0 1 -10 0 -15',
  'M3 -15L-11 3H-2L-6 15L12 -5H3L8 -15Z',
  'M0 -15L6 -8V4H11V8H2V14H-2V8H-11V4H-6V-8Z'
 ][i];
 const rays=Array.from({length:42},(_,n)=>`<path transform="rotate(${n*360/42})" d="M-5 -230L0 -${85+n%5*14}L5 -230Z"/>`).join('');
 art.innerHTML=`<svg viewBox="0 0 360 330" fill="currentColor">
  <g transform="translate(180 166)" opacity=".32">${rays}</g>
  <g transform="translate(180 166) rotate(${[-9,7,-7][i]})">
   <rect x="-98" y="-139" width="196" height="278" rx="14" fill="var(--cover)" stroke="currentColor" stroke-width="5"/>
   <rect x="-89" y="-130" width="178" height="260" rx="9" stroke="var(--energy)" fill="none" stroke-width="3"/>
   <g transform="rotate(-18)" opacity=".9"><circle r="76" fill="none" stroke="currentColor" stroke-width="6"/><path d="M-69 -6A69 69 0 0 1 69 -6Z"/><circle r="24" stroke="var(--cover)" stroke-width="8"/><circle r="14" fill="var(--cover)"/></g>
   <g transform="translate(-65 -105) scale(.8)"><circle r="22" fill="var(--energy)"/><path fill="var(--cover)" d="${symbol}"/></g>
   <path d="M47 -111h32v4H47zm11 8h21v3H58zM-78 105h68v3h-68zm0 7h42v3h-42z"/>
   <path fill="var(--energy)" d="M47 109l5 -7 5 7 -5 7zM59 109l5 -7 5 7 -5 7zM71 109l5 -7 5 7 -5 7z"/>
  </g></svg>`;
 art.append(mark(collectionMarks[i],()=>albumMascot([382,25,888][i])));
 return art;
}
const launchers=[];let entry;
// Separate evidence for physical cards. Never infer a digital rate from a paper booster.
let physicalOddsRequest;
function physicalOdds(){
 if(!physicalOddsRequest)physicalOddsRequest=fetch('data/physical-odds.json').then(response=>{
  if(!response.ok)throw Error('Rates unavailable');
  return response.json();
 }).then(data=>{
  if(!data.sets||data.snapshot!=='2026-11-27')throw Error('Unexpected rates snapshot');
  return data.sets;
 }).catch(error=>{physicalOddsRequest=null;throw error});
 return physicalOddsRequest;
}
function collectorPercent(p){
 if(p>0&&p<.000001)return '< 0,0001 %';
 if(p<1&&p>.999999)return '> 99,9999 %';
 return p.toLocaleString('fr-FR',{style:'percent',maximumFractionDigits:4});
}
function oddsLink(title,url){
 const a=document.createElement('a');a.textContent=title;a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
}
function renderCollectorOdds(host,card,setId,language,live,unverified){
 const make=(tag,text)=>{const el=document.createElement(tag);if(text)el.textContent=text;return el};
 const panel=make('section');panel.className='collector-odds';
 const heading=make('h4',live?'Simulation TCG Live':'Chances d’obtention');
 const body=make('div');panel.append(heading,body);host.append(panel);
 function field(label,mode,value){
  const row=make('label',label),input=make('input');
  input.type='text';input.inputMode=mode;input.autocomplete='off';input.value=value;
  row.append(input);body.append(row);return input;
 }
 function simulate(estimate){
  const manual=estimate===undefined;
  const rate=manual?field('Taux supposé de cette carte par booster (%)','decimal',''):null;
  if(rate)rate.placeholder='Ex. 0,5';
  const amount=field('Nombre de boosters','numeric','10');
  const output=make('output');output.setAttribute('aria-live','polite');body.append(output);
  function refresh(){
   const value=rate?.value.trim().replace(',','.');
   const p=manual?Number(value)/100:estimate;
   const n=Number(amount.value);
   const validRate=!manual||(/^\d*\.?\d+$/.test(value)&&p>0&&p<=1);
   const validN=/^\d+$/.test(amount.value.trim())&&n>=1&&n<=10000;
   amount.setAttribute('aria-invalid',String(!validN));
   if(rate)rate.setAttribute('aria-invalid',String(!!value&&!validRate));
   output.replaceChildren();
   if(!validRate){output.textContent=value?'Le taux doit être supérieur à 0 et inférieur ou égal à 100 %.':'Saisis un taux par carte pour lancer la simulation.';return}
   if(!validN){output.textContent='Saisis un entier entre 1 et 10 000.';return}
   const chance=-Math.expm1(n*Math.log1p(-p));
   output.append(make('strong',chance===1&&p<1?'> 99,9999 %':collectorPercent(chance)),
    make('span','de chances d’obtenir au moins un exemplaire en '+n.toLocaleString('fr-FR')+(n===1?' booster.':' boosters.')));
  }
  if(rate)rate.oninput=refresh;
  amount.oninput=refresh;refresh();
  body.append(make('small','Ouvertures indépendantes de boosters identiques. Aucun résultat garanti.'));
 }
 if(live){
  body.append(make('p',unverified?'Disponibilité de cette carte non confirmée dans Live. Simulation hypothétique uniquement.':'Taux numérique par carte non vérifié. Simulation hypothétique uniquement.'),
   oddsLink('Consulter les taux officiels de Live','https://tcg.pokemon.com/fr-fr/tcgl/droprate/'),
   make('small','Utilise un taux pour cette carte précise, jamais celui de toute une rareté.'));
  simulate();return;
 }
 function missing(){
  body.replaceChildren(make('p','Aucun taux fiable pour cette référence. Tu peux tester une hypothèse sans modifier ta collection.'));
  simulate();
 }
 if(card.variant==='jumbo'||!['fr','en'].includes(language)||!/^\d+$/.test(card.localId)){missing();return}
 async function load(){
  body.replaceChildren(make('p','Chargement des estimations…'));
  try{
   const sets=await physicalOdds();
   if(!panel.isConnected)return;
   const set=sets[setId];
   const group=Object.values(set?.groups||{}).find(g=>g.numbers.includes(Number(card.localId)));
   if(!group){missing();return}
   const p=group.rate/group.count;
   if(!(p>0&&p<=1))throw Error('Invalid rate');
   const odds=make('div');odds.className='collector-rate';
   odds.append(make('strong',collectorPercent(p)),make('span','≈ 1 sur '+(1/p).toLocaleString('fr-FR',{maximumFractionDigits:1})));
   body.replaceChildren(make('small','Estimation par carte et par booster · '+set.name),odds,
    make('p',group.rarity+' · '+collectorPercent(group.rate)+' pour la rareté, répartis entre '+group.count+(group.count===1?' carte.':' cartes.')));
   if(language==='fr')body.append(make('small','Référence du catalogue anglais. Ce taux n’a pas été vérifié sur les boosters français.'));
   if(group.confidence==='limited')body.append(make('strong','Peu de tirages observés. Estimation fragile.'));
   simulate(p);
   const details=make('details');
   details.append(make('summary','Source et calcul'),
    make('p','Hypothèse de chances égales dans cette rareté. Échantillon '+(group.reconstructed?'reconstitué à partir des chiffres publiés':'observé')+' de '+group.packs.toLocaleString('fr-FR')+' boosters. Estimation adaptée du registre du 27 novembre 2026.'),
    oddsLink('Poké Life · données','https://www.poke-life.com/data/'),document.createTextNode(' · '),oddsLink('CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'));
   body.append(details);
  }catch{
   if(!panel.isConnected)return;
   const retry=make('button','Réessayer');retry.type='button';retry.onclick=load;
   body.replaceChildren(make('p','Données temporairement indisponibles.'),retry);
  }
 }
 load();
}
function mount(collection){
const live=collection==='live', label=live?'TCG Live':'TCG physique';
const button=document.createElement('button');button.type='button';button.className='secondary';button.textContent='Cartes Pokémon – '+label;
const menu=document.querySelector('#homeMenu nav');if(!menu)return;launchers.push({label,button});
const dialog=document.createElement('section');dialog.className='tcg-view';dialog.hidden=true;dialog.id='tcg-'+collection;dialog.dataset.album=collection;dialog.setAttribute('aria-label',label);
const make=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e};
const heading=make('h2',label),lang=make('select'),set=make('select'),status=make('p'),search=make('input'),grid=make('div');search.type='search';search.placeholder='Rechercher une carte';lang.setAttribute('aria-label','Langue');set.setAttribute('aria-label','Extension');grid.className='tcg-grid';
for(const [id,name] of Object.entries({fr:'Français',en:'English',de:'Deutsch',es:'Español',it:'Italiano',pt:'Português',ja:'日本語',ko:'한국어',pl:'Polski'}))lang.add(new Option(name,id));
const head=make('div'),body=make('div'),controls=make('div'),searchRow=make('div');head.className='tcg-head';body.className='tcg-body';controls.className='tcg-controls';searchRow.className='tcg-search';set.className='tcg-set';head.append(heading);

lang.setAttribute('aria-label','Langue des cartes');
searchRow.append(search);controls.append(lang,set,searchRow);body.append(controls,status,grid);dialog.append(head,body);document.body.append(dialog);
let era='',catalogRows=[],catalogMeta=new Map();
const nav=make('section'),logo=make('div');nav.className='tcg-grid';logo.style.cssText='text-align:center';body.insertBefore(nav,grid);body.insertBefore(logo,controls);
function eraOf(id){const x=id.toLowerCase();if(/^(base|gym|neo|ecard|lc|bog|pmcg|web|vs)/.test(x))return '01 · Wizards Era';if(/^(ex|adv|pcg|pop[1-5]|tk-ex)/.test(x))return '02 · EX';if(/^(dp|pop[6-9]|tk-dp)/.test(x))return '03 · Diamant et Perle';if(/^pl/.test(x))return '04 · Platine';if(/^(hgss|col|l[123]|ll|tk-hs)/.test(x))return '05 · HeartGold et SoulSilver';if(/^(bw|20(11|12|13)bw|tk-bw|ebb)/.test(x))return '06 · Noir et Blanc';if(/^(xy|cp|20(14|15|16)xy|tk-xy)/.test(x))return '07 · XY';if(/^(sm|20(17|18|19)sm|tk-sm)/.test(x))return '08 · Soleil et Lune';if(/^(swsh|s[0-9]|202[12]swsh|cel25)/.test(x))return '09 · Épée et Bouclier';if(/^(sv|202[34]sv)/.test(x))return '10 · Écarlate et Violet';if(/^(me|m[0-9]|m-p)/.test(x))return '11 · Méga-Évolution';return '12 · Autres extensions';}
function artwork(id,host){const m=catalogMeta.get(id);if(!m?.logo)return;const img=make('img');img.alt=m.name||id;img.style.cssText='width:100%;max-width:260px;height:95px;object-fit:contain';img.src=m.logo.match(/\.(png|webp|jpg)$/i)?m.logo:m.logo+'.png';img.onerror=()=>img.remove();host.append(img);}
const liveSearch=make('input'),liveTitle=make('strong'),liveCount=make('span');
if(live){
 liveSearch.placeholder='Nom ou code de l’extension';
 liveSearch.setAttribute('aria-label',liveSearch.placeholder);
 liveSearch.className='live-search';liveSearch.hidden=true;
 controls.append(liveSearch);
 liveSearch.oninput=()=>drawLiveSets();
 nav.classList.add('live-nav');
}
function openSet(x){
 window.scrollTo(0,0);set.value=x.id;nav.replaceChildren();extensionBack.hidden=false;
 logo.replaceChildren();artwork(x.id,logo);logo.append(make('h3',catalogMeta.get(x.id)?.name||x.id));
 filter.hidden=false;searchRow.hidden=false;liveSearch.hidden=true;loadCards();
}
function drawLiveSets(){
 nav.replaceChildren();
 const q=normalize(liveSearch.value.trim());
 const rows=catalogRows.filter(x=>(!era||eraOf(x.id)===era)&&normalize(x.id+' '+(catalogMeta.get(x.id)?.name||'')).includes(q));
 const back=make('button',era?'‹ Ères':'Effacer la recherche');
 back.className='live-back';
 back.onclick=()=>{era='';browse()};
 nav.append(back);
 status.textContent=rows.length?rows.length+' extension'+(rows.length===1?'':'s')+(era?' · '+era.slice(5):''):'Aucune extension trouvée';
 if(!era&&!q){browse();return}
 for(const x of rows){
  const b=make('button');b.className='live-set';
  const code=make('small',x.id.toUpperCase());code.className='live-code';
  b.append(code);artwork(x.id,b);
  b.append(make('strong',catalogMeta.get(x.id)?.name||x.id),make('span',x.liveEligibility==='verified'?'Confirmée':'À vérifier'));
  b.onclick=()=>openSet(x);nav.append(b);
 }
}
function browse(){resetScans();window.scrollTo(0,0);++token;activeSheet?.close();cards=[];candidates=[];grid.replaceChildren();candidateSection.replaceChildren();extensionBack.hidden=true;logo.replaceChildren();nav.replaceChildren();set.hidden=true;filter.hidden=true;searchRow.hidden=true;summary.textContent='';status.textContent='';search.value='';filter.value='all';const groups=[...new Set(catalogRows.map(x=>eraOf(x.id)))].sort();
if(live){
 liveSearch.value='';liveSearch.hidden=!catalogRows.length;
 liveTitle.textContent='Catalogue Live';
 const pending=catalogRows.filter(x=>x.liveEligibility!=='verified').length;
 liveCount.textContent=groups.length+' ère'+(groups.length>1?'s':'')+' · '+catalogRows.length+' extension'+(catalogRows.length>1?'s':'')+(pending?(pending===catalogRows.length?' à vérifier':' · '+pending+' à vérifier'):'');
 if(era){drawLiveSets();return}
}
if(era){const back=make('button','‹ Ères');back.onclick=()=>{era='';browse()};nav.append(back);for(const x of catalogRows.filter(x=>eraOf(x.id)===era)){const b=make('button');b.className='secondary';artwork(x.id,b);b.append(make('strong',catalogMeta.get(x.id)?.name||x.id));b.onclick=()=>openSet(x);nav.append(b);}}else for(const g of groups){
 const b=make('button'),count=catalogRows.filter(x=>eraOf(x.id)===g).length;
 b.className='era-card';const mascot=[25,382,483,487,250,643,716,791,888,1007,10059,151][Number(g.slice(0,2))-1];
 if(mascot)b.append(mark(eraMarks[Number(g.slice(0,2))],()=>albumMascot(mascot)));
 const tag=make('span','Ère '+g.slice(0,2));tag.className='era-tag';
 b.append(tag,make('strong',g.slice(5)),make('span',count+(count===1?' extension':' extensions')));
 b.onclick=()=>{era=g;browse()};nav.append(b);}}
let token=0,cards=[],candidates=[],unverified=false,partial=false;
const candidateSection=make('section');body.append(candidateSection);
const storageKey='livingdex.tcg.'+collection+'.v1';
const moduleName='tcg-'+collection;
let owned={},storageError=false;
try{const raw=localStorage.getItem(storageKey);if(raw){const parsed=JSON.parse(raw);if(!validCollection(parsed))throw Error('Invalid collection');owned=parsed;}}catch{storageError=true;}
function validCollection(value){return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([k,v])=>{try{const parts=JSON.parse(k);return Array.isArray(parts)&&parts.length===3&&parts.every(x=>typeof x==='string'&&x.length>0)&&JSON.stringify(parts)===k&&Number.isSafeInteger(v)&&v>0&&v<=999999;}catch{return false;}});}
const backupBar=make('div'),exportBtn=make('button','Exporter la collection'),importBtn=make('button','Importer une sauvegarde'),file=make('input'),backupNotice=make('p');file.type='file';file.accept='.json,application/json';file.hidden=true;exportBtn.id=moduleName+'-export';importBtn.id=moduleName+'-import';backupNotice.id=moduleName+'-notice';
backupBar.append(exportBtn,importBtn,file,backupNotice);const backupMenu=make('details'),backupTitle=make('summary','Sauvegardes et synchronisation');backupMenu.className='tcg-backup';backupBar.className='tcg-actions';backupMenu.append(backupTitle,backupBar);body.insertBefore(backupMenu,status);const serverBar=make('div'),serverNote=make('p'),serverBtn=make('button','Serveur d’images');serverBar.className='tcg-actions tcg-image-server';serverBtn.type='button';const showServer=()=>{const serverHost=LivingDexTCGCatalog.privateServer();serverNote.textContent=serverHost?'Images des cartes : copie privée sur '+new URL(serverHost).hostname+' quand il répond, sinon adresses publiques.':'Images des cartes : adresses publiques (aucun serveur d’images privé sur cet appareil).';};showServer();window.addEventListener('pokespheria:regional-server',showServer);serverBtn.onclick=()=>{if(typeof globalThis.configureRegionalServer==='function')globalThis.configureRegionalServer({reload:false});};serverBar.append(serverNote,serverBtn);body.insertBefore(serverBar,status);{const missingList=make('p','Images de cartes à récupérer à la main (cartes sans image, avec l’image de la carte d’origine ou avec un filigrane) : '),missingLink=document.createElement('a');missingLink.textContent='liste à cocher';missingLink.href='assets/outils/cartes-sans-image.html#'+collection;missingLink.target='_blank';missingLink.rel='noopener';missingList.className='tcg-missing-list';missingList.append(missingLink,' (page temporaire).');body.insertBefore(missingList,status);}
exportBtn.onclick=()=>{if(storageError||!validCollection(owned)){backupNotice.textContent='Sauvegarde invalide : export bloqué.';return;}const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,module:moduleName,collection:owned,exportedAt:new Date().toISOString()},null,2)],{type:'application/json'}));const a=make('a');a.href=url;a.download='livingdex-'+moduleName+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
importBtn.onclick=()=>file.click();
const cloudSave=make('button','Sauvegarder en ligne'),cloudLoad=make('button','Restaurer depuis le cloud');
backupBar.append(cloudSave,cloudLoad);
let cloudBusy=false,cloudTimer;
const autoKey=storageKey+'.autoAccount',dirtyKey=storageKey+'.pending';
const auto=make('input');auto.type='checkbox';const autoLabel=make('label',' Synchronisation automatique');autoLabel.prepend(auto);backupBar.append(autoLabel);try{auto.checked=!!localStorage.getItem(autoKey);}catch{auto.checked=false;}
function queueSync(){try{localStorage.setItem(dirtyKey,'1');}catch{backupNotice.textContent='Synchronisation suspendue : stockage inaccessible';return;}clearTimeout(cloudTimer);if(auto.checked&&navigator.onLine)cloudTimer=setTimeout(()=>cloudAction(false,true),1200);}
auto.onchange=async()=>{if(!auto.checked){localStorage.removeItem(autoKey);return;}try{const client=globalThis.LivingDexCloudClient;const {data}=await client.auth.getUser();if(!data?.user)throw Error('Connexion requise');localStorage.setItem(autoKey,data.user.id);queueSync();}catch(e){auto.checked=false;backupNotice.textContent=e.message;}};
window.addEventListener('online',()=>{if(auto.checked&&localStorage.getItem(dirtyKey))queueSync();});
async function cloudAction(restore,automatic=false){
if(cloudBusy){if(automatic)cloudTimer=setTimeout(()=>cloudAction(false,true),1500);return;}cloudBusy=true;cloudSave.disabled=cloudLoad.disabled=true;
try{
const client=globalThis.LivingDexCloudClient;if(!client||!globalThis.LivingDexTCGSync)throw Error('Service en ligne indisponible');
const {data,error}=await client.auth.getUser();if(error||!data?.user)throw Error('Connexion au compte requise');
const uid=data.user.id;if(automatic&&localStorage.getItem(autoKey)!==uid)throw Error('Synchronisation suspendue : compte différent');const revisionKey=storageKey+'.cloudRevision.'+uid,remote=await LivingDexTCGSync.pull(client,uid,collection);
if(remote&&!validCollection(remote.collection))throw Error('Sauvegarde distante invalide');
if(restore){
if(!remote)throw Error('Aucune sauvegarde distante');
if(!confirm('Remplacer la collection locale '+label+' par la sauvegarde distante ?'))return;
localStorage.setItem(storageKey,JSON.stringify(remote.collection));owned=remote.collection;localStorage.setItem(revisionKey,remote.revision);localStorage.removeItem(dirtyKey);storageError=false;activeSheet?.close();render();refreshGlobal();backupNotice.textContent='Collection restaurée.';
}else{
if(storageError||!validCollection(owned))throw Error('Sauvegarde locale invalide');
if(remote&&localStorage.getItem(revisionKey)!==remote.revision&&JSON.stringify(remote.collection)!==JSON.stringify(owned))throw Error('Collections différentes : exportez les deux sauvegardes avant résolution. Aucun écrasement effectué.');
const snapshot=JSON.stringify(owned);const result=await LivingDexTCGSync.push(client,uid,collection,JSON.parse(snapshot),remote?.revision??null);
if(result.conflict)throw Error('Conflit détecté : aucune donnée écrasée');
localStorage.setItem(revisionKey,result.revision);if(JSON.stringify(owned)===snapshot)localStorage.removeItem(dirtyKey);else queueSync();backupNotice.textContent='Sauvegarde en ligne réussie.';
}
}catch(e){backupNotice.textContent=e.message;}finally{cloudBusy=false;cloudSave.disabled=cloudLoad.disabled=false;}
}
cloudSave.onclick=()=>cloudAction(false);cloudLoad.onclick=()=>cloudAction(true);
const compare=make('button','Comparer les sauvegardes');backupBar.append(compare);
compare.onclick=async()=>{
if(cloudBusy)return;cloudBusy=true;compare.disabled=true;
try{
const client=globalThis.LivingDexCloudClient;if(!client)throw Error('Service indisponible');
const {data,error}=await client.auth.getUser();if(error||!data?.user)throw Error('Connexion requise');
const uid=data.user.id,remote=await LivingDexTCGSync.pull(client,uid,collection);
if(!remote||!validCollection(remote.collection)||storageError)throw Error('Comparaison indisponible');
const snapshot=JSON.stringify(owned),local=JSON.parse(snapshot),keys=new Set([...Object.keys(local),...Object.keys(remote.collection)]);
let onlyLocal=0,onlyRemote=0,different=0;for(const k of keys){const a=local[k]||0,b=remote.collection[k]||0;if(a&&!b)onlyLocal++;else if(b&&!a)onlyRemote++;else if(a!==b)different++;}
const panel=make('section');panel.append(make('p','Uniquement local : '+onlyLocal+' · Uniquement distant : '+onlyRemote+' · Quantités différentes : '+different));
const download=make('button','Exporter la sauvegarde distante');download.onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,module:moduleName,collection:remote.collection},null,2)],{type:'application/json'}));const a=make('a');a.href=url;a.download='livingdex-'+moduleName+'-cloud.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
const keep=make('button','Conserver la version locale sur le cloud'),cancel=make('button','Fermer la comparaison');
cancel.onclick=()=>panel.remove();keep.onclick=async()=>{
if(cloudBusy)return;if(JSON.stringify(owned)!==snapshot){backupNotice.textContent='Collection modifiée : recommencez la comparaison.';panel.remove();return;}
if(!confirm('Remplacer la sauvegarde distante par la version locale ? Exportez la version distante avant de continuer.'))return;
cloudBusy=true;keep.disabled=true;try{const {data}=await client.auth.getUser();if(data?.user?.id!==uid)throw Error('Compte modifié');const result=await LivingDexTCGSync.push(client,uid,collection,local,remote.revision);if(result.conflict)throw Error('Nouvelle modification distante : recommencez la comparaison');localStorage.setItem(storageKey+'.cloudRevision.'+uid,result.revision);if(JSON.stringify(owned)===snapshot)localStorage.removeItem(dirtyKey);else queueSync();backupNotice.textContent='Version locale sauvegardée.';panel.remove();}catch(e){backupNotice.textContent=e.message;}finally{cloudBusy=false;keep.disabled=false;}
};
panel.append(download,keep,cancel);backupBar.append(panel);
}catch(e){backupNotice.textContent=e.message;}finally{cloudBusy=false;compare.disabled=false;}
};


file.onchange=async()=>{try{const f=file.files[0];if(!f)return;if(f.size>20*1024*1024)throw Error('Fichier trop volumineux');const data=JSON.parse(await f.text());if(data.version!==1||data.module!==moduleName||!validCollection(data.collection))throw Error('Sauvegarde incompatible');if(!confirm('Remplacer uniquement la collection '+label+' par cette sauvegarde ?'))return;localStorage.setItem(storageKey,JSON.stringify(data.collection));owned=data.collection;storageError=false;queueSync();activeSheet?.close();render();refreshGlobal();backupNotice.textContent='Collection importée.';}catch(e){backupNotice.textContent='Import refusé : '+e.message;}finally{file.value='';}};

// Seul le visuel change. La clé de quantité reste langue / extension / carte.
let view='catalog', scans=new Map(), scanRequest;
const scanBar=make('div');
scanBar.className='tcg-scan-bar';
scanBar.hidden=true;
grid.before(scanBar);
const options=[['catalog','Catalogue'],['first','1re édition'],['unlimited','Illimitée']];
function scanPicker(host,change){
 host.classList.add('tcg-scan-picker');
 host.setAttribute('role','group');
 host.setAttribute('aria-label','Visuel de la carte');
 host.replaceChildren(make('strong','Visuel'));
 for(const [id,title] of options){
  const b=make('button',title);
  b.type='button'; b.dataset.print=id;
  b.setAttribute('aria-pressed',String(id===view));
  b.onclick=()=>{
   view=id;
   for(const node of dialog.querySelectorAll('[data-print]'))node.setAttribute('aria-pressed',String(node.dataset.print===id));
   change();
  };
  host.append(b);
 }
}
function scanFor(c){
 const v=scans.get(c.id)?.[view];
 return v?.inset&&!CSS.supports('object-view-box','inset(5%)')?v.legacy:v;
}
function picture(img,c,note){
 const match=scanFor(c),base=match&&LivingDexTCGCatalog.privateServer();
 const generic=()=>{
  if(note)note.textContent=view==='catalog'?'Illustration du catalogue':!match?'Visuel générique · scan manquant':'Visuel générique · serveur privé indisponible';
  if(c.image)LivingDexTCGCatalog.setCardImage(img,c.image);
  else img.onerror?.();
 };
 if(!base||!/^editions\/[a-z0-9-]+\/[a-z0-9-]+$/.test(match.priv))return generic();
 const previous=img.onerror;
 if(note)note.textContent='Chargement du scan…';
 img.referrerPolicy='no-referrer';
 img.onload=()=>{
  if(note)note.textContent='Scan vérifié · '+(view==='first'?'1re édition':'Illimitée');
 };
 img.onerror=()=>{
  img.onload=null;img.onerror=previous;
  img.style.removeProperty('object-view-box');img.style.removeProperty('aspect-ratio');
  generic();
 };
 if(match.inset){
  img.style.setProperty('object-view-box','inset('+match.inset.join('% ')+'%)');
  img.style.aspectRatio='63 / 88';
 }
 img.src=base+'/images/tcg/'+match.priv+'.webp';
}
function resetScans(){
 scanBar.hidden=true;view='catalog';scans.clear();
}
async function editionIndex(id,language){
 if(live||!['fr','en'].includes(language)||!/^(base[1235]|gym[12]|neo[1234])$/.test(id))return null;
 const data=await (scanRequest??=fetch('data/tcg-game/boosters/edition-scans.json').then(r=>{
  if(!r.ok)throw Error('Scans');return r.json();
 }).catch(()=>{scanRequest=null;return null}));
 const index=new Map();
 for(const [key,value] of Object.entries({...data?.images,...data?.physicalOnly})){
  const [card,variant]=key.split('|');
  if(value.language!==language||!card.startsWith(id+'-'))continue;
  const mode=/\+1st-edition$/.test(variant)?'first':'unlimited';
  const versions=index.get(card)||{};
  versions[mode]=value;index.set(card,versions);
 }
 return index.size?index:null;
}

const key=c=>JSON.stringify([lang.value,set.value,c.id]);
const quantity=c=>owned[key(c)]||0;
const filter=make('select');for(const [v,n] of [['all','Toutes les cartes'],['owned','Obtenues'],['missing','Non obtenues']])filter.add(new Option(n,v));filter.setAttribute('aria-label','Statut de collection');controls.insertBefore(filter,searchRow);filter.onchange=()=>render();
const globalSummary=make('p');const stats=make('section'),track=make('div'),fill=make('span');stats.className='tcg-stats';track.className='tcg-track';track.append(fill);stats.append(globalSummary,track);body.prepend(stats);let statsToken=0;
if(live){
 const panel=make('div');panel.className='live-heading';
 panel.innerHTML=`<small>JCC POKÉMON &nbsp; / &nbsp; LIVE</small>
 <svg aria-hidden="true" viewBox="0 0 310 160">
 <defs>
 <linearGradient id="liveShell" x2="0.8" y2="1"><stop stop-color="#bafffe"/><stop offset=".43" stop-color="#13caff"/><stop offset="1" stop-color="#273ce1"/></linearGradient>
 <linearGradient id="liveSilver" x2="0.4" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#a1c8ff"/></linearGradient>
 </defs>
 <g fill="none" stroke="#76eaff" opacity=".7"><path d="M5 38h75l30 30h170l24-24M30 118h60l25-25h130l32 32h33M40 78h250" stroke-width="2"/>
 <circle cx="181" cy="80" r="73" stroke-width="3" stroke-dasharray="48 6 3 6"/>
 <circle cx="181" cy="80" r="88" stroke-dasharray="2 6" stroke-width="6"/></g>
 <g transform="translate(181 80) rotate(-23)">
 <circle r="57" fill="#041743" stroke="#91ffff" stroke-width="2"/>
 <path d="M-52 -5a52 52 0 0 1 104 0Z" fill="url(#liveShell)"/>
 <path d="M-52 5a52 52 0 0 0 104 0Z" fill="url(#liveSilver)"/>
 <path d="M-37 -25Q-24 -47 5 -45" fill="none" stroke="white" opacity=".8" stroke-linecap="round" stroke-width="5"/>
 <circle r="21" fill="#051d52"/><circle r="14" stroke="#56efff" fill="#1053c6" stroke-width="4"/><circle r="8" fill="white"/>
 </g><path fill="white" d="M96 16l3 11 11 3-11 3-3 11-3-11-11-3 11-3zm164 76 4 14 14 4-14 4-4 14-4-14-14-4 14-4z"/></svg>`;
 panel.append(liveTitle,liveCount);stats.prepend(panel);
}
async function refreshGlobal(){const t=++statsToken;
if(live){track.hidden=true;globalSummary.title=''}
if(storageError){globalSummary.textContent='Collection globale : sauvegarde inaccessible';return;}globalSummary.textContent='Calcul de la collection globale…';try{const d=await LivingDexTCGCatalog.collectionStats(collection,lang.value,owned);if(t!==statsToken)return;if(live&&!d.sets){globalSummary.textContent='Seules les extensions confirmées comptent dans la progression.';return}
if(live)track.hidden=false;
const pct=d.total?Math.round(d.obtained/d.total*100):0;globalSummary.textContent='Collection : '+d.obtained.toLocaleString('fr-FR')+' / '+d.total.toLocaleString('fr-FR')+' cartes · '+pct+' %';fill.style.width=pct+'%';globalSummary.title=d.missing+' manquantes · '+d.copies+' exemplaires · '+d.sets+' extensions';}catch(e){if(t===statsToken)globalSummary.textContent='Statistiques globales indisponibles : '+e.message;}}
const summary=make('p');summary.setAttribute('aria-live','polite');stats.append(summary);
const clearSearch=make('button','Effacer la recherche');clearSearch.onclick=()=>{search.value='';render();};clearSearch.textContent='×';clearSearch.setAttribute('aria-label','Effacer la recherche');searchRow.append(clearSearch);clearSearch.hidden=true;
const normalize=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const extensionBack=make('button','‹ Extensions');
extensionBack.className='extension-back';extensionBack.onclick=browse;extensionBack.hidden=true;body.prepend(extensionBack);
let activeSheet;
dialog.addEventListener('moduleleave',()=>activeSheet?.close());
function zoomable(img){const show=()=>{
 const zoom=LivingDexTCGCatalog.zoomCard(img);
 const big=zoom?.querySelector('img');
 if(big&&img.style.aspectRatio){
  big.style.aspectRatio=img.style.aspectRatio;
  big.style.setProperty('object-view-box',img.style.getPropertyValue('object-view-box'));
 }
};img.className='tcg-zoomable';img.tabIndex=0;img.setAttribute('role','button');img.title='Agrandir la carte';img.onclick=show;img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show()}};}
function showDetail(c){
const detail=make('section');detail.className='tcg-detail';
const sheet=activeSheet=cardPopup(body,c.name,detail,'Fermer la fiche');
sheet.addEventListener('close',()=>{if(sheet===activeSheet)activeSheet=null});
detail.append(make('h3',c.name),make('p','Numéro : '+c.localId),make('p','Langue : '+lang.options[lang.selectedIndex].text));if(c.variant==='jumbo')detail.append(make('p','Format Jumbo · '+c.baseSet+' · '+c.localId));if(scans.size){
 const selector=make('div'),frame=make('div'),caption=make('small');
 frame.className='tcg-print-frame';caption.setAttribute('aria-live','polite');
 const paint=()=>{
  const img=make('img');img.alt=c.name;zoomable(img);
  img.onerror=()=>frame.replaceChildren(make('p','Illustration non disponible'));
  frame.replaceChildren(img);picture(img,c,caption);
 };
 scanPicker(selector,()=>{paint();render()});paint();
 detail.append(selector,frame,caption,make('small','Quantité commune à toutes les éditions de cette carte.'));
}else if(!c.image)detail.append(make('p','Illustration non disponible'));else {const img=make('img');img.alt=c.name;img.style.cssText='max-width:220px;width:100%';LivingDexTCGCatalog.setCardImage(img,c.image);zoomable(img);detail.append(img);if(c.imageBaseCard)detail.append(make('p','Image de la carte promo au format normal : pas encore d’image de la version Jumbo.'));if(c.imageOriginCard)detail.append(make('p','Image de la carte d’origine ('+c.originSet+' n° '+String(c.originId).slice(c.originSet.length+1)+'), dont cette carte reprend l’illustration'+(c.originMatch==='probable'?' (rapprochement probable)':'')+' : pas encore d’image de cette impression.'));if(c.imageFallback)detail.append(make('p','Image en anglais : aucune illustration disponible dans cette langue.'));}
const label=make('label','Quantité possédée '),input=make('input');input.type='number';input.min='0';input.max='999999';input.step='1';input.value=String(quantity(c));label.append(input);const notice=make('p');notice.setAttribute('role','alert');input.disabled=storageError||unverified;
if(unverified)notice.textContent='Disponibilité numérique non confirmée : saisie désactivée.';
else if(storageError)notice.textContent='Sauvegarde inaccessible ou invalide : modification bloquée.';
else notice.textContent='Enregistrement automatique à la fermeture';
const detailKey=key(c),initial=input.value;
sheet.beforeDismiss=()=>{
 if(input.disabled||input.value===initial)return true;
 const fail=message=>{notice.textContent=message;input.focus();notice.scrollIntoView({block:'nearest'});return false};
 if(detailKey!==key(c)||unverified||storageError||String(quantity(c))!==initial)return fail('Fiche modifiée ailleurs. Rétablis la valeur initiale avant de quitter.');
 const n=Number(input.value);
 if(input.value===''||!Number.isSafeInteger(n)||n<0||n>999999)return fail('Quantité invalide. Saisis un entier entre 0 et 999 999.');
 const next={...owned};if(n)next[detailKey]=n;else delete next[detailKey];
 try{localStorage.setItem(storageKey,JSON.stringify(next))}catch{return fail('Échec de la sauvegarde. Réessaie avant de fermer.')}
 owned=next;queueSync();render();refreshGlobal();return true;
};
detail.append(label,notice);renderCollectorOdds(detail,c,set.value,lang.value,live,unverified);}

function renderCandidates(q){candidateSection.replaceChildren();if(!candidates.length)return;candidateSection.append(make('h3','Variantes supplémentaires à vérifier ('+candidates.length+')'),make('p','Non incluses dans les compteurs ni dans la collection principale.'));for(const c of candidates.filter(c=>normalize(c.name).includes(q)||normalize(c.localId).includes(q))){const item=make('p',String(c.name||c.id)+' · '+String(c.localId||c.id));candidateSection.append(item);}}
function render(){clearSearch.hidden=!search.value;const q=normalize(search.value.trim());const found=cards.filter(c=>(normalize(c.name).includes(q)||normalize(c.localId).includes(q))&&(filter.value==='all'||(filter.value==='owned'?quantity(c)>0:quantity(c)===0)));const obtained=cards.filter(c=>quantity(c)>0).length;const total=cards.reduce((n,c)=>n+quantity(c),0);summary.textContent=unverified?'Catalogue indicatif — exclu des statistiques Live':'Extension : '+obtained+' / '+cards.length+' obtenues · '+total+' exemplaires';grid.replaceChildren();renderCandidates(q);status.textContent=(partial?'Catalogue partiel — exhaustivité non confirmée · ':'')+(unverified?'Disponibilité non confirmée · ':'')+found.length+' cartes affichées';for(const c of found){const tile=make('button');tile.type='button';tile.className='secondary tcg-tile';tile.dataset.owned=String(quantity(c)>0&&!unverified);tile.onclick=()=>showDetail(c);if(c.image||scanFor(c)){const img=make('img');img.alt=c.name;img.loading='lazy';img.style.width='100%';img.onerror=()=>{const placeholder=make('div','Illustration indisponible');placeholder.className='tcg-placeholder';img.replaceWith(placeholder);tile.querySelector('.tcg-image-lang')?.remove();};const badge=view!=='catalog'?make('small'):null;
tile.append(img);if(badge)tile.append(badge);picture(img,c,badge);if(c.imageFallback||c.imageBaseCard||c.imageOriginCard){const note=make('small',c.imageBaseCard?(c.imageFallback?'Format normal, en anglais':'Image au format normal'):c.imageOriginCard?(c.imageFallback?'Carte d’origine, en anglais':'Image de la carte d’origine'):'Image en anglais');note.className='tcg-image-lang';tile.append(note);}}if(c.variant==='jumbo')tile.append(make('p','Jumbo · '+c.baseSet));if(!c.image&&!scanFor(c)){const placeholder=make('div','Illustration indisponible');placeholder.className='tcg-placeholder';tile.prepend(placeholder);}tile.append(make('strong',c.name),make('p',String(c.localId)),make('p',unverified?'À vérifier':quantity(c)>0?'Obtenu × '+quantity(c):'Non obtenu'));grid.append(tile);}}
async function loadCards(){resetScans();const t=++token;partial=false;activeSheet?.close();summary.textContent='';cards=[];candidates=[];candidateSection.replaceChildren();grid.replaceChildren();status.textContent='Chargement…';if(!set.value){status.textContent=live?'Aucune extension Live vérifiée pour cette langue. Le catalogue physique ne sera pas utilisé comme substitut.':'Aucune extension';return;}try{const [d,idx]=await Promise.all([LivingDexTCGCatalog.cards(set.value,lang.value,collection,live),editionIndex(set.value,lang.value)]);if(t!==token)return;
if(idx){scans=idx;scanPicker(scanBar,render);scanBar.hidden=false;}unverified=live&&d.liveEligibility!=='verified';partial=d.status==='partial-reviewed-scope';cards=d.cards;candidates=d.candidates||[];render();}catch(e){if(t===token)status.textContent='Chargement impossible : '+e.message;}}
async function loadSets(){resetScans();
if(live){liveSearch.hidden=true;liveTitle.textContent='Catalogue Live';liveCount.textContent=''}
extensionBack.hidden=true;nav.replaceChildren();logo.replaceChildren();filter.hidden=true;set.hidden=true;searchRow.hidden=true;refreshGlobal();const t=++token;activeSheet?.close();summary.textContent='';set.replaceChildren();grid.replaceChildren();cards=[];candidates=[];candidateSection.replaceChildren();status.textContent='Chargement…';try{const [list,cat]=await Promise.all([LivingDexTCGCatalog.sets(collection,lang.value,live),fetch('data/tcg-sets.json').then(r=>{if(!r.ok)throw Error('Catalogue');return r.json()})]);if(t!==token)return;const names=new Map(cat.sets.map(s=>[s.id,s.localized[lang.value]?.name]));for(const s of list.filter(s=>s.localized))set.add(new Option((names.get(s.id)||s.id)+(live&&s.liveEligibility!=='verified'?' — à vérifier':''),s.id));catalogRows=list.filter(s=>s.localized);catalogMeta=new Map(cat.sets.map(s=>[s.id,s.localized[lang.value]]));era='';browse();if(!catalogRows.length)status.textContent='Aucune extension disponible dans cette langue.';}catch(e){if(t===token)status.textContent='Chargement impossible : '+e.message;}}
button.onclick=()=>navigateModule(dialog.id);
dialog.onEnter=()=>{backupMenu.open=false;window.scrollTo(0,0);loadSets();if(auto.checked&&localStorage.getItem(dirtyKey))queueSync();};lang.onchange=loadSets;set.onchange=loadCards;search.oninput=render;
}
mount('physical');
mount('live');
const menu=document.querySelector('#homeMenu nav');
if(menu){
const pocket=document.getElementById('pocketOpen');
entry=document.createElement('button');entry.className='secondary';entry.textContent='Cartes Pokémon';
const chooser=document.createElement('section');chooser.hidden=true;chooser.id='cartes';entry.id='cardsOpen';chooser.className='tcg-view lobby';chooser.setAttribute('aria-label','Cartes Pokémon');
const head=document.createElement('div');head.className='tcg-head';

const title=document.createElement('h2');title.textContent='Cartes Pokémon';head.append(title);
const body=document.createElement('div');body.className='tcg-body';

const intro=document.createElement('div');intro.className='lobby-intro';
intro.innerHTML='<small>PokéSpheria</small><h3>Mes collections</h3>';
body.append(intro);
const editions=['Classeur','Booster','Combat'];
let index=0;
for(const item of [launchers[0],{label:'TCG Pocket',button:pocket},launchers[1]]){
if(!item?.button)continue;const b=document.createElement('button');const i=index++;
b.className='foil-choice';
b.setAttribute('aria-label',item.label);
b.innerHTML='<span class="foil-name"><small>'+editions[i]+'</small><strong>'+item.label+'</strong><i aria-hidden="true"></i></span>';
b.prepend(foilArt(i));
b.onclick=()=>{item.button.click()};body.append(b);}
if(pocket)pocket.hidden=true;
chooser.append(head,body);document.body.append(chooser);menu.append(entry);entry.onclick=()=>navigateModule('cartes');
}
})();

/* Categorised home navigation; preserve existing button handlers and translated labels. */
(()=>{
const menu=document.querySelector('#homeMenu nav');if(!menu)return;
const cards=[...menu.children].find(e=>e.tagName==='BUTTON'&&e.textContent.trim()==='Cartes Pokémon');
const ns='http://www.w3.org/2000/svg';
const paths={
ball:'<circle cx="12" cy="12" r="10" fill="#fff"/><path d="M2 12a10 10 0 0 1 20 0Z" fill="#ef4444"/><path d="M2 12h20"/><circle cx="12" cy="12" r="3" fill="#fff"/>',
person:'<circle cx="12" cy="7" r="4" fill="#facc15"/><path d="M4 22v-4a8 8 0 0 1 16 0v4Z" fill="#facc15"/>',
rules:'<rect x="5" y="3" width="14" height="19" rx="2" fill="#fbbf24"/><path d="m8 10 2 2 5-5m-7 10h8" stroke="#172033"/>',
map:'<path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3Z" fill="#4ade80"/><path d="M9 2v17M15 5v17"/>',
bag:'<rect x="5" y="5" width="14" height="17" rx="4" fill="#e8b923"/><path d="M9 5V2h6v3M8 14h8v5H8Z"/>',
game:'<rect x="5" y="2" width="14" height="20" rx="3" fill="#c4b5fd"/><rect x="8" y="5" width="8" height="7" fill="#334155"/><path d="M8 17h5m-2.5-2.5v5m5-2h1"/>',
cards:'<rect x="2" y="4" width="14" height="18" rx="2" fill="#60a5fa" transform="rotate(-12 9 13)"/><rect x="9" y="2" width="13" height="19" rx="2" fill="#fff"/><circle cx="15.5" cy="11" r="4" fill="#ef4444"/><path d="M12 11h7"/>',
globe:'<circle cx="12" cy="12" r="10" fill="#38bdf8"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20M4 7h16M4 17h16"/>',
cloud:'<path d="M6 20a5 5 0 0 1-1-10 7 7 0 0 1 13-2 6 6 0 0 1 0 12Z" fill="#38bdf8"/><path d="m8 14 4-4 4 4m-4-4v8"/>'
};
function icon(key){const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('fill','none');svg.setAttribute('stroke','#172033');svg.setAttribute('stroke-width','1.5');svg.innerHTML=paths[key];return svg;}
const home=document.createElement('button');home.type='button';home.className='secondary home-current';home.textContent='Mon Living Dex';home.setAttribute('aria-current','page');home.onclick=()=>{location.hash='dex';document.getElementById('homeMenu').open=false;};
const landing=document.createElement('button');landing.type='button';landing.className='secondary';landing.id='spheriaHomeOpen';landing.textContent='Accueil PokéSpheria';landing.onclick=()=>{location.hash='';};
const groups=[['PokéSpheria','#d4af55',[[landing,'ball']]],['Collection & Suivi','#38bdf8',[[home,'ball'],['trainerOpen','person'],['showRules','rules']]],['Exploration & Encyclopédies','#4ade80',[['exploreOpen','map'],['itemsOpen','bag']]],['Jeux & Cartes','#a78bfa',[['physicalOpen','game'],[cards,'cards']]],['Paramètres & Données','#facc15',[['languageOpen','globe'],['cloudOpen','cloud']]]];
for(const [title,color,entries] of groups){const section=document.createElement('section');section.className='home-menu-group';section.style.setProperty('--group-accent',color);const h=document.createElement('h3');h.textContent=title;section.append(h);for(const [ref,key] of entries){const b=typeof ref==='string'?document.getElementById(ref):ref;if(!b)continue;b.classList.add('home-menu-entry');b.style.setProperty('--menu-icon','url("data:image/svg+xml,'+encodeURIComponent(new XMLSerializer().serializeToString(icon(key)))+'")');section.append(b);}menu.append(section);}
const style=document.createElement('style');style.textContent=`
#homeMenu nav{max-height:min(72dvh,680px);overflow-y:auto;overscroll-behavior:contain;gap:8px;padding:10px}
#homeMenu .home-menu-group{display:grid;gap:4px;min-width:0}
#homeMenu .home-menu-group h3{font-size:13px;margin:5px 0 2px;padding:0 3px 5px;color:var(--group-accent);border-bottom:2px solid var(--group-accent);text-align:left}
#homeMenu nav .home-menu-entry{display:flex;align-items:center;gap:10px;min-height:44px;padding:8px 10px;font-size:14px;line-height:1.25;color:inherit;background:var(--bg);border:1px solid var(--line);border-radius:10px;white-space:normal}
#homeMenu .home-menu-entry::before{content:'';flex:0 0 26px;height:26px;background:var(--menu-icon) center/contain no-repeat}
#homeMenu .home-menu-entry::after{content:'›';margin-left:auto;font-size:22px;line-height:1}
#homeMenu nav .home-current[aria-current=page]{background:#a51d35;color:white}
`;document.head.append(style);
})();


/* PokéSpheria landing: existing launchers remain the single source of navigation. */
(()=>{
const root=document.createElement('section');root.id='spheriaLanding';root.setAttribute('aria-label','Accueil PokéSpheria');
root.innerHTML='<div class="spheria-hero"><h1><img class="spheria-official-logo" src="assets/pokespheria-logo.png" alt="PokéSpheria — Votre univers Pokémon. — By Noctalium13" width="1536" height="1536"></h1></div><div class="spheria-grid"></div>';
document.body.prepend(root);
const menu=document.querySelector('#homeMenu nav');
const entries=[['Mon Living Dex','🔴','#dc5265',menu.querySelector('.home-current')],['Cartes Pokémon','🃏','#60a5fa',[...menu.querySelectorAll('button')].find(b=>b.textContent.trim()==='Cartes Pokémon')],['Explorateur de lieux','🗺️','#34d399',document.getElementById('exploreOpen')],['Encyclopédie des objets','🎒','#e8b923',document.getElementById('itemsOpen')],['Jeux et consoles Pokémon','🎮','#a78bfa',document.getElementById('physicalOpen')]];
for(const [name,icon,color,launcher] of entries){if(!launcher)continue;const b=document.createElement('button');b.type='button';b.style.setProperty('--module-color',color);b.textContent=icon+' '+name;b.onclick=()=>launcher.click();root.querySelector('.spheria-grid').append(b);}

function route(){const landing=!location.hash;document.body.classList.toggle('spheria-home',landing);const dex=menu.querySelector('.home-current');const home=document.getElementById('spheriaHomeOpen');if(dex){if(location.hash==='#dex')dex.setAttribute('aria-current','page');else dex.removeAttribute('aria-current');}if(home){if(landing)home.setAttribute('aria-current','page');else home.removeAttribute('aria-current');}}
window.addEventListener('hashchange',route);window.addEventListener('popstate',route);route();
const style=document.createElement('style');style.textContent=`
#spheriaLanding{display:none;max-width:760px;margin:auto;padding:24px 16px;min-height:100dvh;color:#fff;background:radial-gradient(ellipse at top,#243d70,#08152f 65%)}
body.spheria-home #spheriaLanding{display:block}
body.spheria-home #homeHeader,body.spheria-home>main,body.spheria-home>footer{display:none!important}
.spheria-hero{text-align:center;padding:12px 0;color:#e8c66c}.spheria-official-logo{display:block;width:min(100%,360px);height:auto;margin:auto;border-radius:20px}.spheria-hero h1{font-size:clamp(32px,8vw,52px)}.spheria-hero p{color:#fff}.spheria-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:20px 0}.spheria-grid button{min-height:100px;background:#142644;color:white;border:2px solid var(--module-color);border-radius:16px}
#exploreDialog{--accent:#34d399}#itemsDialog{--accent:#e8b923}#physicalDialog{--accent:#a78bfa}.tcg-view,#pocketDialog{--accent:#60a5fa}.tcg-head{border-bottom:3px solid var(--accent)}
`;document.head.append(style);
})();

/* Module-specific visual identity, scoped to avoid changing shared collection UI. */
(()=>{
const style=document.createElement('style');style.textContent=`
#exploreDialog{--accent:#34d399;--module-tint:#34d399}
#itemsDialog{--accent:#e8b923;--module-tint:#e8b923}
#physicalDialog{--accent:#a78bfa;--module-tint:#a78bfa}
#pocketDialog,.tcg-view{--accent:#60a5fa;--module-tint:#60a5fa}
.modulePage:not([hidden]),.tcg-view{background-image:linear-gradient(155deg,color-mix(in srgb,var(--module-tint) 9%,transparent),transparent 260px)}
.modulePage>h2,#exploreDialog .exploreHeader,.tcg-head{border-color:var(--line);border-left:4px solid var(--module-tint)}
.modulePage .module-menu summary,.tcg-view .module-menu summary{border-color:var(--module-tint)}
.modulePage .exploreChoices button.selected,.modulePage .exploreChoices button[aria-pressed=true]{background:color-mix(in srgb,var(--module-tint) 20%,var(--card));color:var(--ink);border:2px solid var(--module-tint)}
.tcg-view .tcg-track span{background:var(--module-tint)}
.spheria-grid button:focus-visible,.module-menu summary:focus-visible{outline:3px solid #d4af55;outline-offset:3px}
.spheria-grid button{box-shadow:inset 0 0 24px color-mix(in srgb,var(--module-color) 12%,transparent)}
`;document.head.append(style);
})();

/* Global appearance preference, independent of collection storage. */
(()=>{
const key='pokespheria.appearance';const media=matchMedia('(prefers-color-scheme: dark)');let mode='system';try{const saved=localStorage.getItem(key);if(['light','dark','system'].includes(saved))mode=saved}catch{}
function apply(){const dark=mode==='dark'||(mode==='system'&&media.matches);document.documentElement.dataset.spheriaTheme=dark?'dark':'light';}
const dialog=document.createElement('dialog');dialog.id='spheriaAppearance';dialog.innerHTML='<h2>Apparence</h2><p>Choisir le thème de tous les modules.</p>';for(const [value,label] of [['light','☀ Mode clair'],['dark','☾ Mode sombre'],['system','Suivre le système']]){const row=document.createElement('label');const input=document.createElement('input');input.type='radio';input.name='spheria-theme';input.value=value;input.checked=mode===value;input.onchange=()=>{mode=value;try{localStorage.setItem(key,mode)}catch{}apply()};row.append(input,document.createTextNode(label));dialog.append(row)}const close=document.createElement('button');close.textContent='Fermer';close.onclick=()=>dialog.close();dialog.append(close);document.body.append(dialog);
const button=document.createElement('button');button.type='button';button.id='spheriaAppearanceOpen';button.className='secondary home-menu-entry';button.textContent='Apparence';button.onclick=()=>dialog.showModal();const groups=document.querySelectorAll('#homeMenu .home-menu-group');groups[groups.length-1]?.append(button);
const home=document.getElementById('spheriaLanding');
const row=document.createElement('div');row.className='module-nav-bar';
row.innerHTML='<h2>Accueil</h2>';row.id='landingBar';home.before(row);
const appearance=document.createElement('button');appearance.textContent='Apparence';appearance.onclick=()=>dialog.showModal();home.append(appearance);
media.addEventListener('change',apply);apply();
const style=document.createElement('style');style.textContent=`
:root[data-spheria-theme=light]{color-scheme:light;--bg:#f5f5f5;--card:#fff;--ink:#171717;--muted:#525252;--line:#dedede;--soft:#eee;--dex-art:#eee;--dex-secondary:#eee;--dex-secondary-ink:#222;--green:#147d4b;--amber:#855600;--red:#b42318}
:root[data-spheria-theme=dark]{color-scheme:dark;--bg:#111;--card:#222;--ink:#fafafa;--muted:#bbb;--line:#414141;--soft:#303030;--dex-art:#292929;--dex-secondary:#303030;--dex-secondary-ink:#fff}
#homeHeader{background:#b92336!important;color:white}
#exploreDialog{--accent:#52834b;--module-tint:#52834b;--blue:#416d3b}
#itemsDialog{--accent:#e8b923;--module-tint:#e8b923;--blue:#9a7000}
#physicalDialog{--accent:#843dbb;--module-tint:#843dbb;--blue:#843dbb}
#pocketDialog,.tcg-view{--accent:#2563eb;--module-tint:#2563eb;--blue:#2563eb}
#exploreDialog .exploreHeader,.modulePage>h2,.tcg-head{background:var(--blue);color:white}
#spheriaAppearance{background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:16px;padding:20px;width:min(90vw,400px)}
#spheriaAppearance label{display:flex;align-items:center;gap:12px;padding:12px 0}
#spheriaAppearance input{accent-color:#b92336;width:20px;height:20px}
`;document.head.append(style);
})();

/* Ball icons shared by the landing and navigation. */
(()=>{
const colors=['#d92338','#2563eb','#52834b','#e8b923','#843dbb'];
const patterns=['','<path d="M5 8l5-4 4 8-5 2m20-6-5-4-4 8 5 2" fill="#ef4444"/>','<path d="M4 10l7-6 7 6-5 6H4m18-12 8 6 2 6-9-3" fill="#b9ac79"/>','<path d="M5 7h7v10H7zm17 0h7l-2 10h-5z" fill="#171717"/>','<ellipse cx="9" cy="9" rx="4" ry="3" fill="#e981c9"/><ellipse cx="25" cy="9" rx="4" ry="3" fill="#e981c9"/><text x="17" y="12" font-size="8" text-anchor="middle" fill="white" stroke="none">M</text>'];
const names=['Mon Living Dex','Cartes Pokémon','Explorateur de lieux','Encyclopédie des objets','Jeux et consoles'];
function url(i){return 'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 34"><circle cx="17" cy="17" r="15" fill="white" stroke="#171717" stroke-width="2"/><path d="M2 17a15 15 0 0 1 30 0Z" fill="'+colors[i]+'"/>'+patterns[i]+'<path d="M2 17h30" stroke="#171717" stroke-width="3"/><circle cx="17" cy="17" r="5" fill="white" stroke="#171717" stroke-width="2"/></svg>')+'")'}
for(const b of document.querySelectorAll('#homeMenu nav button,.spheria-grid button')){const i=names.findIndex(n=>b.textContent.includes(n));if(i<0)continue;b.style.setProperty('--menu-icon',url(i));b.style.setProperty('--module-color',colors[i]);if(b.closest('.spheria-grid')){b.textContent=names[i];b.classList.add('spheria-ball-tile')}}
const st=document.createElement('style');st.textContent='.spheria-ball-tile::before{content:"";display:block;width:52px;height:52px;margin:0 auto 10px;background:var(--menu-icon) center/contain no-repeat}.spheria-ball-tile{min-height:110px}';document.head.append(st);
})();

/* Shared responsive finishing touches. */
(()=>{const st=document.createElement('style');st.textContent=`
#spheriaLanding{box-sizing:border-box}
.spheria-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
.spheria-grid .spheria-ball-tile{padding:14px 8px;line-height:1.35;overflow-wrap:anywhere;font-weight:700}
.spheria-grid .spheria-ball-tile:last-child:nth-child(odd){grid-column:1/-1;width:calc((100% - 12px)/2);justify-self:center}
#spheriaLanding>button{min-height:44px;margin:4px;color:#fff;background:#142644;border:1px solid #d4af55;border-radius:12px}
.module-menu nav button[aria-current=page],#homeMenu nav button[aria-current=page]{border:2px solid var(--module-color,#d4af55);font-weight:700}
.module-menu nav button:focus-visible,#homeMenu nav button:focus-visible{outline:2px solid var(--module-color,#d4af55);outline-offset:2px}
@media(min-width:650px){.spheria-grid{grid-template-columns:repeat(5,minmax(0,1fr))}.spheria-grid .spheria-ball-tile:last-child:nth-child(odd){grid-column:auto;width:100%}}
`;document.head.append(st)})();

(()=>{
 const style=document.createElement('style');style.textContent=`
.tcg-view .tcg-detail{min-width:0;align-items:start;scroll-margin-top:88px}
.tcg-view .tcg-detail .collector-odds{min-width:0;display:grid;gap:8px;padding:clamp(12px,2vw,20px);border:1px solid var(--edge);background:var(--paper);border-radius:16px;line-height:1.4;font-size:15px}
.collector-odds h4{margin:0;font-size:19px}
.collector-odds>div{display:grid;gap:12px;min-width:0}
.collector-odds small{font-size:13px;color:var(--hint)}
.collector-odds .collector-rate,.tcg-view .collector-odds label{display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:650}
.collector-rate{flex-wrap:wrap;color:var(--foil)}
.collector-rate strong{font-size:24px}
.tcg-view .tcg-detail .collector-odds input{width:102px;min-width:82px;min-height:44px;background:var(--panel);text-align:center;padding:6px;border-radius:10px}
.collector-odds output{display:grid;gap:4px;padding:14px;color:#fff;border-radius:12px;background:linear-gradient(115deg,#07398b,#0462cc)}
.collector-odds output strong{font-size:26px}
.collector-odds a,.collector-odds summary{color:var(--foil);font-weight:600;cursor:pointer}
.tcg-view .collector-odds details p{margin-block:8px}
@media(min-width:850px){
 .tcg-view .tcg-detail{grid-template-columns:minmax(0,2fr) minmax(0,3fr);column-gap:24px}
 .tcg-view .tcg-detail>*{grid-column:1;min-width:0}
 .tcg-view .tcg-detail .collector-odds{grid-column:2;grid-row:1/span 12}
}

/* The collection lobby, albums and Pocket share the theme preference. */
section.tcg-view,#pocketDialog.modulePage{
 --paper:#f3f8ff;--panel:#fff;--text:#06265f;--hint:#355783;--edge:#b9d6ff;
 --foil:#045dd7;--deep:#064cb8;--glint:#76cfff;--cover:#1065ea;--spark:#045dd7;
 --field:linear-gradient(145deg,#95d8ff,#147afa 60%,#064cc7);--outline:#fff;
 color:var(--text);background:radial-gradient(ellipse at 50% 0,color-mix(in srgb,var(--foil) 8%,transparent),transparent 57%),var(--paper);
 font-family:system-ui,sans-serif
}
section.tcg-view{width:100%;height:100dvh;border-radius:0;max-height:100dvh}
:root[data-spheria-theme=dark] :is(section.tcg-view,#pocketDialog.modulePage){
 --paper:#020306;--panel:#070c14;--text:#f1f8ff;--hint:#a0c4ef;--edge:#174882;--foil:#69bcff;
 --deep:#001e52;--cover:#032451;--spark:#66c5ff;--outline:#60baff;
 --field:linear-gradient(140deg,#0354bb,#001432 60%,#000)
}
section.tcg-view .tcg-head{
 padding:12px max(16px,calc((100vw - 1140px)/2));background:var(--panel);color:var(--text);border-bottom:1px solid var(--edge);gap:16px;z-index:9
}
.tcg-view .tcg-head h2{font-size:clamp(16px,2vw,21px);letter-spacing:-.03em}

section.tcg-view .tcg-body{max-width:1180px;gap:14px;padding-block:24px 44px}
section.lobby .tcg-body{max-width:1110px;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(14px,2vw,30px);padding-top:clamp(26px,6vh,80px)}
.lobby-intro{grid-column:1/-1;text-align:center;padding-bottom:8px}
.lobby-intro small,.foil-name small,.era-tag{font-size:11px;letter-spacing:.18em;text-transform:uppercase;font-weight:800}
.lobby-intro small{color:var(--foil)}
.lobby-intro h3{margin:6px 0;font-size:clamp(28px,4vw,48px);letter-spacing:-.055em;line-height:1.13}
.tcg-view button.foil-choice{
 display:block;position:relative;padding:0;isolation:isolate;border-radius:22px;border:1px solid var(--edge);
 background:var(--panel);text-align:left;color:var(--text);box-shadow:0 12px 30px -14px #04092380,inset 0 0 0 3px #ffffff18;overflow:hidden;font-family:inherit
}
.foil-choice:after{content:'';position:absolute;inset:7px;pointer-events:none;border:1px solid var(--edge);border-radius:16px}
.foil-art{position:relative;display:block;width:100%;aspect-ratio:360/330;overflow:hidden;background:radial-gradient(ellipse at 70% 38%,color-mix(in srgb,var(--energy) 44%,transparent),transparent 58%),var(--field);color:var(--outline);mask-image:linear-gradient(black 88%,transparent)}
.foil-choice:nth-of-type(1){--energy:#42f1ff}
.foil-choice:nth-of-type(2){--energy:#ffdc43}
.foil-choice:nth-of-type(3){--energy:#ff90af}
.foil-art svg{width:100%;display:block}
.album-mascot{position:absolute;object-fit:contain;pointer-events:none;filter:drop-shadow(0 2px 1px #fffd) drop-shadow(0 8px 8px #001c5f88)}
.foil-art .album-mark{position:absolute;object-fit:contain;inset:10% 12%;width:76%;height:80%;filter:drop-shadow(0 3px 4px #00154285)}
.foil-choice:first-of-type .album-mark{clip-path:inset(20% 0 16% 0 round 6%);background:white}
.foil-choice:nth-of-type(2) .album-mark{background:#fff;clip-path:inset(10% 0 round 6%)}
.foil-choice:nth-of-type(3) .album-mark{width:93%;height:100%;inset:0 3.5%}
.tcg-view .tcg-grid button.era-card .album-mark{position:absolute;right:4%;top:6%;width:48%;height:84%;object-fit:contain;filter:drop-shadow(0 1px 2px #fff9)}
.tcg-view .tcg-grid button.era-card:has(.album-mark) strong{max-width:49%}
@media(max-width:1099px){
 .tcg-view .tcg-grid button.era-card .album-mark{top:17%;width:86%;height:41%;right:7%}
 .tcg-view .tcg-grid button.era-card:has(.album-mark) strong{max-width:100%}
}
@media(max-width:759px){
 .foil-choice .foil-art:has(.album-mark){mask-image:linear-gradient(90deg,black 90%,transparent)}
 .foil-art .album-mark{width:72%;left:10%}
 .foil-choice:nth-of-type(3) .album-mark{left:1%}
}

.foil-art .album-mascot{width:90%;height:90%;left:5%;top:5%}
.foil-choice:nth-of-type(2) .album-mascot{width:77%;height:77%;top:11%;left:12%}
.foil-art:after{content:"✦";position:absolute;color:#fff;top:11%;left:11%;font-size:30px;text-shadow:0 0 10px #fff,2.4em 7em 0 var(--energy),8em 5.2em 0 var(--energy)}
.foil-choice .foil-name{padding-top:12px}
.foil-name{display:grid;grid-template-columns:1fr 40px;align-items:center;padding:0 7% 9%;gap:5px}
.foil-name small{grid-column:1;color:var(--spark)}
.foil-name strong{grid-column:1;font-size:clamp(20px,2.1vw,30px);letter-spacing:-.04em;line-height:1.1}
.foil-name i{grid-column:2;grid-row:1/3;display:grid;place-items:center;aspect-ratio:1;border:1px solid var(--edge);border-radius:50%;font:24px system-ui;color:var(--spark)}
.tcg-view :is(button,input,select,summary):focus-visible,#pocketDialog button:focus-visible{outline:3px solid var(--foil);outline-offset:3px}
@media(hover:hover) and (prefers-reduced-motion:no-preference){
 .foil-choice,.tcg-view .tcg-tile,.era-card,.foil-art{transition:transform .23s ease}
 .foil-choice:hover,.tcg-view .tcg-tile:hover,.era-card:hover{transform:translateY(-4px)}
 .foil-choice:hover .foil-art{transform:scale(1.05)}
}
@media(max-width:759px){
 section.lobby .tcg-body{grid-template-columns:1fr;gap:14px;padding:24px 16px 30px;max-width:520px}
 .lobby-intro{text-align:left;padding:0 2px 6px}
 .tcg-view button.foil-choice{display:flex;align-items:center;border-radius:19px;min-height:130px}
 .foil-choice .foil-art{width:51%;mask-image:linear-gradient(90deg,black 76%,transparent)}
 .foil-name{display:flex;flex-direction:column;align-items:flex-start;padding:12px 4px 12px 0;gap:7px}
 .foil-name strong{font-size:clamp(18px,5.25vw,25px)}
 .foil-name small{font-size:10px;letter-spacing:.1em}
 .foil-name i{font-size:18px;width:29px}
 .tcg-view .tcg-head{gap:9px}
}
.tcg-view .tcg-body :is(.tcg-stats,.tcg-controls,.tcg-backup,.tcg-detail,.tcg-tile),#pocketDialog .generalCard{background:var(--panel);border-color:var(--edge);color:var(--text)}
.tcg-body :is(p,section,div):empty{display:none}
.tcg-view .tcg-body .tcg-stats,#pocketDialog.modulePage>h2{
 position:relative;overflow:hidden;border:none;border-radius:18px;padding:24px;
 background:repeating-radial-gradient(circle at 90% 120%,transparent 0 16px,#ffffff14 17px 18px),linear-gradient(110deg,#0b152d,var(--deep) 55%,color-mix(in srgb,var(--glint) 40%,var(--deep)));color:white
}
.tcg-view .tcg-stats p{color:#eef5ff}
.tcg-view .tcg-stats p:first-child{color:white;font-size:clamp(16px,2vw,21px)}
.tcg-view .tcg-stats .tcg-track{background:#ffffff30;height:7px;max-width:540px}
.tcg-view .tcg-stats .tcg-track span{background:var(--glint)}
.tcg-view .tcg-controls{display:flex;flex-wrap:wrap}
.tcg-view .tcg-controls select{flex:1 1 155px}
.tcg-view .tcg-search{flex:2 1 235px}
.tcg-view .tcg-backup summary{min-height:24px;line-height:24px}
.tcg-view .tcg-backup .tcg-missing-list{font-size:13px}
.tcg-view .tcg-grid{gap:14px}
.tcg-view .tcg-grid>button:not(.tcg-tile),#pocketDialog :is([data-pocket-set],[data-pocket-series]){
 background:var(--panel);color:var(--text);padding:16px;border:1px solid var(--edge);min-height:92px;display:grid;align-content:center;justify-items:center;gap:10px;white-space:normal
}
.tcg-view .tcg-grid>button.era-card,#pocketDialog #pocketList button[data-pocket-series]{
 position:relative;overflow:hidden;isolation:isolate;border-radius:16px;color:white;text-align:left;justify-items:start;
 min-height:148px;padding:18px;border:0;align-content:end;
 background:linear-gradient(90deg,var(--deep) 2%,transparent 100%),var(--field)
}
.era-card:before,#pocketList button[data-pocket-series]:before,.lobby-intro small:before,.lobby-intro small:after{
 content:"";display:inline-block;width:1.6em;aspect-ratio:1;border-radius:50%;vertical-align:middle;margin:0 .7em;
 background:radial-gradient(circle,transparent 0 13%,currentColor 14% 21%,transparent 22% 30%,#0000 31%),radial-gradient(circle,transparent 0 30%,currentColor 31% 50%,transparent 51%) top/100% 100% no-repeat;
 mask:radial-gradient(circle,black 0 31%,transparent 32%),linear-gradient(black 46%,transparent 46% 54%,black 54%);
 border:2px solid currentColor
}
.era-card:before,#pocketList button[data-pocket-series]:before{position:absolute;right:-15px;top:-16px;width:154px;border-width:9px;opacity:.24;transform:rotate(-25deg);margin:0;z-index:-1}
.era-card .album-mascot{height:94%;width:48%;right:0;top:3%;z-index:-1}
.era-card strong{max-width:76%}
.era-card .era-tag{color:#eaf7ff;margin-bottom:auto}
.era-card strong{font-size:18px;line-height:1.12;text-shadow:0 1px 5px #0007}
.era-card span:last-child{font-size:13px;font-weight:500}
.tcg-view .tcg-grid>button.tcg-tile{box-shadow:0 5px 14px -9px #0006;border-radius:12px;gap:4px;padding:8px}
.tcg-view .tcg-tile strong{padding-top:6px}
.tcg-view .tcg-tile[data-owned=true]{border:2px solid var(--foil)}
.tcg-view .tcg-grid .tcg-tile[data-owned=true] p:last-child{color:var(--foil);font-weight:bold}
.tcg-view .tcg-body .tcg-placeholder{display:grid;place-items:center;aspect-ratio:5/7;color:var(--hint);border:1px dashed var(--edge);background:var(--paper)}
#pocketDialog.modulePage{max-width:1160px;margin:auto;padding:16px}
#pocketDialog #pocketList:has(>[data-pocket-series]){display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:14px}
#pocketDialog #pocketList [data-pocket-set]{border-radius:14px}
#pocketDialog #pocketList .exploreChoices [aria-pressed=true]{color:white;background:#045dd7}
@media(min-width:950px){
 .tcg-view .tcg-grid:has(.tcg-tile){grid-template-columns:repeat(6,minmax(0,1fr))}
 #pocketDialog #pocketList div:has(>[data-pocket-set]){grid-template-columns:repeat(4,minmax(0,1fr))!important}
}
@media(max-width:650px){
 .tcg-view .tcg-body .tcg-grid{gap:9px}
 .tcg-view .tcg-grid>button.era-card{padding:14px;min-height:138px}
 .era-card strong{font-size:16px}
 .tcg-view .tcg-body .tcg-stats{padding:16px}
 .tcg-view .tcg-head .module-menu summary{font-size:13px;padding:12px 8px}
}
section.tcg-view .tcg-head{border-left:0}
section.tcg-view .tcg-head summary,#pocketDialog .module-menu summary{border-color:var(--edge);background:var(--paper);color:var(--text)}
.tcg-view .tcg-grid>button.era-card:after,#pocketDialog #pocketList button[data-pocket-series]:after{content:'';position:absolute;inset:0;background:linear-gradient(30deg,#000d28c9,transparent 75%);z-index:-1}
.tcg-view .tcg-grid>button.era-card:focus-visible,#pocketDialog button:focus-visible{outline-offset:2px}
.tcg-view .tcg-body .tcg-backup summary{min-height:44px;display:list-item;padding:10px 0}
.tcg-view .tcg-backup{padding-block:0}
.tcg-view .tcg-backup[open]{padding-bottom:12px}
.tcg-view .tcg-grid:empty{display:none}
.tcg-view .tcg-body .tcg-tile img{height:auto}
.tcg-view .tcg-grid>button:not(.tcg-tile):hover,#pocketDialog :is([data-pocket-series],[data-pocket-set]):hover{box-shadow:0 0 0 2px var(--foil)}
#pocketDialog .module-nav-bar{justify-content:space-between}
#pocketDialog.modulePage{min-height:100dvh}
#pocketDialog .pocket-tools{margin:18px 0;padding:14px;background:var(--panel);border:1px solid var(--edge);border-radius:16px}
#pocketDialog .pocket-tools summary{font-weight:bold;cursor:pointer}
#pocketDialog .pocket-tools p{font-size:13px}
#pocketDialog .pocket-tools a,.tcg-view .tcg-backup a{color:var(--foil)}
#pocketDialog #pocketList [data-pocket-series]{font-size:18px;text-shadow:0 1px 5px #0007}
@media(min-width:760px) and (max-width:900px){.foil-name{grid-template-columns:1fr 30px}.foil-name strong{font-size:18px}}
.tcg-view .foil-name i{background:var(--foil);color:var(--panel);border:none}
.tcg-view .tcg-body :is(select,input:not([type=checkbox])),#pocketDialog input:not([type=checkbox]){background:var(--paper);border-color:var(--edge);color:var(--text)}
.tcg-view .tcg-head .module-menu summary,#pocketDialog .module-menu summary{color:var(--foil)}
@media(max-width:759px){
 .foil-choice .foil-art{align-self:stretch;min-height:145px;flex-shrink:0}
 .foil-choice:nth-of-type(1){--energy:#42f1ff}
.foil-choice:nth-of-type(2){--energy:#ffdc43}
.foil-choice:nth-of-type(3){--energy:#ff90af}
.foil-art svg{height:100%;position:absolute;inset:0}
 .foil-art:after{font-size:17px}
 .tcg-view .foil-choice .foil-name{padding-left:6px}
}
.foil-name i{line-height:1}
.foil-name i::before{content:"";width:26%;height:26%;border:solid currentColor;border-width:2px 2px 0 0;transform:translateX(-11%) rotate(45deg)}
.tcg-view .tcg-grid>button.era-card:after{background:linear-gradient(90deg,#0013389c 0%,#00113355 52%,transparent 80%)}
.tcg-view .tcg-grid>button.era-card strong{max-width:53%;text-wrap:balance;overflow-wrap:anywhere}
@media(max-width:1099px){
 .tcg-view .tcg-grid>button.era-card{min-height:174px;gap:6px;align-content:end}
 .tcg-view .tcg-grid>button.era-card .era-tag{position:absolute;top:15px;left:12px}
 .tcg-view .tcg-grid>button.era-card strong{max-width:100%;font-size:15px}
 .tcg-view .tcg-grid>button.era-card .album-mascot{height:56%;width:68%;right:2%;top:3%}
 .tcg-view .tcg-grid>button.era-card:after{background:linear-gradient(transparent 35%,#000c29da 82%)}
}
:root[data-spheria-theme=light] :is(.tcg-view .tcg-grid>button.era-card,#pocketDialog #pocketList button[data-pocket-series]){
 background:linear-gradient(120deg,#fff 15%,#e0efff 60%,#7dbbff);color:#082960;
 border:1px solid var(--edge);text-shadow:none
}
:root[data-spheria-theme=light] .era-card strong{text-shadow:none}
:root[data-spheria-theme=light] .era-card .era-tag{color:#0056c7}
:root[data-spheria-theme=light] :is(.tcg-view .tcg-grid>button.era-card,#pocketDialog #pocketList button[data-pocket-series]):after{background:linear-gradient(100deg,#fff8,transparent 70%)}
:root[data-spheria-theme=light] :is(.era-card,[data-pocket-series]):before{color:#167cff}
:root[data-spheria-theme=light] :is(.tcg-view .tcg-body .tcg-stats,#pocketDialog.modulePage>h2){background:repeating-radial-gradient(circle at 90% 120%,transparent 0 16px,#ffffff20 17px 18px),linear-gradient(110deg,#01399d,#0570ed)}
#tcg-live .tcg-body .tcg-stats{padding:24px 32% 24px 26px;background:linear-gradient(112deg,#061944,#0544bf 55%,#148dfd);border-radius:22px;color:white;isolation:isolate}
#tcg-live .tcg-stats:before{content:"";position:absolute;inset:0;z-index:-1;background:repeating-linear-gradient(125deg,#fff1 0 1px,transparent 1px 18px);mask-image:linear-gradient(90deg,transparent,#000)}
#tcg-live .live-heading{display:grid;gap:5px}
#tcg-live .live-heading small{font-weight:800;letter-spacing:2px;color:#90f5ff;font-size:11px}
#tcg-live .live-heading strong{font-size:clamp(23px,3vw,34px);line-height:1.2}
#tcg-live .live-heading span{font-size:14px;color:#e3faff}
#tcg-live .live-heading svg{position:absolute;height:100%;width:35%;right:1%;top:0;z-index:-1}
#tcg-live .tcg-stats p{margin:6px 0 0;font-size:14px;color:white}
#tcg-live .tcg-controls:has(.live-search:not([hidden])){padding:0;background:none;border:none;display:grid;grid-template-columns:1fr 3fr;gap:10px}
#tcg-live .tcg-controls :is(select,.live-search){min-width:0;width:100%;margin:0}
#tcg-live .live-nav{grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
#tcg-live .live-back{grid-column:1/-1;width:fit-content}
#tcg-live .live-nav button:is(.era-card,.live-set){border:1px solid var(--edge);background:radial-gradient(ellipse at 85% 20%,color-mix(in srgb,var(--flash,#2387ff) 21%,transparent),transparent 80%),var(--panel);color:var(--text);border-radius:18px;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:188px;gap:4px;padding:12px;text-align:center;transition:border-color .15s,transform .15s}
#tcg-live .live-nav button:nth-child(4n+2){--flash:#9c69fc}
#tcg-live .live-nav button:nth-child(4n+3){--flash:#09caba}
#tcg-live .live-nav button:nth-child(4n){--flash:#ed8e31}
#tcg-live .live-nav button:is(.era-card,.live-set):hover{border-color:var(--foil);transform:translateY(-2px)}
#tcg-live .live-nav button.era-card:before{opacity:.07;right:calc(50% - 65px);width:130px}
#tcg-live .live-nav button.era-card:after{content:none}
#tcg-live .live-nav button.era-card :is(.album-mark,.album-mascot){position:static;width:92%;object-fit:contain;height:82px;z-index:0;order:1}
#tcg-live .live-nav button.era-card .era-tag,#tcg-live .live-set small{order:0;position:static;align-self:start;margin:0;color:var(--foil);font-size:11px;letter-spacing:1px;font-weight:800;text-transform:uppercase}
#tcg-live .live-nav button:is(.era-card,.live-set) strong{order:2;max-width:100%;font-size:16px;line-height:1.15;text-shadow:none;overflow-wrap:anywhere}
#tcg-live .live-nav button:is(.era-card,.live-set) span:last-child{order:3;color:var(--hint);font-size:13px}
#tcg-live .live-set:not(:has(img)) small{align-self:center;background:var(--paper);border:1px solid var(--edge);border-radius:10px;padding:9px;margin:6px;font-size:15px}
@media(max-width:900px){#tcg-live .live-nav{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:650px){
 #tcg-live .live-nav{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
 #tcg-live .tcg-body .tcg-stats{padding:17px 26% 17px 15px}
 #tcg-live .live-heading svg{width:37%;right:-3%;top:-12%}
 #tcg-live .live-heading small{font-size:9px}
 #tcg-live .tcg-stats p,#tcg-live .live-heading span{font-size:12px}
 #tcg-live .tcg-controls:has(.live-search:not([hidden])){grid-template-columns:36% 1fr;gap:6px}
 #tcg-live .tcg-controls :is(select,.live-search){font-size:14px;padding:7px}
 #tcg-live .live-nav button:is(.era-card,.live-set){padding:9px;min-height:150px}
 #tcg-live .live-nav button.era-card :is(.album-mark,.album-mascot){height:62px}
 #tcg-live .live-nav button:is(.era-card,.live-set) strong{font-size:14px}
}
#tcg-live .live-nav button.live-back{display:block;min-height:44px;padding:8px 14px;background:var(--panel);color:var(--foil);border:1px solid var(--edge);border-radius:12px}
:root[data-spheria-theme] #tcg-live .live-nav button.era-card{background:radial-gradient(ellipse at 85% 20%,color-mix(in srgb,var(--flash,#2387ff) 21%,transparent),transparent 80%),var(--panel);color:var(--text)}
#tcg-live .live-nav button.era-card:only-child{width:100%}
#tcg-live .live-search::placeholder{color:var(--hint);opacity:1}
`;document.head.append(style);
})();
(()=>{
 // Keep image maintenance within reach without displacing the collections.
 for(const album of document.querySelectorAll('section[data-album]')){
  const backup=album.querySelector('.tcg-backup');
  for(const tool of album.querySelectorAll('.tcg-image-server,.tcg-missing-list'))backup.append(tool);
  if(backup.querySelector('.tcg-image-server'))backup.querySelector('summary').textContent='Sauvegardes, synchronisation et images';
 }
 const page=document.getElementById('pocketDialog');
 const list=document.getElementById('pocketList');
 if(!page||!list)return;
 const note=page.querySelector('.tcg-missing-list');
 if(note){
  const tools=document.createElement('details'),label=document.createElement('summary');
  tools.className='pocket-tools';label.textContent='Images du catalogue';
  tools.append(label,note);list.after(tools);
 }
})();
