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
  const apocalypseRules = {name:'Zombie Apocalypse',waves:[5,8,12,16,20,24],squadSize:3,bosses:1,limit:13,trophies:48};
  const villageRules = {...apocalypseRules,waves:[8,12,16,21,26,32],limit:17};
  const hordeRules = {name:'Zombie Horde',waves:[18,26,36,48,62,78],squadSize:10,bosses:5,limit:28,trophies:96};
  const finalRound = apocalypseRules.waves.length+1;
  const dayMs = 24*60*60*1000;
  // The Friends backend checks the same Eastern calendar using horde_is_live.
  const firstHordeDay = Date.UTC(2026,11,19);
  const easternDate = new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'numeric',day:'numeric'});
  const calendarLabel = new Intl.DateTimeFormat('en-US',{timeZone:'UTC',weekday:'short',month:'short',day:'numeric'});
  const cityGates = [[70,100],[920,95],[1760,108],[69,715],[1765,715],[77,1304],[920,1340],[1757,1308]];
  let gates = cityGates;
  const districtGates = [[115,105],[590,67],[1075,108],[71,433],[1106,433],[127,747],[590,790],[1050,747]];
  const survivorSpawns = [[934,670],[920,740],[1016,704],[857,688],[812,737],[744,701],
    [1090,675],[1153,722],[982,780],[868,779]];
  const districtSpawns = [[510,633],[590,676],[670,633],[430,618],[452,697],[524,746],
    [654,746],[726,697],[755,618],[591,590]];
  const bossSpawns = [[590,270],[373,202],[806,202],[386,370],[798,370]];
  const partnerOffsets = [[-75,35],[75,35],[-110,-30],[110,-30],[0,122],[-85,105],[85,105],[-48,-115],[48,-115]];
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
  const cityMaterials = new Image();
  cityMaterials.src = 'neighborhood-art/ruined-city-materials.jpg';
  const bossPlaza = new Image();
  bossPlaza.src = 'neighborhood-art/boss-district-plaza.jpg';
  const cityDetails = new Image();
  cityDetails.src = 'neighborhood-art/ruined-city-details.png';
  const buildingCrops = [[25,194,579,358],[693,91,497,462],[28,776,553,418],[689,652,504,558]];
  const buildingOrder = [0,1,2,3,2,3,1,0];
  const detailCrops = [[199,59,151,440],[537,119,464,337],[25,721,453,155],[536,699,454,173]];
  const bossFrame = 384;
  const bossSize = 176;
  const hud = document.querySelector('#zombieHud');
  const waveText = document.querySelector('#zombieWave');
  const waveDetail = document.querySelector('#zombieWaveDetail');
  const lifeText = document.querySelector('#zombieLives');
  const bossBar = document.querySelector('#zombieBossBar');
  const bossValue = document.querySelector('#zombieBossHealth');
  const ground = document.createElement('canvas');
  let paintedZone, paintedBuildings = false, paintedSurface = false, paintedDetails = false;
  let cityTiles;
  let wave = 0, pending = 0, nextWaveAt = 0, nextSpawn = 0, serial = 0, gateOffset = 0, guardCount = 0;
  let outcome = null, boss = null, guestWindow = -1, withPartners = false;
  let rules = apocalypseRules, bossNumber = 0, nextBossAt = 0;

  function active() { return selected===mapIndex; }

  function hordeSchedule(now=Date.now()) {
    const date=Object.fromEntries(easternDate.formatToParts(now).map(({type,value})=>[type,value]));
    const today=Date.UTC(+date.year,+date.month-1,+date.day);
    const daysSinceStart=(today-firstHordeDay)/dayMs;
    const live=daysSinceStart>=0 && daysSinceStart%14===0;
    const nextDay=daysSinceStart<0 ? firstHordeDay : today+(14-daysSinceStart%14)*dayMs;
    return {live,nextLabel:calendarLabel.format(nextDay)};
  }

  function rollPartners(count) {
    const choices=HERO_TYPES.slice();
    return partnerOffsets.slice(enemies.length,enemies.length+count).map((offset,index)=>{
      const [kind]=choices.splice(Math.floor(rand(0,choices.length)),1);
      const name=kind==='soldier'?'Soldier':document.querySelector('[data-hero="'+kind+'"] strong').textContent;
      const health=HERO_HP[kind];
      return {partnerOffset:offset,brawlId:enemies.length+index+1,kind,onlineName:name,hp:health,max:health,r:19,angle:0,hit:0,stun:0,
        mech:0,fire:rand(.2,.8),special:rand(4,8),allyTimer:rand(2,6),turn:0};
    });
  }

  function replaceGuest(actor) {
    const offset=partnerOffsets[enemies.indexOf(actor)];
    Object.assign(actor,{partnerOffset:offset,onlineName:'Gummy',fire:.25,special:6,allyTimer:4,mech:0,turn:0});
  }

  function startRound(usePartners=false, horde=false) {
    const enabled = active();
    hud.hidden = !enabled;
    // The boss meter lives outside zombieHud and survives a mid-fight exit.
    bossBar.hidden = true;
    boss = null;
    withPartners = enabled && usePartners;
    if (!enabled) return;
    const village = !horde && !friendMatch.active && window.christmasEvent?.inVillage();
    if (village) map = christmasVillage.arena;
    gates = village ? christmasVillage.gates : cityGates;
    rules=horde ? hordeRules : village ? villageRules : apocalypseRules;
    if (withPartners && !friendMatch.guest) enemies.push(...rollPartners(rules.squadSize-1-enemies.length));
    meteorGas.receive(null,[]);
    wave = pending = serial = bossNumber = nextBossAt = 0;
    guardCount = 4;
    nextWaveAt = time+2;
    guestWindow=-1;
    gateOffset = Math.floor(rand(0,gates.length));
    outcome = null;
    document.querySelector('.remaining').classList.add('hidden');
    for (const fighter of [player,...enemies]) fighter.lives=startingLives;
    placeSquad(village ? christmasVillage.spawns : survivorSpawns);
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
    const zombieHeroes=HERO_TYPES.filter(kind=>kind!=='pandas'&&kind!=='doggo');
    const kind = isFinal ? 'gummy' : zombieHeroes[serial%zombieHeroes.length];
    const entries=isFinal ? districtGates : gates;
    const [x,y] = isBoss ? bossSpawns[bossNumber-1] : entries[gateIndex(entries)];
    const baseHealth = isBoss ? bossHealth : 24+wave*6;
    const max = rules===villageRules ? Math.round(baseHealth*1.2) : baseHealth;
    const zombie = {x,y,hp:max,max,kind,r:isBoss?44:19,side:-1,zombie:true,
      angle:Math.PI/2,hit:0,brawlId:100+(++serial),riseUntil:time+.45,nextHit:time+.45,attackIndex:0};
    if (isBoss) { zombie.boss=zombie.shielded=true; boss=zombie; }
    meteorGas.zombies.push(zombie);
  }

  function gateIndex(entries) {
    return (gateOffset+serial*3)%entries.length;
  }

  function illuminatedWindow() {
    if (!pending || nextSpawn-time>.52 || meteorGas.zombies.length>=rules.limit) return -1;
    return gateIndex(wave===finalRound ? districtGates : gates);
  }

  function summonGuards() {
    boss.shielded=true;
    boss.openUntil=0;
    pending=guardCount;
    nextSpawn=time+.58;
  }

  function callBoss() {
    nextBossAt=0;
    bossNumber++;
    guardCount=4;
    spawn(true);
    summonGuards();
  }

  function enterBossDistrict() {
    map=district;
    placeSquad(districtSpawns);
    camera.x=player.x; camera.y=player.y; camera.snap=true;
    arenaOverview.reset();
    syncSpectator();
    bullets=[]; grenades=[]; puddles=[]; particles=[]; allies=[]; airstrikes=[]; candyRemains=[];
    callBoss();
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

  function partnerTarget(actor,dt) {
    const target=closestOpponent(actor,460,other=>other.shielded || !other.zombie);
    if(target) return target;
    const leader=player.hp>0 ? player : enemies.find(other=>other!==actor && other.hp>0);
    if(leader && dist(actor,leader)>125) {
      const [dx,dy]=actor.partnerOffset;
      const anchor={x:clamp(leader.x+dx,actor.r,map.width-actor.r),
        y:clamp(leader.y+dy,actor.r,map.height-actor.r)};
      arenaOverview.approachPing(actor,anchor,25,207,dt);
    } else {
      const zombie=meteorGas.zombies.find(other=>other.hp>0 && !other.shielded &&
        (player.hp<=0 || dist(actor,other)<500));
      if(zombie) arenaOverview.approachPing(actor,zombie,176,180,dt);
    }
    return null;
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
        pending=rules.waves[wave-1];
        nextSpawn=time+.45;
      }
    }
    if (nextBossAt && time>=nextBossAt) callBoss();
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
    if (pending>0 && time>=nextSpawn && meteorGas.zombies.length<rules.limit) {
      pending--;
      spawn();
      const interval=boss ? .58 : hordeActive() ? Math.max(.28,.62-wave*.055) : Math.max(.48,1.25-wave*.095);
      nextSpawn=time+interval*(rules===villageRules ? .8 : 1);
    }
    const fighters=[...survivors,...allies];
    if (boss) stepBoss(boss,fighters,dt);
    meteorGas.updateZombies(dt,fighters);
    trackSurvivors(survivors);
    if (survivors.every(fighter=>fighter.lives<=0)) { conclude(false); return; }
    if (boss?.hp<=0) {
      if (bossNumber===rules.bosses) { conclude(true); return; }
      boss=null;
      nextBossAt=time+4;
      recover(survivors);
    }
    if (wave && wave<finalRound && !pending && !meteorGas.zombies.length && !nextWaveAt) {
      nextWaveAt=time+4;
      recover(survivors);
    }
    renderHud();
  }

  function recover(fighters) {
    for (const fighter of fighters) if (fighter.hp>0) fighter.hp=Math.min(fighter.max,fighter.hp+25);
  }

  function hordeActive() { return active() && rules===hordeRules; }

  function conclude(won) {
    outcome=won;
    finish(won,rules.trophies);
    document.querySelector('#resultLabel').textContent=rules.name.toUpperCase();
    document.querySelector('#resultTitle').textContent=won?'CITY SAVED!':'THE CITY FELL';
    document.querySelector('#resultDesc').textContent=won
      ? (hordeActive() ? 'Your squad defeated all five bosses.' : 'Your squad beat all seven rounds and the Zombie Merge.')+
        ' You earned '+rules.trophies+' trophies.'
      : 'Your squad ran out of lives in round '+Math.max(1,wave)+'.';
  }

  function renderHud() {
    waveText.textContent='Round '+Math.max(1,wave)+' / '+finalRound;
    const remaining=meteorGas.zombies.filter(zombie=>!zombie.boss && zombie.hp>0).length+pending;
    if (boss) waveDetail.textContent=boss.shielded ? 'Shielded · '+remaining+' guards left'
      : 'Attack now · '+Math.max(0,boss.openUntil-time).toFixed(1)+'s';
    else if (nextBossAt) waveDetail.textContent='Next boss in '+Math.ceil(Math.max(0,nextBossAt-time));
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
      bossValue.max=boss.max;
      bossValue.value=boss.hp;
      document.querySelector('#zombieBossName').textContent=hordeActive()?'Zombie Merge '+bossNumber+' / '+rules.bosses:bossName;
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
    bossNumber=frame.bossNumber ?? 1;
    nextBossAt=frame.nextBossAt ?? 0;
    if (wave===finalRound && map!==district) { map=district; arenaOverview.reset(); camera.snap=true; }
    guestWindow=frame.window ?? -1;
    boss=meteorGas.zombies.find(zombie=>zombie.boss) || null;
    renderHud();
    syncSpectator();
    if (typeof frame.outcome==='boolean' && state==='playing') conclude(frame.outcome);
  }

  function drawBuilding(ink,[x,y,w,h],index) {
    // Keep the terrain visible through the gaps around the painted silhouette.
    ink.save();
    ink.translate(x+w*.52,y+h-4);
    ink.scale(w*.54,Math.min(20,h*.16));
    const shadow=ink.createRadialGradient(0,0,.32,0,0,1);
    shadow.addColorStop(0,'#0b152680');
    shadow.addColorStop(1,'#0b152600');
    ink.fillStyle=shadow;
    ink.fillRect(-1,-1,2,2);
    ink.restore();
    const overhang=Math.min(36,h*.22);
    ink.drawImage(buildings,...buildingCrops[buildingOrder[index]],x-3,y-overhang,w+6,h+overhang+4);
  }

  function makeCityTiles() {
    const sw=Math.floor(cityMaterials.naturalWidth/2),sh=Math.floor(cityMaterials.naturalHeight/2);
    return [512,270,330].map((size,index)=>{
      const tile=document.createElement('canvas');
      tile.width=tile.height=size*2;
      const ink=tile.getContext('2d');
      ink.imageSmoothingQuality='high';
      // Crop inside each panel so seams in the reference sheet never enter the game.
      const sx=(index%2)*sw+8,sy=Math.floor(index/2)*sh+8;
      for(const [right,bottom] of [[0,0],[1,0],[0,1],[1,1]]) {
        ink.save();
        ink.translate(right*size*2,bottom*size*2);
        ink.scale(right?-1:1,bottom?-1:1);
        ink.drawImage(cityMaterials,sx,sy,sw-16,sh-16,0,0,size,size);
        ink.restore();
      }
      return tile;
    });
  }

  function drawCitySurface(ink,zone,hasMaterials) {
    const x=zone.width/2-69,y=zone.height/2-82,roadW=139,roadH=167;
    const tiles=hasMaterials ? (cityTiles ??= makeCityTiles()).map(tile=>ink.createPattern(tile,'repeat')) : [];
    ink.fillStyle=tiles[2] || '#29364e';
    ink.fillRect(0,0,zone.width,zone.height);
    function cross(style,sidewalk=0) {
      ink.fillStyle=style;
      ink.beginPath();
      ink.rect(0,y-sidewalk,zone.width,roadH+sidewalk*2);
      ink.rect(x-sidewalk,0,roadW+sidewalk*2,zone.height);
      ink.fill();
    }
    cross('#101a2aa0',34);
    cross(tiles[1] || '#3a485f',27);
    cross('#78859e',3);
    cross(tiles[0] || '#445471');

    ink.fillStyle='#c0b491ac';
    for(let left=25;left<zone.width;left+=111) {
      if(left>x-115 && left<x+roadW+67) continue;
      ink.fillRect(left,y+82,51,3);
    }
    for(let top=25;top<zone.height;top+=111) {
      if(top>y-115 && top<y+roadH+67) continue;
      ink.fillRect(x+68,top,3,51);
    }
    ink.fillStyle='#b3bac480';
    for(let stripe=0;stripe<7;stripe++) {
      const vert=x+11+stripe*18,horiz=y+13+stripe*23;
      ink.fillRect(vert,y-58,9,25);
      ink.fillRect(vert,y+roadH+33,9,25);
      ink.fillRect(x-58,horiz,25,10);
      ink.fillRect(x+roadW+33,horiz,25,10);
    }
  }

  function drawStreetDetails(ink,zone) {
    for(const [index,[x,y,w,h]] of zone.walls.entries()) {
      const width=zone===district?65:88, side=index%2;
      ink.drawImage(cityDetails,...detailCrops[2],x+(side?w-width*.65:-width*.3),y+h-15,width,width*.34);
      ink.drawImage(cityDetails,...detailCrops[3],x+(side?-width*.4:w-width*.6),y+h-9,width*.9,width*.33);
    }
  }

  function drawFloor(zone=map,previewWindow) {
    if (zone === christmasVillage.arena) {
      ctx.drawImage(window.christmasEvent.snow,0,0,zone.width,zone.height);
      christmasVillage.drawCanes(ctx);
      return;
    }
    const entries=zone===district ? districtGates : gates;
    const isDistrict=zone===district;
    const useBuildings = buildings.complete && buildings.naturalWidth>0;
    const useDetails = cityDetails.complete && cityDetails.naturalWidth>0;
    const surface=isDistrict ? bossPlaza : cityMaterials;
    const useSurface=surface.complete && surface.naturalWidth>0;
    if (paintedZone!==zone || paintedBuildings!==useBuildings || paintedSurface!==useSurface || paintedDetails!==useDetails) {
      paintedZone=zone;
      paintedBuildings=useBuildings;
      paintedSurface=useSurface;
      paintedDetails=useDetails;
      ground.width=zone.width; ground.height=zone.height;
      const ink=ground.getContext('2d');
      ink.imageSmoothingQuality='high';
      if(isDistrict) {
        ink.fillStyle='#39435e';
        ink.fillRect(0,0,zone.width,zone.height);
        if(useSurface) ink.drawImage(bossPlaza,0,0,zone.width,zone.height);
        else {
          ink.strokeStyle='#aa73ab56'; ink.lineWidth=4; ink.setLineDash([19,8]);
          ink.beginPath(); ink.arc(590,431,236,0,TAU); ink.stroke(); ink.setLineDash([]);
        }
      } else {
        drawCitySurface(ink,zone,useSurface);
      }
      if(useDetails) {
        for (const [x,y] of entries) ink.drawImage(cityDetails,...detailCrops[1],x-58,y-70,116,84);
      }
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
      if(useDetails) drawStreetDetails(ink,zone);
      const moon=ink.createRadialGradient(zone.width*.68,zone.height*.36,25,zone.width*.68,zone.height*.36,490);
      moon.addColorStop(0,'#a1bde735'); moon.addColorStop(1,'#98ace100');
      ink.fillStyle=moon; ink.fillRect(0,0,zone.width,zone.height);
      const shade=ink.createRadialGradient(zone.width/2,zone.height/2,160,zone.width/2,zone.height/2,zone.width*.6);
      shade.addColorStop(0,'#101a3200'); shade.addColorStop(1,'#11182e8a');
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
    const lamps=zone===district ? [[400,304],[781,524],[494,727]] : [[606,598],[1002,327],[1318,830],[826,828]];
    lamps.forEach(([x,y],index)=>drawStreetlight(x,y,index,useDetails));
    if(state==='menu') return;
    const lit=previewWindow ?? (friendMatch.guest ? guestWindow : illuminatedWindow());
    entries.forEach(([x,y],index)=>drawWindow(x,y,index===lit,useDetails));
  }

  function drawStreetlight(x,y,index,detailed) {
    ctx.save();
    const glint=Math.sin(time*2.3+index*18)*Math.sin(time*8.7+index*11);
    const broken=index===1;
    const intensity=broken ? 0 : glint<-.48 ? .26 : .73;
    const light=ctx.createRadialGradient(x+11,y-26,3,x+11,y-26,76);
    light.addColorStop(0,'#ffe4a898');
    light.addColorStop(.47,'#f1ba5960');
    light.addColorStop(1,'#e4b87900');
    ctx.globalAlpha=intensity;
    ctx.fillStyle=light;
    ctx.fillRect(x-65,y-102,152,152);
    ctx.globalAlpha=1;
    if(detailed) {
      if(broken) ctx.filter='brightness(.48) saturate(.42)';
      ctx.drawImage(cityDetails,...detailCrops[0],x-6,y-53,22,64);
    } else {
      ctx.strokeStyle='#252535'; ctx.lineWidth=4;
      ctx.beginPath(); ctx.moveTo(x,y+10); ctx.lineTo(x+5,y-24);
      ctx.lineTo(x+19,broken?y-8:y-23); ctx.stroke();
      ctx.fillStyle=intensity>.5?'#ffdf9b':'#8b776d'; ctx.fillRect(x+11,broken?y-8:y-22,9,4);
    }
    ctx.restore();
  }

  function drawWindow(x,y,lit,detailed) {
    if(detailed && !lit) return;
    ctx.save();
    if(lit) {
      const glow=ctx.createRadialGradient(x,y-17,4,x,y-14,82);
      glow.addColorStop(0,'#ffce7e80'); glow.addColorStop(1,'#e9964c00');
      ctx.fillStyle=glow;
      ctx.fillRect(x-82,y-96,164,164);
      const spill=ctx.createLinearGradient(x,y-4,x,y+54);
      spill.addColorStop(0,'#ffcc7a78'); spill.addColorStop(1,'#e9964c00');
      ctx.fillStyle=spill;
      ctx.beginPath(); ctx.moveTo(x-21,y-4); ctx.lineTo(x+22,y-4);
      ctx.lineTo(x+50,y+54); ctx.lineTo(x-50,y+54); ctx.closePath(); ctx.fill();
    }
    if(!detailed) {
      ctx.fillStyle='#38445c';
      ctx.fillRect(x-33,y-35,66,36);
    }
    ctx.beginPath();
    ctx.moveTo(x-33,y-11); ctx.lineTo(x-33,y-20); ctx.lineTo(x-27,y-26); ctx.lineTo(x-23,y-24);
    ctx.lineTo(x-18,y-27); ctx.lineTo(x+19,y-26); ctx.lineTo(x+24,y-23); ctx.lineTo(x+27,y-24);
    ctx.lineTo(x+27,y-10); ctx.lineTo(x+21,y-8); ctx.lineTo(x+16,y-12); ctx.lineTo(x+10,y-8);
    ctx.lineTo(x-15,y-9); ctx.lineTo(x-21,y-12); ctx.lineTo(x-26,y-10); ctx.closePath();
    if(lit) {
      const glass=ctx.createLinearGradient(x,y-27,x,y-8);
      glass.addColorStop(0,'#fff3bc'); glass.addColorStop(1,'#eca455');
      ctx.fillStyle=glass;
    } else ctx.fillStyle='#131e33';
    ctx.fill();
    if(lit) {
      ctx.clip();
      ctx.fillStyle='#594263bc';
      ctx.beginPath();
      ctx.ellipse(x+3,y-17,5,6,0,0,TAU);
      ctx.ellipse(x+3,y-7,9,6,0,Math.PI,TAU);
      ctx.fill();
    }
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

  return {mapIndex,arena,district,active,startRound,partnerTarget,drawFloor,drawBoss,update,receive,hordeSchedule,hordeActive,replaceGuest,
    maxHordeGuests:hordeRules.squadSize-1,
    get withPartners(){return withPartners;},
    pack:()=>({wave,pending,nextWaveAt,bossNumber,nextBossAt,outcome,window:illuminatedWindow()})};
})();
