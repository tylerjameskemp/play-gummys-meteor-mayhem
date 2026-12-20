'use strict';

const bomber = (() => {
  const name = 'Grenade Knight';
  const grenadeDamage = 50;
  const grenadeRadius = 56;
  const interval = 3;
  const bombDamage = 10;
  const bombRadius = 29;
  const spacing = 43;
  const recharge = 15;
  const leadTime = .72;
  const dropInterval = .20;
  let raids = [];

  function toss(actor,signal=false,target=null) {
    actor.bomberThrow = signal?2:1;
    actor.bomberAngle = actor.angle;
    actor.bomberThrowUntil = time+.21;
    const fuse=signal?.55:.67;
    const point=target || (actor===player ? pointerAimPoint() : null);
    const distance=point ? dist(actor,point) : 170;
    const travel=(Math.pow(.08,fuse)-1)/Math.log(.08);
    const speed=clamp(distance,28,signal?240:220)/travel;
    grenades.push({owner:actor===controlled?player:actor,side:sideOf(actor),
      x:actor.x,y:actor.y,vx:Math.cos(actor.angle)*speed,vy:Math.sin(actor.angle)*speed,
      t:fuse,bomber:signal?'signal':'grenade'});
    return signal?recharge:interval;
  }

  function burst(point,radius,damage,owner,side,color) {
    for(const target of opponents(side)) {
      if(dist(point,target)<radius && clearArenaPath(point,target)) takeDamage(target,damage,owner,side);
    }
    for(let i=0;i<12;i++) {
      particles.push({x:point.x,y:point.y,vx:rand(-105,105),vy:rand(-108,65),
        life:.38,max:.38,color:i%2?color:'#fff0bb',r:rand(3,6)});
    }
    shake=Math.max(shake,damage===grenadeDamage?5:2);
    sound('pow');
  }

  function land(grenade) {
    if(grenade.bomber==='grenade') {
      burst(grenade,grenadeRadius,grenadeDamage,grenade.owner,grenade.side,'#cc82ff');
      return;
    }
    const margin=2*spacing+bombRadius;
    const x=clamp(grenade.x,margin,map.width-margin);
    const y=clamp(grenade.y,margin,map.height-margin);
    const bombs=[];
    for(let step=-2;step<=2;step++) {
      const dropAt=time+leadTime+(step+2)*dropInterval;
      bombs.push({x:x+step*spacing,y:y+step*spacing,dropAt});
      if(step!==0)bombs.push({x:x+step*spacing,y:y-step*spacing,dropAt});
    }
    raids.push({x,y,bombs,owner:grenade.owner,side:grenade.side,start:time,
      end:time+leadTime+4*dropInterval+.2});
  }

  function update() {
    for(const raid of raids) {
      for(const bomb of raid.bombs) {
        if(bomb.dropped||time<bomb.dropAt)continue;
        bomb.dropped=true;
        burst(bomb,bombRadius,bombDamage,raid.owner,raid.side,'#ffb86b');
      }
    }
    raids=raids.filter(raid=>time<raid.end);
  }

  function drawProjectile(grenade) {
    const signal=grenade.bomber==='signal';
    const y=grenade.y-7-14*Math.sin(Math.PI*clamp(grenade.t/(signal?.55:.67),0,1));
    circle(grenade.x+2,grenade.y+2,8,'#29244262');
    if(projectileArt.icon(ctx,signal?'signal':'grenade',grenade.x,y,grenade.t*5))return;
    if(signal) {
      rr(grenade.x-6,y-9,12,18,4,'#ffcd5d');
      rr(grenade.x-4,y-9,8,4,2,'#fff1bb');
    } else {
      circle(grenade.x,y,10,'#7c45bc');
      circle(grenade.x-3,y-3,4,'#c886fa');
      rr(grenade.x-3,y-13,6,6,2,'#ffd878');
    }
  }

  function drawPlane(x,y,angle,livery) {
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    rr(-24,-4,48,8,4,livery);
    rr(-4,-25,11,50,4,livery);
    rr(-21,-12,7,24,2,livery);
    circle(7,0,4,'#e7faff');
    ctx.restore();
  }

  function drawRaids() {
    for(const raid of raids) {
      ctx.save();
      ctx.strokeStyle='#ffd279';
      ctx.lineWidth=2;
      ctx.setLineDash([9,7]);
      for(const sign of [-1,1]) {
        const offset=2*spacing;
        ctx.beginPath();ctx.moveTo(raid.x-offset,raid.y-sign*offset);
        ctx.lineTo(raid.x+offset,raid.y+sign*offset);ctx.stroke();
      }
      ctx.setLineDash([]);
      for(const bomb of raid.bombs) {
        if(bomb.dropped)continue;
        ctx.strokeStyle='#ffdd8fc4';
        ctx.beginPath();ctx.arc(bomb.x,bomb.y,bombRadius,0,TAU);ctx.stroke();
        const remaining=bomb.dropAt-time;
        if(remaining<.27 && !projectileArt.icon(ctx,"airBomb",bomb.x,bomb.y-remaining*260,Math.PI/2)) circle(bomb.x,bomb.y-remaining*260,8,'#8744bb');
      }
      const travel=clamp((time-raid.start-leadTime)/(4*dropInterval),-.9,1.4);
      const offset=(travel*4-2)*spacing;
      drawPlane(raid.x+offset,raid.y+offset-60,Math.PI/4,'#ffce76');
      drawPlane(raid.x+offset,raid.y-offset-60,-Math.PI/4,'#c992fa');
      ctx.restore();
    }
  }

  function pose(actor,walking) {
    if(actor.bomberThrowUntil>time)return actor.bomberThrow;
    return walking?3+[0,1,2,1][Math.floor((actor.walkPhase||0)*2/Math.PI)%4]:0;
  }

  function fight(actor,target,dt,hunting) {
    const distance=dist(actor,target);
    actor.angle=Math.atan2(target.y-actor.y,target.x-actor.x);
    if(actor.special<=0 && distance<=230)actor.special=toss(actor,true,target);
    else if(actor.fire<=0 && distance<=210)actor.fire=toss(actor,false,target);
    if(hunting||actor.webTimer>0)return;
    const speed=distance>165?100:distance<78?-75:0;
    const travel=speed*dt*(inEnemyPuddle(actor)?.75:1);
    move(actor,Math.cos(actor.angle)*travel,Math.sin(actor.angle)*travel);
  }

  return {pack:()=>raids.map(({owner,...effect})=>effect), receive(data){raids=data;},
    name,grenadeDamage,bombDamage,interval,recharge,toss,land,update,drawProjectile,drawRaids,pose,fight,reset(){raids=[];}};
})();
