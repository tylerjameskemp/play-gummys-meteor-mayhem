'use strict';

const giveaway = (() => {
  const kit = {name:'Mr. Chuck E Cheese', interval:.9, recharge:12};
  const radius = 82, warning = 1.15, payout = .38;
  let drops = [];

  function fire(actor) {
    const money = !!actor.cashNext;
    const shot = shoot(actor,actor.angle,actor!==player,money ? 5 : 20);
    shot.prize = money ? 'cash' : 'cheese';
    shot.color = money ? '#80edb0' : '#ffcd42';
    actor.cashNext = !money;
    return kit.interval;
  }

  function deploy(actor) {
    const reach = actor!==player && actor.target ? Math.min(200,dist(actor,actor.target)) : 200;
    drops.push({
      owner:actor, side:sideOf(actor), fromX:actor.x, fromY:actor.y,
      x:clamp(actor.x+reach*Math.cos(actor.angle),0,map.width),
      y:clamp(actor.y+reach*Math.sin(actor.angle),0,map.height),
      start:time, landed:false
    });
    return kit.recharge;
  }

  function update(combatants) {
    for (const drop of drops) {
      if (drop.landed || time-drop.start < warning) continue;
      drop.landed = true;
      for (const actor of combatants) {
        if (actor.hp<=0 || dist(actor,drop)>radius) continue;
        if (teamBattle.active && sideOf(actor) === drop.side) continue;
        takeDamage(actor,15,drop.owner,drop.side);
        actor.hit = .12;
      }
      sound('boom');
    }
    drops = drops.filter(drop => time-drop.start < warning+payout);
  }

  function prize(kind,x,y,angle,size=1) {
    ctx.save();
    ctx.translate(x,y); ctx.rotate(angle); ctx.scale(size,size);
    if(projectileArt.icon(ctx,kind)){ctx.restore();return}
    if (kind==='cash') {
      rr(-11,-6,22,12,2,'#17684d');rr(-10,-6,20,10,2,'#aaf1a0');
      rr(-7,-4,14,6,1,'#4ebc83');circle(0,-1,3,'#d4ffad');
    } else {
      ctx.fillStyle='#ffca31';ctx.strokeStyle='#a95f19';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(-11,4);ctx.lineTo(8,-8);ctx.lineTo(11,5);
      ctx.closePath();ctx.fill();ctx.stroke();
      circle(5,0,2,'#df8b19');circle(-2,2,1.3,'#df8b19');
    }
    ctx.restore();
  }

  function drawMarks() {
    ctx.save();
    for (const d of drops) {
      const age=time-d.start;
      ctx.fillStyle=d.landed?'#ffb55450':'#ff31543c';
      circle(d.x,d.y,radius,ctx.fillStyle);
      ctx.strokeStyle='#f43b51';ctx.lineWidth=4;
      ctx.beginPath();ctx.arc(d.x,d.y,radius,0,TAU);ctx.stroke();
      if (!d.landed) {
        ctx.lineWidth=2;ctx.strokeStyle='#ffd2c5';
        ctx.beginPath();ctx.arc(d.x,d.y,Math.max(1,radius*(1-age/warning)),0,TAU);ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawAir() {
    for (const d of drops) {
      const age=time-d.start;
      const rise=.52;
      if (age<rise) {
        const t=age/rise;
        ctx.save();
        ctx.translate(d.fromX+(d.x-d.fromX)*t,d.fromY+(d.y-d.fromY)*t-20-85*Math.sin(t*Math.PI/2));
        ctx.rotate(.45*t);
        if(projectileArt.icon(ctx,'suitcase')){ctx.restore();continue}
        rr(-8,-12,16,8,3,'#183c52');rr(-16,-7,32,22,4,'#13527d');
        rr(-14,-6,28,17,3,'#39cfe3');rr(-2,-5,4,16,1,'#ff719f');ctx.restore();
      } else {
        for (let i=0;i<16;i++) {
          const a=i*2.4, r=radius*Math.sqrt((i+.5)/16);
          const t=Math.min(1,(age-rise)/(warning-rise+.018*(i%5)));
          const y=d.y+Math.sin(a)*r;
          ctx.save();
          ctx.globalAlpha=Math.min(1,Math.max(0,(warning+payout-age)/.22));
          prize(i%2?'cash':'cheese',d.x+Math.cos(a)*r*t,y-(1-t)*104, a+age*(i%2?3:-3),.72);
          ctx.restore();
        }
      }
    }
  }

  return {pack:()=>drops.map(({owner,...effect})=>effect), receive(data){drops=data;},
    kit,fire,deploy,update,drawMarks,drawAir,
    drawShot(b){prize(b.prize,b.x,b.y,Math.atan2(b.vy,b.vx)+time*6);},
    reset(){drops=[];}
  };
})();
