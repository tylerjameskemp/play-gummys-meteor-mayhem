'use strict';

const meteorGas = (() => {
  const damage = 50;
  const interval = 2;
  const arrivalDelay = 2;
  const arrivalNotice = 3;
  const closingTime = 180;
  const edgeInset = 32;
  const edgeCurve = 52;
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

  function safeArea() {
    const elapsed = time-startedAt-arrivalDelay;
    const progress = 1-(1-clamp(elapsed/closingTime,0,1))**1.7;
    const x = map.width/2, y = map.height/2;
    return {
      x,y,arrived:elapsed>=0,
      halfWidth:finalRadius+(x-edgeInset-finalRadius)*(1-progress),
      halfHeight:finalRadius+(y-edgeInset-finalRadius)*(1-progress),
      corner:finalRadius+(edgeCurve-finalRadius)*(1-progress)
    };
  }

  function outside(actor, area=safeArea()) {
    if (!area.arrived) return false;
    const dx = Math.max(0,Math.abs(actor.x-area.x)-area.halfWidth+area.corner);
    const dy = Math.max(0,Math.abs(actor.y-area.y)-area.halfHeight+area.corner);
    return dx*dx+dy*dy>area.corner*area.corner;
  }

  function rise(actor, kind) {
    const max = HERO_HP[kind];
    if (!max) return;
    zombies.push({
      zombie:true, side:zombieSide, kind, x:actor.x, y:actor.y, r:actor.r,
      hp:max, max, angle:actor.angle, hit:0, riseUntil:time+.6, nextHit:time+.6, attackIndex:0
    });
  }

  function expose(actor, area, kind=null) {
    if (actor.hp<=0 || actor.spawnUntil>time || !outside(actor,area)) {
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

  function wander(zombie, dt) {
    if (!(zombie.wanderUntil > time)) {
      zombie.wanderUntil = time + rand(1.1, 2.8);
      zombie.wanderHeading = zombie.angle + rand(-1.6, 1.6);
      zombie.wanderSpeed = rand(36, 58);
    }
    const beat = time * 5 + zombie.brawlId;
    zombie.angle = zombie.wanderHeading + .16 * Math.sin(beat);
    const step = zombie.wanderSpeed * dt * (1 + .25 * Math.cos(beat * 2));
    const {x, y} = zombie;
    move(zombie, Math.cos(zombie.angle) * step, Math.sin(zombie.angle) * step);
    if (Math.hypot(zombie.x - x, zombie.y - y) < step * .5) {
      // Turn away from buildings and city limits instead of walking in place.
      zombie.wanderHeading = zombie.angle + Math.PI + rand(-.7, .7);
      zombie.wanderUntil = time + rand(1, 2);
    }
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
      if (fighter.hp<=0 || fighter.spawnUntil>time || grassAt(fighter)>=0) continue;
      const distance = dist(zombie,fighter);
      if (distance<gap) {
        target = fighter;
        gap = distance;
      }
    }
    if (!target) {
      if (map === zombieApocalypse.arena || map === christmasVillage.arena) wander(zombie, dt);
      return;
    }
    zombie.wanderUntil = 0;
    if (gap>meleeReach || !clearArenaPath(zombie,target,4)) {
      arenaOverview.approachPing(zombie,target,meleeReach-6,map===christmasVillage.arena ? 145 : zombieSpeed,dt);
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
    const area = safeArea();
    expose(player,area,hero);
    for (const rival of enemies) expose(rival,area,rival.kind);
    for (const ally of allies) expose(ally,area);
    updateZombies(dt,[player,...enemies,...allies]);
  }

  function updateZombies(dt,fighters) {
    zombies = zombies.filter(zombie=>zombie.hp>0);
    for (const zombie of zombies) if (!zombie.boss && zombie!==controlled && !zombie.controlLink) chase(zombie,fighters,dt);
  }

  function respawnPosition(home) {
    const area = safeArea();
    if (!outside(home,area)) return home;
    const bound = Math.atan2(home.y-area.y,home.x-area.x);
    for (const fraction of [.82,.63,.43,.22,0]) {
      for (let turn=0;turn<12;turn++) {
        const angle=bound+(turn%2 ? 1 : -1)*Math.ceil(turn/2)*Math.PI/6;
        const x=area.x+Math.cos(angle)*area.halfWidth*fraction;
        const y=area.y+Math.sin(angle)*area.halfHeight*fraction;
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
    if (state!=='playing' && state!=='paused') return;
    const area = safeArea();
    if (!area.arrived) return;
    const {x,y,halfWidth,halfHeight,corner} = area;
    const border = () => ink.roundRect(x-halfWidth,y-halfHeight,halfWidth*2,halfHeight*2,corner);
    ink.save();
    ink.beginPath();
    ink.rect(0,0,map.width,map.height);
    border();
    ink.fillStyle = minimap ? '#76e34975' : '#68be3990';
    ink.fill('evenodd');
    ink.clip('evenodd');
    ink.beginPath();
    border();
    if (!minimap) {
      ink.strokeStyle='#c5fc5848';
      ink.lineWidth=40;
      ink.stroke();
    }
    ink.strokeStyle = minimap ? '#d6ff77' : '#c5fc58e0';
    ink.lineWidth = minimap ? 15 : 10;
    ink.stroke();
    if (!minimap) {
      for (let i=0;i<8;i++) {
        const along=(i+.5+.23*Math.sin(time*.7+i))/4-1;
        const horizontal=along*halfWidth, vertical=along*halfHeight;
        const cutX=Math.max(0,Math.abs(horizontal)-halfWidth+corner);
        const cutY=Math.max(0,Math.abs(vertical)-halfHeight+corner);
        const wave=26+11*Math.sin(time*.8+i*2.3);
        const outY=halfHeight-corner+Math.sqrt(corner*corner-cutX*cutX)+wave;
        const outX=halfWidth-corner+Math.sqrt(corner*corner-cutY*cutY)+wave;
        for (const sign of [-1,1]) {
          ink.drawImage(wisp,x+horizontal-57,y+sign*outY-57);
          ink.drawImage(wisp,x+sign*outX-57,y+vertical-57);
        }
      }
    }
    ink.restore();
  }

  function drawZombies() {
    for (const zombie of zombies) {
      if (zombie.hp<=0) continue;
      if (zombie.boss) { zombieApocalypse.drawBoss(zombie); continue; }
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

  return {reset,update,updateZombies,respawnPosition,hud,drawArea,drawZombies,receive,
    get zombies(){return zombies;},get startedAt(){return startedAt;}};
})();
