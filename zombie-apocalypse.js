'use strict';

const zombieApocalypse = (() => {
  const mapIndex = 8;
  const arena = {
    name:'Ruined City', sub:'DEFEND THE LAST BLOCK', icon:'☣', width:1500, height:1040,
    ground:'#3f4650', grass:[], walls:[
      [195,194,205,130],[561,177,115,135],[850,200,130,92],[1136,175,176,205],
      [227,552,149,104],[492,596,113,186],[919,608,126,121],[1130,700,151,132]
    ]
  };
  const district = {
    ...arena,name:'Boss District',width:1180,height:850,
    walls:[[150,221,135,105],[881,220,145,117],[174,530,142,114],[855,533,145,122]]
  };
  const waves = [5,8,12,16,20,24];
  const finalRound = waves.length+1;
  const gates = [[70,90],[750,65],[1420,92],[69,520],[1428,518],[76,938],[750,974],[1422,938]];
  const districtGates = [[115,105],[590,67],[1075,108],[71,433],[1106,433],[127,747],[590,790],[1050,747]];
  const survivorSpawns = [[680,491],[750,548],[820,490]];
  const districtSpawns = [[510,633],[590,676],[670,633]];
  const bossHealth = 500;
  const startingLives = 3;
  const bossReach = 120;
  const bossDamage = 35;
  const bossCadence = 2;
  const bossName = 'The Zombie Merge';
  const hud = document.querySelector('#zombieHud');
  const waveText = document.querySelector('#zombieWave');
  const waveDetail = document.querySelector('#zombieWaveDetail');
  const lifeText = document.querySelector('#zombieLives');
  const bossBar = document.querySelector('#zombieBossBar');
  const bossValue = document.querySelector('#zombieBossHealth');
  const ground = document.createElement('canvas');
  let wave = 0, pending = 0, nextWaveAt = 0, nextSpawn = 0, serial = 0, gateOffset = 0, guardCount = 0;
  let outcome = null, boss = null;

  function active() { return selected===mapIndex; }

  function startRound() {
    const enabled = active();
    hud.hidden = !enabled;
    if (!enabled) return;
    meteorGas.receive(null,[]);
    wave = pending = serial = 0;
    guardCount = 4;
    nextWaveAt = time+2;
    gateOffset = Math.floor(rand(0,gates.length));
    outcome = boss = null;
    document.querySelector('.remaining').classList.add('hidden');
    for (const fighter of [player,...enemies]) fighter.lives=startingLives;
    placeSquad(survivorSpawns);
    camera.x=player.x; camera.y=player.y; camera.snap=true;
    renderHud();
  }

  function placeSquad(spawns) {
    [player,...enemies].forEach((fighter,index)=>{
      const [x,y]=spawns[index];
      Object.assign(fighter,{x,y,side:0,homeX:x,homeY:y});
    });
  }

  function spawn(isBoss = false) {
    const isFinal=wave===finalRound;
    const kind = isFinal ? 'gummy' : HERO_TYPES[serial%HERO_TYPES.length];
    const entries=isFinal ? districtGates : gates;
    const [x,y] = isBoss ? [590,270] : entries[(gateOffset+serial*3)%entries.length];
    const max = isBoss ? bossHealth : 24+wave*6;
    const zombie = {x,y,hp:max,max,kind,r:isBoss?44:19,side:-1,zombie:true,
      angle:Math.PI/2,hit:0,brawlId:100+(++serial),riseUntil:time+.45,nextHit:time+.45,attackIndex:0};
    if (isBoss) { zombie.boss=zombie.shielded=true; boss=zombie; }
    meteorGas.zombies.push(zombie);
  }

  function summonGuards() {
    boss.shielded=true;
    boss.openUntil=0;
    pending=guardCount;
    nextSpawn=time;
  }

  function enterBossDistrict() {
    map=district;
    placeSquad(districtSpawns);
    camera.x=player.x; camera.y=player.y; camera.snap=true;
    arenaOverview.reset();
    syncSpectator();
    bullets=[]; grenades=[]; puddles=[]; particles=[]; allies=[]; airstrikes=[]; candyRemains=[];
    spawn(true);
    summonGuards();
  }

  function stepBoss(zombie, fighters, dt) {
    if (zombie.hp<=0 || time<zombie.riseUntil) return;
    zombie.hit = Math.max(0,zombie.hit-dt);
    if (zombie.slamAt) {
      if (time<zombie.slamAt) return;
      zombie.slamAt=0;
      zombie.swipeUntil=time+.14;
      for (const fighter of fighters) {
        if (dist(zombie,fighter)<=bossReach && clearArenaPath(zombie,fighter,3)) {
          takeDamage(fighter,bossDamage,zombie);
          fighter.hit=.16;
        }
      }
      shake=Math.max(shake,6);
      sound('pow');
      return;
    }
    let target, gap=Infinity;
    for (const fighter of fighters) {
      if (fighter.hp<=0 || fighter.spawnUntil>time) continue;
      const distance=dist(zombie,fighter);
      if (distance<gap) { target=fighter; gap=distance; }
    }
    if (!target) return;
    if (gap>bossReach-12 || !clearArenaPath(zombie,target)) {
      arenaOverview.approachPing(zombie,target,bossReach-14,101,dt);
      return;
    }
    if (time+1e-8>=zombie.nextHit) {
      zombie.angle=Math.atan2(target.y-zombie.y,target.x-zombie.x);
      zombie.slamAt=time+.65;
      zombie.nextHit=time+bossCadence;
    }
  }

  function trackSurvivors(fighters) {
    for (const fighter of fighters) {
      if (fighter.hp>0) continue;
      if (!fighter.reviveAt && fighter.lives>0) {
        fighter.lives--;
        fighter.reviveAt=fighter.lives>0 ? time+2.75 : Infinity;
        leaveCandyRemains(fighter);
        if (fighter===player) arenaOverview.watch();
      } else if (fighter.reviveAt<=time) {
        Object.assign(fighter,{x:fighter.homeX,y:fighter.homeY,hp:fighter.max,reviveAt:0,
          spawnUntil:time+1.5,stun:0,hit:0});
        friendMatch.clearGuestRecharge(fighter);
        if (fighter===player) {
          arenaOverview.reset();
          camera.snap=true;
          cooldown=fireTimer=mech=0;
        }
      }
    }
  }

  function update(dt) {
    const survivors=[player,...enemies];
    trackSurvivors(survivors);
    if (survivors.every(fighter=>fighter.lives<=0)) { conclude(false); return; }
    if (nextWaveAt && time>=nextWaveAt) {
      nextWaveAt=0;
      wave++;
      if (wave===finalRound) enterBossDistrict();
      else {
        pending=waves[wave-1];
        nextSpawn=time+.45;
      }
    }
    if (boss && boss.hp>0) {
      if (!boss.shielded && time>=boss.openUntil) {
        guardCount++;
        summonGuards();
      }
      else if (boss.shielded && !pending && !meteorGas.zombies.some(zombie=>!zombie.boss && zombie.hp>0)) {
        boss.shielded=false;
        boss.openUntil=time+5;
      }
    }
    if (pending>0 && time>=nextSpawn && meteorGas.zombies.length<13) {
      pending--;
      spawn();
      nextSpawn=time+(boss ? .22 : Math.max(.48,1.25-wave*.095));
    }
    const fighters=[...survivors,...allies];
    if (boss) stepBoss(boss,fighters,dt);
    meteorGas.updateZombies(dt,fighters);
    trackSurvivors(survivors);
    if (survivors.every(fighter=>fighter.lives<=0)) { conclude(false); return; }
    if (boss?.hp<=0) { conclude(true); return; }
    if (wave && !pending && !meteorGas.zombies.length && !nextWaveAt) {
      nextWaveAt=time+4;
      for (const fighter of survivors) if (fighter.hp>0) fighter.hp=Math.min(fighter.max,fighter.hp+25);
    }
    renderHud();
  }

  function conclude(won) {
    outcome=won;
    finish(won);
    document.querySelector('#resultLabel').textContent='ZOMBIE APOCALYPSE';
    document.querySelector('#resultTitle').textContent=won?'CITY SAVED!':'THE CITY FELL';
    document.querySelector('#resultDesc').textContent=won
      ? 'Your squad beat all seven rounds and the Zombie Merge. You earned 12 trophies.'
      : 'Your squad ran out of lives in round '+Math.max(1,wave)+'.';
  }

  function renderHud() {
    waveText.textContent='Round '+Math.max(1,wave)+' / '+finalRound;
    const remaining=meteorGas.zombies.filter(zombie=>!zombie.boss && zombie.hp>0).length+pending;
    if (boss) waveDetail.textContent=boss.shielded ? 'Shielded · '+remaining+' guards left'
      : 'Attack now · '+Math.max(0,boss.openUntil-time).toFixed(1)+'s';
    else waveDetail.textContent=nextWaveAt ? (wave ? 'Next round in ' : 'Starts in ')+Math.ceil(Math.max(0,nextWaveAt-time))
      : remaining+(remaining===1?' zombie left':' zombies left');
    lifeText.textContent=player.lives ?? startingLives;
    if (player.hp<=0) {
      document.querySelector('#spectatorMessage').textContent=player.lives>0
        ? 'Respawning in '+Math.ceil(Math.max(0,(player.reviveAt ?? time)-time))+'s'
        : 'Out of lives';
    }
    bossBar.hidden=!boss || boss.hp<=0;
    if (boss && boss.hp>0) {
      bossValue.value=boss.hp;
      bossValue.max=boss.max;
      document.querySelector('#zombieBossCount').textContent=Math.ceil(boss.hp)+' / '+boss.max;
    }
  }

  function syncSpectator() {
    if (state!=='playing') return;
    if (player.hp<=0 && !arenaOverview.watching) arenaOverview.watch();
    else if (player.hp>0 && arenaOverview.watching) { arenaOverview.reset(); camera.snap=true; }
  }

  function receive(frame) {
    ({wave,pending,nextWaveAt}=frame);
    if (wave===finalRound && map!==district) { map=district; arenaOverview.reset(); camera.snap=true; }
    boss=meteorGas.zombies.find(zombie=>zombie.boss) || null;
    renderHud();
    syncSpectator();
    if (typeof frame.outcome==='boolean' && state==='playing') conclude(frame.outcome);
  }

  function drawFloor(zone=map) {
    if (ground.width!==zone.width || ground.height!==zone.height) {
      ground.width=zone.width; ground.height=zone.height;
      const ink=ground.getContext('2d');
      const horizontal=zone.height/2-82, vertical=zone.width/2-69;
      ink.fillStyle='#363b48'; ink.fillRect(0,0,zone.width,zone.height);
      ink.fillStyle='#535568'; ink.fillRect(0,horizontal,zone.width,167);
      ink.fillRect(vertical,0,139,zone.height);
      ink.fillStyle='#9c967167';
      for (let i=0;i<zone.width;i+=108) ink.fillRect(i,horizontal+82,49,4);
      for (let i=0;i<zone.height;i+=105) if(i<horizontal-15||i>horizontal+165) ink.fillRect(vertical+68,i,4,46);
      for(let i=0;i<500;i++) {
        const x=(i*163+41)%zone.width, y=(i*307+91)%zone.height;
        ink.fillStyle=i%3?'#ffffff07':'#1816235c';
        ink.fillRect(x,y,5+(i%19),2+(i%4));
      }
      for (let i=0;i<28;i++) {
        const x=(i*241+41)%zone.width, y=(i*173+96)%zone.height;
        ink.fillStyle='#222331'; ink.beginPath(); ink.ellipse(x,y,15+i%21,10,.3,0,Math.PI*2); ink.fill();
        ink.strokeStyle='#252432'; ink.lineWidth=2; ink.beginPath();
        ink.moveTo(x-38,y+8); ink.lineTo(x-16,y+4); ink.lineTo(x-7,y-14); ink.lineTo(x+27,y-24); ink.stroke();
      }
      for (const [x,y,w,h] of zone.walls) {
        ink.fillStyle='#181923aa'; ink.fillRect(x+7,y+10,w+10,h+10);
        ink.fillStyle='#282735'; ink.fillRect(x,y,w,h);
        ink.fillStyle='#49414e'; ink.fillRect(x+13,y+14,w-26,h-20);
        ink.fillStyle='#766975'; ink.beginPath();
        ink.moveTo(x,y+h-5); ink.lineTo(x,y); ink.lineTo(x+w*.52,y);
        ink.lineTo(x+w*.47,y+12); ink.lineTo(x+18,y+15);
        ink.lineTo(x+14,y+h*.53); ink.lineTo(x+5,y+h*.61); ink.lineTo(x+13,y+h-5); ink.fill();
        ink.fillStyle='#615361'; ink.beginPath();
        ink.moveTo(x+w,y+h); ink.lineTo(x+w*.34,y+h); ink.lineTo(x+w*.42,y+h-12);
        ink.lineTo(x+w-15,y+h-17); ink.lineTo(x+w-15,y+h*.54); ink.lineTo(x+w,y+h*.4); ink.fill();
        for (let i=0;i<45;i++) {
          const left=x-13+((i*i*29+37*i)%(w+21)), top=y-8+((i*i*17+91*i)%(h+15));
          ink.fillStyle=['#a09186','#656072','#48444e','#766370'][i%4];
          ink.beginPath(); ink.moveTo(left,top+8); ink.lineTo(left+4,top);
          ink.lineTo(left+14+i%9,top+4); ink.lineTo(left+12,top+13); ink.fill();
        }
        for (let cluster=0;cluster<6;cluster++) {
          const gx=x+(cluster%3)*w*.46, gy=y+Math.floor(cluster/3)*h*.92;
          for (let leaf=0;leaf<12;leaf++) {
            const a=leaf*2.4, distance=6+(leaf*17+cluster*11)%27;
            const px=gx+Math.cos(a)*distance, py=gy+Math.sin(a)*distance;
            ink.fillStyle=['#4b6746','#768c51','#687e4d','#374b3b'][leaf%4];
            ink.beginPath(); ink.ellipse(px,py,7+(leaf*3)%9,4+leaf%4,a,0,Math.PI*2); ink.fill();
          }
        }
      }
      if (zone===district) {
        ink.strokeStyle='#aa73ab56'; ink.lineWidth=4; ink.setLineDash([19,8]);
        ink.beginPath(); ink.arc(590,431,236,0,TAU); ink.stroke(); ink.setLineDash([]);
      }
      const moon=ink.createRadialGradient(zone.width*.68,zone.height*.36,25,zone.width*.68,zone.height*.36,490);
      moon.addColorStop(0,'#a1bde735'); moon.addColorStop(1,'#98ace100');
      ink.fillStyle=moon; ink.fillRect(0,0,zone.width,zone.height);
      const shade=ink.createRadialGradient(zone.width/2,zone.height/2,160,zone.width/2,zone.height/2,zone.width*.6);
      shade.addColorStop(0,'#1d153000'); shade.addColorStop(1,'#151225b8');
      ink.fillStyle=shade; ink.fillRect(0,0,zone.width,zone.height);
    }
    ctx.drawImage(ground,0,0);
    const lamps=zone===district ? [[400,304],[781,524],[494,727]] : [[463,410],[824,168],[1091,598],[401,815]];
    lamps.forEach(([x,y],index)=>{
      ctx.save();
      const glint=Math.sin(time*2.3+index*18)*Math.sin(time*8.7+index*11);
      const intensity=glint<-.48 ? .22 : .8;
      ctx.globalAlpha=intensity;
      const light=ctx.createRadialGradient(x+13,y-17,3,x+13,y-17,72);
      light.addColorStop(0,'#ffe1a882'); light.addColorStop(1,'#e4b87900');
      ctx.fillStyle=light; ctx.fillRect(x-59,y-89,145,145);
      ctx.globalAlpha=1;
      ctx.strokeStyle='#252535'; ctx.lineWidth=4;
      ctx.beginPath(); ctx.moveTo(x,y+10); ctx.lineTo(x+5,y-24);
      ctx.lineTo(x+19,y-23); ctx.stroke();
      ctx.fillStyle=intensity>.5?'#ffdf9b':'#8b776d'; ctx.fillRect(x+11,y-22,9,4);
      ctx.restore();
    });
    if(state==='menu') return;
    for (const [x,y] of zone===district ? districtGates : gates) {
      ctx.fillStyle='#261c34'; ctx.beginPath(); ctx.ellipse(x,y,30,18,0,0,TAU); ctx.fill();
      ctx.strokeStyle='#a67bbc'; ctx.lineWidth=2; ctx.stroke();
    }
  }

  function drawBoss(zombie) {
    const {x,y,angle}=zombie;
    if (zombie.slamAt>time) {
      ctx.save();
      ctx.fillStyle='#ff764b33'; ctx.strokeStyle='#ffc074'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.arc(x,y,bossReach,0,TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle='#ffd299'; ctx.lineWidth=5; ctx.beginPath();
      ctx.arc(x,y,bossReach,-Math.PI/2,-Math.PI/2+TAU*clamp(1-(zombie.slamAt-time)/.65,0,1));
      ctx.stroke(); ctx.restore();
    }
    const gait=Math.sin((zombie.walkPhase||0)*.75);
    const facing=Math.cos(angle)<0?-1:1;
    ctx.save(); ctx.translate(x,y); ctx.scale(facing,1);
    ctx.fillStyle='#19152d92'; ctx.beginPath(); ctx.ellipse(0,5,58,17,0,0,TAU); ctx.fill();
    function limb(ax,ay,bx,by,width,color) {
      ctx.lineCap='round'; ctx.strokeStyle='#211e31'; ctx.lineWidth=width+6;
      ctx.beginPath(); ctx.moveTo(ax,ay); ctx.lineTo(bx,by); ctx.stroke();
      ctx.strokeStyle=color; ctx.lineWidth=width; ctx.stroke();
    }
    // Four legs and four arms connect to one body. The outer hands swing behind the shoulders.
    for (const sign of [-1,1]) {
      limb(sign*20,-30,sign*46,1+sign*gait*6,17,'#42654b');
      limb(sign*16,-24,sign*25,7-sign*gait*7,23,'#688753');
      limb(sign*27,-76,sign*72,-38+sign*gait*7,18,'#60734d');
      limb(sign*30,-62,sign*61,-9-sign*gait*8,22,'#81914f');
      ctx.fillStyle='#b2ba65'; ctx.beginPath();
      ctx.ellipse(sign*62,-10-sign*gait*8,13,9,0,0,TAU); ctx.fill();
    }
    const body=ctx.createLinearGradient(-42,-44,42,-84);
    body.addColorStop(0,'#3c6353'); body.addColorStop(.5,'#819655'); body.addColorStop(1,'#3a4d44');
    ctx.fillStyle=body; ctx.strokeStyle='#252238'; ctx.lineWidth=5;
    ctx.beginPath(); ctx.roundRect(-42,-94,84,78,26); ctx.fill(); ctx.stroke();
    const faces=['gummy','vampire','pizzeria','cat','tank','bomber','zen','banana','gamer','chuck',
      'soldier','hank','army','commander','agent','dude','jack','bob','teacher','principal'];
    const slots=[[0,-119,58],[-42,-104,43],[43,-106,46],[-61,-76,30],[61,-76,30],[-31,-75,23],[30,-75,23],
      [-15,-75,18],[15,-75,18],[-32,-57,17],[-15,-57,17],[0,-57,17],[15,-57,17],[32,-57,17],
      [-27,-39,16],[-9,-39,16],[9,-39,16],[27,-39,16],[-47,-30,17],[47,-30,17]];
    const shift=Math.floor(time/5)%faces.length;
    slots.forEach(([left,top,size],index)=>{
      battleFighters.drawZombieFace(faces[(index+shift)%faces.length],left,top,size);
    });
    ctx.restore();
    if (zombie.shielded) {
      ctx.save();
      ctx.strokeStyle='#d0a9f4b0'; ctx.fillStyle='#bb85e21b'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.ellipse(x,y-54,82,76,0,0,TAU); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle='#f6e4aa'; ctx.font='900 13px system-ui'; ctx.textAlign='center';
    ctx.fillText(bossName,x,y-153);
  }

  return {mapIndex,arena,district,active,startRound,drawFloor,drawBoss,update,receive,
    pack:()=>({wave,pending,nextWaveAt,outcome})};
})();
