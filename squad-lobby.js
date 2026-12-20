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
  // Clip the original Heroes photograph in its 439 x 439 coordinate space.
  // The second contour leaves daylight between the launcher and her backpack.
  const gummyOutline=new Path2D(`
    M201 57 Q202 48 210 45 L203 44 L208 43 Q205 33 216 30 Q209 33 211 42
    Q222 36 239 41 L258 43 Q267 27 281 34 Q272 32 269 42
    Q297 29 310 50 Q321 66 314 87 Q320 96 326 78
    C339 88 328 107 310 111 Q327 107 323 103 Q331 113 317 118
    L318 112 Q293 118 284 102 L278 96 L279 111 Q285 117 277 125
    Q271 137 278 132 Q273 141 265 134 Q260 142 266 139 Q260 146 256 139
    L246 142 247 147 Q254 145 258 155 L270 157 273 153 282 154 285 159
    L292 161 293 156 Q272 151 285 132 L289 126 Q286 116 298 119
    L320 122 Q327 123 324 130 C348 132 345 167 318 162
    L316 168 343 172 Q347 164 355 166 Q359 169 355 177
    L364 181 Q369 186 362 201 L344 199 341 195 324 192
    Q327 208 314 207 Q308 215 291 215 L286 215 287 225
    L297 226 301 235 304 237 301 241 304 252 293 256 290 262
    L294 276 Q305 279 304 301 L298 314 303 335 311 341 318 354
    L315 360 322 372 329 376 Q351 376 353 394 L354 406
    Q320 411 274 404 L276 390 280 366 274 353 279 346 273 336
    L269 312 267 303 263 296 263 289 255 273 251 274 245 255
    L241 260 243 265 235 273 226 286 226 295 215 314 206 317
    L198 343 195 349 199 354 195 368 190 370 188 383 194 398 195 413
    L142 413 144 396 155 365 150 361 154 347 158 345 160 340 168 339
    L171 323 184 302 181 298 189 286 199 261 198 255 201 247
    Q179 254 178 239 Q177 228 188 224 Q172 222 171 192
    Q169 175 176 170 Q171 165 179 163 L178 153 184 148 199 151
    Q199 143 204 147 L205 152 214 144 224 143
    Q208 139 203 143 L206 138 Q196 144 194 132 Q177 135 185 125
    Q185 131 193 126 Q183 119 185 107 L181 88 176 86
    Q158 88 171 118 Q176 150 145 148 Q126 144 138 156
    Q127 159 121 149 Q119 137 136 133 L141 128
    Q126 134 111 119 Q102 106 114 97 Q111 113 124 107
    Q129 106 124 95 Q120 77 127 68 Q119 68 122 58 Q122 66 130 63
    Q136 55 148 51 Q154 41 168 45 Q182 47 186 66 L193 66 Z
    M273 194 L285 196 Q285 206 289 211 L281 212 282 220 277 219 Z
  `);
  // Same card-space cutout method as Gummy, including the gap under the arm.
  const soldierOutline=new Path2D(`
    M170 84 Q164 74 178 58 Q184 30 216 23 Q250 19 259 57
    Q270 84 252 90 L249 106 263 110 268 117 Q302 130 308 153
    L317 164 316 175 Q332 187 313 215 L314 223 304 237 294 248
    L280 251 278 265 282 282 275 293 278 308 273 321 282 327
    282 346 289 356 288 371 Q314 378 309 402 L266 406 233 401
    234 389 237 377 236 357 231 340 235 329 230 321 230 302
    223 269 205 319 207 331 201 354 193 365 192 384 187 408
    140 410 Q137 388 154 380 L153 368 159 346 158 333 161 325
    157 321 165 306 171 286 167 280 174 263 169 261 179 237
    170 234 171 205 182 199 168 174 Q144 200 122 190 Q113 185 115 171
    Q106 155 123 140 L130 127 139 122 155 116 165 117 168 101
    Q179 90 182 117 L187 113 182 91 Z
    M279 202 L287 186 296 181 289 199 289 209 Z
  `);
  const soldierCard=document.querySelector('[data-hero="soldier"] .roster-portrait');
  const gummyCard=document.querySelector('[data-hero="gummy"] .roster-portrait');
  function paint(canvas,kind,attempt=0){
    if(!attempt && canvas.dataset.kind!==kind){
      canvas.dataset.kind=kind;
      canvas.width=canvas.height=384;
    }
    if(canvas.dataset.kind!==kind)return;
    const outfit=canvas.id==='stageHero'?window.mayhemPass?.selectedSkin?.(kind):canvas.dataset.outfit;
    canvas.dataset.outfit=outfit||'classic';
    if(kind==='doggo')return babyDoggo.paint(canvas);
    if(kind==='pandas')return pandaCubs.paint(canvas);
    if(kind==='glass'){
      glassMan.paint(canvas,outfit,800);
      return;
    }
    if(outfit==='winter'&&window.mayhemPass){
      window.skinPortraits.paint(canvas,kind,outfit,800,true);
      return;
    }
    const dress=()=>window.mayhemPass?.tint?.(canvas,kind,outfit);
    if(kind==='gummy'||kind==='soldier'){
      const card=window.localPortraitImages?window.skinPortraits.source(kind+'.jpg'):(kind==='gummy'?gummyCard:soldierCard);
      if(!card.naturalWidth){
        if(!attempt)card.addEventListener('load',()=>paint(canvas,kind,1),{once:true});
        return;
      }
      canvas.width=canvas.height=800;
      const brush=canvas.getContext('2d');
      brush.scale(2,2);
      brush.translate(kind==='gummy'?-37:-19,-14);
      brush.clip(kind==='gummy'?gummyOutline:soldierOutline,'evenodd');
      brush.imageSmoothingQuality='high';
      brush.drawImage(card,0,0,439,439);dress();
      return;
    }
    const portrait=portraits.get(kind);
    if(portrait){
      const {image,file,x,y,w,h}=portrait;
      if(image.complete&&image.naturalWidth){
        const size=Math.max(w,h);
        canvas.width=canvas.height=size;
        canvas.getContext('2d').drawImage(image,x,y,w,h,(size-w)/2,size-h,w,h);dress();
        return;
      }
      if(!attempt){
        image.addEventListener('load',()=>paint(canvas,kind,1),{once:true});
        if(!image.src)image.src=window.localPortraitImages?.[file+'.png']||'hero-art/'+file+'.png';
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
      g.drawImage(unicorse.frame({},false),0,0,384,384);dress();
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
      canvas.dataset.outfit=friend.outfit||"classic";slot.append(canvas,label);paint(canvas,friend.kind);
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
  return {refresh,stage,clear,paint};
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
  function showPrize(){
    const opened=notice.textContent.startsWith('🎁');
    notice.classList.toggle('opened',opened);
    if(opened)combatFeedback.celebrate(notice);
  }
  function tap(id){
    if(!christmasVillage.season() || stage.classList.contains('grouped'))return;
    step=id===order[step]?step+1:id==='moon'?1:0;
    if(step>=3&&step<=6)combatFeedback.chime([[523,659,784,1047][step-3]]);
    if(step===order.length){
      step=0;
      notice.textContent=christmasEvent.unlockSecret();
      showPrize();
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
    showPrize();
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
