'use strict';

const pandaCubs = (() => {
  const kit = {name:'Panda Cubs', damage:5, interval:.25, recharge:12};
  const sheet = new Image();
  sheet.src = 'fighter-art/pandas.png';
  const rushes = new Map();
  const colors = ['#ff5757','#44f6de','#ffdc55','#cd8bff'];

  function swing(actor, target, damage) {
    actor.cubTurn = ((actor.cubTurn ?? -1) + 1) % 4;
    actor.cubSwing = time;
    if (!target) return;
    takeDamage(target,damage,actor);
    target.hit = .12;
  }

  function fire(actor) {
    if (rushes.has(actor)) return 0;
    swing(actor,opponentInFront(actor,actor.angle,64,.05),kit.damage);
    return kit.interval;
  }

  function begin(actor) {
    rushes.set(actor,{angle:actor.angle,remaining:350,elapsed:0,hits:0});
    return kit.recharge;
  }

  function step(dt) {
    for (const [actor,rush] of rushes) {
      if (actor.hp<=0 || actor.stun>0 || actor.webTimer>0) {
        rushes.delete(actor);
        continue;
      }
      if (!rush.target) {
        actor.angle=rush.angle;
        let travel=Math.min(620*dt,rush.remaining);
        while (travel>0) {
          rush.target=opponentInFront(actor,rush.angle,32,0);
          if (rush.target) break;
          const d=Math.min(6,travel), x=actor.x, y=actor.y;
          move(actor,d*Math.cos(rush.angle),d*Math.sin(rush.angle));
          travel-=d;
          rush.remaining-=d;
          if (Math.hypot(actor.x-x,actor.y-y)<d*.5) {rush.remaining=0;break}
        }
        if (!rush.target) {
          if (rush.remaining<=0) rushes.delete(actor);
          continue;
        }
      }
      const t=rush.target;
      if (t.hp<=0 || sideOf(t)===sideOf(actor) || !clearArenaPath(actor,t,4) || dist(actor,t)>100) {
        rushes.delete(actor);
        continue;
      }
      actor.angle=Math.atan2(t.y-actor.y,t.x-actor.x);
      const d=Math.min(380*dt,Math.max(0,dist(actor,t)-25));
      move(actor,d*Math.cos(actor.angle),d*Math.sin(actor.angle));
      // Count scheduled strikes so a slow frame cannot add or lose a hit.
      rush.elapsed+=dt;
      while (rush.hits<20 && rush.hits/10<rush.elapsed && t.hp>0) {
        swing(actor,t,3);
        rush.hits++;
      }
      if (rush.elapsed>=2-1e-9 || t.hp<=0) rushes.delete(actor);
    }
  }

  function fight(actor,target,dt) {
    actor.angle=Math.atan2(target.y-actor.y,target.x-actor.x);
    if (actor.webTimer>0) return;
    if (actor.special<=0 && dist(actor,target)<320) {
      actor.special=begin(actor);
      return;
    }
    if (dist(actor,target)>52) {
      const d=dt*170*(inEnemyPuddle(actor) ? .75 : 1);
      move(actor,d*Math.cos(actor.angle),d*Math.sin(actor.angle));
    }
    if (actor.fire<=0 && dist(actor,target)<=64+target.r) actor.fire=fire(actor)+Math.max(-dt,actor.fire);
  }

  function draw(actor,isPlayer) {
    const outfit=isPlayer?window.mayhemPass?.selectedSkin('pandas'):actor.outfit;
    const costume=window.heroCostumes.sheet('pandas',outfit,sheet);
    if (!sheet.naturalWidth) return;
    const rush=rushes.get(actor), target=rush?.target;
    const walking=!!rush || time-(actor.lastWalk??-1)<.12;
    const age=time-(actor.cubSwing??-1);
    const poses=colors.map((color,i)=>{
      const striking=actor.cubTurn===i && age<(rush ? .1 : .18);
      const a=i*Math.PI/2+time*5;
      const aim=target?a+Math.PI:actor.angle;
      const lunge=striking?Math.sin(Math.PI*age/(rush ? .1 : .18))*(target?10:22):0;
      const x=(target?target.x+Math.cos(a)*35:actor.x+(i%2?16:-16))+Math.cos(aim)*lunge;
      const y=(target?target.y+Math.sin(a)*27:actor.y+(i<2?-13:10))+Math.sin(aim)*lunge;
      return {i,x,y,aim,color,striking};
    });
    for (const {i,x,y,aim,color,striking} of poses.sort((a,b)=>a.y-b.y)) {
      const stride=walking && Math.sin((actor.walkPhase||0)+i*2)>0;
      const col=striking?2:stride?1:0;
      const cell=sheet.naturalWidth/3;
      ctx.save();
      ctx.translate(x,y);
      ctx.fillStyle='#17203255';
      ctx.beginPath();ctx.ellipse(0,0,13,4,0,0,TAU);ctx.fill();
      if (striking) {
        ctx.strokeStyle=color;ctx.lineWidth=3;
        ctx.beginPath();ctx.arc(0,-12,23,aim-.95,aim+.95);ctx.stroke();
      }
      if (Math.cos(aim)<0) ctx.scale(-1,1);
      ctx.drawImage(costume.naturalWidth?costume:sheet,col*cell,i*cell,cell,cell,-22,stride?-43:-40,44,44);
      ctx.restore();
    }
  }
  function paint(canvas) {
    const image=window.heroCostumes.sheet('pandas',canvas.dataset.outfit,sheet);
    if (!image.naturalWidth) {
      image.addEventListener('load',()=>{if(canvas.dataset.kind==='pandas')paint(canvas)},{once:true});
      canvas.dataset.kind='pandas';
      return;
    }
    canvas.width=canvas.height=512;
    const brush=canvas.getContext('2d'), cell=image.naturalWidth/3;
    for(let i=0;i<4;i++) {
      brush.save();
      if(i%2) {brush.translate(512,0);brush.scale(-1,1)}
      brush.drawImage(image,0,i*cell,cell,cell,0,i<2?10:212,290,290);
      brush.restore();
    }
  }
  return {kit,paint,fire,begin,draw,step,fight,busy:actor=>rushes.has(actor),reset:()=>rushes.clear()};
})();
