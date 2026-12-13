'use strict';

const meteorGas = (() => {
  const damage = 50;
  const interval = 2;
  const arrivalDelay = 2;
  const arrivalNotice = 3;
  const closingTime = 220;
  const finalRadius = 115;
  const zombieSide = -1;
  const zombieSpeed = 122;
  const meleeReach = 56;
  const wisp = document.createElement('canvas');
  wisp.width = wisp.height = 114;
  const smoke = wisp.getContext('2d');
  const plume = smoke.createRadialGradient(57,57,0,57,57,57);
  plume.addColorStop(0,'#cfff6e43');
  plume.addColorStop(1,'#b7fa5600');
  smoke.fillStyle = plume;
  smoke.fillRect(0,0,114,114);
  let startedAt = Infinity;
  let zombies = [];

  // One melee hit per regular attack. Alternating attacks keep their damage sequence.
  const regularAttacks = {
    gummy: [[2,.14]], soldier: [[10,2]], tank: [[8,.6]], gamer: [[2,.65]],
    cat: [[15,1.5]], army: [[5,2]], dude: [[20,.8]], bob: [[25,.65],[10,.65]],
    jack: [[25,.9],[15,.9]], chuck: [[20,.9],[5,.9]],
    zen: [[10,.27],[10,.27],[15,.45]], vampire: [[vampire.damage,.5]],
    bomber: [[bomber.grenadeDamage,bomber.interval]]
  };

  function attackPattern(kind) {
    const kit = snackRivals.kits[kind];
    return regularAttacks[kind] ?? (kit ? [[kit.damage,kit.interval]] : regularAttacks.gummy);
  }

  function reset() {
    startedAt = time;
    zombies = [];
  }

  function radius() {
    const outer = Math.hypot(map.width,map.height)/2;
    const progress = clamp((time-startedAt-arrivalDelay)/closingTime,0,1);
    return outer + (finalRadius-outer)*progress;
  }

  function outside(actor, ring=radius()) {
    return Math.hypot(actor.x-map.width/2,actor.y-map.height/2)>ring;
  }

  function rise(actor, kind) {
    const max = HERO_HP[kind];
    if (!max) return;
    zombies.push({
      zombie:true, side:zombieSide, kind, x:actor.x, y:actor.y, r:actor.r,
      hp:max, max, angle:actor.angle, hit:0, riseUntil:time+.6, nextHit:time+.6, attackIndex:0
    });
  }

  function expose(actor, ring, kind=null) {
    if (actor.hp<=0 || actor.spawnUntil>time || !outside(actor,ring)) {
      actor.gasTickAt = undefined;
      return;
    }
    actor.gasTickAt ??= time+interval;
    if (time+1e-8 < actor.gasTickAt) return;
    actor.gasTickAt += interval;
    const before = actor.hp;
    takeDamage(actor,damage,null,undefined,true);
    if (actor.hp < before) actor.hit = .16;
    if (actor.hp <= 0 && kind) rise(actor,kind);
  }

  function chase(zombie, fighters, dt) {
    zombie.hit = Math.max(0,zombie.hit-dt);
    if (time<zombie.riseUntil || zombie.stun>0) {
      zombie.stun = Math.max(0,(zombie.stun||0)-dt);
      return;
    }
    let target;
    let gap = Infinity;
    for (const fighter of fighters) {
      if (fighter.hp<=0 || fighter.spawnUntil>time) continue;
      const distance = dist(zombie,fighter);
      if (distance<gap) {
        target = fighter;
        gap = distance;
      }
    }
    if (!target) return;
    if (gap>meleeReach || !clearArenaPath(zombie,target,4)) {
      arenaOverview.approachPing(zombie,target,meleeReach-6,zombieSpeed,dt);
      return;
    }
    zombie.angle = Math.atan2(target.y-zombie.y,target.x-zombie.x);
    if (time<zombie.nextHit) return;
    const pattern = attackPattern(zombie.kind);
    const [hit,recovery] = pattern[zombie.attackIndex];
    const late = clamp(time-zombie.nextHit,0,dt);
    zombie.nextHit = time+recovery-late;
    zombie.attackIndex = (zombie.attackIndex+1)%pattern.length;
    zombie.swipeUntil = time+.14;
    takeDamage(target,hit,zombie);
    target.hit = .12;
  }

  function update(dt) {
    const ring = radius();
    expose(player,ring,hero);
    for (const rival of enemies) expose(rival,ring,rival.kind);
    for (const ally of allies) expose(ally,ring);
    zombies = zombies.filter(zombie=>zombie.hp>0);
    const living = [player,...enemies,...allies];
    for (const zombie of zombies) chase(zombie,living,dt);
  }

  function retreat(rival, dt) {
    if (!outside(rival) || !rival.gasTickAt || time < rival.gasTickAt-1.2) return false;
    arenaOverview.approachPing(rival,{x:map.width/2,y:map.height/2},radius()*.75,146,dt);
    return true;
  }

  function respawnPosition(home) {
    const ring = radius();
    if (!outside(home,ring)) return home;
    const center = {x:map.width/2,y:map.height/2};
    const bound = Math.atan2(home.y-center.y,home.x-center.x);
    for (const fraction of [.82,.63,.43,.22,0]) {
      for (let turn=0;turn<12;turn++) {
        const angle=bound+(turn%2 ? 1 : -1)*Math.ceil(turn/2)*Math.PI/6;
        const x=center.x+Math.cos(angle)*ring*fraction;
        const y=center.y+Math.sin(angle)*ring*fraction;
        if (x<home.r || x>map.width-home.r || y<home.r || y>map.height-home.r ||
            map.walls.some(wall=>circleRect(x,y,home.r,wall)) ||
            (selected===7 && volcanoArena.inLava({x,y}))) continue;
        return {x,y};
      }
    }
    return home;
  }

  function hud() {
    const warning = $('#gasWarning');
    const sinceArrival = time-startedAt-arrivalDelay;
    const notice = player.hp<=0 || sinceArrival<0 ? '' :
      outside(player) ? 'Green gas! Head toward the middle.' :
      sinceArrival<arrivalNotice ? 'Green gas is closing in.' : '';
    if (warning.textContent!==notice) warning.textContent=notice;
    warning.hidden = !notice;
  }

  function drawArea(ink, minimap=false) {
    if ((state!=='playing' && state!=='paused') || time<startedAt+arrivalDelay) return;
    const ring = radius();
    const x = map.width/2;
    const y = map.height/2;
    ink.save();
    ink.beginPath();
    ink.rect(0,0,map.width,map.height);
    ink.moveTo(x+ring,y);
    ink.arc(x,y,ring,0,TAU);
    if (minimap) {
      ink.fillStyle = '#76e34970';
    } else {
      const fade = ink.createRadialGradient(x,y,ring,x,y,ring+150);
      fade.addColorStop(0,'#2c9e4640');
      fade.addColorStop(.25,'#7de73478');
      fade.addColorStop(1,'#56bd2398');
      ink.fillStyle = fade;
    }
    ink.fill('evenodd');
    ink.clip('evenodd');
    ink.strokeStyle = minimap ? '#d6ff77' : '#c5fc589c';
    ink.lineWidth = minimap ? 15 : 12;
    ink.beginPath();
    ink.arc(x,y,ring+1,0,TAU);
    ink.stroke();
    if (!minimap) {
      for (let i=0;i<34;i++) {
        const angle=i*TAU/34+time*.055;
        const wave=ring+20+28*(1+Math.sin(time*.8+i*2.3));
        ink.drawImage(wisp,x+Math.cos(angle)*wave-57,y+Math.sin(angle)*wave-57);
      }
    }
    ink.restore();
  }

  function drawZombies() {
    for (const zombie of zombies) {
      if (zombie.hp<=0) continue;
      const art = battleFighters.appearance(zombie,zombie.kind,false);
      if (art) battleFighters.draw(zombie,false,zombie.kind,art);
      if (zombie.swipeUntil>time) {
        ctx.save();
        ctx.strokeStyle='#efef8bd0';
        ctx.lineWidth=4;
        ctx.beginPath();
        ctx.arc(zombie.x,zombie.y-14,meleeReach*.6,zombie.angle-.65,zombie.angle+.65);
        ctx.stroke();
        ctx.restore();
      }
      rr(zombie.x-16,zombie.y-68,32,4,2,'#263b25');
      rr(zombie.x-15,zombie.y-67,30*zombie.hp/zombie.max,2,1,'#d6fe62');
    }
  }

  function receive(start, remoteZombies) {
    startedAt = Number.isFinite(start) ? start : Infinity;
    zombies = Array.isArray(remoteZombies) ? remoteZombies : [];
  }

  return {reset,update,retreat,respawnPosition,hud,drawArea,drawZombies,receive,
    get zombies(){return zombies;},get startedAt(){return startedAt;}};
})();
