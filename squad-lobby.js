'use strict';
window.squadLobby=(()=>{
  const lobby=$('#lobby'), play=$('#lobbyPlay'), platform=$('#squadStage');
  const slots=[$('#squadLeft'),$('#squadRight')];
  const normalPlay=play.innerHTML;
  let party=null;
  // Source rectangles follow the transparent gutters between the poses.
  const portraits=new Map();
  function register(file,kinds,split=0){
    const image=new Image();
    kinds.forEach((kind,i)=>{
      const w=kinds.length===1?1254:627;
      const y=i<2?0:split,h=i<2?(split||1254):1254-split;
      portraits.set(kind,{image,file,x:i%2*w,y,w,h});
    });
  }
  register('rare-stage',['soldier','gamer']);
  register('stage-0',['agent','army','principal','teacher'],618);
  register('stage-1',['banana','cat','chuck','pizzeria'],616);
  register('stage-2',['bomber','vampire','zen','hank'],619);
  register('stage-3',['bob','dude','jack','commander'],605);
  register('stage-4',['tank']);
  function paint(canvas,kind,attempt=0){
    if(!attempt && canvas.dataset.kind!==kind){
      canvas.dataset.kind=kind;
      canvas.width=canvas.height=384;
    }
    if(canvas.dataset.kind!==kind)return;
    if(kind==='gummy'){
      // Display the full-resolution portrait directly and clear the previous fighter.
      canvas.width=canvas.height=384;
      return;
    }
    const portrait=portraits.get(kind);
    if(portrait){
      const {image,file,x,y,w,h}=portrait;
      if(image.complete&&image.naturalWidth){
        const size=Math.max(w,h);
        canvas.width=canvas.height=size;
        canvas.getContext('2d').drawImage(image,x,y,w,h,(size-w)/2,size-h,w,h);
        return;
      }
      if(!attempt){
        image.addEventListener('load',()=>paint(canvas,kind,1),{once:true});
        if(!image.src)image.src='hero-art/'+file+'.png';
      }
    }
    const art=battleFighters.appearance({},kind,false);
    if(!art){
      if(canvas.isConnected&&attempt<300)requestAnimationFrame(()=>paint(canvas,kind,attempt+1));
      return;
    }
    canvas.width=canvas.height=384;
    const g=canvas.getContext('2d');
    g.clearRect(0,0,384,384);
    if(kind==='unicorse'){
      g.imageSmoothingEnabled=false;
      g.drawImage(unicorse.frame({},false),0,0,384,384);
    }else{
      const special=['bomber','zen','vampire'].includes(kind);
      const sheet=art.sheet?art.sheet():art.image;
      g.imageSmoothingEnabled=true;
      g.imageSmoothingQuality='high';
      g.drawImage(sheet,art.vehicle?192:0,special||art.vehicle?0:192,192,192,0,0,384,384);
    }
  }
  function refresh(){
    const count=HERO_TYPES.filter(id=>progress.unlocked.includes(id)).length;
    $('#ownedHeroes').textContent=count+' / '+HERO_TYPES.length+' heroes';
    paint($('#stageHero'),party?.hero||hero);
  }
  function clear(){
    if(!party)return;
    for(const slot of slots){
      slot.replaceChildren();slot.disabled=false;slot.setAttribute('aria-label','Invite a friend');
    }
    platform.classList.remove('grouped');
    lobby.classList.remove('in-squad');
    $('#leaveSquad').hidden=true;
    for(const id of ['lobbyFighter','playerProfile','lobbyArena','lobbyPlay'])$('#'+id).disabled=false;
    play.innerHTML=normalPlay;
    $('#lobbyMap').textContent=party.map;
    $('#lobbyArenaArt').src=party.art;
    party=null;refreshLobbyMode();refresh();
  }
  function stage(host,friends,mode,arena){
    if(party)return;
    party={hero,art:$('#lobbyArenaArt').src,map:$('#lobbyMap').textContent};
    const dialog=$('#friendsDialog');
    if(dialog.open)dialog.close();
    show('#menu',false);show('#lobby',true);
    lobby.classList.add('in-squad');platform.classList.add('grouped');
    $('#leaveSquad').hidden=false;
    for(const id of ['lobbyFighter','playerProfile','lobbyArena'])$('#'+id).disabled=true;
    play.disabled=!host;
    play.textContent=host?'Start brawl ➜':'Waiting for host';
    $('#lobbyMap').textContent=maps[arena].name;
    $('#lobbyMode').textContent={teams:'Team Battle',duos:'Duo Battle',trios:'Trio Battle',zombies:'Zombie Apocalypse',horde:'Zombie Horde'}[mode];
    $('#lobbyArenaArt').src=arenaPreviews[arena];
    friends.slice(0,2).forEach((friend,i)=>{
      const slot=slots[i],canvas=document.createElement('canvas'),label=document.createElement('span');
      canvas.width=canvas.height=384;
      label.className='guest-label';label.textContent=friend.name;
      slot.disabled=true;slot.setAttribute('aria-label',friend.name);
      slot.append(canvas,label);paint(canvas,friend.kind);
    });
    if(friends.length>2)$('#lobbyMode').textContent+=' · '+(friends.length+1)+' players';
  }
  for(const slot of slots)slot.onclick=()=>$('#friendsLaunch').click();
  $('#leaveSquad').onclick=()=>{friendMatch.leave();clear()};
  play.addEventListener('click',event=>{
    if(!party)return;
    event.stopImmediatePropagation();friendMatch.startParty();
  },true);
  refresh();
  return {refresh,stage,clear};
})();

// The winter lobby is a separate scene from the village arena.
(()=>{
  const sky=$('.sugar-sky');
  const scene=document.createElement('canvas');
  scene.className='snow-scene';
  sky.append(scene);
  let g=scene.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const flakes=Array.from({length:135},()=>[Math.random(),Math.random(),Math.random()]);
  let width,height,land,last=-Infinity;
  function dot(x,y,r,color){
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
  }
  function path(d,color){
    g.fillStyle=color;g.fill(new Path2D(d));
  }
  function star(x,y,r){
    g.save();g.translate(x,y);g.scale(r/12,r/12);
    path('M0 -12 L4 -4 13 -3 6 3 8 12 0 8 -8 12 -6 3 -13 -3 -4 -4Z','#ffe16a');
    path('M0 -12 L0 2 -13 -3 -4 -4Z','#fffacf');g.restore();
  }
  const assets={};
  function loadWinter(){
    if(assets.valley)return;
    for(const name of ['valley','pine','helpers','return','workshop']){
      const image=assets[name]=new Image();
      image.onload=()=>{land=null;layoutKey=''};
      image.src='christmas-art/'+name+'.png';
    }
  }
  function background(){
    const valley=assets.valley;
    g.fillStyle='#26316b';g.fillRect(0,0,width,height);
    if(valley.naturalWidth){
      const scale=Math.max(width/valley.naturalWidth,height/valley.naturalHeight);
      const w=valley.naturalWidth*scale,h=valley.naturalHeight*scale;
      g.drawImage(valley,(width-w)/2,(height-h)*.52,w,h);
    }
    if(!assets.pine.naturalWidth)return;
    for(const {x,y,size} of trees){
      const h=size*182;
      g.save();g.translate(x,y+h);g.scale(1,.17);
      dot(0,0,h*.24,'#15154866');g.restore();
      // The pine occupies the first third of the transparent prop sheet.
      g.drawImage(assets.pine,0,0,510,1024,x-h*.256,y,h*.5,h);
    }
  }
  function moon(x,y,r){
    g.save();g.translate(x,y);g.scale(r,r);
    g.shadowColor=step?'#6bfff6':'#abcaff';g.shadowBlur=24;
    const light=g.createRadialGradient(-.34,-.42,.05,0,0,1);
    light.addColorStop(0,'#fffef3');light.addColorStop(.82,'#ffefd2');light.addColorStop(1,'#c3cdf3');
    dot(0,0,1,light);g.shadowBlur=0;g.clip();
    for(const [cx,cy,cr] of [[-.54,-.16,.28],[-.29,.15,.18],[.39,-.48,.22],[.64,-.21,.13],[.24,.6,.17],[-.53,.51,.11]]){
      dot(cx-.03,cy+.04,cr,'#ffffffaa');dot(cx,cy,cr,'#907b762e');
    }
    for(let i=0;i<140;i++)dot(Math.sin(i*19)*.94,Math.cos(i*3.7),.015+.022*(i%4),'#7564810d');
    g.restore();
    const taps=Math.min(step,2);
    for(let i=0;i<taps;i++)dot(x+(i-(taps-1)/2)*r*.5,y,r*.13,'#28e5ed');
  }
  // One layout for the decorations and their touch targets, in stage coordinates.
  const stage=$('#squadStage'), layer=document.createElement('div');
  layer.className='winter-puzzle';
  const artwork=document.createElement('canvas'), notice=document.createElement('div');
  notice.className='winter-prize';
  notice.setAttribute('role','status');
  layer.append(artwork,notice);
  stage.append(layer);
  const stars=['star1','star2','star3','star4'];
  let trees=[], geometry='';
  // Keep the original wide spacing when the tops clear the menu.
  // On short screens tuck both pairs inside the stage, above the invite buttons.
  function placeTrees(){
    const bounds=sky.getBoundingClientRect(), area=stage.getBoundingClientRect();
    const left=area.left-bounds.left, top=area.top-bounds.top;
    const w=area.width, h=area.height;
    const wide=left>70 && $('.lobby-nav').getBoundingClientRect().top>area.top+h*.2+36;
    const key=[left,top,w,h,wide,sky.clientWidth,sky.clientHeight].join('/');
    if(key===geometry)return;
    geometry=key;
    land=null;
    layoutKey='';
    const outer=wide?sky.clientWidth*.055-left:Math.max(20,w*.055);
    const inner=Math.max(outer+44,w*.17);
    trees=[outer,inner,w-inner,w-outer].map((sx,i)=>{
      const tall=i===0||i===3;
      const sy=h*(tall?.19:.34);
      const size=Math.min((h*.82-sy)/182,w/(tall?320:405));
      return {sx,sy,x:left+sx,y:top+sy,size,r:Math.max(12,Math.min(34,size*14))};
    });
  }
  function treeStars(){
    trees.forEach(({x,y,r},i)=>{
      g.save();
      g.shadowBlur=14;g.shadowColor='#ffcb39';
      if(step>i+2)dot(x,y,r*1.22,'#54ffe8');
      star(x,y,r);
      g.restore();
    });
  }
  const order=['moon','moon',...stars,'redHat','greenGift','greenHat','redGift'];
  const buttons=new Map();
  let step=0, timer, layoutKey='';
  function tap(id){
    if(!christmasVillage.season() || stage.classList.contains('grouped'))return;
    step=id===order[step]?step+1:id==='moon'?1:0;
    if(step===order.length){
      step=0;
      notice.textContent=christmasEvent.unlockSecret();
      clearTimeout(timer);
      timer=setTimeout(()=>notice.textContent='',5500);
    }
    layoutKey='';
  }
  function layout(w,h,d){
    const key=[w,h,d,step].join('/');
    if(key===layoutKey || !w || !h)return;
    layoutKey=key;
    artwork.width=Math.round(w*d);artwork.height=Math.round(h*d);
    const skyBrush=g;
    g=artwork.getContext('2d');
    g.setTransform(d,0,0,d,0,0);
    function target(id,label,x,y,bw,bh){
      if(!buttons.has(id)){
        const button=document.createElement('button');
        button.type='button';
        button.setAttribute('aria-label',label);
        button.onclick=()=>tap(id);
        layer.append(button);
        buttons.set(id,button);
      }
      Object.assign(buttons.get(id).style,{left:x+'px',top:y+'px',width:bw+'px',height:bh+'px'});
    }
    const span=Math.min(w*.93,Math.max(264,h*1.15)), cell=span/6;
    const r=Math.min(39,cell*.38,Math.max(15,h*.055)), y=Math.max(20,r+2);
    const moonX=w*.65;
    moon(moonX,y,r);
    target('moon','Moon',moonX,y,Math.min(cell,Math.max(44,r*2)),Math.max(44,r*2));
    trees.forEach(({sx,sy,r},i)=>{
      const hit=Math.max(44,r*2.1);
      target(stars[i],'Tree star '+(i+1),sx,sy,hit,hit);
    });
    for(const walker of walkers){
      const {right,body}=walker;
      const side=Math.min(155,w*.19,h*.30);
      const castle=Math.min(side*1.75,h*.375,w*.26);
      walker.home=castle*.49;
      walker.floor=h-castle*.08;
      if(assets.workshop.naturalWidth)g.drawImage(assets.workshop,right?w-castle:0,h-castle,castle,castle);
      walker.side=side;
      body.style.width=body.style.height=side+'px';
      const hat=right?'greenHat':'redHat', gift=right?'redGift':'greenGift';
      target(hat,right?'Green elf hat':'Red elf hat',0,0,Math.max(43,side*.52),Math.max(31,side*.3));
      target(gift,right?'Red present':'Green present',0,0,Math.max(39,side*.33),Math.max(31,side*.3));
      for(const id of [hat,gift])buttons.get(id).classList.toggle('found',step>order.indexOf(id));
    }
    g=skyBrush;
  }
  const walkers=[false,true].map(right=>{
    const body=document.createElement('canvas');
    body.width=body.height=512;
    body.className='workshop-elf';
    layer.append(body);
    return {right,body};
  });
  const daily=document.createElement('button');
  daily.type='button';
  daily.className='daily-gift';
  daily.textContent='Daily reward';
  daily.hidden=true;
  daily.onclick=()=>{
    notice.textContent=christmasEvent.claimDaily();
    clearTimeout(timer);
    timer=setTimeout(()=>notice.textContent='',4500);
    available=christmasEvent.dailyAvailable();daily.hidden=!available;
  };
  layer.append(daily);
  let started,delivered=false,available=false,nextCheck=0;
  function walk(now){
    if(!assets.helpers.naturalWidth||!assets.return.naturalWidth||!assets.workshop.naturalWidth)return;
    const w=layer.clientWidth,h=layer.clientHeight;
    started??=now;
    if(now>=nextCheck){
      available=christmasEvent.dailyAvailable();
      nextCheck=now+1000;
    }
    const secret=step>=6;
    for(const walker of walkers){
      const {right,home,body,side,floor}=walker;
      const travel=w*.5-home-side*.48;
      const duration=Math.max(1900,travel/side*1200);
      const cycle=duration*2+1900;
      const t=Math.max(0,now-started-(right?400:0))%cycle;
      const dropping=duration+750;
      const carrying=t<dropping||secret||reduced.matches;
      const pos=(secret||reduced.matches) ? .44 : Math.max(0,Math.min(1,carrying?t/duration:1-(t-dropping)/duration));
      if(right&&(t>=dropping||reduced.matches))delivered=true;
      const dir=(right?-1:1)*(carrying?1:-1);
      const x=right?w-home-travel*pos:home+travel*pos;
      const frame=[0,1,2,1][Math.floor(travel*pos/(side*.14))%4];
      const scale=Math.min(1,.45+pos*3);
      const y=floor+(h-floor)*pos-side-(frame===1?side*.018:0);
      if(walker.frame!==frame||walker.carrying!==carrying){
        const brush=body.getContext('2d');
        brush.clearRect(0,0,512,512);
        brush.drawImage(carrying?assets.helpers:assets.return,frame*512,right?512:0,512,512,0,0,512,512);
        walker.frame=frame;walker.carrying=carrying;
      }
      body.style.opacity=Math.min(1,pos*12);
      body.style.transform='translate('+(x-side/2)+'px,'+y+'px) scale('+dir*scale+','+scale+')';
      const hat=buttons.get(right?'greenHat':'redHat'),gift=buttons.get(right?'redGift':'greenGift');
      hat.hidden=pos<.15;gift.hidden=!carrying||hat.hidden;
      hat.style.left=x-dir*side*.1+'px';hat.style.top=y+side*.14+'px';
      gift.style.left=x+dir*side*.19+'px';gift.style.top=y+side*.45+'px';
      const parcel=walker.parcel??=document.createElement('span');
      if(!parcel.className){
        parcel.className='parcel '+(right?'red':'green');
        layer.append(parcel);
      }
      const drop=Math.max(0,Math.min(1,(t-dropping)/340));
      parcel.hidden=carrying||(!available&&t>dropping+1100);
      parcel.style.left=w*.5+(right?1:-1)*side*.29+'px';
      parcel.style.bottom=side*(.41-.25*drop*drop)+'px';
      parcel.style.width=side*.29+'px';
    }
    daily.hidden=!available||!delivered||secret;
  }
  function draw(now){
    requestAnimationFrame(draw);
    if(now-last<40||$('#lobby').classList.contains('hidden'))return;
    last=now;
    const winter=!!christmasVillage.season();
    scene.hidden=!winter;
    layer.hidden=!winter || stage.classList.contains('grouped');
    if(!winter)step=0;
    if(!winter)return;
    const d=Math.min(2,devicePixelRatio||1);
    loadWinter();
    placeTrees();
    if(!layer.hidden){layout(layer.clientWidth,layer.clientHeight,d);walk(now)}
    if(!land||width!==sky.clientWidth||height!==sky.clientHeight||scene.width!==Math.round(width*d)){
      width=sky.clientWidth;height=sky.clientHeight;
      if(!width||!height)return;
      scene.width=Math.round(width*d);scene.height=Math.round(height*d);
      g.setTransform(d,0,0,d,0,0);
      background();
      land=document.createElement('canvas');land.width=scene.width;land.height=scene.height;
      land.getContext('2d').drawImage(scene,0,0);
    }
    if(!land)return;
    g.drawImage(land,0,0,width,height);
    treeStars();
    const t=reduced.matches?0:now/1000;
    for(const [x,y,z] of flakes){
      dot(x*width+12*Math.sin(2*x+t*.8+7*y),(y*height+t*(16+34*z))%height,1+z*2,'#ffffffca');
    }
  }
  requestAnimationFrame(draw);
})();
