// Règlement d’origine (ChatGPT, 27/11/2026) : échéance de la Banque Pokémon, texte du règlement et déblocages par glitch.
// Sans navigateur : les fonctions sont extraites d’index.html et exécutées avec un DOM minimal.
const assert=require('node:assert/strict');const fs=require('node:fs');
const source=fs.readFileSync('index.html','utf8');
const grab=name=>{const start=source.indexOf('function '+name+'(');assert.ok(start>=0,name);let depth=0,i=source.indexOf('{',start);for(;i<source.length;i++){if(source[i]==='{')depth++;else if(source[i]==='}'&&--depth===0)break}return source.slice(start,i+1)};
// 1. Compte à rebours : calcul et fermeture.
const state=new Function(grab('bankCountdownState')+';return bankCountdownState')();
assert.deepEqual(state({warn:2,bad:1},Date.parse('2027-02-25T02:00:00Z')),{closed:false,days:1,hours:1,todo:{warn:2,bad:1,partial:0}});
assert.equal(state(null,Date.parse('2027-02-26T03:00:00Z')).closed,true,'fermé à 03 h 00 UTC (04 h à Paris)');
assert.equal(state(null,Date.parse('2026-12-06T17:00:00Z')).days,81);
// Affichage, avec un DOM minimal.
const node=()=>({children:[],dataset:{},style:{},textContent:'',append(...c){this.children.push(...c)}});
const el=node(),timers=[];const text=n=>n.textContent+n.children.map(text).join(' ');
const render=new Function('$','document','bankCountdownState','setInterval','var bankCounts=null,bankTimer=null;'+grab('renderBankCountdown')+';return renderBankCountdown')(()=>el,{createElement:node},state,(f,ms)=>{timers.push(ms);return 1});
render({warn:3,bad:1,partial:0});
assert.match(text(el),/Banque Pokémon : fermeture le 26 février 2027 à 04 h/);
render();assert.deepEqual(timers,[60000],'une seule minuterie, lancée au premier affichage');
assert.match(text(el),/3 à vérifier, 1 non conforme à régler/);
assert.match(text(el),/Console virtuelle mène à HOME, et le règlement la refuse/);
assert.match(source,/<div id="bankCountdown" class="notice" role="status"><\/div>/);
assert.match(source,/renderBankCountdown\(counts\);\$\('count'\)/,'mis à jour à chaque rendu');
assert.doesNotMatch(source,/^setInterval\(\(\)=>renderBankCountdown/m,'aucune minuterie au chargement du script (tests sans navigateur)');
// 2. Règlement : les règles d’origine absentes jusqu’ici sont écrites.
for(const r of [/Magnéti est lui aussi capturé en génération 4/,/Refusés : Console virtuelle, Pokémon GO, Pokémon Let’s Go/,/Glitch : admis seulement s’il débloque, sur la vraie console, un événement officiel/,/Les générations 1 et 2 ne mémorisent pas la Ball/,/La reproduction est aussi permise pour obtenir une Poké Ball/])assert.match(source,r);
// 3. Déblocages par glitch : Deoxys (Rouge Feu et Vert Feuille), Mew (Émeraude), Celebi (Cristal), jamais présentés comme officiels.
const data=new Function(source.slice(source.indexOf('const glitchUnlocks={'),source.indexOf('function renderGlitchUnlock('))+';return glitchUnlocks')();
assert.deepEqual(Object.keys(data).sort(),['151:emerald','251:crystal','386:firered','386:leafgreen']);
for(const [k,g] of Object.entries(data)){assert.ok(g.title&&g.steps.length>=3&&/^https:\/\//.test(g.url),k);assert.match(g.verdict,/« À vérifier »|liste C provisoire/,k+' : jamais présenté comme conforme d’office')}
assert.match(data['386:firered'].verdict,/non officielle/);assert.match(data['251:crystal'].verdict,/liste C provisoire/);
assert.match(source,/renderTransferGuide\(game,\$\('encResults'\)\);renderGlitchUnlock\(current,game,\$\('encResults'\)\);/);
console.log('Règlement, Banque Pokémon et glitchs : 3 groupes réussis');
