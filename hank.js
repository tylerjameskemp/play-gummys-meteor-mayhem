'use strict';

const hank = (() => {
  const kit = {name:'Uncontrollable Hank', damage:5, interval:1.5, recharge:12};
  const shotInterval = .12;
  const blastRadius = 72;

  function fireRound(actor, barrel) {
    const shot = shoot(actor, actor.angle, actor !== player, kit.damage, false, false, undefined, barrel * 7);
    shot.hankRound = true;
    shot.color = barrel < 0 ? '#ffe369' : '#79f0e3';
  }

  function firePair(actor) {
    if (actor.hankBurst) return shotInterval;
    fireRound(actor, -1);
    fireRound(actor, 1);
    return kit.interval;
  }

  function tossBombs(actor) {
    for (const direction of [-1, 1]) {
      const angle = actor.angle + direction * .22;
      grenades.push({hankBomb:true, owner:actor, side:sideOf(actor), x:actor.x, y:actor.y,
        vx:385*Math.cos(angle), vy:385*Math.sin(angle), t:.85,
        color:direction < 0 ? '#ff619b' : '#45d8c8'});
    }
  }

  function step(actor, dt) {
    const burst = actor.hankBurst;
    if (!burst) return;
    if (actor.hp <= 0) { delete actor.hankBurst; return; }
    if (actor.stun > 0) return;
    burst.wait -= dt;
    while (burst.wait <= 0) {
      if (!burst.remaining) {
        tossBombs(actor);
        delete actor.hankBurst;
        return;
      }
      fireRound(actor, burst.remaining % 2 ? -1 : 1);
      burst.remaining--;
      burst.wait += shotInterval;
    }
  }

  function startBurst(actor) {
    if (!actor.hankBurst) {
      actor.hankBurst = {remaining:7, wait:0};
      step(actor, 0);
    }
    return kit.recharge;
  }

  function explode(bomb) {
    for (const target of opponents(bomb.side)) {
      if (dist(bomb, target) > blastRadius) continue;
      takeDamage(target, 20, bomb.owner, bomb.side);
      target.hit = .15;
    }
  }

  function drawBomb(bomb) {
    ctx.save();
    ctx.strokeStyle = '#fff0b885';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 7]);
    ctx.beginPath();ctx.arc(bomb.x,bomb.y,blastRadius,0,TAU);ctx.stroke();
    const hop = Math.sin(Math.PI * Math.min(1, bomb.t/.85)) * 15;
    circle(bomb.x+2,bomb.y+2,8,'#27213955');
    if(projectileArt.icon(ctx,bomb.color==='#45d8c8'?'aquaBomb':'goldBomb',bomb.x,bomb.y-hop,bomb.t*3)){
      ctx.restore();return;
    }
    circle(bomb.x,bomb.y-hop,9,'#382842');
    circle(bomb.x,bomb.y-hop-1,7,bomb.color);
    circle(bomb.x-3,bomb.y-hop-4,2.5,'#fff4c4');
    ctx.restore();
  }

  function drawShot(shot) {
    ctx.save();
    ctx.translate(shot.x,shot.y);
    ctx.rotate(Math.atan2(shot.vy,shot.vx));
    rr(-10,-2,14,4,2,shot.color);
    rr(-3,-1,9,2,1,'#fff9cf');
    ctx.restore();
  }

  return {kit, firePair, startBurst, step, explode, drawBomb, drawShot};
})();
