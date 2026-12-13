'use strict';

const zombieApocalypse = (() => {
  const mapIndex = 8;
  const arena = {
    name:'Ruined City', sub:'DEFEND THE LAST BLOCK', icon:'☣', width:1840, height:1430,
    viewFraction:390000/(1840*1430), ground:'#3f4650',
    grass:[
      [421,272,42,142],[678,568,126,59],[814,408,70,126],[1031,567,148,59],
      [1363,469,57,124],[113,581,122,48],[297,795,100,52],[477,812,132,47],
      [817,841,62,95],[993,899,42,127],[1115,803,136,48],[1367,1085,59,95],
      [1488,1207,134,63],[602,1216,150,84],[850,1147,132,63]
    ], walls:[
      [80,242,320,320],[483,226,320,320],[1036,238,312,312],[1435,264,325,325],
      [86,860,318,318],[478,873,325,325],[1042,858,314,314],[1435,871,325,325]
    ]
  };
  const district = {
    ...arena,name:'Boss District',width:1180,height:850,viewFraction:.25,grass:[],
    walls:[[150,221,135,105],[881,220,145,117],[174,530,142,114],[855,533,145,122]]
  };
  const waves = [5,8,12,16,20,24];
  const finalRound = waves.length+1;
  const gates = [[70,100],[920,95],[1760,108],[69,715],[1765,715],[77,1304],[920,1340],[1757,1308]];
  const districtGates = [[115,105],[590,67],[1075,108],[71,433],[1106,433],[127,747],[590,790],[1050,747]];
  const survivorSpawns = [[934,670],[920,740],[1016,704]];
  const districtSpawns = [[510,633],[590,676],[670,633]];
  const bossHealth = 500;
  const startingLives = 3;
  const bossReach = 120;
  const bossDamage = 35;
  const bossCadence = 2;
  const bossName = 'The Zombie Merge';
  const bossAtlas = new Image();
  bossAtlas.src = 'fighter-art/zombie-merge.png';
  const buildings = new Image();
  buildings.src = 'neighborhood-art/ruined-buildings.png';
  const buildingCrops = [[25,194,579,358],[693,91,497,462],[28,776,553,418],[689,652,504,558]];
  const buildingOrder = [0,1,2,3,2,3,1,0];
  const bossFrame = 384;
  const bossSize = 176;
  const hud = document.querySelector('#zombieHud');
  const waveText = document.querySelector('#zombieWave');
  const waveDetail = document.querySelector('#zombieWaveDetail');
  const lifeText = document.querySelector('#zombieLives');
  const bossBar = document.querySelector('#zombieBossBar');
  const bossValue = document.querySelector('#zombieBossHealth');
  const ground = document.createElement('canvas');
  let paintedZone, paintedBuildings = false;
  let wave = 0, pending = 0, nextWaveAt = 0, nextSpawn = 0, serial = 0, gateOffset = 0, guardCount = 0;
  let outcome = null, boss = null, guestWindow = -1;

  function active() { return selected===mapIndex; }

  function startRound() {
    const enabled = active();
    hud.hidden = !enabled;
    if (!enabled) return;
    meteorGas.receive(null,[]);
    wave = pending = serial = 0;
    guardCount = 4;
    nextWaveAt = time+2;
    guestWindow=-1;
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
    const [x,y] = isBoss ? [590,270] : entries[gateIndex(entries)];
    const max = isBoss ? bossHealth : 24+wave*6;
    const zombie = {x,y,hp:max,max,kind,r:isBoss?44:19,side:-1,zombie:true,
      angle:Math.PI/2,hit:0,brawlId:100+(++serial),riseUntil:time+.45,nextHit:time+.45,attackIndex:0};
    if (isBoss) { zombie.boss=zombie.shielded=true; boss=zombie; }
    meteorGas.zombies.push(zombie);
  }

  function gateIndex(entries) {
    return (gateOffset+serial*3)%entries.length;
  }

  function illuminatedWindow() {
    if (!pending || nextSpawn-time>.52 || meteorGas.zombies.length>=13) return -1;
    return gateIndex(wave===finalRound ? districtGates : gates);
  }

  function summonGuards() {
    boss.shielded=true;
    boss.openUntil=0;
    pending=guardCount;
    nextSpawn=time+.58;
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
      nextSpawn=time+(boss ? .58 : Math.max(.48,1.25-wave*.095));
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
    guestWindow=frame.window ?? -1;
    boss=meteorGas.zombies.find(zombie=>zombie.boss) || null;
    renderHud();
    syncSpectator();
    if (typeof frame.outcome==='boolean' && state==='playing') conclude(frame.outcome);
  }

  function drawBuilding(ink,[x,y,w,h],index) {
    ink.fillStyle = '#121d31ba';
    ink.beginPath();
    ink.roundRect(x+6,y+12,w+12,h+14,14);
    ink.fill();
    const foundation = ink.createLinearGradient(x,y,x,y+h);
    foundation.addColorStop(0,'#273247');
    foundation.addColorStop(1,'#344055');
    ink.fillStyle = foundation;
    ink.beginPath();
    ink.roundRect(x,y,w,h,6);
    ink.fill();
    ink.drawImage(buildings,...buildingCrops[buildingOrder[index]],x-3,y-36,w+6,h+40);
  }

  function drawFloor(zone=map,previewWindow) {
    const entries=zone===district ? districtGates : gates;
    const useBuildings = zone===arena && buildings.complete && buildings.naturalWidth>0;
    if (paintedZone!==zone || paintedBuildings!==useBuildings) {
      paintedZone=zone;
      paintedBuildings=useBuildings;
      ground.width=zone.width; ground.height=zone.height;
      const ink=ground.getContext('2d');
      ink.imageSmoothingQuality='high';
      const horizontal=zone.height/2-82, vertical=zone.width/2-69;
      ink.fillStyle='#29364e'; ink.fillRect(0,0,zone.width,zone.height);
      ink.fillStyle='#445471'; ink.fillRect(0,horizontal,zone.width,167);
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
      for (const [index,[x,y]] of entries.entries()) drawStorefront(ink,x,y,index);
      for (const [index,wall] of zone.walls.entries()) {
        if (useBuildings) { drawBuilding(ink,wall,index); continue; }
        const [x,y,w,h]=wall;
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
          const growth=ink.createRadialGradient(gx,gy,2,gx,gy,38);
          growth.addColorStop(0,'#7ec89a48');growth.addColorStop(1,'#82d5b000');
          ink.fillStyle=growth; ink.fillRect(gx-38,gy-38,76,76);
          for (let leaf=0;leaf<12;leaf++) {
            const a=leaf*2.4, distance=6+(leaf*17+cluster*11)%27;
            const px=gx+Math.cos(a)*distance, py=gy+Math.sin(a)*distance;
            ink.fillStyle=['#476c56','#86b789','#679f68','#314a42'][leaf%4];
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
      shade.addColorStop(0,'#101a3200'); shade.addColorStop(1,'#11182ed1');
      ink.fillStyle=shade; ink.fillRect(0,0,zone.width,zone.height);
    }
    ctx.drawImage(ground,0,0);
    if (zone.grass.length) {
      const actors=state==='playing' && player ? [player,...enemies,...allies] : [];
      ctx.save();
      ctx.filter='brightness(.75) saturate(.82)';
      for (const patch of zone.grass) backyard.drawRough(patch,actors);
      ctx.restore();
    }
    const lamps=zone===district ? [[400,304],[781,524],[494,727]] : [[606,598],[985,327],[1318,758],[826,828]];
    lamps.forEach(([x,y],index)=>{
      ctx.save();
      const glint=Math.sin(time*2.3+index*18)*Math.sin(time*8.7+index*11);
      const broken=index===1;
      const intensity=broken ? 0 : glint<-.48 ? .22 : .7;
      ctx.globalAlpha=intensity;
      const light=ctx.createRadialGradient(x+13,y-17,3,x+13,y-17,72);
      light.addColorStop(0,'#ffe1a882'); light.addColorStop(1,'#e4b87900');
      ctx.fillStyle=light; ctx.fillRect(x-59,y-89,145,145);
      ctx.globalAlpha=1;
      ctx.strokeStyle='#252535'; ctx.lineWidth=4;
      ctx.beginPath(); ctx.moveTo(x,y+10); ctx.lineTo(x+5,y-24);
      ctx.lineTo(x+19,broken?y-8:y-23); ctx.stroke();
      ctx.fillStyle=intensity>.5?'#ffdf9b':'#8b776d'; ctx.fillRect(x+11,broken?y-8:y-22,9,4);
      ctx.restore();
    });
    if(state==='menu') return;
    const lit=previewWindow ?? (friendMatch.guest ? guestWindow : illuminatedWindow());
    entries.forEach(([x,y],index)=>drawWindow(x,y,index===lit));
  }

  function drawStorefront(ink,x,y,index) {
    ink.save();
    ink.translate(x,y);
    ink.fillStyle='#151c2c99';
    ink.beginPath();
    ink.ellipse(4,1,59,22,0,0,TAU);
    ink.fill();
    ink.fillStyle='#38445c';
    ink.beginPath();
    ink.moveTo(-53,-5); ink.lineTo(-54,-39); ink.lineTo(-45,-44); ink.lineTo(-43,-53);
    ink.lineTo(-25,-51); ink.lineTo(-20,-45); ink.lineTo(-8,-47); ink.lineTo(-7,-54);
    ink.lineTo(11,-55); ink.lineTo(18,-46); ink.lineTo(35,-46); ink.lineTo(40,-39);
    ink.lineTo(52,-40); ink.lineTo(54,-8); ink.lineTo(37,-2); ink.lineTo(-36,-2);
    ink.closePath();
    ink.fill();
    ink.clip();
    for(let row=0;row<6;row++){
      for(let column=0;column<9;column++){
        const left=column*13-63+(row%2)*6, top=row*8-53;
        ink.fillStyle=['#515974','#414f69','#49546c','#3b455c'][(index+row*3+column)%4];
        ink.fillRect(left,top,12,7);
      }
    }
    ink.strokeStyle='#242b3d';
    ink.lineWidth=1.5;
    ink.beginPath();
    ink.moveTo(-39,-51); ink.lineTo(-35,-38); ink.lineTo(-44,-29); ink.lineTo(-39,-20);
    ink.moveTo(37,-45); ink.lineTo(35,-32); ink.lineTo(44,-22); ink.lineTo(42,-13);
    ink.stroke();
    ink.restore();
    ink.save();
    ink.translate(x,y);
    for(const side of [-1,1]) {
      for(let piece=0;piece<6;piece++){
        const left=side*(34+piece*4),top=(piece*piece+index*3)%16;
        ink.fillStyle=['#3f4b63','#555b71','#30394e'][piece%3];
        ink.beginPath(); ink.moveTo(left,top); ink.lineTo(left+side*6,top-4);
        ink.lineTo(left+side*11,top-1); ink.lineTo(left+side*8,top+5); ink.fill();
      }
    }
    ink.restore();
  }

  function drawWindow(x,y,lit) {
    ctx.save();
    if (lit) {
      const light=ctx.createRadialGradient(x,y-16,4,x,y-13,82);
      light.addColorStop(0,'#fff1a8be'); light.addColorStop(1,'#e9964c00');
      ctx.fillStyle=light; ctx.fillRect(x-82,y-95,164,164);
      const spill=ctx.createLinearGradient(x,y-6,x,y+49);
      spill.addColorStop(0,'#ffcf886e'); spill.addColorStop(1,'#e9964c00');
      ctx.fillStyle=spill;
      ctx.beginPath(); ctx.moveTo(x-22,y-6); ctx.lineTo(x+22,y-6);
      ctx.lineTo(x+43,y+49); ctx.lineTo(x-43,y+49); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle='#394559';
    ctx.beginPath();
    ctx.moveTo(x-32,y+2); ctx.lineTo(x-30,y-31); ctx.lineTo(x-17,y-37); ctx.lineTo(x-4,y-31);
    ctx.lineTo(x+11,y-38); ctx.lineTo(x+28,y-32); ctx.lineTo(x+32,y+2); ctx.closePath(); ctx.fill();
    ctx.fillStyle=lit?'#ffdd89':'#171f37';
    ctx.fillRect(x-23,y-26,46,23);
    if(lit) {
      ctx.fillStyle='#654b64b8';
      ctx.beginPath();
      ctx.ellipse(x+5,y-14,5,6,0,0,TAU);
      ctx.ellipse(x+5,y-4,9,6,0,Math.PI,TAU);
      ctx.fill();
    }
    ctx.fillStyle='#5d637d'; ctx.fillRect(x-29,y-3,58,4);
    ctx.fillStyle='#374055';
    ctx.beginPath(); ctx.moveTo(x-23,y-26); ctx.lineTo(x-9,y-26); ctx.lineTo(x-16,y-14);
    ctx.lineTo(x-18,y-19); ctx.lineTo(x-23,y-12); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x+24,y-26); ctx.lineTo(x+24,y-13); ctx.lineTo(x+15,y-16);
    ctx.lineTo(x+10,y-26); ctx.fill();
    ctx.strokeStyle=lit?'#9b775d':'#414d65'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(x-3,y-25); ctx.lineTo(x+1,y-16); ctx.lineTo(x-2,y-5); ctx.stroke();
    ctx.restore();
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
    const walking=time-(zombie.lastWalk??-1)<.13;
    const attacking=zombie.slamAt>time || zombie.swipeUntil>time;
    const step=Math.floor((zombie.walkPhase||0)/1.5)%2;
    const frame=attacking?1:walking?2+step:0;
    const facing=Math.cos(angle)<0?-1:1;
    ctx.save();
    ctx.translate(x,y);
    ctx.fillStyle='#19152d92';
    ctx.beginPath(); ctx.ellipse(0,3,53,14,0,0,TAU); ctx.fill();
    ctx.scale(facing,1);
    if (zombie.hit>0) ctx.filter='brightness(1.25)';
    if (bossAtlas.complete && bossAtlas.naturalWidth) {
      const bob=walking&&!attacking ? (step ? 0 : -2) : 0;
      ctx.drawImage(bossAtlas,frame%2*bossFrame,Math.floor(frame/2)*bossFrame,bossFrame,bossFrame,
        -bossSize/2,-bossSize+6+bob,bossSize,bossSize);
    }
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
    pack:()=>({wave,pending,nextWaveAt,outcome,window:illuminatedWindow()})};
})();
