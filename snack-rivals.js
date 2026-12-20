'use strict';

const snackRivals = (() => {
  const kits = {
    doggo: babyDoggo.kit,
    pandas: pandaCubs.kit,
    glass: glassMan.kit,
    unicorse: unicorse.kit,
    agent: {name:'Candy Agent', damage:10, interval:2, recharge:12, magazine:3, jawbreakerDamage:30},
    commander: candyCommander.kit,
    principal: {name:'The Principal', shot:'mathBook', damage:15, interval:2, recharge:12},
    jack: {name:'Jack Play', interval:.9, recharge:12},
    chuck: giveaway.kit,
    hank: hank.kit,
    pizzeria: {name:'Pizzeria Robot', shot:'pizza', damage:20, interval:3, recharge:12},
    banana: {name:'Banana Girl', shot:'banana', damage:50, interval:5, recharge:14},
    teacher: {name:'Health Teacher', shot:'almond', damage:4, interval:.2, recharge:12}
  };
  const sprites = {};
  for(const id of ['bananaMon','nutcracker','chickenJockey','candyTank']){
    const image=new Image();
    image.src='fighter-art/'+id+'.png';
    sprites[id]=image;
  }

  function fire(actor,kind,dt) {
    if(kind==='doggo')return babyDoggo.toss(actor,false);
    if(kind==='pandas')return pandaCubs.fire(actor);
    const kit=kits[kind], human=actor===player;
    if (kind==='agent') {
      if (actor.jawbreakers>0) {
        const shot=shoot(actor,actor.angle,!human,kit.jawbreakerDamage);
        shot.snack='jawbreaker';shot.radius=8;shot.color='#fff6cc';
        actor.jawbreakers--;
        if (actor.jawbreakers===0) {
          if (human) cooldown=kit.recharge;
          else actor.special=kit.recharge;
        }
        return 1;
      }
      for (const barrel of [-7,7]) {
        const shot=shoot(actor,actor.angle,!human,kit.damage,false,false,undefined,barrel);
        shot.snack='gumdrop';shot.radius=4;shot.color=barrel<0?'#ff669f':'#64e1aa';
      }
      return kit.interval;
    }
    if (kind==='commander') return candyCommander.fire(actor);
    if (kind==='jack') {
      const camera = !!actor.cameraNext;
      const shot = shoot(actor,actor.angle,!human,camera ? 15 : 25);
      shot.snack = camera ? 'camera' : 'microphone';
      shot.radius = camera ? 10 : 5;
      shot.color = camera ? '#ba65ff' : '#6ce1f5';
      actor.cameraNext = !camera;
      return kit.interval;
    }
    if (kind==='chuck') return giveaway.fire(actor);
    if (kind==='hank') return hank.firePair(actor);
    const shot=shoot(actor,actor.angle,!human,kit.damage);
    shot.snack=kit.shot;
    if (kind==='unicorse') shot.radius=11;
    if (kit.shot==='pizza') shot.radius=12;
    shot.color=kind==='teacher'?'#b77742':'#ffda49';
    if(kind==='glass'){shot.radius=5;shot.color='#8bedff'}
    // Carry one frame of timing overshoot when fire is held.
    const remaining=human?fireTimer:actor.fire;
    return kit.interval+(remaining>-dt?Math.min(0,remaining):0);
  }

  function deploy(owner,kind) {
    if(kind==='doggo')return babyDoggo.toss(owner,true);
    if(kind==='pandas')return pandaCubs.begin(owner);
    if(kind==='glass'){
      const pane=shoot(owner,owner.angle,owner!==player,kits.glass.windowDamage);
      pane.snack='glassWindow';pane.color='#affaff';pane.radius=18;
      return kits.glass.recharge;
    }
    if (kind==='agent') {
      if (!owner.jawbreakers) {
        owner.jawbreakers=kits.agent.magazine;
        if (owner===player) fireTimer=0;
        else owner.fire=0;
      }
      // Recharge starts when the last jawbreaker leaves the launcher.
      return 0;
    }
    if (kind==='commander') return candyCommander.spawnTank(owner);
    if (kind==='principal') {
      for (const wing of [0,-1,1]) {
        const shot=shoot(owner,owner.angle,owner!==player,15);
        shot.snack='englishBook';shot.color='#ed685d';
        if (wing) { shot.bookWing=wing; shot.formationLeft=48; }
      }
      return kits.principal.recharge;
    }
    if (kind==='chuck') return giveaway.deploy(owner);
    if (kind==='hank') return hank.startBurst(owner);
    const banana=kind==='banana';
    // Calling another squad replaces this fighter's previous deployment.
    allies=allies.filter(a=>a.owner!==owner);
    if (kind==='unicorse') return unicorse.unite(owner);
    if (kind==='jack') {
      allies.push({x:owner.x,y:owner.y,r:11,hp:50,max:50,pet:'chickenJockey',
        owner,enemy:owner!==player,side:sideOf(owner),fire:0,angle:owner.angle,swing:0});
      return kits.jack.recharge;
    }
    const angles=banana?[-.48,0,.48]:[0];
    for(const offset of angles){
      const angle=owner.angle+offset;
      const unit={x:owner.x,y:owner.y,r:banana?9:13,hp:banana?24:50,max:banana?24:50,
        pet:banana?'bananaMon':'nutcracker',owner,enemy:owner!==player,side:sideOf(owner),
        fire:0,angle,orbit:angle,launch:.22,swing:0};
      allies.push(unit);
    }
    return kits[kind].recharge;
  }

  function isTeacher(actor){return (actor===player?hero:actor.kind)==='teacher'}
  function shards(unit,target){
    const angle=Math.atan2(target.y-unit.y,target.x-unit.x);
    sound('pow');
    for(let i=-2;i<=2;i++){
      const direction=angle+i*.13;
      bullets.push({x:unit.x,y:unit.y,vx:Math.cos(direction)*350,vy:Math.sin(direction)*350,
        shooter:unit,side:sideOf(unit),enemy:unit.enemy,snack:'shard',damage:3,radius:3,life:.85,color:'#f6cb94'});
    }
  }

  function step(unit,dt){
    if(unit.pet==='candyTank'){candyCommander.stepTank(unit,dt);return;}
    if(unit.launch>0){
      const travel=Math.min(unit.launch,dt)*200;
      move(unit,Math.cos(unit.angle)*travel,Math.sin(unit.angle)*travel);
      unit.launch-=dt;
      if(unit.launch<=0 && unit.orbit!==undefined){
        unit.anchorX=unit.x-Math.cos(unit.orbit)*16;
        unit.anchorY=unit.y-Math.sin(unit.orbit)*16;
      }
      return;
    }
    const pony=unicorse.friends[unit.pet];
    if(pony){
      unit.swing=Math.max(0,unit.swing-dt);
      const ping=arenaOverview.pingTarget(unit);
      const target=ping && sideOf(ping)!==sideOf(unit) && visible(unit,ping) ? ping : closestOpponent(unit,650);
      const goal=target || unit.owner;
      if(!goal || goal.hp<=0)return;
      const distance=dist(unit,goal),reach=target?unit.r+target.r+7:58;
      unit.angle=Math.atan2(goal.y-unit.y,goal.x-unit.x);
      if(distance>reach){
        const travel=Math.min(pony.speed*dt,distance-reach);
        move(unit,Math.cos(unit.angle)*travel,Math.sin(unit.angle)*travel);
      }
      if(target && unit.fire<=0 && dist(unit,target)<=reach+.01){
        takeDamage(target,pony.damage,unit.owner,sideOf(unit));
        unit.fire=1;unit.swing=.22;target.hit=.12;sound('slash');
      }
      return;
    }
    unit.swing=Math.max(0,unit.swing-dt);
    const ping=arenaOverview.pingTarget(unit);
    if(ping){
      const guard=unit.pet==='nutcracker';
      const reach=guard?135:unit.r+ping.r+7;
      const friendly=sideOf(unit)===sideOf(ping);
      arenaOverview.approachPing(unit,ping,friendly?95:reach,110,dt);
      if(unit.fire<=0 && canAttackPing(unit,ping,guard?290:reach+.01)){
        unit.angle=Math.atan2(ping.y-unit.y,ping.x-unit.x);
        if(guard){
          if(isTeacher(ping))return;
          shards(unit,ping);
        }else{
          takeDamage(ping,unit.pet==='chickenJockey'?15:4,unit.owner,sideOf(unit));
          unit.swing=.22;ping.hit=.12;sound('slash');
        }
        unit.fire=2;
      }
      return;
    }
    if(unit.pet==='nutcracker'){
      // Feet follow a small circle around the deployment spot, never a rival.
      unit.orbit+=dt*2.1;
      const x=unit.anchorX+16*Math.cos(unit.orbit),y=unit.anchorY+16*Math.sin(unit.orbit);
      const dx=x-unit.x,dy=y-unit.y,fraction=Math.min(1,42*dt/(Math.hypot(dx,dy)||1));
      move(unit,dx*fraction,dy*fraction);
      unit.angle=unit.orbit+Math.PI/2;
      if(unit.fire<=0){
        const target=closestOpponent(unit,290,isTeacher);
        if(target){shards(unit,target);unit.fire=2}
      }
      return;
    }
    const jockey = unit.pet==='chickenJockey';
    let target = unit.target;
    if (!jockey || !target || target.hp<=0 || sideOf(target)===sideOf(unit) ||
        !(target===player || enemies.includes(target) || allies.includes(target)) || !visible(unit,target)) {
      target = closestOpponent(unit,650);
      if (jockey) unit.target = target;
    }
    if(!target)return;
    const dx=target.x-unit.x,dy=target.y-unit.y,d=Math.hypot(dx,dy);
    unit.angle=Math.atan2(dy,dx);
    const reach=unit.r+target.r+7;
    if(d>reach){
      const step=Math.min(110*dt,d-reach);
      move(unit,dx/d*step,dy/d*step);
    }
    if(unit.fire<=0 && dist(unit,target)<=reach+.01){
      takeDamage(target,jockey ? 15 : 4,unit.owner,sideOf(unit));
      unit.fire=2;unit.swing=.22;target.hit=.12;sound('slash');
    }
  }

  function drawUnit(unit){
    const small=unit.pet==='bananaMon',size=unit.pet==='candyTank'?65:small?34:43;
    const sprite=sprites[unit.pet];
    ctx.save();ctx.translate(unit.x,unit.y);
    ctx.fillStyle='#34283955';ctx.beginPath();ctx.ellipse(2,1,size*.32,4,0,0,TAU);ctx.fill();
    const walking=time-(unit.lastWalk??-1)<.12;
    const step=walking?Math.sin(unit.walkPhase||0):0;
    ctx.scale(Math.cos(unit.angle)<0?-1:1,1);
    ctx.rotate(step*.06+(unit.swing>0?-.28*unit.swing/.22:0));
    if(unicorse.friends[unit.pet]){
      const frame=unicorse.frame(unit,walking);
      ctx.scale(-1,1);ctx.imageSmoothingEnabled=false;
      if(teamBattle.active)teamBattle.drawOutline(frame,0,0,40,40,size,-size+3,sideOf(unit));
      ctx.drawImage(frame,-size/2,-size+3,size,size);
    }else if(sprite.complete&&sprite.naturalWidth){
      const top=-size+3-Math.abs(step)*2;
      if(teamBattle.active)teamBattle.drawOutline(sprite,0,0,sprite.width,sprite.height,size,top,sideOf(unit));
      ctx.drawImage(sprite,-size/2,top,size,size);
    }
    else circle(0,-10,8,small?'#ffda49':'#d95641');
    ctx.restore();
    rr(unit.x-12,unit.y-size-3,24,3,1,'#30323a');
    rr(unit.x-12,unit.y-size-3,24*Math.max(unit.hp,0)/unit.max,3,1,teamBattle.active?teamBattle.colors[sideOf(unit)]:unit.enemy?'#ff8384':'#a4ed73');
  }

  // Side books peel outward from the same release point, then fly parallel.
  // Advance during the ordinary collision sweep so the books cannot jump cover.
  function shapeBookVolley(b,dt) {
    const speed=Math.hypot(b.vx,b.vy);
    const travel=Math.min(b.formationLeft,speed*dt);
    const forward=-.38*travel, sideways=.52*travel*b.bookWing;
    b.x+=(forward*b.vx-sideways*b.vy)/speed;
    b.y+=(forward*b.vy+sideways*b.vx)/speed;
    b.formationLeft-=travel;
  }

  function drawShot(b){
    if(b.snack==='glassShard'||b.snack==='glassWindow')return glassMan.drawShot(b);
    if(b.snack==='rainbowPoop'){
      ctx.save();ctx.imageSmoothingEnabled=false;
      ctx.drawImage(unicorse.poop,b.x-14,b.y-14,28,28);ctx.restore();return;
    }
    ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx));
    if(b.snack==='gumdrop'){
      ctx.rotate(time*6);
      ctx.fillStyle=b.color;ctx.strokeStyle='#69395d';ctx.lineWidth=1.25;
      ctx.beginPath();ctx.moveTo(-5,4);ctx.quadraticCurveTo(-5,-6,0,-6);
      ctx.quadraticCurveTo(5,-6,6,4);ctx.quadraticCurveTo(0,6,-5,4);ctx.fill();ctx.stroke();
      circle(-1,-3,1,'#fff4d4');circle(2,1,.7,'#fff4d4');
    }else if(b.snack==='jawbreaker'){
      ctx.rotate(time*5);circle(0,0,9,'#74406a');circle(0,0,8,'#fff0c9');
      circle(-3,-3,2.6,'#fa689d');circle(3,-3,1.6,'#7ed8b3');
      circle(4,2,2.2,'#81a9ff');circle(-2,4,1.7,'#ffae42');circle(-4,-5,1.2,'#fff');
    }else if(b.snack==='commandWave'){
      moveArt.soundWave(b);
    }else if(b.snack==='peppermint'){
      ctx.rotate(time*7);
      circle(0,0,7,'#b33357');circle(0,0,6,'#fff0d4');
      for(let i=0;i<5;i++){
        ctx.rotate(TAU/5);ctx.fillStyle='#e74c70';ctx.beginPath();ctx.moveTo(0,0);
        ctx.arc(0,0,6,0,.52);ctx.closePath();ctx.fill();
      }
    }else if(b.snack==='mathBook'||b.snack==='englishBook'){
      const math=b.snack==='mathBook';
      // Keep the cover lettering upright whatever direction the book was thrown.
      ctx.rotate(-Math.atan2(b.vy,b.vx) + .18*Math.sin(time*12));
      rr(-9,-10,18,22,2,math?'#17345f':'#803944');
      rr(-7,7,15,3,1,'#ffe7bb');
      rr(-9,-11,18,19,2,math?'#326cb7':'#da5356');
      rr(-8,-10,2,17,1,math?'#1b4785':'#a33643');
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff4dc';
      if(math){
        ctx.font='bold 5px sans-serif';ctx.fillText('MATH',1,-5);ctx.fillText('BOOK',1,1);
      }else{
        ctx.font='bold 8px sans-serif';ctx.fillText('EL',1,-1);
      }
    }else if(b.snack==='microphone'){
      rr(-10,-2.5,14,5,2,'#263548');
      rr(-7,-2,10,1.5,1,'#62dfe5');
      circle(5,0,5,'#263548');circle(5,-.4,4,'#cce2ec');
      rr(3,-2,5,1,1,'#7591a4');rr(3,.4,5,1,1,'#7591a4');
    }else if(b.snack==='camera'){
      rr(-6,-9,7,4,1,'#5f397a');rr(-10,-7,20,14,3,'#512c69');
      rr(-9,-6,18,11,2,'#ae69db');circle(2,0,5.2,'#363146');
      circle(2,0,3.6,'#31bbdc');circle(3,-1,1.4,'#c9fdff');rr(-7,-4,4,2,1,'#fff1be');
    }else if(b.snack==='pizza' && moveArt.pizza.naturalWidth){
      moveArt.drawPizza();
    }else if(b.snack==='pizza'){
      ctx.rotate(time*8);circle(0,0,12,'#ac5d2a');circle(0,0,10.5,'#ffcb62');
      for(const [x,y] of [[-4,-3],[5,-3],[0,5]])circle(x,y,2.8,'#d74635');
    }else if(b.snack==='banana'){
      ctx.fillStyle='#ffdb42';ctx.strokeStyle='#966222';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.moveTo(-13,-5);ctx.quadraticCurveTo(0,9,14,-6);
      ctx.quadraticCurveTo(6,17,-9,7);ctx.closePath();ctx.fill();ctx.stroke();
      rr(12,-8,3,5,1,'#774e30');
    }else{
      const shard=b.snack==='shard',length=shard?5:8;
      ctx.fillStyle=shard?'#f2ce9a':'#ba7847';ctx.strokeStyle='#794729';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(length,0);ctx.quadraticCurveTo(-length,-10,-length,0);
      ctx.quadraticCurveTo(-length,7,length,0);ctx.fill();ctx.stroke();
    }
    ctx.restore();
  }
  return {kits,fire,deploy,step,drawUnit,drawShot,isTeacher,shapeBookVolley};
})();
