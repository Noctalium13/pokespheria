// The same definitions drive the clues, the board and the unique album reward.
export const mysteries = {
  pocket: [
    ['P-A-012','Miaouss','La pièce de Miaouss','Trajectoires','coin','Une pièce roule dans la reliure.','Guide la pièce jusqu’à la patte avec les flèches.','La couture à droite arrête la pièce.','→ ↓ ←',[2,3,0]],
    ['P-B-001','Pikachu','Le flash disparu','Reflets','light','Un éclair a laissé trois traces.','Touche le cadre doré, puis déplace la lumière pour trouver les deux autres.','Cherche de chaque côté du centre.','Centre, −35°, +35°',[1,0,2]],
    ['P-A-026','Pikachu','Les joues en duo','Échos','pulse','Deux étincelles se répondent.','Observe les quatre éclairs puis reproduis leur ordre.','Les deux premiers éclairs viennent du même côté.','Gauche, gauche, droite, gauche',[0,0,1,0]]
  ],
  jcc: [
    ['basep-25','Pikachu volant','Le ballon échappé','Trajectoires','balloon','Un fil dépasse de la reliure.','Libère les trois fils du ballon sans le faire basculer.','Garde le centre pour la fin. Commence du côté le plus court.','Gauche, droite, centre',[0,2,1]],
    ['miscp-001','Mew antique','Le texte enfoui','Reflets','glyph','Des signes brillent sous la page.','Touche le cercle éclairé puis déplace la lumière pour lire les deux autres signes.','Déchiffre les formes par nombre de côtés croissant.','Cercle au centre, triangle à −35°, carré à +35°',[1,0,2]],
    ['basep-28','Pikachu surfeur','La septième vague','Échos','wave','La mer envahit le classeur.','Observe les sept vagues puis reproduis les quatre dernières hauteurs.','Les trois premières vagues servent à prendre le rythme.','Bas, haut, milieu, haut',[0,2,1,2]]
  ]
};
export function mission(game,id) {
  const row = mysteries[game].find(r=>r[0]===id);
  if (!row) return null;
  const [,name,title,family,type,signal,action,hint,guide,steps]=row;
  return {game,id,name,title,family,type,signal,action,hint,guide,steps,
    setId:id.split('-').slice(0,-1).join('-'), variant:id==='miscp-001'?'holo':'normal',
    opId:'mystery:'+game+':'+id};
}
export function reward(m,openedAt) {
  return {opId:m.opId, openedAt, setId:m.setId, edition:'promo', mode:'mystery', basis:'mystery',
    engine:'mystery/1', dataVersion:'1', seed:m.id,
    cards:[{key:m.id+'|'+m.variant,slot:'promo',outcome:'mystery'}]};
}

const icons={coin:'◉',light:'ϟ',pulse:'ϟ ϟ',balloon:'◯',glyph:'△',wave:'≈'};
export function mysteryPage({h,game,id,href,owned,read,write,claim,show}) {
  const root=h('section',{class:'mys'});
  const el=(cls,...kids)=>h('div',{class:'my-'+cls},kids);
  const link=(to,label)=>h('a',{href:href(to),class:'my-link'},label);
  const button=(label,fn,cls='')=>h('button',{class:cls,onclick:fn,type:'button'},label);
  const suite=mysteries[game].map(([key])=>mission(game,key));
  const m=suite.find(x=>x.id===id);
  if(!m){
    const count=suite.filter(owned).length;
    root.append(el('heading',h('div',{},h('small',{},'PROMOS  /  '+(game==='jcc'?'JCC':'POCKET')),h('h2',{},'Mystères du classeur')),
      el('count',count+' / '+suite.length+' résolus')),
      h('p',{},'Choisis une piste. Chaque mystère révèle une carte promo à tirer toi-même.'),
      el('list',suite.map(x=>h('a',{class:'my-tile',href:href('/mysteries/'+x.id)},
        el('sky '+x.type,el('orbit',icons[x.type])),h('small',{},x.family+'   ·   '+x.id),
        h('strong',{},x.title),h('span',{},x.signal),
        h('b',{},owned(x)?'✓  Rejouer':read(x)?.step?'Reprendre →':'Explorer →')))));
    return root;
  }
  const {type,steps}=m;
  const replay=owned(m);
  const saved=replay?null:read(m);
  let step=Number.isInteger(saved?.step)&&saved.step>=0&&saved.step<=steps.length?saved.step:0;
  let help=0, angle=0, playing=false;
  const stage=el('stage '+type), status=h('div',{role:'status',class:'my-status'});
  const meter=el('meter'),controls=el('controls'),advice=el('advice');
  const aid=button('Indice',()=>{help=help%2+1;aid.textContent=help===1?'Me guider':'Indice';advice.textContent=help===1?m.hint:m.guide});
  const instructions=el('info',h('small',{},m.family+'  /  '+m.id),h('h2',{},m.title),
    h('p',{},m.action),meter,status,controls,el('help',aid,advice));
  root.append(link('/mysteries','‹ Tous les mystères'),el('play',stage,instructions));
  function advance(n){
    if(playing||step>=steps.length)return;
    if(n!==steps[step]){
      status.textContent='Essaie une autre piste. Tu gardes tes étapes réussies.';
      return;
    }
    step++;
    if(!replay)write(m,{step});
    status.textContent='Bien vu !';
    draw();
  }
  function draw(){
    meter.replaceChildren(...steps.map((_,i)=>el(i<step?'lit':'dim')));
    meter.setAttribute('aria-label',step+' sur '+steps.length);
    stage.replaceChildren(); controls.replaceChildren();
    if(step===steps.length){
      instructions.querySelector('p').textContent='Le mystère est résolu. Touche la carte pour la retourner.';
      status.textContent=replay?'Relecture • aucune carte en double.':'Ta promo est prête.';
      aid.parentNode.hidden=true;
      const back=button('✦',async()=>{
        back.disabled=true;
        try{
          const face=await show(m);
          if(!back.isConnected)return;
          const added=!replay&&claim(m);
          stage.replaceChildren(el('face',face));
          instructions.querySelector('p').textContent=m.name+' · '+m.id;
          status.textContent=added?'Ajoutée à ta collection virtuelle !':'Déjà dans ta collection.';
          controls.append(link('/collection/'+m.setId,'Voir la collection →'));
        }catch{back.disabled=false;status.textContent='Impossible de charger ou sauvegarder la carte. Réessaie.'}
      },'my-back');
      back.setAttribute('aria-label','Révéler la carte');
      stage.append(back);return;
    }
    if(type==='light'||type==='glyph'){
      const cards=[0,1,2].map(i=>button('',()=>advance(i),'my-foil'));
      stage.append(el('foils',cards));
      const range=h('input',{type:'range',min:-50,max:50,value:angle,'aria-label':'Angle de la lumière'});
      const value=h('output');
      function shine(){
        angle=+range.value;value.textContent=angle+'°';
        cards.forEach((card,i)=>{
          const done=steps.slice(0,step).includes(i),hot=Math.abs(angle-(i-1)*35)<=8&&!done;
          card.disabled=!hot;
          card.classList.toggle('hot',hot);
          card.textContent=done?'✓':hot?(type==='light'?'ϟ':['△','○','□'][i]):'·';
          card.setAttribute('aria-label',['Gauche','Centre','Droite'][i]+(hot?' éclairé':''));
        });
      }
      range.oninput=shine;shine();controls.append(range,value);
      status.textContent=step===0?'Commence au centre.':step===1?'Cherche le reflet de gauche.':'Cherche le reflet de droite.';
    }else if(type==='coin'){
      const pos=[0,2,8][step];
      stage.append(el('maze',Array.from({length:9},(_,i)=>el('cell'+([3,4,6].includes(i)?' block':i===7?' target':''),i===pos?'◉':i===7?'🐾':''))));
      ['←','↑','→','↓'].forEach((a,i)=>controls.append(button(a,()=>advance(i))));
    }else if(type==='balloon'){
      stage.append(el('balloon'),el('strings',[0,1,2].map(i=>el('thread'+(steps.slice(0,step).includes(i)?' cut':'')))));
      ['Gauche','Centre','Droite'].forEach((a,i)=>{
        const b=button(a,()=>advance(i));b.disabled=steps.slice(0,step).includes(i);controls.append(b);
      });
    }else{
      const wave=type==='wave',labels=wave?['Bas','Milieu','Haut']:['Gauche','Droite'];
      const lamps=labels.map((s,i)=>el('lamp',wave?'≈':'ϟ',h('small',{},s)));
      stage.append(el('lamps',lamps));
      const watch=button('Observer',async()=>{
        playing=true;watch.disabled=true;
        const seq=wave?[1,0,1,...steps]:steps;
        for(const [j,n] of seq.entries()){
          if(!watch.isConnected)return;
          status.textContent=(j<seq.length-4?'Échauffement':'À retenir')+' · '+(j+1)+' / '+seq.length+' · '+labels[n];
          lamps[n].classList.add('on');
          await new Promise(r=>setTimeout(r,700));
          lamps[n].classList.remove('on');
          await new Promise(r=>setTimeout(r,250));
        }
        playing=false;watch.disabled=false;status.textContent='À toi ! Étape '+(step+1)+' sur 4.';
      });
      controls.append(watch,...labels.map((s,i)=>button(s,()=>advance(i))));
      status.textContent=step?'Étape '+(step+1)+' sur 4.':'Commence par « Observer ».';
    }
  }
  draw();return root;
}
