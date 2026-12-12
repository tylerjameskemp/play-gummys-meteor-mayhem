'use strict';

const arenaOverview = (() => {
  const $ = selector => document.querySelector(selector);
  const minimap = $('#minimap');
  const mapInk = minimap.getContext('2d');
  const pingButton = $('#mapPing');
  const spectator = $('#spectatorControls');
  const message = $('#arenaMessage');
  const focus = {x:0,y:0};
  const pingDuration = 6000;
  let watching=false, roundEnded=false, choosingPing=false, gesture, marked, nextPing=0, serial=0;

  function reset() {
    watching=roundEnded=choosingPing=false;
    gesture=marked=null;
    nextPing=0;
    $('#app').classList.remove('spectating','choosing-ping');
    spectator.hidden=true;
    pingButton.hidden=!teamBattle.active;
    pingButton.setAttribute('aria-pressed','false');
    message.textContent='';
  }

  function watch() {
    if (watching) return;
    watching=true;
    focus.x=camera.x;
    focus.y=camera.y;
    setPingChoice(false);
    mouse.down=false;
    catTaps=catTapTimer=tankTaps=tankTapTimer=0;
    resetTouchPads();
    prizePile.cancel();
    for (const link of gamerControls) {
      if (link.caster===player || link.target===player) releaseGamerControl(link);
    }
    $('#app').classList.add('spectating');
    spectator.hidden=false;
    $('#spectatorResult').hidden=teamBattle.active;
    pingButton.hidden=true;
    $('#spectatorMessage').textContent='Spectating';
  }

  function endRound() {
    roundEnded=true;
    $('#spectatorMessage').textContent='Brawl over';
  }

  function squadEliminated() {
    if (watching) $('#spectatorResult').hidden=false;
  }

  function setPingChoice(on) {
    choosingPing=on;
    pingButton.setAttribute('aria-pressed',String(on));
    $('#app').classList.toggle('choosing-ping',on);
    if (on) {
      mouse.down=false;
      resetTouchPads();
      message.textContent='Tap an enemy to mark them.';
    } else message.textContent='';
  }

  function clearExpired(now) {
    if (!marked) return;
    if (marked.until<=now || marked.actor?.hp<=0 || marked.actor?.spawnUntil>time ||
        (marked.actor && sideOf(marked.actor)===0)) {
      marked=null;
      message.textContent='';
    } else if (marked.actor) {
      marked.x=marked.actor.x;
      marked.y=marked.actor.y;
    }
  }

  function update(dt,now) {
    if (state!=='playing') return;
    clearExpired(now);
    if (!watching) return;
    const x=Number(Boolean(keys.d||keys.arrowright))-Number(Boolean(keys.a||keys.arrowleft));
    const y=Number(Boolean(keys.s||keys.arrowdown))-Number(Boolean(keys.w||keys.arrowup));
    const speed=680*dt/Math.max(1,Math.hypot(x,y));
    focus.x=clamp(focus.x+x*speed,0,map.width);
    focus.y=clamp(focus.y+y*speed,0,map.height);
  }

  function showMark(actor) {
    marked={actor,x:actor.x,y:actor.y,until:performance.now()+pingDuration,id:++serial};
    message.textContent=teamBattle.active?'Enemy marked for your team.':'Enemy marked.';
  }

  function markEnemy(actor,viewer=player) {
    if (state!=='playing'||!actor||actor.hp<=0||sideOf(actor)===0) return false;
    if (viewer.hp>0 && grassAt(actor)>=0) return false;
    const now=performance.now();
    if (now<nextPing) return false;
    if (friendMatch.guest) {
      if (!friendMatch.sendPing(actor.brawlId)) return false;
      nextPing=now+350;
      return true;
    }
    nextPing=now+350;
    showMark(actor);
    return true;
  }

  function sharedMark() {
    if (!marked) return null;
    return {id:marked.id,x:marked.x,y:marked.y,remaining:Math.max(0,marked.until-performance.now())};
  }

  function receiveMark(mark) {
    if (!mark || !Number.isFinite(mark.x) || !Number.isFinite(mark.y) || !(mark.remaining>0)) {
      if (marked && !marked.actor) {marked=null;message.textContent='';}
      return;
    }
    if (marked?.id===mark.id && !marked.actor) {
      marked.x=mark.x;
      marked.y=mark.y;
      return;
    }
    marked={x:mark.x,y:mark.y,id:mark.id,until:performance.now()+Math.min(mark.remaining,pingDuration)};
    message.textContent='Enemy marked for your team.';
  }

  function markedEnemy(actor) {
    if (sideOf(actor)!==0 || !marked?.actor || marked.actor.hp<=0 || marked.actor.spawnUntil>time || sideOf(marked.actor)===0) return null;
    return marked.actor;
  }

  function toWorld(event) {
    const bounds=canvas.getBoundingClientRect();
    return {
      x:camera.x+((event.clientX-bounds.left)/bounds.width-.5)*canvas.width/camera.scale,
      y:camera.y+((event.clientY-bounds.top)/bounds.height-.5)*canvas.height/camera.scale
    };
  }

  function targetNear(point,radius,onMap=false) {
    let target=null, nearest=radius;
    for (const actor of enemies) {
      if (actor.hp<=0||sideOf(actor)===0||(!watching&&!visibleOnMap(actor))) continue;
      const distance=Math.hypot(point.x-actor.x,point.y-actor.y+(onMap?0:22));
      if (distance>=nearest) continue;
      nearest=distance;
      target=actor;
    }
    return target;
  }

  function pointerDown(event) {
    if (state!=='playing'||(!watching&&!choosingPing)) return false;
    if (event.button!==0||gesture) return true;
    event.preventDefault();
    gesture={id:event.pointerId,x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY,moved:false};
    canvas.setPointerCapture(event.pointerId);
    return true;
  }

  function pointerMove(event) {
    if (!watching&&!choosingPing) return false;
    if (state!=='playing'||gesture?.id!==event.pointerId||!watching) return true;
    if (!gesture.moved && Math.hypot(event.clientX-gesture.startX,event.clientY-gesture.startY)>5) gesture.moved=true;
    if (!gesture.moved) return true;
    focus.x=clamp(focus.x-(event.clientX-gesture.x)*canvas.width/(canvas.clientWidth*camera.scale),0,map.width);
    focus.y=clamp(focus.y-(event.clientY-gesture.y)*canvas.height/(canvas.clientHeight*camera.scale),0,map.height);
    gesture.x=event.clientX;
    gesture.y=event.clientY;
    return true;
  }

  function pointerEnd(event) {
    if (gesture?.id!==event.pointerId) return;
    const tap=event.type==='pointerup'&&!gesture.moved&&state==='playing';
    gesture=null;
    if (!tap) return;
    const target=targetNear(toWorld(event),36);
    if (!target) {
      if (choosingPing) message.textContent='Tap directly on an enemy.';
      return;
    }
    if (choosingPing) setPingChoice(false);
    markEnemy(target);
  }

  function minimapFrame() {
    const zoom=Math.min(minimap.width/map.width,minimap.height/map.height);
    return {zoom,left:(minimap.width-map.width*zoom)/2,top:(minimap.height-map.height*zoom)/2};
  }

  minimap.addEventListener('pointerdown',event=>{
    if (state!=='playing'||event.button!==0) return;
    const bounds=minimap.getBoundingClientRect();
    const {zoom,left,top}=minimapFrame();
    const world={x:clamp(((event.clientX-bounds.left)*minimap.width/bounds.width-left)/zoom,0,map.width),
      y:clamp(((event.clientY-bounds.top)*minimap.height/bounds.height-top)/zoom,0,map.height)};
    if (watching) {
      focus.x=world.x;
      focus.y=world.y;
    } else if (teamBattle.active) {
      const target=targetNear(world,5/zoom,true);
      if (target) markEnemy(target);
    }
  });
  pingButton.addEventListener('click',()=>setPingChoice(!choosingPing));
  $('#spectatorResult').addEventListener('click',()=>{
    if (!watching || state!=='playing') return;
    if (teamBattle.active) teamBattle.finishSurvival(false);
    else finish(false);
  });

  function visibleOnMap(actor) {
    if (actor.hp<=0) return false;
    if (watching || sideOf(actor)===0) return true;
    return grassAt(actor)<0 && Math.abs(actor.x-camera.x)<canvas.width/(2*camera.scale) &&
      Math.abs(actor.y-camera.y)<canvas.height/(2*camera.scale);
  }

  function drawMap() {
    if (state!=='playing') return;
    const {zoom,left,top}=minimapFrame();
    mapInk.setTransform(1,0,0,1,0,0);
    mapInk.fillStyle='#10242d';
    mapInk.fillRect(0,0,minimap.width,minimap.height);
    mapInk.setTransform(zoom,0,0,zoom,left,top);
    mapInk.fillStyle='#284c43';
    mapInk.fillRect(0,0,map.width,map.height);
    mapInk.fillStyle='#477758';
    for (const [x,y,w,h] of map.grass) mapInk.fillRect(x,y,w,h);
    mapInk.fillStyle='#a38366';
    for (const [x,y,w,h] of map.walls) mapInk.fillRect(x,y,w,h);
    mapInk.strokeStyle='#fff2b9';
    mapInk.lineWidth=1.8/zoom;
    const width=canvas.width/camera.scale, height=canvas.height/camera.scale;
    mapInk.fillStyle='#fff2b91a';
    mapInk.fillRect(camera.x-width/2,camera.y-height/2,width,height);
    mapInk.strokeRect(camera.x-width/2,camera.y-height/2,width,height);
    for (const actor of [...enemies,player]) {
      if (!visibleOnMap(actor)) continue;
      mapInk.fillStyle=actor===player?'#8affdb':sideOf(actor)===0?'#75d0ff':'#ff7482';
      mapInk.strokeStyle=actor===player?'#f3fff9':'#14232e';
      mapInk.lineWidth=1.8/zoom;
      mapInk.beginPath();
      mapInk.arc(actor.x,actor.y,(actor===player?5:4)/zoom,0,TAU);
      mapInk.fill();
      mapInk.stroke();
    }
    if (marked) {
      mapInk.lineWidth=2.4/zoom;
      mapInk.strokeStyle='#fff4a0';
      mapInk.beginPath();
      mapInk.arc(marked.x,marked.y,7/zoom,0,TAU);
      mapInk.stroke();
    }
  }

  function drawMark() {
    if (!marked || state!=='playing') return;
    const {x,y}=marked;
    ctx.save();
    ctx.strokeStyle='#4c2349';
    ctx.lineWidth=5;
    ctx.beginPath();ctx.ellipse(x,y,27,13,0,0,TAU);ctx.stroke();
    ctx.strokeStyle='#fff1a2';
    ctx.lineWidth=3;ctx.stroke();
    ctx.fillStyle='#fff1a2';
    ctx.beginPath();ctx.moveTo(x,y-64);ctx.lineTo(x-8,y-76);ctx.lineTo(x+8,y-76);ctx.closePath();
    ctx.fill();ctx.stroke();
    ctx.restore();
  }

  return {reset,watch,endRound,squadEliminated,focus,update,pointerDown,pointerMove,pointerEnd,markEnemy,sharedMark,
    receiveMark,markedEnemy,drawMap,drawMark,get watching(){return watching;},get roundEnded(){return roundEnded;},
    get choosingPing(){return choosingPing;}};
})();
