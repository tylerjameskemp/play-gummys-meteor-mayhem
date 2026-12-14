'use strict';

const vampire = (() => {
  const maxHealth = 150;
  const damage = 20;
  const superDamage = 15;
  const healing = 5;
  const recovery = .5;
  const reach = 59;
  const recharge = 12;
  const range = 340;
  const flightTime = .42;
  const secondBiteDelay = .11;

  function burst(x,y,color,count) {
    for(let i=0;i<count;i++) {
      particles.push({x,y,vx:rand(-95,95),vy:rand(-95,35),
        life:.25,max:.25,r:rand(2,5),color});
    }
  }

  function bite(actor,target,biteDamage) {
    actor.vampireBiteAngle = actor.angle;
    actor.vampireBiteUntil = time+.16;
    if(!target)return;
    const before = target.hp;
    takeDamage(target,biteDamage,actor===controlled?player:actor,sideOf(actor));
    if(target.hp>=before)return;
    const health = actor.hp;
    actor.hp = Math.min(maxHealth,actor.max,health+healing);
    if(actor.hp>health)burst(actor.x,actor.y-18,'#85f1ca',5);
    target.hit = .12;
    burst(target.x,target.y-14,'#e8aeff',6);
    sound('pow');
  }

  function strike(actor) {
    bite(actor,opponentInFront(actor,actor.angle,reach,.48),damage);
    return recovery;
  }

  function begin(actor,target) {
    actor.vampireBiteUntil = 0;
    actor.vampireSuper = {
      phase:'bat',
      until:time+flightTime,
      target:target || opponentInFront(actor,actor.angle,range,.6,true)
    };
    burst(actor.x,actor.y-16,'#ca97fa',9);
  }

  const busy = actor => Boolean(actor.vampireSuper);
  const flying = actor => actor.vampireSuper?.phase==='bat';

  function validTarget(actor,target) {
    return target && target.hp>0 && sideOf(actor)!==sideOf(target) && !(target.spawnUntil>time) &&
      (target===player || enemies.includes(target) || allies.includes(target) || meteorGas.zombies.includes(target));
  }

  function landingNear(actor,target) {
    const heading = Math.atan2(actor.y-target.y,actor.x-target.x);
    const landingDistance = (actor.r+target.r)*.65;
    const golfers = golferPositions();
    for(const offset of [0,TAU/6,-TAU/6,TAU/3,-TAU/3,Math.PI]) {
      const angle = heading+offset;
      const x = clamp(target.x+Math.cos(angle)*landingDistance,actor.r,map.width-actor.r);
      const y = clamp(target.y+Math.sin(angle)*landingDistance,actor.r,map.height-actor.r);
      if(map.walls.some(wall=>circleRect(x,y,actor.r,wall)))continue;
      if(golfers.some(golfer=>Math.hypot(golfer.x-x,golfer.y-y)<golfer.r+actor.r))continue;
      if(clearArenaPath({x,y},target,4))return {x,y};
    }
    return null;
  }

  function step(actor,dt) {
    const ability = actor.vampireSuper;
    const target = validTarget(actor,ability.target) ? ability.target : null;
    if(ability.phase==='bat') {
      if(time<ability.until) {
        if(target)actor.angle=Math.atan2(target.y-actor.y,target.x-actor.x);
        const travel = Math.min(430*dt,target?Math.max(0,dist(actor,target)-65):Infinity);
        if(travel>0)move(actor,Math.cos(actor.angle)*travel,Math.sin(actor.angle)*travel);
        return;
      }
      const victim = target || (!ability.target && opponentInFront(actor,actor.angle,95,.35,true));
      const landing = victim && dist(actor,victim)<=range+victim.r && landingNear(actor,victim);
      if(!landing) {
        actor.vampireSuper = null;
        return;
      }
      burst(actor.x,actor.y-14,'#a284e2',8);
      Object.assign(actor,landing);
      actor.angle = Math.atan2(victim.y-actor.y,victim.x-actor.x);
      burst(actor.x,actor.y-16,'#e5b5ff',12);
      bite(actor,victim,superDamage);
      ability.phase = 'second-bite';
      ability.target = victim;
      ability.until = time+secondBiteDelay;
    } else if(time>=ability.until) {
      if(target && dist(actor,target)<=reach+target.r && clearArenaPath(actor,target,4)) {
        actor.angle = Math.atan2(target.y-actor.y,target.x-actor.x);
        bite(actor,target,superDamage);
      }
      actor.vampireSuper = null;
    }
  }

  function fight(actor,target,dt,hunting) {
    const gap = dist(actor,target);
    actor.angle = Math.atan2(target.y-actor.y,target.x-actor.x);
    if(actor.special<=0 && gap<=range && gap>=80) {
      begin(actor,target);
      actor.special = recharge;
    } else if(gap<=reach+target.r) {
      if(actor.fire<=0)actor.fire=strike(actor);
    } else if(!hunting && !(actor.webTimer>0)) {
      const travel = 145*dt*(inEnemyPuddle(actor)?.75:1);
      move(actor,Math.cos(actor.angle)*travel,Math.sin(actor.angle)*travel);
    }
  }

  function pose(actor,walking) {
    if(flying(actor))return 4+Math.floor(time*17)%2;
    if(actor.vampireBiteUntil>time)return 1;
    return walking?2+Math.floor((actor.walkPhase||0)*2/Math.PI)%2:0;
  }

  return {maxHealth,damage,superDamage,recharge,range,busy,flying,strike,begin,step,fight,pose};
})();
