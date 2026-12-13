'use strict';

const battleFighters = (() => {
  const gamer = new Image();
  gamer.src = 'arcade-art/gamer.png';

  const patch = new Image();
  patch.src = 'icons/candy-goggles-pixel.png';
  let patchedGamer;
  // Cap and earcup centers in each 192px animation cell, in row-major order.
  const gearCenters = [
    [100,22,82,53],[104,23,88,53],[95,23,79,54],[104,22,89,54],
    [87,27,71,60],[103,23,82,56],[79,23,64,58],[99,24,77,57],
    [77,44,114,60],[93,41,130,59],[70,40,104,55],[95,41,133,58]
  ];

  function gamerSprite() {
    if (patchedGamer) return patchedGamer;
    if (!patch.naturalWidth || !gamer.naturalWidth) return gamer;
    const sheet = document.createElement('canvas');
    sheet.width = gamer.naturalWidth;
    sheet.height = gamer.naturalHeight;
    const ink = sheet.getContext('2d');
    ink.drawImage(gamer, 0, 0);
    ink.imageSmoothingEnabled = false;
    function sew(x,y,width,height,angle,cloth) {
      ink.save();
      ink.translate(x,y);
      ink.rotate(angle);
      ink.fillStyle=cloth;
      ink.beginPath();
      ink.roundRect(-width/2,-height/2,width,height,2);
      ink.fill();
      ink.drawImage(patch,-width/2+1,-height/2+1,width-2,height-2);
      ink.restore();
    }
    gearCenters.forEach(([capX,capY,earX,earY],frame)=>{
      const x=frame%4*192, y=Math.floor(frame/4)*192;
      sew(x+capX,y+capY,21,13,frame<8?-.38:-.12,'#852483');
      sew(x+earX,y+earY,14,13,frame<8?-.28:-.12,'#332136');
    });
    patchedGamer = sheet;
    return sheet;
  }

  function load(path) {
    const image = new Image();
    image.src = path;
    return image;
  }

  // One entry enables this fighter for every player and rival on every map.
  // Normal sheets: 4 poses × 3 directions. Vehicles: 3 directions in one row.
  const roster = {
    agent: {image:load('fighter-art/agent.png')},
    commander: {image:load('fighter-art/commander.png')},
    principal: {image:load('fighter-art/principal.png')},
    jack: {image:load('fighter-art/jack.png')},
    chuck: {image:load('fighter-art/chuck.png')},
    hank: {image:load('fighter-art/hank.png')},
    pizzeria: {image:load('fighter-art/pizzeria.png')},
    banana: {image:load('fighter-art/banana.png?v=4')},
    teacher: {image:load('fighter-art/teacher.png?v=2')},
    zen: {
      image:load('fighter-art/zen.png'),
      turns:load('fighter-art/zen-turn.png'),
      run:load('fighter-art/zen-run.png')
    },
    vampire: {image:load('fighter-art/vampire.png'), run:load('fighter-art/vampire-run.png'), mirrorStrideRows:[2]},
    bomber: {image:load('fighter-art/bomber.png'), run:load('fighter-art/bomber-run.png'), mirrorStrideRows:[1,2]},
    bob: {image:load('fighter-art/bob-running.png')},
    dude: {image:load('fighter-art/dude.png')},
    army: {image:load('fighter-art/army.png')},
    gummy: {image:load('backyard-art/gummy.png')},
    soldier: {image:load('fairgrounds-art/soldier.png')},
    gamer: {image:gamer, sheet:gamerSprite},
    cat: {image:load('basement-art/cat.png')},
    tank: {image:load('fighter-art/pilot.png')},
  };
  const agentBazooka = {image:load('fighter-art/agent-bazooka.png')};
  const soldierMech = {vehicle:true, image:load('fairgrounds-art/mech.png')};
  const tankVehicle = {vehicle:true, image:load('fighter-art/tanky.png')};

  function appearance(actor, kind, isPlayer) {
    let art = roster[kind];
    if (!actor.zombie) {
      if (kind==='agent' && actor.jawbreakers>0) art=agentBazooka;
      if (kind==='soldier' && (isPlayer ? mech : actor.mech)>0) art=soldierMech;
      if (kind==='tank' && (!isPlayer || tankMode)) art=tankVehicle;
    }
    return art && art.image.complete && art.image.naturalWidth>0 ? art : null;
  }

  const zombieSheets = new WeakMap();
  function zombieSheet(source) {
    if (zombieSheets.has(source)) return zombieSheets.get(source);
    const sheet = document.createElement('canvas');
    sheet.width = source.width;
    sheet.height = source.height;
    const ink = sheet.getContext('2d');
    ink.drawImage(source,0,0);
    const pixels = ink.getImageData(0,0,sheet.width,sheet.height);
    const data = pixels.data;
    for (let i=0;i<data.length;i+=4) {
      if (!data[i+3]) continue;
      const brightness = .21*data[i]+.72*data[i+1]+.07*data[i+2];
      data[i] = 13+brightness*.53;
      data[i+1] = 30+brightness*.94;
      data[i+2] = 9+brightness*.44;
    }
    ink.putImageData(pixels,0,0);
    zombieSheets.set(source,sheet);
    return sheet;
  }

  // Eye anchors for each original fighter, in normalized side and front frame coordinates.
  const zombieEyes = {
    gummy:[.623,.326,.564,.366], soldier:[.593,.251,.526,.273],
    tank:[.610,.268,.535,.300], gamer:[.621,.282,.557,.324],
    cat:[.614,.205,.559,.253], army:[.594,.249,.545,.274],
    dude:[.623,.252,.522,.290], bob:[.599,.219,.525,.251],
    banana:[.593,.253,.545,.284], teacher:[.604,.240,.536,.266],
    agent:[.603,.222,.542,.277], commander:[.592,.226,.529,.275],
    principal:[.604,.246,.516,.290], jack:[.619,.255,.548,.278],
    chuck:[.631,.262,.542,.278], hank:[.609,.258,.539,.294],
    pizzeria:[.607,.273,.532,.305], zen:[.575,.207,.51,.240],
    vampire:[.559,.230,.52,.225], bomber:[.544,.202,.51,.224]
  };

  function glowZombieEyes(kind, row, size, top, directional) {
    if (row===2) return;
    const eyes = zombieEyes[kind];
    const front = directional && row===1;
    const x = eyes[front?2:0]*size-size/2;
    const y = top+eyes[front?3:1]*size;
    ctx.save();
    ctx.filter = 'none';
    ctx.shadowColor = '#ebff6c';
    ctx.shadowBlur = 3;
    circle(x+(front?2.6:0),y,1.45,'#fffb7a');
    if (front) circle(x-2.6,y,1.45,'#fffb7a');
    ctx.restore();
  }

  const fighterScale = .57;

  function muzzle(actor, kind) {
    const vertical = Math.sin(actor.angle);
    const side = Math.cos(actor.angle) < 0 ? -1 : 1;
    const dx = fighterScale * side * (kind === 'soldier' ? 37 : vertical < -.42 ? 24 : 35);
    const dy = fighterScale * (vertical < -.42 ? -61 : vertical > .42 ? -41 : -48);
    // Pull the launch point in if the painted barrel overlaps solid cover.
    const steps = Math.ceil(Math.hypot(dx, dy) / 4);
    let origin = {x: actor.x, y: actor.y};
    for (let step = 1; step <= steps; step++) {
      const x = actor.x + dx * step / steps, y = actor.y + dy * step / steps;
      if (x < 4 || x > map.width-4 || y < 4 || y > map.height-4 ||
          map.walls.some(wall => circleRect(x, y, 4, wall))) break;
      origin = {x, y};
    }
    return origin;
  }

  function draw(actor, isPlayer, kind, art, sizeScale = 1) {
    const walking = time - (actor.lastWalk ?? -1) < .12;
    const zen = kind==='zen';
    const isVampire = kind==='vampire';
    const isBomber = kind==='bomber';
    const bat = isVampire && vampire.flying(actor);
    const pose = zen ? zenSensei.pose(actor,walking) : 0;
    const usingSuper = (zen && zenSensei.busy(actor)) || (isVampire && vampire.busy(actor));
    const attackAngle = zen && actor.zenStrikeUntil>time ? actor.zenAttackAngle : isVampire && actor.vampireBiteUntil>time ? actor.vampireBiteAngle :
      isBomber && actor.bomberThrowUntil>time ? actor.bomberAngle : undefined;
    const running = walking && art.run?.naturalWidth>0 && !usingSuper && attackAngle===undefined;
    const freeRun = isPlayer && walking && !mouse.down && Math.hypot(aimTouch.x,aimTouch.y)<.2 && !usingSuper;
    const angle = attackAngle ?? (running || freeRun ? actor.walkAngle : actor.angle ?? 0);
    const vertical = Math.sin(angle);
    const row = vertical < -.42 ? 2 : vertical > .42 ? 1 : 0;
    const phase = actor.walkPhase || 0;
    const col = kind==='gamer' && time-(actor.lastThrow??-1)<.15 ? 2 : walking ? [1,2,3,2][Math.floor(phase * 2 / Math.PI) % 4] : 0;
    const vehicle = art.vehicle === true;
    const size = fighterScale * (vehicle ? 133 : zen ? 121 : 112);
    ctx.save();
    const swipe = actor.zombie && actor.swipeUntil>time
      ? Math.sin((actor.swipeUntil-time)/.14*Math.PI)*6 : 0;
    ctx.translate(actor.x + (actor.stun > 0 ? Math.sin(time*45)*3 : 0)+Math.cos(actor.angle??0)*swipe,
      actor.y+Math.sin(actor.angle??0)*swipe);
    ctx.scale(sizeScale,sizeScale);
    ctx.fillStyle = 'rgba(39,56,20,.3)';
    ctx.beginPath();
    ctx.ellipse(5, 3, 20, 7, -.12, 0, Math.PI*2);
    ctx.fill();
    if (isPlayer || actor === controlled) {
      ctx.strokeStyle = actor === controlled || enemyControl>0 ? '#d3b0ff' : '#a5f4d0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 11, 0, 0, Math.PI*2);
      ctx.stroke();
    }
    ctx.globalAlpha = grassAt(actor) >= 0 ? .83 : 1;
    const turning = !running && (pose===4 || pose===5) && Math.abs(vertical)>.72 && art.turns.naturalWidth>0;
    const image = running ? art.run : turning ? art.turns : art.sheet ? art.sheet() : art.image;
    const stride = [0,1,2,1][Math.floor(phase*2/Math.PI)%4];
    // Mirror the final contact pose where the two painted strides use the same forward foot.
    const mirrorContact = running && stride===2 && art.mirrorStrideRows?.includes(row);
    const facingLeft = !turning && (!running || row===0) && Math.cos(angle)<0;
    ctx.scale(facingLeft || mirrorContact ? -1 : 1, 1);
    if (actor.hit>0) ctx.filter = 'brightness(1.5)';
    if (vehicle && walking) ctx.rotate(Math.sin(phase)*.025);
    const atlasPose = isVampire ? vampire.pose(actor,walking) : isBomber ? bomber.pose(actor,walking) : zen ? pose : undefined;
    const sx = (running ? stride : turning ? Number(vertical<0) : atlasPose!==undefined ? atlasPose%3 : vehicle ? row : col)*192;
    const sy = (running ? row : turning ? pose-4 : atlasPose!==undefined ? Math.floor(atlasPose/3) : vehicle ? 0 : row)*192;
    const flightLift = bat ? 17+2*Math.sin(time*25) : 0;
    const top = -size+(zen ? 6 : 8)*fighterScale+(turning&&pose===4?8:0)-flightLift;
    if (teamBattle.active && !actor.zombie) teamBattle.drawOutline(image,sx,sy,192,192,size,top,sideOf(actor));
    ctx.drawImage(actor.zombie?zombieSheet(image):image,sx,sy,192,192,-size/2,top,size,size);
    if (actor.zombie) glowZombieEyes(kind,row,size,top,running||atlasPose===undefined);
    ctx.restore();
    if ((kind==='tank' && actor.shieldUntil>time) || actor===controlled || (isPlayer && enemyControl>0)) {
      ctx.save();
      ctx.strokeStyle=actor===controlled ? '#d7b0ff' : '#9df3f1';
      ctx.lineWidth=2;
      ctx.beginPath();
      ctx.ellipse(actor.x,actor.y-size*.42,size*.51,size*.52,0,0,Math.PI*2);
      ctx.stroke();ctx.restore();
    }
  }

  return {appearance, draw, muzzle, fighterScale};
})();
