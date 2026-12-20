'use strict';
window.mayhemPass=(()=>{
  const normal=[100,'g5',150,100,'g10',150,'g5','gummy',200,150,'g10',200,100,'g15',250,150,'g10',200,250,'g15',250,300,'legend',
    200,'g10',250,300,'g15',200,'hero',250,'g10',300,200,'g15',350,
    250,'g20',300,'hero',250,'g15',350,300,'g20',400,350,'g25',500,'legend',
    300,'g15',350,400,'g20',350,400,'hero',450,'g20',400,450,'g25',
    500,400,'g20',450,500,'hero',550,'g25',500,'g30',600,'legend'];
  const pro=[500,'g20','hero',600,'g30',500,700,'gamer','g25',500,'hero',650,'g35',700,800,'g30',600,'hero',750,'g40',850,1000,'legend',
    700,'g30',800,900,'g40',750,'hero',900,'g35',1000,850,'g45',1100,
    900,'g50',1000,'hero',950,'g40',1200,1000,'g50',1250,1100,'g60',1500,'legend',
    1000,'g50',1200,1100,'hero',1250,'g60',1300,1200,'g55',1400,1250,'legend',
    1500,'g65',1350,1500,'hero',1600,'g70',1500,1750,'g75',2000,'legend'];
  const tiers=[normal,pro], cost=50, length=normal.length, limit=length*cost;
  const pass=progress.mayhemPass??={xp:0,claimed:0};
  // Preserve existing Pro levels and leave the added Normal prizes claimable.
  const previousLength=pass.trackLength??23;
  if(previousLength<length&&pass.claimed>=previousLength){
    const extra=length-previousLength;
    pass.extraNormal=previousLength;
    pass.claimed+=extra;
    pass.xp+=extra*cost;
  }
  pass.trackLength=length;
  const nextClaim=()=>pass.extraNormal??pass.claimed;
  const dialog=$('#mayhemPass'), road=$('#passRoad'), message=$('#passMessage');
  const unlocked=()=>pass.claimed>=length;
  const earned=()=>Math.floor(pass.xp/cost);
  const completed=()=>nextClaim()===length*2;
  // Replace currency slots only. Existing saves keep the rewards already collected.
  const styles={
    glass:[12,'Amethyst Eye','#933ee6'],
    gummy:[8,'Grape Gummy','#ad44fc'],soldier:[4,'Solar Guard','#ff5722'],
    banana:[11,'Berry Split','#fa3791'],cat:[14,'Royal Velvet','#744cff'],
    commander:[17,'Ocean Captain','#00bfba'],pizzeria:[20,'Blue Steel','#278fff'],
    unicorse:[24,'Star Candy','#ff79ba'],teacher:[27,'Lemon Drop','#ffcf24'],
    dude:[32,'Radioactive','#75e938'],army:[37,'Bubblegum','#f358bd'],
    zen:[44,'Jade Master','#12c285'],gamer:[length+8,'Mint Gamer','#24e9ad'],
    tank:[length+4,'Lava Tank','#ff4528'],vampire:[length+12,'Phantom Gold','#ffbf28'],
    agent:[length+15,'Laser Lime','#93ea26'],bomber:[length+19,'Plasma Knight','#bd52fc'],
    jack:[length+24,'Red Velvet','#ff3750'],principal:[length+27,'Sea Glass','#1cc9ac'],
    hank:[length+32,'Blueberry','#586bff'],chuck:[length+37,'Sunburst','#ff9221'],
    bob:[length+44,'Neon Paint','#e42ef3']
  };
  for(const [kind,[pos]] of Object.entries(styles)){
    tiers[Math.floor((pos-1)/length)][(pos-1)%length]=kind;
  }
  const holiday={gummy:'Gingerbread Gummy',tank:'Santa Tanky'};
  const owned=kind=>pass.claimed>=styles[kind]?.[0];
  function selectedSkin(kind){
    if(pass.skins?.[kind])return pass.skins[kind];
    if(kind==='glass')return 'classic';
    if(owned(kind)&&!pass.off?.[kind])return 'pass';
    return progress.christmas?.owned.includes(kind)?'winter':'classic';
  }
  function skinName(kind,id){
    const trio=window.skinTrios?.find(kind,id);
    if(window.heroCostumes.name(kind,id))return window.heroCostumes.name(kind,id);
    if(trio)return trio.type+' · '+trio.name;
    if(kind==='glass'&&glassMan.names[id])return glassMan.names[id];
    return {shop:window.skinStore?.name(kind),classic:'Original',frost:'Frost',pass:styles[kind]?.[1],winter:holiday[kind]}[id];
  }
  function equipped(kind){return selectedSkin(kind)==='pass'}
  function equip(kind,id){
    const trio=window.skinTrios?.find(kind,id);
    const hat=kind==='glass'&&Object.hasOwn(glassMan.names,id);
    if(!progress.unlocked.includes(kind)||(!hat&&!window.heroCostumes.name(kind,id)&& (trio?!window.skinTrios.owns(kind,id):!['classic','pass','frost','winter','shop'].includes(id)))||
      (id==='shop'&&!window.skinStore?.owns(kind))||
      (id==='pass'&&!owned(kind))||(id==='winter'&&!progress.christmas?.owned.includes(kind)))return false;
    pass.skins??={};
    const old=pass.skins[kind],previousHero=progress.selectedHero;
    pass.skins[kind]=id;
    progress.selectedHero=kind;
    if(!saveProgress()){pass.skins[kind]=old;progress.selectedHero=previousHero;return false}
    hero=kind;
    refreshShop();
    badges();
    return true;
  }
  function badges(){
    window.refreshSkinBadges?.();
    for(const kind of HERO_TYPES){
      const card=document.querySelector('[data-hero="'+kind+'"]');
      if(!card?.dataset)continue;
      const id=selectedSkin(kind);
      if(id==='classic'||!progress.unlocked.includes(kind))delete card.dataset.outfit;
      else card.dataset.outfit=skinName(kind,id);
    }
  }
  // Tint the actual pose, retaining highlights, linework and transparent edges.
  const solarArmor=[[0,12,5,30],[38,49,10,60],[65,169,12,53],[100,255,49,22],[143,255,163,5],[185,255,229,61],[255,255,255,237]];
  const iceArmor=[[0,4,10,35],[42,18,43,108],[92,0,154,228],[153,82,239,255],[255,245,255,255]];
  function tint(canvas,kind,id){
    if(id!=='pass'&&id!=='frost'&&id!=='shop'&&!window.skinTrios?.find(kind,id))return;
    const dye=id==='shop'?window.skinStore?.dyes[kind]:window.skinTrios?.find(kind,id)?.ramp;
    const color=id==='frost'?'#55e4ff':styles[kind]?.[2];
    if(!color)return;
    const rgb=color.slice(1).match(/../g).map(n=>parseInt(n,16));
    const brush=canvas.getContext('2d');
    let pixels;
    try{pixels=brush.getImageData(0,0,canvas.width,canvas.height)}catch{return}
    const d=pixels.data;
    for(let i=0;i<d.length;i+=4){
      if(!d[i+3])continue;
      const r=d[i],g=d[i+1],b=d[i+2];
      // The soldier's olive fabric and leather are warm, just like his face.
      // Preserve peach highlights, then shade the gear with a separate ramp.
      if(kind==='soldier'||dye||id==='frost'){
        if(kind!=='unicorse'&&r>100&&r>g&&g>b&&g-b<(r-g)*.79&&b>r*.18)continue;
        const light=.30*r+.59*g+.11*b;
        const ramp=dye||(id==='frost'?iceArmor:solarArmor);
        let n=0;
        while(n<ramp.length-2&&light>ramp[n+1][0])n++;
        const a=ramp[n],b1=ramp[n+1],t=(light-a[0])/(b1[0]-a[0]);
        for(let j=0;j<3;j++)d[i+j]=a[j+1]+t*(b1[j+1]-a[j+1]);
        continue;
      }
      if(kind!=='unicorse'&&r>g&&g>b&&g-b>(r-g)*.22&&g>r*.43&&b>r*.18)continue;
      const light=(Math.max(r,g,b)+.299*r+.587*g+.114*b)*.5;
      const shine=Math.max(0,(light-160)/95);
      for(let j=0;j<3;j++){
        const ink=rgb[j]*Math.min(1,light/160);
        const highlight=id==='frost'?.85:.48;
        d[i+j]=.14*d[i+j]+.86*(ink+(255-ink)*shine*highlight);
      }
    }
    brush.putImageData(pixels,0,0);
  }
  const costumes=new WeakMap();
  function palette(image,kind,id=selectedSkin(kind)){
    if(id!=='pass'&&id!=='frost'&&id!=='shop'&&!window.skinTrios?.find(kind,id))return image;
    const cached=costumes.get(image);
    if(cached?.kind===kind&&cached.id===id)return cached.sheet;
    const sheet=document.createElement('canvas');
    sheet.width=image.naturalWidth||image.width;
    sheet.height=image.naturalHeight||image.height;
    if(!sheet.width||!sheet.height)return image;
    sheet.getContext('2d').drawImage(image,0,0);
    tint(sheet,kind,id);
    costumes.set(image,{kind,id,sheet});
    return sheet;
  }
  function sample(canvas,kind,id,attempt=0){
    if(!canvas)return;
    if(window.skinPortraits)return window.skinPortraits.paint(canvas,kind,id);
    if(kind==='pandas')return pandaCubs.paint(canvas);
    if(kind==='glass'){
      glassMan.paint(canvas,id,192);
      return;
    }
    const art=id==='winter'?(window.christmasEvent?.costume?.(kind)??window.christmasEvent?.skin(kind)):battleFighters.appearance({onFoot:false},kind,false);
    if(!art){
      if(attempt<100)requestAnimationFrame(()=>{if(canvas.isConnected)sample(canvas,kind,id,attempt+1)});
      return;
    }
    canvas.width=canvas.height=192;
    const brush=canvas.getContext('2d');
    if(kind==='unicorse'){
      brush.imageSmoothingEnabled=false;
      brush.drawImage(unicorse.frame({},false),0,0,192,192);
    }else{
      const sheet=art.sheet?art.sheet():art.image;
      const row=battleFighters.stanceRow(kind,0,false,art.vehicle);
      brush.drawImage(sheet,0,row*192,192,192,0,0,192,192);
    }
    tint(canvas,kind,id);
  }
  function wardrobe(kind){
    const list=$('#skinChoices'),current=selectedSkin(kind);
    list.replaceChildren();
    const active=hero===kind;
    const portrait=$('#detailOutfit');
    portrait.hidden=current==='classic';
    $('#detailArt').classList.toggle('wearing-skin',!portrait.hidden);
    portrait.dataset.outfit=current;
    if(portrait.hidden){
      delete portrait.dataset.kind;
      portrait.width=portrait.height=0;
    }else if(window.skinPortraits)window.skinPortraits.paint(portrait,kind,current,640);
    else window.squadLobby?.paint(portrait,kind);
    const choices=styles[kind]?['classic','frost','pass']:['classic'];
    choices.push(...window.heroCostumes.choices(kind));
    if(holiday[kind])choices.push('winter');
    if(window.skinStore?.name(kind))choices.push('shop');
    if(kind==='glass')choices.push(...Object.keys(glassMan.names));
    choices.push(...(window.skinTrios?.choices(kind)||[]));
    for(const id of choices){
      const trio=window.skinTrios?.find(kind,id);
      const item=document.createElement('button'),preview=document.createElement('canvas');
      const [pos]=styles[kind]||[];
      const source=trio&&!window.skinTrios.owns(kind,id)?'Trio Shop':id==='pass'&&!owned(kind)?(pos>length?'Pro ':'Pass ')+((pos-1)%length+1):
        id==='winter'&&!progress.christmas?.owned.includes(kind)?'Christmas':
        id==='shop'&&!window.skinStore.owns(kind)?'Skin Shop':'';
      const label=source||(!progress.unlocked.includes(kind)?'Hero locked':active&&current===id?'✓ Equipped':'Equip');
      item.disabled=!!source||!progress.unlocked.includes(kind);
      item.setAttribute('aria-pressed',String(active&&current===id&&!item.disabled));
      const type=window.heroCostumes.name(kind,id)?'Included':trio?trio.icon+' '+trio.type:{classic:'Base',shop:'Shop',pass:'Mayhem',winter:'Holiday',frost:'Ice'}[id]||'Hat';
      item.innerHTML='<span class="skin-type">'+type+'</span><strong>'+(trio?.name||skinName(kind,id))+'</strong><small>'+label+'</small>';
      if(trio)item.style.setProperty('--glow',trio.glow);
      item.prepend(preview);list.append(item);sample(preview,kind,id);
      item.onclick=()=>{
        if(!equip(kind,id)){$('#skinStatus').textContent='Could not save. Try again.';return}
        $('#detailSelect').textContent='SELECTED ✓';
        wardrobe(kind);
        list.children[choices.indexOf(id)].focus({preventScroll:true});
      };
    }
    $('#skinStatus').textContent=progress.unlocked.includes(kind)?(active?'In battle · ':'Saved · ')+skinName(kind,current):'Preview';
  }
  function refresh(){
    const ready=Math.min(earned(),unlocked()?2*length:length)-pass.claimed+
      (length-(pass.extraNormal??length));
    $('#passCount').textContent=completed()?'Complete ✓':ready?ready+' to claim!':
      (unlocked()?'Pro':'Normal')+' · '+(pass.xp%cost)+' / '+cost+' XP';
    $('#passOpen').classList.toggle('ready',ready>0);
  }
  const xp={battle:5,win:10,ko:5,hitsPerBonus:10,hitBonus:2,max:75};
  $('#passGuide').textContent='+'+xp.battle+' XP per brawl · +'+xp.win+' for a win · +'+xp.ko+' per KO · +'+xp.hitBonus+' per '+xp.hitsPerBonus+' hits · Max '+xp.max+' XP per battle';
  let hits=0,kos=0;
  function reset(){hits=kos=0}
  function hit(ko){hits++;if(ko)kos++}
  function finish(win){
    const earnedLabel=$('#passEarned');
    earnedLabel.hidden=true;
    const wallet=window.skinStore?.wallet;
    const coins=win?3:2;
    $('#skinEarned').hidden=true;
    if(wallet)wallet.coins+=coins;
    const score=xp.battle+(win?xp.win:0)+xp.ko*kos+xp.hitBonus*Math.floor(hits/xp.hitsPerBonus);
    const gain=Math.min(score,xp.max,limit*2-pass.xp);
    pass.xp+=gain;
    if(!saveProgress()){
      pass.xp-=gain;
      if(wallet)wallet.coins-=coins;
      return;
    }
    if(wallet){
      $('#skinGain').textContent='+'+coins+' Skin Coins';
      $('#skinEarned').hidden=false;
      window.skinStore.refresh();
    }
    if(!gain)return;
    earnedLabel.hidden=false;
    earnedLabel.textContent='+'+gain+' Pass XP · '+kos+' KO'+(kos===1?'':'s')+(earned()>nextClaim()?' · Prize ready!':'');
    refresh();
  }
  function options(type){
    return HERO_TYPES.filter(k=>!progress.unlocked.includes(k)&&(type!=='legend'||HERO_RARITY[k]==='Legendary'));
  }
  function prize(type){
    if(typeof type==='number')return {field:'coins',amount:type,label:type+' coins',icon:'gold-coin.png'};
    if(/^g\d/.test(type))return {field:'gems',amount:+type.slice(1),label:type.slice(1)+' gems',icon:'green-gem.png'};
    if(type==='hero'||type==='legend'){
      if(!options(type).length)return prize(type==='legend'?'g50':'g25');
      return {hero:type,label:type==='legend'?'Random Legendary':'New hero',icon:'character-pack.webp'};
    }

    return {skin:type,label:skinName(type,'pass')};
  }
  function claim(index){
    if(index!==nextClaim()||index>=earned()||completed())return;
    const reward=prize(tiers[Math.floor(index/length)][index%length]);
    let undo, label=reward.label;
    if(reward.hero){
      const pool=options(reward.hero);
      const id=pool[Math.floor(Math.random()*pool.length)];
      progress.unlocked.push(id);
      label=document.querySelector('[data-hero="'+id+'"] strong').textContent;
      undo=()=>progress.unlocked.pop();
    }else if(reward.skin){

      if(!progress.unlocked.includes(reward.skin))label+=' · Unlock the hero to wear it';
      undo=()=>{};
    }else{
      progress[reward.field]+=reward.amount;
      undo=()=>progress[reward.field]-=reward.amount;
    }
    const extra=pass.extraNormal!==undefined;
    if(extra){
      if(++pass.extraNormal===length)delete pass.extraNormal;
    }else pass.claimed++;
    if(!saveProgress()){
      if(extra)pass.extraNormal=index;else pass.claimed--;
      undo();
      message.textContent='Could not save. Tap to retry.';
      return;
    }

    refreshShop();badges();render();
    message.textContent='You got '+label+'!'+(!extra&&pass.claimed===length?' Pro unlocked!':completed()?' Pass complete!':'');
    combatFeedback.celebrate(message);
    focusNext();
  }
  function card(tier,i){
    const index=tier*length+i;
    const got=index<(tier?pass.claimed:nextClaim()),ready=index===nextClaim()&&index<earned();
    const type=tiers[tier][i];
    const reward=prize(type);
    const wearable=got&&reward.skin;
    const item=document.createElement('button');
    item.className='pass-card '+(tier?'pro ':'')+(got?'collected':ready?'ready':'');
    const heroLocked=wearable&&!progress.unlocked.includes(type);
    item.disabled=heroLocked||(!ready&&!wearable);
    const name=got&&!wearable?'Collected':reward.label;
    const action=heroLocked?'Hero locked':wearable?(hero===type&&equipped(type)?'Unequip':'Equip'):got?'✓':ready?'Claim':tier&&!unlocked()?'Locked':index<earned()?'In order':((i+1)*cost)+' XP';
    item.setAttribute('aria-label',(tier?'Pro ':'Normal ')+(i+1)+' · '+name+' · '+action);
    const art=got&&!wearable?'<span class="pass-check">✓</span>':reward.skin?
      '<canvas class="pass-skin"></canvas>':'<img alt="" src="icons/'+reward.icon+'">';
    item.innerHTML=art+'<strong>'+name+'</strong><small>'+action+'</small>';
    if(reward.skin)sample(item.querySelector('canvas'),type,'pass');
    item.onclick=()=>{
      if(!wearable)return claim(index);
      if(!equip(type,hero===type&&equipped(type)?'classic':'pass')){message.textContent='Could not save.';return}
      render();
      message.textContent=reward.label+(equipped(type)?' equipped!':' removed.');
    };
    return item;
  }
  function render(){
    refresh();
    const xp=Math.min(limit,pass.xp-(unlocked()?limit:0));
    $('#passWallet').innerHTML='<img alt="Coins" src="icons/gold-coin.png">'+progress.coins+
      '<img alt="Gems" src="icons/green-gem.png">'+progress.gems;
    $('#passLevel').textContent=(unlocked()?'Pro':'Normal')+' · '+Math.floor(xp/cost)+' / '+length;
    $('#passMeter').max=limit;
    $('#passMeter').value=xp;
    $('#passXP').textContent=xp+' / '+limit+' XP';
    $('#proStatus').textContent=unlocked()?'Open':'Locked';
    message.textContent=pass.extraNormal!==undefined?'Pro is open! Collect your extra Normal prizes first.':completed()?'Both passes complete!':!unlocked()?'Collect all '+length+' normal prizes to open Pro for free.':'Collect the Pro prizes in order!';
    road.replaceChildren();
    for(let i=0;i<length;i++){
      const column=document.createElement('div');
      column.className='pass-column'+(i<Math.floor(xp/cost)?' earned':'');
      const level=document.createElement('b');level.textContent=i+1;
      column.append(card(1,i),level,card(0,i));road.append(column);
    }
  }
  function focusNext(){
    const i=completed()?length-1:nextClaim()%length;
    road.children[i].scrollIntoView({inline:'nearest',block:'nearest'});
    (road.querySelector('.ready')||road).focus({preventScroll:true});
  }
  $('#passOpen').onclick=()=>{render();dialog.showModal();focusNext()};
  $('#passBack').onclick=()=>dialog.close();
  for(const [id,sign] of [['passPrev',-1],['passNext',1]]){
    $('#'+id).onclick=()=>road.scrollBy({left:sign*Math.max(110,road.clientWidth*.8),behavior:'smooth'});
  }
  refresh();
  badges();
  return {finish,reset,hit,equipped,palette,selectedSkin,wardrobe,sample,tint,equip};
})();
window.squadLobby?.refresh();
window.refreshSkinBadges?.();
