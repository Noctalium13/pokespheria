// PS-TCG-API-2027 and the TCGdex copy: card pictures from images.pokemontcg.io and TCGdex load from the private Oracle copy when the private server is set,
// with the public address as fallback (unreachable server, missing copy, any other error).
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('tcg-catalog.js','utf8');
const BASE='https://oracle.tail123.ts.net';
function load(server,{reachable=true}={}){
 const probes=[];
 const context=vm.createContext({URL,setTimeout,clearTimeout,localStorage:{getItem:()=>server},fetch:(url,opts)=>{probes.push([url,opts]);return reachable?Promise.resolve({type:'opaque'}):Promise.reject(new TypeError('Failed to fetch'))}});
 vm.runInContext(code,context);
 return {catalog:context.LivingDexTCGCatalog,probes};
}
const img=()=>({src:'',onerror:null,referrerPolicy:''});
test('every runtime pokemontcg.io URL maps to the Oracle copy path, other hosts never do',()=>{
 const {catalog}=load(BASE);
 const urls=new Set();
 for(const f of ['data/tcg-enrichment-consolidated.json','data/tcg-supplemental-consolidated.json'])for(const m of fs.readFileSync(f,'utf8').matchAll(/https:\/\/images\.pokemontcg\.io\/[^"]+/g))urls.add(m[0]);
 assert.ok(urls.size>800,'runtime data still references the public CDN');
 for(const u of urls)assert.equal(catalog.privateCopy(u),BASE+'/images/tcg/pokemontcg-cdn'+new URL(u).pathname,u);
 assert.equal(catalog.privateCopy('https://images.pokemontcg.io/ex10/!.png'),BASE+'/images/tcg/pokemontcg-cdn/ex10/!.png');
 for(const u of ['https://example.net/en/base/base1/1/low.webp','http://images.pokemontcg.io/base4/102.png','https://images.pokemontcg.io/../etc/passwd','https://images.pokemontcg.io/base4/../../x.png','https://images.pokemontcg.io/base4/102.png?size=big'])
  assert.equal(catalog.privateCopy(u),null,u);
});
test('no private server, or an invalid address: the public URL is used and nothing is probed',async()=>{
 for(const server of ['','http://oracle.tail123.ts.net','https://evil.example','https://oracle.tail123.ts.net/path']){
  const {catalog,probes}=load(server);const i=img();
  await catalog.setCardImage(i,'https://images.pokemontcg.io/base4/102.png');
  assert.equal(i.src,'https://images.pokemontcg.io/base4/102.png');assert.equal(probes.length,0);
 }
});
test('reachable server: the Oracle copy is used, one probe per page, and an error falls back to the public URL then to the placeholder',async()=>{
 const {catalog,probes}=load(BASE);
 const a=img(),placeholder=()=>{a.placeholder=true};a.onerror=placeholder;
 await catalog.setCardImage(a,'https://images.pokemontcg.io/mcd14/9_hires.png');
 assert.equal(a.src,BASE+'/images/tcg/pokemontcg-cdn/mcd14/9_hires.png');assert.equal(a.referrerPolicy,'no-referrer');
 a.onerror();assert.equal(a.src,'https://images.pokemontcg.io/mcd14/9_hires.png','missing copy: public address');
 a.onerror();assert.equal(a.placeholder,true,'public address missing too: the card placeholder');
 const b=img();await catalog.setCardImage(b,'https://images.pokemontcg.io/base4/102.png');
 assert.equal(probes.length,1);assert.equal(probes[0][1].mode,'no-cors');
 const c=img();await catalog.setCardImage(c,'https://assets.tcgdex.net/fr/tcgp/A1.png');
 assert.equal(c.src,'https://assets.tcgdex.net/fr/tcgp/A1.png','pictures with no private copy are untouched');
});
test('unreachable server (off Tailscale): every card goes straight to the public address',async()=>{
 const {catalog}=load(BASE,{reachable:false});
 for(const u of ['https://images.pokemontcg.io/base4/102.png','https://images.pokemontcg.io/sm35/1_hires.png']){const i=img();await catalog.setCardImage(i,u);assert.equal(i.src,u)}
});
test('the private image server setting is reachable everywhere: mobile region view and the card screens',()=>{
 const {catalog}=load(BASE);assert.equal(catalog.privateServer(),BASE);
 assert.equal(load('https://evil.example').catalog.privateServer(),'');
 const html=fs.readFileSync('index.html','utf8');
 assert.match(html,/class="regional-server-btn" onclick="configureRegionalServer\(\)"/);
 const narrow=html.match(/@media\(max-width:999px\)\{([^}]*\}){3}/);assert.ok(narrow,'narrow-screen rule present');
 assert.match(narrow[0],/#explorerMapActions\{display:block/);assert.match(narrow[0],/button:not\(\.regional-server-btn\)\{display:none\}/);
 const browser=fs.readFileSync('tcg-browser.js','utf8');
 assert.match(browser,/tcg-image-server/);assert.match(browser,/globalThis\.configureRegionalServer\(\{reload:false\}\)/,'the card screens have no URL route: saving must not reload back to the home page');assert.match(browser,/addEventListener\('pokespheria:regional-server'/);
 assert.match(html,/options&&options\.reload===false\)\{window\.dispatchEvent\(new CustomEvent\('pokespheria:regional-server'/);assert.match(browser,/LivingDexTCGCatalog\.privateServer\(\)/);
});
test('TCGdex low.webp pictures in French and English map to the Oracle copy (optimized/tcg/tcgdex), nothing else does',async()=>{
 const {catalog}=load(BASE);
 for(const path of ['/fr/base/base1/1/low.webp','/en/sv/svp/179/low.webp','/fr/xy/xyp/XY45/low.webp','/en/me/30th/B/low.webp','/fr/sv/sv03.5/151/low.webp','/en/ex/ex10/!/low.webp'])
  assert.equal(catalog.privateCopy('https://assets.tcgdex.net'+path),BASE+'/images/tcg/tcgdex'+path,path);
 for(const u of ['https://assets.tcgdex.net/fr/base/base1/1/high.webp','https://assets.tcgdex.net/ja/base/base1/1/low.webp','https://assets.tcgdex.net/fr/base1/1/low.webp',
  'https://assets.tcgdex.net/fr/base/base1/1/low.webp?x=1','http://assets.tcgdex.net/fr/base/base1/1/low.webp','https://assets.tcgdex.net/fr/tcgp/A1.png','https://assets.tcgdex.net.example/fr/base/base1/1/low.webp'])
  assert.equal(catalog.privateCopy(u),null,u);
 const a=img();a.onerror=()=>{a.placeholder=true};
 await catalog.setCardImage(a,'https://assets.tcgdex.net/fr/ex/ex6/79/low.webp');
 assert.equal(a.src,BASE+'/images/tcg/tcgdex/fr/ex/ex6/79/low.webp');
 a.onerror();assert.equal(a.src,'https://assets.tcgdex.net/fr/ex/ex6/79/low.webp','not copied: public address');
 a.onerror();assert.equal(a.placeholder,true);
});
test('Limitless pictures (cards with no other source) map to optimized/tcg/limitless and are never loaded from Limitless',async()=>{
 const {catalog}=load(BASE);
 for(const f of ['MEP/MEP_001_R_FR_LG.png','30C/30C_CC1_R_EN_LG.png','30C/30C_B_R_FR_LG.png','SVE/SVE_024_R_EN_LG.png'])
  assert.equal(catalog.privateCopy('https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/'+f),BASE+'/images/tcg/limitless/'+f,f);
 for(const f of ['MEP/SVP_001_R_FR_LG.png','MEP/MEP_001_R_FR_SM.png','MEP/MEP_001_R_DE_LG.png','MEP/MEP_001_R_FR_LG.png?x=1','../MEP/MEP_001_R_FR_LG.png'])
  assert.equal(catalog.privateCopy('https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/'+f),null,f);
 // Reachable server: the private copy; on error the placeholder, never Limitless.
 const a=img();a.onerror=()=>{a.placeholder=true};
 await catalog.setCardImage(a,'https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_001_R_FR_LG.png');
 assert.equal(a.src,BASE+'/images/tcg/limitless/MEP/MEP_001_R_FR_LG.png');a.onerror();
 assert.equal(a.placeholder,true);assert.equal(a.src,BASE+'/images/tcg/limitless/MEP/MEP_001_R_FR_LG.png','no request to Limitless');
 // No private server, or an unreachable one: the placeholder, and no request at all.
 for(const [server,opts] of [['',{}],[BASE,{reachable:false}]]){
  const {catalog:c2}=load(server,opts);const b=img();b.onerror=()=>{b.placeholder=true};
  await c2.setCardImage(b,'https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_001_R_FR_LG.png');await null;
  assert.equal(b.src,'');assert.equal(b.placeholder,true,server||'no server');
 }
});
test('pictures downloaded by hand map to optimized/tcg/manuel and are only loaded from there',async()=>{
 const {catalog}=load(BASE),M='https://images-manuelles.invalid/cartes/';
 assert.equal(catalog.privateCopy(M+'tk-bw-e-4-fr.webp'),BASE+'/images/tcg/manuel/tk-bw-e-4-fr.webp');
 for(const f of ['tk-bw-e-4.webp','tk-bw-e-4-de.webp','tk-bw-e-4-fr.gif','../tk-bw-e-4-fr.webp','tk-bw-e-4-fr.webp?x=1'])assert.equal(catalog.privateCopy(M+f),null,f);
 assert.equal(catalog.privateCopy(M+'B2a-001-fr.webp'),BASE+'/images/tcg/manuel/B2a-001-fr.webp','Pocket card ids keep their capitals');
 assert.equal(catalog.privateCopy('https://images-manuelles.example/cartes/tk-bw-e-4-fr.webp'),null,'other hosts never map');
 const a=img();a.onerror=()=>{a.placeholder=true};
 await catalog.setCardImage(a,M+'tk-bw-e-4-fr.webp');
 assert.equal(a.src,BASE+'/images/tcg/manuel/tk-bw-e-4-fr.webp');a.onerror();assert.equal(a.placeholder,true,'error: placeholder, never the reserved host');
 for(const [server,opts] of [['',{}],[BASE,{reachable:false}]]){
  const {catalog:c2}=load(server,opts);const b=img();b.onerror=()=>{b.placeholder=true};
  await c2.setCardImage(b,M+'tk-bw-e-4-fr.webp');await null;
  assert.equal(b.src,'');assert.equal(b.placeholder,true,server||'no server');
 }
});
test('enlarged view: TCGdex high.webp for the clicked card, other sources unchanged, on the card sheet of every screen',()=>{
 const {catalog}=load(BASE),T='https://assets.tcgdex.net/';
 assert.equal(catalog.largeImage(T+'fr/sv/sv01/001/low.webp'),T+'fr/sv/sv01/001/high.webp');
 assert.equal(catalog.largeImage(T+'en/tcgp/A1/001/low.webp'),T+'en/tcgp/A1/001/high.webp');
 for(const u of [T+'fr/sv/sv01/001/low.webp?x=1','https://images.pokemontcg.io/base4/102_hires.png','https://images-manuelles.invalid/cartes/tk-bw-e-4-fr.webp','https://example.org/fr/sv/sv01/001/low.webp','not a url'])assert.equal(catalog.largeImage(u),u,u);
 const a={src:'',onerror:null,referrerPolicy:'',dataset:{}};catalog.setCardImage(a,T+'fr/sv/sv01/001/low.webp');assert.equal(a.dataset.cardUrl,T+'fr/sv/sv01/001/low.webp','the sheet remembers the source address, not the private copy');
 const fs=require('fs'),b=fs.readFileSync('tcg-browser.js','utf8'),h=fs.readFileSync('index.html','utf8');
 assert.match(b,/LivingDexTCGCatalog\.setCardImage\(img,c\.image\);zoomable\(img\);/,'physical and Live card sheet');
 assert.match(h,/pocketArtwork\(img,c\);const zoom=\(\)=>globalThis\.LivingDexTCGCatalog\?\.zoomCard\?\.\(img\)/,'Pocket card sheet');
 assert.match(h,/function apply\(url,actual\)\{img\.dataset\.coverLanguage=actual;img\.dataset\.cardUrl=url;/,'Pocket remembers the source address');
});
