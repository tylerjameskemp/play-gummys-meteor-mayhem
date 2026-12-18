'use strict';

const battleFighters = (() => {
  const gamer = load('arcade-art/gamer.png');
  const patch = load('icons/candy-goggles-pixel.png');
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
    // File URLs have opaque origins. Embedded PNGs let the same skin and eye
    // masks run offline without giving the whole fighter a green overlay.
    image.src = window.localFighterImages?.[path.split('?')[0]] ?? path;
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
    if(kind==='unicorse')return unicorse;
    const skin = isPlayer
      ? (!window.mayhemPass || window.mayhemPass.selectedSkin(kind)==='winter') && window.christmasEvent?.skin(kind)
      : !actor.zombie && actor.outfit==='winter' && window.christmasEvent?.costume(kind);
    if (skin && (kind !== 'tank' || (isPlayer?tankMode:!actor.onFoot))) {
      if (kind === 'tank') skin.roll(actor.walkPhase || 0);
      return skin;
    }
    let art = roster[kind];
    if (!actor.zombie) {
      if (kind==='agent' && actor.jawbreakers>0) art=agentBazooka;
      if (kind==='soldier' && (isPlayer ? mech : actor.mech)>0) art=soldierMech;
      if (kind==='tank' && (isPlayer ? tankMode : !actor.onFoot)) art=tankVehicle;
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
      [[110,47],[110,46],[109,46],[113,47]],
      [[99,48,113,51],[97,48,111,52],[99,49,112,53],[97,47,112,51]]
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
    banana:[2.8,3.05], teacher:[3.8,3.1], pizzeria:[8.5,9.0], hank:[3.7,3.2],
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
          const farEye = eye>0 && ((row===0 && kind!=='pizzeria') || kind==='banana');
          const rx = farEye ? radiusX*.65 : radiusX;
          const ry = farEye ? radiusY*.8 : radiusY;
          for (let y=Math.ceil(cy-ry);y<=cy+ry;y++) {
            for (let x=Math.ceil(cx-rx);x<=cx+rx;x++) {
              const distance = ((x-cx)/rx)**2+((y-cy)/ry)**2;
              const point = (y*width+x)*4;
              if (distance>=1 || data[point+3]<248) continue;
              const red=data[point], green=data[point+1], blue=data[point+2];
              const light=.21*red+.72*green+.07*blue;
              if ((kind==='gummy' || kind==='banana') && light>142) continue;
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
  // Exposed arms and legs in each pose, measured on the original 192px cells.
  const gummySkinRegions = [
    [[98,94,92,131,91,145],[98,92,81,126,124,119],[101,95,99,136,109,125],[101,95,79,132,111,128]],
    [[92,103,92,132,109,137],[99,98,87,124,124,124],[99,101,102,136,112,129],[96,105,82,131,111,132]],
    [[115,96,86,130,106,146],[116,95,85,127,123,108],[113,98,96,135,107,126],[114,100,80,128,112,128]]
  ];
  const bananaShins = [
    [[65,145,109,146],[62,143,107,145],[70,146,89,147],[64,140,109,144]],
    [[65,146,112,146],[65,146,104,143],[68,144,89,148],[63,143,106,145]],
    [[68,147,111,148],[68,142,109,148],[82,139,85,150],[71,140,109,150]]
  ];
  // The banana and glove move together across the original 12 poses.
  const bananaGrips = [
    [[39,72],[40,73],[39,73],[43,75]],
    [[37,69],[38,70],[38,70],[38,68]],
    [[39,72],[38,71],[39,72],[38,73]]
  ];
  const soldierArms = [
    [[65,113,111,88],[39,84,118,86],[40,88,110,87],[36,88,117,83]],
    [[52,108,115,88],[42,84,107,93],[49,95,91,97],[48,90,104,97]],
    [[42,111,122,82],[47,82,135,79],[39,89,127,82],[44,82,139,82]]
  ];
  const soldierFingers = [
    [[67,130,135,80],[32,101,145,80],[36,103,136,81],[34,86,145,79]],
    [[51,130,131,87],[32,100,136,87],[40,101,126,88],[46,92,136,92]],
    [[45,127,138,64],[43,101,150,65],[41,106,143,63],[35,100,154,61]]
  ];
  const soldierNecks = [
    [[84,64],[91,64],[87,64],[94,64]],
    [[83,67],[90,67],[84,70],[91,70]],
    [[99,60],[111,60],[105,61],[114,62]]
  ];
  const soldierRearFace = [[103,61],[108,61],[109,62],[113,61]];

  // Exposed face, hands and limbs in the side, front and rear drawings.
  // Each oval uses source sprite coordinates: center x/y and horizontal/vertical radius.
  const skinRegions = {
    gamer:[
      [[115,55,15,18],[121,98,18,13],[66,88,16,15]],
      [[111,54,23,19],[113,103,22,13],[67,91,17,16]],
      [[123,54,12,16],[122,99,24,15],[59,101,19,14],[89,148,36,12]]
    ],
    tank:[
      [[105,41,17,20],[103,89,16,12],[131,80,19,11]],
      [[99,42,24,22],[89,93,18,14],[125,83,21,15]],
      [[124,42,7,10],[134,69,9,9]]
    ],
    cat:[
      [[109,66,31,25],[129,109,14,9],[111,115,9,10],[59,137,32,21]],
      [[106,65,38,25],[112,109,13,9],[142,105,10,9],[60,125,33,24]],
      [[105,64,35,24],[125,106,26,12],[58,133,39,28]]
    ],
    army:[
      [[112,42,13,20],[104,97,15,10],[129,109,22,16],[100,154,32,32]],
      [[108,41,17,22],[96,96,13,10],[127,112,15,16],[99,155,32,32]],
      [[113,50,15,17],[99,96,12,10],[134,88,20,15],[66,103,16,16],[102,156,34,35]]
    ],
    dude:[
      [[117,54,15,16],[134,105,17,13]],
      [[108,51,22,18],[108,105,13,12],[130,103,13,13]],
      [[130,53,12,16],[140,98,18,15]]
    ],
    bob:[
      [[89,44,21,23],[66,86,25,26],[104,107,31,11]],
      [[91,46,25,23],[55,87,24,26],[103,109,43,13]],
      [[88,54,16,13],[55,79,14,21],[95,81,16,24],[112,103,24,13]]
    ],
    teacher:[
      [[105,39,16,23],[78,92,15,12],[125,84,10,7]],
      [[96,40,20,23],[75,93,14,12],[122,85,10,7]],
      [[110,46,16,20],[76,91,17,12],[133,85,13,9]]
    ],
    hank:[
      [[120,62,16,19],[89,112,14,14],[135,96,16,14],[84,144,29,15]],
      [[108,57,21,20],[79,109,14,14],[134,101,16,15],[86,142,32,17]],
      [[117,61,17,20],[78,109,22,17],[137,99,18,17],[93,144,38,17]]
    ],
    chuck:[
      [[107,48,33,26],[72,23,20,21],[73,83,15,12],[136,103,26,22],[61,126,33,17]],
      [[102,48,33,26],[73,23,23,22],[120,23,19,20],[67,84,17,15],[137,110,25,16],[63,118,30,17]],
      [[96,46,31,19],[67,23,23,22],[124,23,23,22],[50,90,17,19],
        [140,74,13,12],[112,122,34,14]]
    ],
    jack:[
      [[104,42,21,29],[87,87,27,17],[146,76,12,10]],
      [[103,44,25,25],[93,69,17,12],[150,70,14,12],[83,85,19,12]],
      [[106,54,11,8],[39,72,13,15],[154,92,14,17]]
    ],
    principal:[
      [[106,44,19,26],[60,70,14,15],[138,103,15,11]],
      [[99,44,24,25],[53,69,15,15],[141,102,16,11]],
      [[81,48,9,11],[52,98,11,14],[152,59,12,17]]
    ],
    commander:[
      [[85,43,19,23],[60,104,24,15],[120,73,12,11]],
      [[82,41,23,23],[56,101,23,15],[125,73,12,11]],
      [[112,43,11,16],[41,101,18,16],[119,76,12,13]]
    ],
    agent:[
      [[106,44,17,19],[63,71,13,13],[136,72,13,14]],
      [[102,42,20,21],[66,70,14,15],[132,69,14,15]],
      [[112,49,13,19],[62,71,17,16],[136,71,17,16]]
    ],
    zen:[
      [[89,38,18,21],[89,68,33,21],[58,161,20,23],[132,162,23,24]],
      [[92,43,32,22],[97,73,42,25],[60,151,31,32],[143,63,39,26]],
      [[101,48,24,20],[100,78,49,25],[91,148,63,44]]
    ],
    vampire:[
      [[100,45,17,23],[94,83,31,25]],
      [[106,50,42,29],[101,77,58,31]],
      [[106,55,42,32],[136,62,17,19],[66,106,16,15]]
    ],
    bomber:[
      [[99,31,16,16],[67,38,11,15],[124,89,12,15]],
      [[100,34,14,17],[62,51,30,24],[125,69,21,31]],
      [[105,39,16,19],[55,72,25,33],[127,67,24,31]]
    ]
  };
  const runningSkinRegions = {
    zen:[
      [[115,43,19,19],[94,78,50,45],[93,151,69,49]],
      [[97,47,20,21],[96,71,39,36],[94,152,64,49]],
      [[96,47,26,31],[94,76,52,41],[94,144,61,44]]
    ],
    vampire:[
      [[118,45,19,19],[94,78,56,36],[139,64,20,19]],
      [[95,42,22,22],[95,75,43,34]],
      [[95,44,26,26],[136,64,23,21],[66,106,17,16]]
    ],
    bomber:[
      [[111,33,19,20],[71,84,34,22],[130,61,28,25]],
      [[98,33,18,19],[60,76,26,31],[120,64,24,21]],
      [[99,33,20,22],[63,75,29,32],[124,66,29,27]]
    ]
  };
  const rearStrideRegions = {
    gamer:[
      [[54,91,12,14],[141,85,14,13],[74,141,10,9],[124,128,11,9]],
      [[33,105,13,15],[156,60,16,17],[51,148,11,10],[118,140,12,10]],
      [[58,94,12,14],[141,89,14,14],[70,131,11,10],[126,141,12,10]]
    ],
    jack:[
      [[38,70,10,14],[154,93,12,13]],
      [[38,71,10,14],[157,85,11,14]],
      [[37,73,10,14],[156,96,11,14]]
    ],
    principal:[
      [[51,94,11,13],[151,58,12,14]],
      [[42,105,11,13],[154,65,12,14]],
      [[51,97,11,13],[154,56,12,14]]
    ],
    commander:[
      [[36,100,15,15]],[[24,94,15,13]],[[47,107,15,15]]
    ]
  };

  // The soft skin masks select a material first, then follow similar sprite pixels
  // across the edge of the painted region so dark shading and seams fill in too.
  function fillSkinEdges(data,width,initial) {
    let mask=initial;
    for(let pass=0;pass<3;pass++) {
      const next=mask.slice();
      function grow(from,to) {
        if(to<0 || to>=mask.length || next[to]>=250 || data[to*4+3]<30) return;
        const point=to*4,other=from*4;
        const distance=Math.abs(data[point]-data[other])+Math.abs(data[point+1]-data[other+1])+
          Math.abs(data[point+2]-data[other+2]);
        if(distance<23 || (initial[to]>100 && distance<52)) next[to]=255;
      }
      for(let pixel=0;pixel<mask.length;pixel++) {
        if (mask[pixel]<245) continue;
        const x=pixel%width,y=Math.floor(pixel/width);
        if(x%192>0) grow(pixel,pixel-1);
        if(x%192<191 && x+1<width) grow(pixel,pixel+1);
        if(y%192>0) grow(pixel,pixel-width);
        if(y%192<191) grow(pixel,pixel+width);
      }
      mask=next;
    }
    return mask;
  }

  function paintRegion(x,y,cx,cy,rx,ry) {
    return clamp((1-((x-cx)/rx)**2-((y-cy)/ry)**2)*5,0,1);
  }

  function shadeBananaGrip(ink) {
    ink.save();
    ink.globalCompositeOperation='source-atop';
    ink.lineCap='round';
    for (const [row,poses] of bananaGrips.entries()) {
      for (const [column,[x,y]] of poses.entries()) {
        ink.save();
        ink.translate(column*192+x,row*192+y);
        for (const offset of [0,4]) {
          ink.beginPath();
          ink.moveTo(1,5+offset);
          ink.quadraticCurveTo(0,-1+offset,7,offset);
          ink.strokeStyle='#3f471f';
          ink.lineWidth=4.25;
          ink.stroke();
          ink.strokeStyle=offset===0?'#8d994b':'#808b40';
          ink.lineWidth=2.3;
          ink.stroke();
        }
        ink.restore();
      }
    }
    ink.restore();
  }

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

  function skinTint(kind,red,green,blue,x,y,running) {
    const bodyY=y%192, bodyX=x%192;
    const row=Math.floor(y/192),column=Math.floor(x/192);
    const frame=eyeFrames[kind]?.[row]?.[column];
    if (kind==='banana') {
      const [lx,ly,rx,ry]=bananaShins[row][column];
      const face=frame ? Math.max(
        paintRegion(bodyX,bodyY,frame[0]+(row===0?0:6),frame[1]+8,row===0?13:18,18),
        paintRegion(bodyX,bodyY,frame[0]+(row===0?-8:-2),frame[1]+22,10,10)
      ) : 0;
      const arms=Math.max(
        paintRegion(bodyX,bodyY,row===0?69:68,87,16,10),
        paintRegion(bodyX,bodyY,row===0?115:117,86,15,10)
      );
      const legs=Math.max(paintRegion(bodyX,bodyY,lx,ly,10,7),paintRegion(bodyX,bodyY,rx,ry,10,7));
      const warmSkin=clamp(Math.min((red-42)/18,(red*.81-green)/10,(green-blue-1)/8),0,1);
      return Math.max(face,arms,legs)*warmSkin;
    }
    if (kind==='soldier') {
      const [ax,ay,bx,by]=soldierArms[row][column];
      const [lx,ly,rx,ry]=soldierFingers[row][column];
      const [nx,ny]=soldierNecks[row][column];
      const [fx,fy]=frame
        ? [(frame[0]+(frame[2]??frame[0]))/2-(row===0?2:1),frame[1]+10]
        : soldierRearFace[column];
      const cheek=paintRegion(bodyX,bodyY,fx,fy,frame?19:9,frame?17:11);
      const ear=frame?paintRegion(bodyX,bodyY,fx-18,fy-2,9,10):0;
      const face=Math.max(cheek,ear,paintRegion(bodyX,bodyY,nx,ny,11,7));
      const arms=Math.max(paintRegion(bodyX,bodyY,ax,ay,10,9),
        paintRegion(bodyX,bodyY,bx,by,11,9),paintRegion(bodyX,bodyY,bx+15,by-4,8,8));
      const peach=clamp(Math.min((red-(face?59:94))/26,
        (red*(face?.82:.76)-green)/10,(green-blue-3)/13),0,1);
      const fingers=Math.max(paintRegion(bodyX,bodyY,lx,ly,9,6),paintRegion(bodyX,bodyY,rx,ry,6,10));
      const fingerSkin=clamp(Math.min((red-73)/17,(red*.75-green)/8,(blue-red*.29)/13),0,1);
      return Math.max(Math.max(face,arms)*peach,fingers*fingerSkin);
    }
    if (kind==='gummy') {
      const [ax,ay,lx,ly,rx,ry]=gummySkinRegions[row][column];
      const faceX=frame ? (frame[0]+(frame[2]??frame[0]))/2-(row===0?8:4) : 0;
      const face=frame ? paintRegion(bodyX,bodyY,faceX,frame[1]+6,22,17) : 0;
      const body=Math.max(paintRegion(bodyX,bodyY,ax,ay,8,12),
        paintRegion(bodyX,bodyY,lx,ly,11,8),paintRegion(bodyX,bodyY,rx,ry,11,8));
      const peach=clamp(Math.min((red-(face?45:66))/22,(red-green-3)/10,
        (green-red*(face?.33:.43))/9,(green-blue+3)/9),0,1);
      return Math.max(face,body)*peach;
    }
    const eyeGrid=running ? runningEyeFrames[kind] : eyeFrames[kind];
    const baseEye=eyeGrid?.[row]?.[0];
    const poseEye=eyeGrid?.[row]?.[column];
    const dx=poseEye && baseEye ? poseEye[0]-baseEye[0] : 0;
    const dy=poseEye && baseEye ? poseEye[1]-baseEye[1] : 0;
    const regions=(running ? runningSkinRegions[kind] : skinRegions[kind])[row];
    let region=0;
    for(const [index,[cx,cy,rx,ry]] of regions.entries()) {
      // Heads shift with the eye landmarks. The limb regions leave room for the stride.
      region=Math.max(region,paintRegion(bodyX,bodyY,cx+(index===0?dx:0),
        cy+(index===0?dy:0),rx,ry));
    }
    const strideRegions=row===2 && column>0 ? rearStrideRegions[kind]?.[column-1] : null;
    if(strideRegions) {
      for(const [cx,cy,rx,ry] of strideRegions) region=Math.max(region,paintRegion(bodyX,bodyY,cx,cy,rx,ry));
    }
    const warm=Math.min((red-39)/21,(red-green-3)/10,(green-blue+2)/9,
      (green-red*.38)/10,(blue-red*.22)/12);
    const fur=kind==='cat'
      ? Math.min((red-45)/21,(red-blue+8)/12,(green-red*.39)/15)
      : kind==='chuck'
        ? Math.min((red-46)/20,(red-blue+15)/14,(62-(red-green))/15,(48-(green-blue))/12)
        : 0;
    const pale=kind==='vampire'
      ? Math.min((red-72)/22,(green-27)/22,(blue-green+16)/14,(red-green-4)/12) : 0;
    return region*clamp(Math.max(warm,fur,pale),0,1);
  }

  // Glass outlines in source pixels, with the small per-pose shifts in the atlas.
  const robotGlass = [
    {shape:[[112,52],[115,47],[121,44],[127,44],[131,47],[132,54],[132,69],[129,70],[119,68],[114,65],[112,60]],
      offsets:[[0,0],[2,2],[3,5],[3,4]]},
    {shape:[[87,49],[90,43],[95,39],[101,37],[113,39],[121,43],[126,48],[129,55],[128,61],[125,64],
      [115,63],[104,62],[93,58],[88,55]],
      offsets:[[0,0],[-1,2],[-2,6],[-1,4]]}
  ];

  function robotDisplayPixels(data,width,height) {
    const display=new Uint8Array(data.length/4);
    const mask=document.createElement('canvas');
    mask.width=width;
    mask.height=height;
    const ink=mask.getContext('2d');
    for(const [row,{shape,offsets}] of robotGlass.entries()) {
      for(const [column,[dx,dy]] of offsets.entries()) {
        ink.beginPath();
        for(const [index,[x,y]] of shape.entries()) {
          if(index===0) ink.moveTo(column*192+x+dx,row*192+y+dy);
          else ink.lineTo(column*192+x+dx,row*192+y+dy);
        }
        ink.closePath();
        ink.fill();
      }
    }
    const glass=ink.getImageData(0,0,width,height).data;
    for(const [row,poses] of eyeFrames.pizzeria.entries()) {
      for(const [column,[eyeX,eyeY,otherX,otherY]] of poses.entries()) {
        const offsetX=column*192, offsetY=row*192;
        const left=offsetX+eyeX-(row===0?11:20), right=offsetX+otherX+(row===0?12:19);
        const top=offsetY+Math.min(eyeY,otherY)-13, bottom=offsetY+Math.max(eyeY,otherY)+22;
        const queue=[];
        function visit(x,y) {
          if(x<left || x>right || y<top || y>bottom) return;
          const pixel=y*width+x, point=pixel*4;
          if(display[pixel] || data[point+3]<235) return;
          const red=data[point],green=data[point+1],blue=data[point+2];
          if (red>70 || (red>green+7 && red>blue+10)) return;
          display[pixel]=1;
          queue.push(pixel);
        }
        visit(offsetX+eyeX,offsetY+eyeY);
        visit(offsetX+otherX,offsetY+otherY);
        visit(offsetX+Math.floor((eyeX+otherX)/2),offsetY+Math.floor((eyeY+otherY)/2)+5);
        for(let i=0;i<queue.length;i++) {
          const x=queue[i]%width,y=Math.floor(queue[i]/width);
          visit(x-1,y);visit(x+1,y);visit(x,y-1);visit(x,y+1);
        }
      }
    }
    for(let i=0;i<display.length;i++) {
      if(glass[i*4+3]>=128 && data[i*4+3]>=235) display[i]=1;
    }
    return display;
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
    const screen = kind==='pizzeria' ? robotDisplayPixels(data,sheet.width,sheet.height) : null;
    let skinMask;
    if(kind!=='pizzeria') {
      const initial=new Uint8ClampedArray(data.length/4);
      for(let pixel=0;pixel<initial.length;pixel++) {
        const point=pixel*4;
        if(!data[point+3])continue;
        initial[pixel]=255*skinTint(kind,data[point],data[point+1],data[point+2],
          pixel%sheet.width,Math.floor(pixel/sheet.width),running);
      }
      skinMask=fillSkinEdges(data,sheet.width,initial);
    }
    for (let i=0;i<data.length;i+=4) {
      if (!data[i+3]) continue;
      const red=data[i], green=data[i+1], blue=data[i+2];
      const brightness = .21*red+.72*green+.07*blue;
      const skin = (skinMask?.[i/4] ?? 0)/255;
      // Keep the original red, purple and gold wardrobe. Shift warmer skin tones
      // along the original lighting so painted shadows still read on a small sprite.
      data[i] = red+(22+brightness*.47-red)*skin;
      data[i+1] = green+(39+brightness*.84-green)*skin;
      data[i+2] = blue+(14+brightness*.46-blue)*skin;
      if (screen?.[i/4]) {
        data[i]=10+red*.32;
        data[i+1]=112+green*.55;
        data[i+2]=34+blue*.32;
      }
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
    if (kind==='banana') shadeBananaGrip(ink);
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

  // The soldier's side-on idle frame stacks both arms on the near shoulder.
  // Use the three-quarter stance so the pistol and resting glove stay separate.
  function stanceRow(kind,row,walking,vehicle){
    return kind==='soldier' && !walking && !vehicle && row===0 ? 1 : row;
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
    const outfit=isPlayer?window.mayhemPass?.selectedSkin(kind):actor.outfit;
    const dress=image=>!actor.zombie && (outfit==='pass'||outfit==='frost'||outfit==='shop'||window.skinTrios?.find(kind,outfit)) && window.mayhemPass
      ? window.mayhemPass.palette(image,kind,outfit) : image;
    if(kind==='unicorse'){
      const sprite=dress(unicorse.frame(actor,walking));
      ctx.scale(Math.cos(angle)>0?-1:1,1);
      ctx.imageSmoothingEnabled=false;
      if(actor.hit>0)ctx.filter='brightness(1.5)';
      if((teamBattle.active || zombieApocalypse.active()) && !actor.zombie)
        teamBattle.drawOutline(sprite,0,0,40,40,size,-size+4,sideOf(actor));
      ctx.drawImage(sprite,-size/2,-size+4,size,size);
      ctx.restore();
      return;
    }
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
    const sy = (running ? row : turning ? pose-4 : atlasPose!==undefined ? Math.floor(atlasPose/3) : vehicle ? 0 : stanceRow(kind,row,walking,vehicle))*192;
    const flightLift = bat ? 17+2*Math.sin(time*25) : 0;
    const top = -size+(zen ? 6 : 8)*fighterScale+(turning&&pose===4?8:0)-flightLift;
    if ((teamBattle.active || zombieApocalypse.active()) && !actor.zombie) {
      teamBattle.drawOutline(image,sx,sy,192,192,size,top,sideOf(actor));
    }
    const sprite = actor.zombie ? zombieSheet(image,kind,running) :
      dress(image);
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

  return {appearance, draw, muzzle, fighterScale, stanceRow};
})();
