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
  const soloRecipients = 2;
  let watching=false, choosingPing=false, gesture, marked, nextPing=0, serial=0;
  const routes=new Map();

  function reset() {
    watching=choosingPing=false;
    gesture=marked=null;
    routes.clear();
    nextPing=0;
    $('#app').classList.remove('spectating','choosing-ping');
    spectator.hidden=true;
    pingButton.hidden=true;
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
    $('#spectatorResult').hidden=teamBattle.active || zombieApocalypse.active();
    pingButton.hidden=false;
    $('#spectatorMessage').textContent='Spectating';
  }

  function squadEliminated() {
    if (watching) $('#spectatorResult').hidden=false;
  }

  function setPingChoice(on) {
    choosingPing=on && watching && player.hp<=0 && state==='playing';
    pingButton.setAttribute('aria-pressed',String(choosingPing));
    $('#app').classList.toggle('choosing-ping',choosingPing);
    if (choosingPing) message.textContent='Tap an enemy in the arena or on the minimap.';
    else showPingMessage();
  }

  function showPingMessage() {
    if (!markVisibleTo(player)) {
      message.textContent='';
      return;
    }
    if (marked.fromSpectator || marked.viewer===player) {
      message.textContent=marked.recipientCount===0?'Fighter marked for you.':
        marked.team?'Ping sent to your surviving teammates.':
        marked.recipientCount===1?'Ping sent to one nearby fighter.':'Ping sent to two nearby fighters.';
    } else {
      message.textContent='Your teammate marked an enemy.';
    }
  }

  function clearExpired(now) {
    if (!marked) return;
    if (marked.until<=now || marked.actor?.hp<=0 || marked.actor?.spawnUntil>time) {
      marked=null;
      if(!choosingPing)showPingMessage();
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

  function pingable(actor,viewer) {
    return actor && actor!==viewer && actor.hp>0 && !(actor.spawnUntil>time) &&
      (!(teamBattle.active || zombieApocalypse.active()) || actor.side!==viewer.side);
  }

  function markVisibleTo(viewer) {
    return marked && (!marked.actor || marked.viewer===viewer || marked.recipients.has(viewer));
  }

  function showMark(actor,viewer,now) {
    const team = teamBattle.active || zombieApocalypse.active();
    const available = [player,...enemies].filter(fighter =>
      fighter!==actor && fighter!==viewer && fighter.hp>0 &&
      (!team || fighter.side===viewer.side));
    const recipients = team ? available :
      available.sort((a,b)=>dist(a,actor)-dist(b,actor)).slice(0,soloRecipients);
    marked={actor,viewer,recipients:new Set(recipients),recipientCount:recipients.length,team,
      x:actor.x,y:actor.y,until:now+pingDuration,id:++serial};
    if (!choosingPing) showPingMessage();
  }

  function pingFighter(actor,viewer=player) {
    if (state!=='playing'||!viewer||viewer.hp>0||(viewer===player&&!watching)||!pingable(actor,viewer)) return false;
    const now=performance.now();
    if (now<nextPing) return false;
    if (friendMatch.guest) {
      if (!friendMatch.sendPing(actor.brawlId)) return false;
    } else showMark(actor,viewer,now);
    nextPing=now+350;
    return true;
  }

  function sharedMark(viewer=player) {
    if (!marked?.actor || !markVisibleTo(viewer) || !pingable(marked.actor,marked.viewer)) return null;
    return {id:marked.id,x:marked.actor.x,y:marked.actor.y,remaining:Math.max(0,marked.until-performance.now()),
      fromSpectator:marked.viewer===viewer,team:marked.team,recipientCount:marked.recipientCount};
  }

  function receiveMark(mark) {
    if (!mark || !Number.isFinite(mark.x) || !Number.isFinite(mark.y) || !(mark.remaining>0)) {
      if (marked && !marked.actor) {marked=null;if(!choosingPing)showPingMessage();}
      return;
    }
    if (marked?.id===mark.id && !marked.actor) {
      marked.x=mark.x;
      marked.y=mark.y;
      return;
    }
    marked={x:mark.x,y:mark.y,id:mark.id,fromSpectator:mark.fromSpectator===true,team:mark.team===true,
      recipientCount:mark.recipientCount,until:performance.now()+Math.min(mark.remaining,pingDuration)};
    if(!choosingPing)showPingMessage();
  }

  function pingTarget(actor) {
    if (!marked?.recipients?.has(actor) || actor.hp<=0 || !pingable(marked.actor,marked.viewer)) return null;
    return marked.actor;
  }

  function routeGrid(radius) {
    const columns=Math.ceil(map.width/36), rows=Math.ceil(map.height/36);
    const width=map.width/columns, height=map.height/rows;
    const cells=Array.from({length:columns*rows},(_,index)=>({
      x:(index%columns+.5)*width,y:(Math.floor(index/columns)+.5)*height
    }));
    const open=cells.map(cell=>cell.x>=radius && cell.x<=map.width-radius &&
      cell.y>=radius && cell.y<=map.height-radius && !map.walls.some(wall=>circleRect(cell.x,cell.y,radius,wall)));
    return {columns,rows,cells,open,width,height,goal:-1,steps:[]};
  }

  function gridCell(point,{columns,rows,width,height}) {
    return clamp(Math.floor(point.y/height),0,rows-1)*columns+clamp(Math.floor(point.x/width),0,columns-1);
  }

  function adjacent(cell,{columns,rows}) {
    const x=cell%columns;
    const neighbors=[];
    if(x>0)neighbors.push(cell-1);
    if(x<columns-1)neighbors.push(cell+1);
    if(cell>=columns)neighbors.push(cell-columns);
    if(cell<columns*(rows-1))neighbors.push(cell+columns);
    return neighbors;
  }

  function pingWaypoint(actor,target) {
    const radius=actor.boss?actor.r:19;
    if (!routes.has(radius)) routes.set(radius,routeGrid(radius));
    const route=routes.get(radius);
    const {cells,open}=route;
    const goal=gridCell(target,route);
    if(goal!==route.goal) {
      const steps=new Float32Array(cells.length).fill(Infinity);
      const queue=open[goal]?[goal]:adjacent(goal,route).filter(cell=>open[cell]);
      for(const cell of queue)steps[cell]=0;
      // One search outward from the ping gives every AI a route around the same cover.
      for(let i=0;i<queue.length;i++) {
        const cell=queue[i];
        for(const neighbor of adjacent(cell,route)) {
          if(!open[neighbor]||steps[neighbor]!==Infinity)continue;
          steps[neighbor]=steps[cell]+1;
          queue.push(neighbor);
        }
      }
      Object.assign(route,{goal,steps});
    }
    const cell=gridCell(actor,route);
    let best=cell, cost=route.steps[cell];
    for(const neighbor of adjacent(cell,route)) {
      if(route.steps[neighbor]>=cost||!clearArenaPath(actor,cells[neighbor],actor.r))continue;
      best=neighbor;
      cost=route.steps[neighbor];
    }
    return Number.isFinite(cost)?cells[best]:target;
  }

  function approachPing(actor,target,stopDistance,speed,dt) {
    if(actor.webTimer>0)return;
    const gap=dist(actor,target);
    if(gap<=stopDistance && clearArenaPath(actor,target))return;
    const direct=clearArenaPath(actor,target,actor.r);
    const next=direct?target:pingWaypoint(actor,target);
    const travel=Math.min(speed*dt*(inEnemyPuddle(actor)?.75:1),direct?gap-stopDistance:dist(actor,next));
    if(travel<=0)return;
    actor.angle=Math.atan2(next.y-actor.y,next.x-actor.x);
    move(actor,Math.cos(actor.angle)*travel,Math.sin(actor.angle)*travel);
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
    for (const actor of zombieApocalypse.active()?meteorGas.zombies:enemies) {
      if (!pingable(actor,player)) continue;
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
    if (pingFighter(target) && choosingPing) setPingChoice(false);
  }

  function minimapFrame() {
    const zoom=Math.min(minimap.width/map.width,minimap.height/map.height);
    return {zoom,left:(minimap.width-map.width*zoom)/2,top:(minimap.height-map.height*zoom)/2};
  }

  minimap.addEventListener('pointerdown',event=>{
    if (state!=='playing'||!watching||player.hp>0||event.button!==0) return;
    const bounds=minimap.getBoundingClientRect();
    const {zoom,left,top}=minimapFrame();
    const world={x:clamp(((event.clientX-bounds.left)*minimap.width/bounds.width-left)/zoom,0,map.width),
      y:clamp(((event.clientY-bounds.top)*minimap.height/bounds.height-top)/zoom,0,map.height)};
    if (choosingPing) {
      const target=targetNear(world,7/zoom,true);
      if (!target) message.textContent='Tap an enemy dot on the minimap.';
      else if (pingFighter(target)) setPingChoice(false);
    } else {
      focus.x=world.x;
      focus.y=world.y;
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
    if(actor.kind==='glass'&&!actor.zombie)return false;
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
    meteorGas.drawArea(mapInk,true);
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
    for (const zombie of meteorGas.zombies) {
      if (!visibleOnMap(zombie)) continue;
      mapInk.fillStyle='#dbfc65';
      mapInk.beginPath();
      mapInk.arc(zombie.x,zombie.y,3/zoom,0,TAU);
      mapInk.fill();
    }
    if (markVisibleTo(player)) {
      mapInk.lineWidth=2.4/zoom;
      mapInk.strokeStyle='#fff4a0';
      mapInk.beginPath();
      mapInk.arc(marked.x,marked.y,7/zoom,0,TAU);
      mapInk.stroke();
    }
  }

  function drawMark() {
    if (!markVisibleTo(player) || state!=='playing') return;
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

  return {reset,watch,squadEliminated,focus,update,pointerDown,pointerMove,pointerEnd,pingFighter,sharedMark,
    receiveMark,pingTarget,approachPing,drawMap,drawMark,get watching(){return watching;},
    get choosingPing(){return choosingPing;}};
})();
