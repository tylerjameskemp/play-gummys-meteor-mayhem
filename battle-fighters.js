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

  // Coordinates are the iris centers within each 192 px source frame, by pose.
  // The back-facing row has no visible eyes. The visible eyes get one continuous gold mask.
  const eyeFrames = {
    gummy: [
      [[115,62],[117,58],[118,61],[119,62]],
      [[114,76,126,72],[114,71,127,65],[113,73,127,69],[114,78,128,73]]
    ],
    soldier: [
      [[97,44],[104,44],[102,43],[104,43]],
      [[94,44,107,43],[98,45,110,43],[97,46,109,45],[98,48,111,47]]
    ],
    gamer: [
      [[115,45],[119,48],[118,47],[120,47]],
      [[106,50,122,49],[114,50,128,51],[104,47,117,46],[106,53,121,52]]
    ],
    tank: [
      [[106,26],[107,27],[111,28],[113,30]],
      [[90,25,103,22],[88,25,101,24],[88,23,101,20],[87,26,101,22]]
    ],
    cat: [
      [[124,62],[127,63],[127,63],[130,63]],
      [[106,57,121,51],[102,58,120,53],[102,58,121,53],[103,59,121,54]]
    ],
    army: [
      [[118,35],[112,37],[112,35],[108,38]],
      [[103,36,115,37],[101,38,111,40],[99,37,110,40],[97,40,109,41]]
    ],
    dude: [
      [[122,43],[121,42],[120,42],[122,42]],
      [[98,41,113,39],[109,41,123,39],[107,39,122,39],[111,40,124,40]]
    ],
    bob: [
      [[90,32],[94,33],[101,32],[101,31]],
      [[90,30,102,32],[87,34,100,34],[94,36,108,34],[94,36,108,34]]
    ],
    banana: [
      [[109,47],[110,46],[110,47],[110,47]],
      [[97,47,113,46],[99,48,113,47],[97,49,112,50],[97,48,113,49]]
    ],
    teacher: [
      [[103,30],[103,29],[102,28],[108,30]],
      [[88,31,102,27],[86,32,101,27],[88,33,104,28],[89,34,105,29]]
    ],
    pizzeria: [
      [[120,53,129,56],[122,56,130,58],[122,57,131,60],[122,56,131,59]],
      [[100,45,115,50],[97,47,114,52],[98,50,114,56],[98,47,114,53]]
    ],
    hank: [
      [[113,56],[113,57],[119,60],[116,58]],
      [[104,49,116,47],[99,51,113,50],[98,57,112,54],[97,53,110,49]]
    ],
    chuck: [
      [[117,35],[127,38],[135,47],[137,44]],
      [[101,39,113,35],[102,39,114,36],[106,43,118,41],[102,40,116,37]]
    ],
    jack: [
      [[94,23],[125,25],[144,29],[126,26]],
      [[89,26,100,25],[90,25,102,26],[93,27,106,27],[90,29,103,27]]
    ],
    principal: [
      [[107,32],[111,33],[112,36],[120,34]],
      [[94,32,106,31],[93,33,105,32],[93,36,105,34],[95,32,106,31]]
    ],
    commander: [
      [[82,30],[90,30],[97,34],[90,30]],
      [[75,28,88,26],[81,30,93,28],[83,34,95,29],[87,31,99,31]]
    ],
    agent: [
      [[105,38],[120,35],[122,34],[131,39]],
      [[95,31,108,31],[97,35,109,34],[106,36,119,33],[111,36,123,31]]
    ],
    zen:[[[90,34,95,34]]],
    vampire:[[[99,43]]],
    bomber:[[[97,23]]],
  };
  const runningEyeFrames = {
    zen: [
      [[121,37],[113,38],[118,40]],
      [[95,34,101,34],[94,34,102,34],[91,34,98,34]]
    ],
    vampire: [
      [[122,36],[114,34],[118,36]],
      [[89,31,100,31],[91,30,101,30],[89,31,100,31]]
    ],
    bomber: [
      [[116,21],[106,26],[117,24]],
      [[97,19,104,19],[95,19,102,19],[93,19,100,18]]
    ],
  };

  const eyeSizes = {
    gummy:[2.35,3.0], soldier:[4.1,3.6], gamer:[3.4,3.2], tank:[3.4,3.1],
    cat:[5.4,3.6], army:[3.7,3.0], dude:[5.0,3.5], bob:[3.3,3.1],
    banana:[4.3,4.6], teacher:[3.8,3.1], pizzeria:[8.5,9.0], hank:[3.7,3.2],
    chuck:[4.7,5.2], jack:[3.5,2.8], principal:[3.5,2.9], commander:[3.9,4.0],
    agent:[4.0,3.2], zen:[3.0,2.5], vampire:[4.7,3.8], bomber:[3.4,2.9]
  };

  function zombieEyeMask(pixels,kind,running) {
    const frames = running ? runningEyeFrames[kind] : eyeFrames[kind];
    const {data,width} = pixels;
    const [radiusX,radiusY] = eyeSizes[kind];
    const mask = [];
    for (const [row,poses] of frames.entries()) {
      for (const [column,eyes] of poses.entries()) {
        for (let eye=0;eye<eyes.length;eye+=2) {
          const cx = column*192+eyes[eye], cy = row*192+eyes[eye+1];
          const farEye = row===0 && eye>0 && kind!=='pizzeria';
          const rx = farEye ? radiusX*.65 : radiusX;
          const ry = farEye ? radiusY*.8 : radiusY;
          for (let y=Math.ceil(cy-ry);y<=cy+ry;y++) {
            for (let x=Math.ceil(cx-rx);x<=cx+rx;x++) {
              const distance = ((x-cx)/rx)**2+((y-cy)/ry)**2;
              const point = (y*width+x)*4;
              if (distance>=1 || data[point+3]<248) continue;
              const red=data[point], green=data[point+1], blue=data[point+2];
              const light=.21*red+.72*green+.07*blue;
              if (kind==='gummy' && light>142) continue;
              // The robot's curved eyes are the cyan pixels on its original display.
              if (kind==='pizzeria' && !(green>red+4 && blue>red+4)) continue;
              // Feather the outermost edge only. The entire interior shares the gold palette.
              const weight = kind==='pizzeria' ? 1 : Math.min(1,(1-distance)*10);
              mask.push({point,light,weight});
            }
          }
        }
      }
    }
    return mask;
  }

  // Mouth centers and radii from the original side/front animation cells.
  const gummyMouths = [
    [[117,71,5,3],[119,68,5,3],[120,71,5,3],[120,72,5,3]],
    [[118,84,8,4],[121,78,8,4],[121,82,8,4],[122,86,8,4]]
  ];

  function relaxZombieGummyMouth(data,width) {
    for (const [row,poses] of gummyMouths.entries()) {
      for (const [column,[centerX,centerY,radiusX,radiusY]] of poses.entries()) {
        const cx=column*192+centerX,cy=row*192+centerY;
        const cheek=((cy+1)*width+cx-radiusX-1)*4;
        const tint=[data[cheek]*.91,data[cheek+1]*.93,data[cheek+2]*.93];
        tint[0]=Math.min(tint[0],tint[1]*.68);
        for(let y=cy-radiusY;y<=cy+radiusY;y++) {
          for(let x=cx-radiusX;x<=cx+radiusX;x++) {
            const u=(x-cx)/radiusX,v=(y-cy)/radiusY;
            const blend=clamp((1-u*u-v*v)*4,0,1);
            const point=(y*width+x)*4;
            if (blend<=0 || data[point+3]<248) continue;
            const lip=Math.abs(u)<.69 && Math.abs(y-(cy+.7*u*u-.5))<.79;
            for(let c=0;c<3;c++) data[point+c]+=(tint[c]*(lip?.54:1)-data[point+c])*blend;
          }
        }
      }
    }
  }

  function skinTint(kind,red,green,blue,x,y,brightness) {
    const bodyY=y%192, bodyX=x%192;
    const frame=eyeFrames[kind]?.[Math.floor(y/192)]?.[Math.floor(x/192)];
    const inFace=frame && Math.abs(bodyX-(frame[0]+(frame[2]??frame[0]))/2)<26 &&
      bodyY>=frame[1]-9 && bodyY<frame[1]+22;
    if (kind==='banana') {
      // The orange-brown skin and the saturated yellow outfit have separate palettes.
      const pants=bodyY>108;
      return clamp(Math.min((red-58)/32,(red*(pants?.65:.70)-green)/7,(green-blue-4)/16,
        pants?(blue-red*.16)/9:1),0,1);
    }
    if (kind==='soldier') {
      if (bodyY>128) return 0;
      return clamp(Math.min((red-(inFace?57:109))/29,
        (red*(inFace?.84:.76)-green)/10,(green-blue-3)/13),0,1);
    }
    if (kind==='gummy') {
      if (bodyY>147) return 0;
      if (frame && bodyX>=frame[0]+(frame.length===2?4:8) &&
          bodyY>frame[1]+(frame.length===2?10:15) && bodyY<frame[1]+47) return 0;
      return clamp(Math.min((red-(inFace?57:92))/27,(red-green-7)/15,
        (green-red*(inFace?.33:.48))/12,(green-blue+2)/14),0,1);
    }
    const peach=Math.min((red-green-7)/15,(green-blue-4)/10,
      (green-red*.51)/20,(blue-red*.29)/18,(red-65)/55);
    const catFur=kind==='cat' && bodyY<112 ? Math.min((red-green-9)/17,(green-blue-8)/16,(red-95)/45) : 0;
    const mouseFur=kind==='chuck' && bodyY>23 && bodyY<76
      ? Math.min((27-(Math.max(red,green,blue)-Math.min(red,green,blue)))/18,(brightness-50)/64) : 0;
    const vampireSkin=kind==='vampire'
      ? Math.min((red-95)/35,(green-50)/32,(blue-green+12)/20,(red-green-4)/15) : 0;
    return bodyY>128 && kind!=='zen' ? 0 : clamp(Math.max(peach,catFur,mouseFur,vampireSkin),0,1);
  }

  function greenRobotScreen(data,point,red,green,blue,x,y) {
    const row=Math.floor(y/192);
    const frame=eyeFrames.pizzeria[row]?.[Math.floor(x/192)];
    if (!frame) return;
    const u=(x%192-(frame[0]+frame[2])/2)/(row===0?17:25);
    const v=(y%192-(frame[1]+frame[3])/2-2)/15;
    const coverage=clamp((1-u*u-v*v)*7,0,1)*clamp((87-red)/48,0,1);
    if (coverage<=0) return;
    data[point]+=(12+red*.32-data[point])*coverage;
    data[point+1]+=(86+green*.64-data[point+1])*coverage;
    data[point+2]+=(30+blue*.37-data[point+2])*coverage;
  }

  const zombieSheets = new WeakMap();
  function zombieSheet(source,kind,running) {
    if (zombieSheets.has(source)) return zombieSheets.get(source);
    const sheet = document.createElement('canvas');
    sheet.width = source.width;
    sheet.height = source.height;
    const ink = sheet.getContext('2d');
    ink.drawImage(source,0,0);
    const pixels = ink.getImageData(0,0,sheet.width,sheet.height);
    const data = pixels.data;
    const eyes = zombieEyeMask(pixels,kind,running);
    for (let i=0;i<data.length;i+=4) {
      if (!data[i+3]) continue;
      const red=data[i], green=data[i+1], blue=data[i+2];
      const brightness = .21*red+.72*green+.07*blue;
      const x=(i/4)%sheet.width,y=Math.floor(i/(sheet.width*4));
      const skin = kind==='pizzeria' ? 0 : skinTint(kind,red,green,blue,x,y,brightness);
      // Keep the original red, purple and gold wardrobe. Shift warmer skin tones
      // along the original lighting so painted shadows still read on a small sprite.
      data[i] = red*.88+(22+brightness*.47-red*.88)*skin;
      data[i+1] = green*.92+(39+brightness*.84-green*.92)*skin;
      data[i+2] = blue*.93+(14+brightness*.46-blue*.93)*skin;
      if (kind==='pizzeria') greenRobotScreen(data,i,red,green,blue,x,y);
    }
    if (kind==='gummy') relaxZombieGummyMouth(data,sheet.width);
    for (const {point,light,weight} of eyes) {
      const shade = Math.sqrt(light/255);
      const gold = kind==='pizzeria'
        ? [Math.min(255,light*1.48),Math.min(238,light*1.24),light*.18]
        : [102+153*shade,66+174*shade,5+65*shade];
      for (let channel=0;channel<3;channel++) {
        data[point+channel] += (gold[channel]-data[point+channel])*weight;
      }
    }
    ink.putImageData(pixels,0,0);
    zombieSheets.set(source,sheet);
    return sheet;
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
    const freeRun = isPlayer && walking && !shootingInput() && !usingSuper;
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
    if ((teamBattle.active || zombieApocalypse.active()) && !actor.zombie) {
      teamBattle.drawOutline(image,sx,sy,192,192,size,top,sideOf(actor));
    }
    const sprite = actor.zombie ? zombieSheet(image,kind,running) : image;
    ctx.drawImage(sprite,sx,sy,192,192,-size/2,top,size,size);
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
