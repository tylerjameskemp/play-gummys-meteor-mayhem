'use strict';

const zenSensei = (() => {
  const recharge = 12;
  const meditation = 1.5;
  const chargeSpeed = 640;
  const chargeDistance = 230;
  const chargeTurnRate = Math.PI*2;
  const combo = [
    {damage:10, reach:70, recovery:.27},
    {damage:10, reach:70, recovery:.27},
    {damage:15, reach:86, recovery:.45},
  ];

  function nearestInFront(actor, angle, reach, facing) {
    let nearest = null;
    let closest = Infinity;
    for (const target of opponents(sideOf(actor))) {
      if (target.spawnUntil > time) continue;
      const distance = dist(actor,target);
      if (distance >= closest || distance > reach+target.r) continue;
      const heading = Math.atan2(target.y-actor.y,target.x-actor.x);
      if (distance > 1 && Math.cos(heading-angle) < facing) continue;
      if (!clearArenaPath(actor,target,4)) continue;
      nearest = target;
      closest = distance;
    }
    return nearest;
  }

  function hit(actor, target, damage) {
    if (!target) return;
    const health = target.hp;
    takeDamage(target,damage,actor===controlled?player:actor,sideOf(actor));
    if (target.hp >= health) return;
    target.hit = .13;
    if (damage === 50) shake = 7;
    for (let i=0;i<8;i++) {
      particles.push({x:target.x,y:target.y-12,vx:rand(-95,95),vy:rand(-95,35),
        life:.25,max:.25,r:rand(2,4),color:i%2?'#fff3b5':'#70eedc'});
    }
    sound('pow');
  }

  function strike(actor) {
    const frame = actor.zenCombo ?? 0;
    const move = combo[frame];
    actor.zenCombo = (frame+1)%combo.length;
    actor.zenStrike = frame+1;
    actor.zenStrikeUntil = time+.19;
    actor.zenAttackAngle = actor.angle;
    hit(actor,nearestInFront(actor,actor.angle,move.reach,.48),move.damage);
    return move.recovery;
  }

  function begin(actor) {
    actor.zenMeditatingUntil = time+meditation;
    actor.zenStrikeUntil = 0;
    actor.zenChargeLeft = 0;
  }

  const invulnerable = actor => actor.zenMeditatingUntil > time;
  const busy = actor => Boolean(actor.zenMeditatingUntil || actor.zenChargeLeft>0);

  function step(actor,dt) {
    if (invulnerable(actor)) return;
    if (actor.zenMeditatingUntil) {
      actor.zenMeditatingUntil = 0;
      if (actor !== player) {
        const target = nearestInFront(actor, actor.angle, chargeDistance, -1);
        if (target) actor.angle = Math.atan2(target.y-actor.y,target.x-actor.x);
      }
      actor.zenAttackAngle = actor.angle;
      actor.zenChargeLeft = chargeDistance;
    }
    if (actor===player) {
      const turn = actor.angle-actor.zenAttackAngle;
      const shortestTurn = Math.atan2(Math.sin(turn),Math.cos(turn));
      const limit = chargeTurnRate*dt;
      actor.zenAttackAngle += clamp(shortestTurn,-limit,limit);
    }
    actor.angle = actor.zenAttackAngle;
    const dx = Math.cos(actor.angle), dy = Math.sin(actor.angle);
    let travel = Math.min(actor.zenChargeLeft,chargeSpeed*dt);
    while (travel>0 && actor.zenChargeLeft>0) {
      const target = nearestInFront(actor,actor.angle,actor.r+6,.05);
      if (target) {
        hit(actor,target,50);
        actor.zenChargeLeft = 0;
        break;
      }
      const step = Math.min(8,travel);
      const next = {x:actor.x+dx*step,y:actor.y+dy*step};
      if (!clearArenaPath(actor,next,actor.r)) {
        actor.zenChargeLeft = 0;
        break;
      }
      const before = {x:actor.x,y:actor.y};
      move(actor,dx*step,dy*step);
      if (dist(before,actor)<step*.8) {
        actor.zenChargeLeft = 0;
        break;
      }
      actor.zenChargeLeft -= step;
      travel -= step;
      particles.push({x:before.x,y:before.y-6,vx:-dx*60,vy:-dy*60,
        life:.14,max:.14,r:rand(2,5),color:'#ffe7a0'});
    }
  }

  function fight(actor,target,dt,hunting) {
    const distance = dist(actor,target);
    actor.angle = Math.atan2(target.y-actor.y,target.x-actor.x);
    if (actor.special<=0 && distance<=210 && distance>=55) {
      begin(actor);
      actor.special = recharge;
      return;
    }
    const reach = combo[actor.zenCombo ?? 0].reach+target.r;
    if (distance<=reach) {
      if (actor.fire<=0) actor.fire = strike(actor);
    } else if (!hunting && !(actor.webTimer>0)) {
      const travel = 145*dt*(inEnemyPuddle(actor)?.75:1);
      move(actor,Math.cos(actor.angle)*travel,Math.sin(actor.angle)*travel);
    }
  }

  function pose(actor,walking) {
    if (invulnerable(actor)) return 4;
    if (actor.zenChargeLeft>0) return 5;
    if (actor.zenStrikeUntil>time) return actor.zenStrike;
    return walking ? 5 : 0;
  }

  function drawEffects(actor) {
    if (invulnerable(actor)) {
      const pulse = (Math.sin(time*11)+1)*.5;
      ctx.save();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffdf83';
      ctx.fillStyle = '#ffdc5526';
      ctx.beginPath();
      ctx.ellipse(actor.x,actor.y-24,25+pulse*2,31+pulse*2,0,0,TAU);
      ctx.fill();ctx.stroke();
      ctx.fillStyle = '#fff6c6';
      for(let i=0;i<3;i++) {
        const angle = time*5+i*TAU/3;
        circle(actor.x+27*Math.cos(angle),actor.y-24+31*Math.sin(angle),2.3,'#fff6c6');
      }
      if(actor===player) {
        ctx.translate(actor.x,actor.y);
        ctx.rotate(actor.angle);
        ctx.beginPath();
        ctx.moveTo(40,0);ctx.lineTo(31,-5);ctx.lineTo(31,5);ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (actor.zenStrikeUntil>time) {
      const kick = actor.zenStrike===3;
      const heading = actor.zenAttackAngle;
      ctx.save();
      ctx.globalAlpha = Math.min(1,(actor.zenStrikeUntil-time)/.11);
      ctx.strokeStyle = kick?'#ffdc83':'#b7fff1';
      ctx.lineWidth = kick?4:3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(actor.x,actor.y-19,kick?32:25,heading-.55,heading+.55);
      ctx.stroke();ctx.restore();
    }
  }

  return {recharge,begin,invulnerable,busy,step,strike,fight,pose,drawEffects};
})();
