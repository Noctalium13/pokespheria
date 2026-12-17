import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
const real=process.env.LIVE_FEED?JSON.parse(readFileSync(process.env.LIVE_FEED,'utf8')):null;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
 for(const [width,height,theme] of [[390,844,'dark'],[1440,920,'light'],[390,844,'light'],[1440,920,'dark'],[320,600,'light'],[844,390,'dark']]){
  const page=await browser.newPage({viewport:{width,height},colorScheme:theme,serviceWorkers:'block'});
  page.setDefaultTimeout(5000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  let live=false,simulation=null;
  await page.route('**/*',r=>{
   const url=new URL(r.request().url()),path=url.pathname;
   if(simulation&&url.pathname.endsWith('/news.json'))return simulation==='failure'?r.abort():r.fulfill({json:simulation,headers:{'access-control-allow-origin':'*'}});
   if(live&&url.pathname.endsWith('/news.json'))return r.fulfill({json:real,headers:{'access-control-allow-origin':'*'}});
   if(url.pathname.endsWith('/news.json'))return r.fulfill({json:{'Pokémon GO':{checked:new Date().toISOString(),items:[
   {title:'Annonce test',publishedAt:'2026-09-30',kind:'Événement',url:'https://pokemongo.com/fr/news/test'},
   {title:'Périmé',kind:'Cadeau Mystère',url:'https://pokemongo.com/fr/news/old',start:'2020-01-01',end:'2021-01-01'},
   {title:'Externe',kind:'Actualité',url:'https://example.org/'}
  ]},'JCC Pocket':{checked:new Date().toISOString(),items:[{title:'Test Pocket',kind:'Actualité',url:'https://www.pokemon.com/fr/actualites/test-pocket'}]},'JCC Pokémon':{checked:new Date().toISOString(),items:[{title:'Test physique',publishedAt:'2026-12-15T21:00:00Z',kind:'Actualité',url:'https://press.pokemon.com/en/products/Pokemon-TCG-test'}]}},headers:{'access-control-allow-origin':'*'}});
   if(url.origin==='http://localhost'&&/^\/(index.html|data\/species-names.json|tcg-[\w-]+.js|assets\/[\w./-]+)$/.test(path)&&!path.includes('..'))return r.fulfill({path:resolve('.'+path)}).catch(()=>r.abort());
   return r.abort();
  });
  const click=s=>page.locator(s).click();
  const shot=async label=>{if(process.env.PREVIEW)await page.screenshot({path:label+'-'+width+'-'+theme+'.png'})};
  await page.goto('http://localhost/index.html');
  await page.waitForSelector('#stats b');
  assert.deepEqual(await page.locator('#stats b').allTextContents(),['0','0','0','0']);
  await page.evaluate(()=>{
   const save=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
   save('livingDex.v1',Object.fromEntries(Array.from({length:72},(_,i)=>[i+1,{obt:'captured',shiny:i<4?'yes':'no',formIds:[0]}])));
   save('livingdex.tcg.physical.v1',Object.fromEntries(Array.from({length:65},(_,i)=>[JSON.stringify(['fr','base1',String(i+1)]),3])));
   save('livingDex.physical.v1',{'gb-1':{owned:true},'gb-2':{owned:true},'gb-3':{owned:false}});
   save('pokespheria.tcgGame.v1',{collection:{a:{qty:4},b:{qty:1}},stats:{packs:2}});
   save('pokespheria.dashboard.v1.recent',{route:'dex',n:197});
  });
  await page.reload();await click('#customize');await page.locator('#alias').fill('Noctalium13');
  await page.locator('#partner').selectOption('197');await shot('options');
  await click('#dashPrefs [type=submit]');await page.reload();
  await page.waitForFunction(()=>document.querySelector('#dashName')?.textContent==='Noctalium13');
  const vals=await page.locator('#stats b').allTextContents();
  assert.deepEqual(vals,['72','65','2','2']);
  assert.match(await page.locator('#stats small').first().textContent(),/4 shiny/);
  assert.equal(await page.locator('#badgeCount').textContent(),'2 / 6');
  await shot('board');
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));await shot('goals');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector('#newsBlock').getBoundingClientRect().bottom<=document.querySelector('#explorerBottomNav').getBoundingClientRect().top+1));
  await click('#changeGoals');await page.locator('#targetsList input').first().fill('70');await click('#dashPrefs [type=submit]');
  assert.match(await page.locator('.mission').first().textContent(),/✓/);
  await click('#resume');await page.waitForSelector('#editor');assert.equal(await page.evaluate(()=>current),197);
  await click('#close');await click('[data-target=home]');await click('#daily');await page.waitForURL('**/index.html#lieux');
  assert.notEqual(await page.locator('#exploreGen').inputValue(),'all');
  await click('[data-target=home]');await click('#settingsOpen');await click('#prefsHome');
  await page.locator('[data-key=statsBlock] input').uncheck();await click('#dashPrefs [type=submit]');await click('#prefsClose');
  assert.ok(await page.locator('#statsBlock').isHidden());
  await page.waitForSelector('#officialList a');
  assert.equal(await page.locator('#officialList a').count(),3);
  assert.deepEqual(await page.locator('#officialList .newsTitle').allTextContents(),['Test physique','Annonce test','Test Pocket']);
  for(const [name,title] of [['JCC Pocket','Test Pocket'],['JCC Pokémon','Test physique'],['Pokémon GO','Annonce test']]){
   await page.selectOption('#officialSource',name);
   assert.equal(await page.locator('#officialList a').count(),1);
   assert.ok((await page.locator('#officialList').innerText()).includes(title));
  }
  assert.match(await page.locator('#officialList').innerText(),/Annonce test/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.selectOption('#officialFilter','Cadeau Mystère');
  assert.equal(await page.locator('#officialList a').count(),0);
  if(real){
   await page.evaluate(()=>localStorage.removeItem('pokespheria.news.v1'));
   live=true;
   await page.goto('http://localhost/index.html');
   await page.waitForFunction(()=>document.querySelector('#officialStatus').textContent.includes('contrôle')||document.querySelector('#officialStatus').textContent.includes('partielles'));
   const total=Object.values(real).reduce((n,g)=>n+g.items.length,0);
   const cards=page.locator('#officialList a');
   assert.equal(await cards.count(),Math.min(6,total));
   const rank=new Map(Object.values(real).flatMap(g=>g.items.map(a=>[a.url,Date.parse(a.publishedAt)||0])));
   const assertRecent=async()=>{
    const links=await cards.evaluateAll(links=>links.map(a=>a.href));
    assert.deepEqual(links.map(url=>rank.get(url)),[...rank.values()].sort((a,b)=>b-a).slice(0,links.length));
    return links;
   };
   const front=await assertRecent();
   console.log('Accueil trié',front.map(url=>url.split('/').pop()).join(' '));
   const pack=[...rank.keys()].find(url=>url.endsWith('/ultraball_bonus'));
   if(pack&&[...rank.values()].filter(d=>d>rank.get(pack)).length>=6)assert.ok(!front.includes(pack));
   if(width<=420)assert.ok(await page.locator('#officialSource').evaluate(el=>el.clientWidth>=210));
   assert.equal(await page.locator('#officialList .newsArt svg').count(),Math.min(6,total));
   await page.evaluate(async()=>{const image=new Image();image.src='./assets/explorer/scenes.webp';await image.decode();if(image.naturalWidth!==1536)throw Error('Atlas de paysages incorrect')});
   const section=page.locator('#officialBlock');
   assert.ok(await section.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1));
   if(process.env.PREVIEW){
    // Isolate the section for a full-height capture after checking the actual viewport.
    const fixed=await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(el=>['fixed','sticky'].includes(getComputedStyle(el).position)&&!el.contains(document.getElementById('officialBlock'))).map((el,i)=>{el.setAttribute('data-shot-fixed',i);return i}).length);
    await section.screenshot({path:'actualites-'+width+'-'+theme+'.png',animations:'disabled',style:'[data-shot-fixed]{visibility:hidden!important}'});
    if(fixed)await page.evaluate(()=>document.querySelectorAll('[data-shot-fixed]').forEach(el=>el.removeAttribute('data-shot-fixed')));
   }
   if(total>6){
    await click('#moreNews');
    assert.equal(await cards.count(),total);await assertRecent();
    await click('#moreNews');
    assert.equal(await cards.count(),6);
   }
   for(const [name,group] of Object.entries(real)){
    if(!group.items.length)continue;
    await page.selectOption('#officialSource',name);
    assert.deepEqual(await cards.evaluateAll(links=>links.map(a=>a.href).sort()),group.items.map(a=>a.url).sort());
   }
   console.log('Flux réel',width,theme,total);
  }
  if(width===320||width===1440){
   const t=Date.now(),iso=ms=>new Date(t+ms).toISOString();
   await page.clock.install({time:new Date(t)});
   const key='pokespheria.news.v1',saved=await page.evaluate(()=>localStorage.getItem('livingDex.v1'));
   await page.evaluate(k=>localStorage.removeItem(k),key);
   const item={title:'Annonce conservée',kind:'Actualité',url:'https://pokemongo.com/fr/news/cache'};
   simulation={'Pokémon GO':{checked:iso(0),items:[item,{kind:'Cadeau Mystère',title:'Bonus temporaire',url:'https://pokemongo.com/fr/news/bonus',start:iso(-60000),end:iso(30000)}]}};
   await page.goto('http://localhost/index.html');
   await page.getByText('Bonus temporaire',{exact:false}).first().waitFor();
   simulation='failure';
   await page.reload();
   await page.waitForFunction(()=>document.querySelector('#officialStatus').textContent.includes('Copie locale'));
   assert.equal(await page.locator('#officialList a').count(),2);
   await page.clock.fastForward(61000);
   assert.equal(await page.locator('#officialList a').count(),1);
   assert.ok(!(await page.evaluate(k=>localStorage.getItem(k),key)).includes('Bonus temporaire'));
   simulation={'Pokémon GO':{checked:iso(61000),items:[{...item,url:'https://example.org/'}]}};
   await page.reload();
   await page.waitForLoadState('networkidle');
   assert.match(await page.locator('#officialList').innerText(),/Annonce conservée/);
   simulation={'Pokémon GO':{checked:iso(62000),items:[{...item,title:'Retour du réseau'}]}};
   await page.evaluate(()=>window.dispatchEvent(new Event('online')));
   await page.locator('#officialList').getByText('Retour du réseau').waitFor();
   simulation='failure';
   await page.clock.fastForward(72*3600000+120000);
   assert.match(await page.locator('#officialStatus').innerText(),/indisponible/);
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null);
   assert.equal(await page.evaluate(()=>localStorage.getItem('livingDex.v1')),saved);
   console.log('Repli, expiration et reconnexion OK',width);
  }
  assert.deepEqual(errors,[]);await page.close();console.log(width,theme,'OK');
 }
}finally{await browser.close()}
