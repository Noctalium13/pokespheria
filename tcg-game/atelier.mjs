import {completion,describe,history,promoSets,grids} from './puzzles.mjs';
import {newOperationId} from './engine/collection-store.mjs';

const clock=ms=>Math.floor(ms/60000)+' min '+String(Math.floor(ms/1000)%60).padStart(2,'0')+' s';
const record=({round,best})=>round===1?'':(round-1)+' victoire'+(round>2?'s':'')+' · Record '+clock(best);

export async function atelier({game,id,h,href,read,image,commit}) {
  const root=h('section',{class:'atelier'});
  const sets=await Promise.all(promoSets[game.id].map(game.cards));
  const items=sets.flatMap(s=>s.cards.map(card=>({card,m:describe(card)}))).filter(x=>x.m);
  const current=items.find(x=>x.m.id===id);
  const needed=new Set((current?[current]:items).map(x=>x.m.required));
  const checks=new Map();
  await Promise.all([...needed].map(async key=>{
    try {
      const def=await game.definition(key);
      checks.set(key,{...completion(def,read().collection),label:def.name?.fr||def.name?.en||key});
    } catch { checks.set(key,{label:key}); }
  }));
  function info(m) {
    const save=read(), state=save.puzzles?.[m.id], stats=history(save,m), gate=checks.get(m.required);
    const ready=!!(gate.ready||state||stats.round>1);
    const active=state?.round===stats.round;
    const label=!ready?'Verrouillé':active?'En cours · '+Math.floor(100*state.placed.length/m.size)+' %':stats.round>1?'Terminé · Rejouer':'Disponible';
    return {state,stats,gate,ready,active,label};
  }
  const link=(to,label)=>h('a',{href:href(to)},label);
  const progress=g=>g.total?g.label+' · '+g.count+' / '+g.total:g.label+' · Données indisponibles';
  if(!current) {
    const list=h('div',{class:'pz-list'});
    const search=h('input',{type:'search',placeholder:'Carte ou extension','aria-label':'Carte ou extension'});
    const filter=h('select',{'aria-label':'État'},['Tous','Disponibles','En cours','Terminés','Verrouillés'].map(x=>h('option',{},x)));
    const rows=items.map(({m})=>({...info(m),m})).sort((a,b)=>Number(b.active)-Number(a.active)||Number(b.ready)-Number(a.ready));
    function paint(){
      const matches=rows.filter(({ready,active,stats,gate,m})=>
        [true,ready,active,stats.round>1,!ready][filter.selectedIndex] &&
        [m.title,m.id,gate.label,m.required].join(' ').toLowerCase().includes(search.value.trim().toLowerCase()));
      list.replaceChildren(...matches.map(({m,label,ready,gate,stats,active,state})=>
        h('a',{class:'pz-entry'+(ready?' ready':''),href:href('/puzzles/'+m.id)},
          h('small',{},m.id+'  ·  '+m.size+' pièces'),h('strong',{},m.title),
          h('span',{},label),h('progress',{value:active?state.placed.length:ready?1:gate.count||0,max:active?m.size:ready?1:gate.total||1}),
          h('small',{},record(stats)||progress(gate)))) );
      if(!matches.length)list.append('Aucun puzzle pour ces critères.');
    }
    search.oninput=filter.onchange=paint;
    root.append(h('header',{},h('h2',{},'Atelier Puzzle'),h('p',{},'Complète une extension pour débloquer ses puzzles. Chaque résolution ajoute un exemplaire à ta collection.'),
      h('b',{},rows.filter(r=>r.ready).length+' / '+rows.length+' débloqués')),h('div',{class:'pz-row'},search,filter),list);
    paint();
    return root;
  }
  const {m,card}=current;
  const {stats,state,gate,ready,active}=info(m);
  root.append(link('/puzzles','‹ Atelier Puzzle'),h('h2',{},m.title+' · '+m.size+' pièces'));
  if(!ready){
    root.append(h('p',{},'Réunis toutes les cartes des boosters de cette extension, secrètes comprises. Une variante par carte suffit.'),
      link('/collection/'+m.required,progress(gate)));
    return root;
  }
  const img=image(card);
  const notice=h('p',{role:'status'},'Chargement de la carte…');
  root.append(notice);
  const unavailable=()=>notice.replaceChildren('Illustration indisponible. Vérifie le serveur d’images dans les ',link('/settings','paramètres'),'.');
  if(!img){unavailable();return root;}
  img.addEventListener('error',()=>{if(!img.hasAttribute('data-priv') && img.complete && !img.naturalWidth)unavailable()});
  img.onload=()=>{
    notice.remove();
    const stage=h('div',{class:'pz-stage'});
    root.append(stage);
    function start(resume) {
      const round=history(read(),m).round;
      const run=resume?structuredClone(state):{round,placed:[],loose:{},ms:0,shuffle:Math.random()};
      const write=()=>{
        run.at=Date.now();run.move=newOperationId();
        return commit(m,structuredClone(run));
      };
      function win(){
        stage.replaceChildren(h('div',{class:'pz-win'},img,h('h3',{},'Une carte ajoutée · '+m.title),
          h('p',{},record(history(read(),m))),h('div',{class:'pz-row'},link('/collection/'+m.setId,'Voir la collection'),
            h('button',{class:'cta',onclick:()=>start(false)},'Rejouer · +1 carte'))));
      }
      board({stage,img,m,run,h,write,win});
    }
    if(!active&&stats.round>1)stage.append(img,h('p',{},record(stats)),h('button',{class:'cta',onclick:()=>start(false)},'Rejouer · +1 carte'));
    else start(active);
  };
  return root;
}

// Coordinates are expressed in cells. Shared edges traverse the same curve in reverse.
function shape(i,w,h){
  const x=i%w,y=Math.floor(i/w),path=new Path2D();
  path.moveTo(x,y);
  function edge(a,b,u,v,t){
    const p=(s,d=0)=>[a+u*s-v*d*t,b+v*s+u*d*t];
    if(t){
      path.lineTo(...p(.38));
      path.bezierCurveTo(...p(.51,.04),...p(.22,.23),...p(.5,.23));
      path.bezierCurveTo(...p(.78,.23),...p(.49,.04),...p(.62));
    }
    path.lineTo(...p(1));
  }
  const sign=k=>Math.sin(k*43+1)>0?1:-1;
  edge(x,y,1,0,y&&sign(i));
  edge(x+1,y,0,1,x<w-1&&sign(i+1001));
  edge(x+1,y+1,-1,0,y<h-1&&-sign(i+w));
  edge(x,y+1,0,-1,x&&-sign(i+1000));
  path.closePath();
  return path;
}

function board({stage,img,m,run,h,write,win}){
  const [w,rows]=grids[m.size],x=i=>i%w,y=i=>Math.floor(i/w);
  const ids=Array.from({length:m.size},(_,i)=>i),paths=ids.map(i=>shape(i,w,rows));
  const placed=new Set(run.placed),loose=run.loose;
  for(const i of placed)delete loose[i];
  const order=ids.map(i=>Math.sin(73*i+run.shuffle*180)*1e5).map(v=>v-Math.floor(v));
  const isEdge=i=>!x(i)||!y(i)||x(i)===w-1||y(i)===rows-1;
  const near=(i,j)=>Math.abs(x(i)-x(j))+Math.abs(y(i)-y(j))===1;
  const canvas=h('canvas',{'aria-label':'Plateau du puzzle'}),ctx=canvas.getContext('2d');
  const box=h('div',{class:'pz-box'},canvas),tray=h('div',{class:'pz-tray'}),count=h('strong'),msg=h('small',{role:'status'});
  const button=(label,fn)=>h('button',{type:'button',onclick:fn},label);
  const sort=h('select',{'aria-label':'Trier les pièces'},['Mélange','Bords','Couleurs'].map(t=>h('option',{},t)));
  let zoom=1,selected=null,page=0,preview=false,drag=null,last=performance.now(),done=false;
  const scale=f=>{zoom=Math.min(8,Math.max(1,zoom*f));canvas.style.width=zoom*100+'%';draw()};
  const next=button('›',()=>{page++;drawTray()}),prev=button('‹',()=>{page--;drawTray()});
  const model=button('Modèle',()=>{preview=!preview;model.textContent=preview?'Retour':'Modèle';draw()});
  stage.replaceChildren(h('div',{class:'pz-row'},count,button('−',()=>scale(1/1.5)),button('+',()=>scale(1.5)),model),
    box,h('div',{class:'pz-row'},sort,prev,tray,next),msg);
  const colors=[];
  function sample(source){
    const c=h('canvas',{width:w,height:rows}),cx=c.getContext('2d');
    cx.drawImage(source,0,0,w,rows);
    try {
      const data=cx.getImageData(0,0,w,rows).data;
      for(const i of ids){
        const [r,g,b]=data.slice(i*4,i*4+3);
        colors[i]=Math.atan2(1.732*(g-b),2*r-g-b);
      }
    } catch {
      sort.options[2].disabled=true;
      if(!source.crossOrigin){
        const copy=new Image();copy.crossOrigin='anonymous';
        copy.onload=()=>{sample(copy);sort.options[2].disabled=false};copy.src=source.src;
      }
    }
  }
  sample(img);
  function piece(c,i,dx,dy,line){
    c.save();c.translate(dx,dy);c.clip(paths[i]);c.drawImage(img,0,0,w,rows);
    c.strokeStyle='#132a4f99';c.lineWidth=line;c.stroke(paths[i]);c.restore();
  }
  // Keep the grid and fixed pieces off the pointer-move path, especially at 1,000 pieces.
  const fixed=h('canvas'),background=fixed.getContext('2d');
  let drawn=-1;
  function draw(){
    const width=Math.min(2304,Math.round((canvas.clientWidth||330)*Math.max(2,devicePixelRatio)));
    if(canvas.width!==width||canvas.height!==Math.round(width*88/63)){
      canvas.width=width;canvas.height=Math.round(width*88/63);
    }
    ctx.resetTransform();ctx.clearRect(0,0,width,canvas.height);
    ctx.scale(width/w,canvas.height/rows);
    count.textContent=placed.size+' / '+m.size;
    if(preview){ctx.drawImage(img,0,0,w,rows);return}
    if(drawn!==placed.size||fixed.width!==width){
      fixed.width=width;fixed.height=canvas.height;
      background.scale(width/w,canvas.height/rows);
      background.lineWidth=w/width;background.strokeStyle='#7898ba77';
      for(const p of paths)background.stroke(p);
      for(const i of placed)piece(background,i,0,0,w/width);
      drawn=placed.size;
    }
    ctx.drawImage(fixed,0,0,w,rows);
    for(const [k,[dx,dy]] of Object.entries(loose))if(!drag?.group?.includes(+k))piece(ctx,+k,dx,dy,2*w/width);
    if(drag?.group)for(const i of drag.group)piece(ctx,i,...drag.offset,2*w/width);
  }
  function drawTray(){
    const mode=sort.selectedIndex;
    const list=ids.filter(i=>!placed.has(i)&&!loose[i]).sort((a,b)=>
      (mode===1?Number(isEdge(b))-Number(isEdge(a)):mode===2?colors[a]-colors[b]:0)||order[a]-order[b]);
    const n=matchMedia('(min-width: 760px)').matches?8:4,pages=Math.ceil(list.length/n);
    page=pages?(page+pages)%pages:0;
    prev.disabled=next.disabled=pages<=1;
    tray.replaceChildren(...list.slice(page*n,page*n+n).map(i=>{
      const thumb=h('canvas',{width:120,height:150}),c=thumb.getContext('2d');
      c.scale(80,100);piece(c,i,.25-x(i),.25-y(i),.015);
      const b=button('',()=>{selected=selected===i?null:i;drawTray()});
      b.setAttribute('aria-label','Pièce '+(i+1));b.setAttribute('aria-pressed',selected===i);
      b.append(thumb);b.onpointerdown=e=>begin(e,i);return b;
    }));
  }
  sort.onchange=()=>{page=0;drawTray()};
  const coords=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*w/r.width,(e.clientY-r.top)*rows/r.height]};
  function begin(e,i){
    if(drag||preview||done||!e.isPrimary)return;
    const [a,b]=coords(e),group=[];
    if(i===undefined){
      i=Object.keys(loose).reverse().map(Number).find(j=>Math.abs(a-x(j)-loose[j][0]-.5)<.51&&Math.abs(b-y(j)-loose[j][1]-.5)<.51);
      if(i===undefined)i=selected;
    }
    if(i!=null){
      group.push(i);
      if(loose[i])for(const j of group)for(const k of Object.keys(loose).map(Number))
        if(!group.includes(k)&&near(j,k)&&loose[k][0]===loose[i][0]&&loose[k][1]===loose[i][1])group.push(k);
    }
    const el=e.currentTarget;
    drag={i,group,el,left:box.scrollLeft,top:box.scrollTop,x:e.clientX,y:e.clientY,offset:loose[i]||[0,0]};
    el.setPointerCapture(e.pointerId);
    el.onpointermove=ev=>{
      if(!drag)return;
      if(group.length){
        const [u,v]=coords(ev);drag.offset=[u-x(i)-.5,v-y(i)-.5];draw();
      }else{
        box.scrollLeft=drag.left+drag.x-ev.clientX;box.scrollTop=drag.top+drag.y-ev.clientY;
      }
    };
    el.onpointercancel=()=>{drag=null;draw()};
    el.onpointerup=ev=>{
      if(!drag)return;
      drag=null;
      const [u,v]=coords(ev);
      if(!group.length||u<0||u>w||v<0||v>rows){draw();return}
      let dx=u-x(i)-.5,dy=v-y(i)-.5;
      if(Math.abs(dx)<.54&&Math.abs(dy)<.54){
        for(const k of group){placed.add(k);delete loose[k]}
        msg.textContent='Bien placé !';
      }else{
        for(const k of Object.keys(loose).map(Number)){
          const [a,b]=loose[k];
          if(!group.includes(k)&&group.some(j=>near(j,k))&&Math.hypot(a-dx,b-dy)<.5){dx=a;dy=b;break}
        }
        const inside=group.every(k=>x(k)+dx>=0&&x(k)+dx<=w-1&&y(k)+dy>=0&&y(k)+dy<=rows-1);
        for(const k of group)if(inside)loose[k]=[dx,dy];else delete loose[k];
        msg.textContent='Déplace les pièces libres ou renvoie-les dans la réserve.';
      }
      selected=null;saveMove();
    };
  }
  function saveMove(){
    run.placed=[...placed].sort((a,b)=>a-b);
    run.ms+=Math.max(0,Math.round(performance.now()-last));last=performance.now();
    draw();drawTray();
    try{
      if(!write())throw Error();
      if(placed.size===m.size){done=true;win()}
    }catch{msg.replaceChildren('Enregistrement impossible. ',button('Réessayer',saveMove))}
  }
  canvas.onpointerdown=e=>begin(e);
  stage.append(button('Ranger les pièces libres',()=>{for(const k of Object.keys(loose))delete loose[k];selected=null;saveMove()}));
  msg.textContent='Glisse une pièce ou sélectionne-la puis touche le plateau.';
  draw();drawTray();
  if(placed.size===m.size)saveMove();
}
