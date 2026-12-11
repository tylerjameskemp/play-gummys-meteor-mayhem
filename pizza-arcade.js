'use strict';

const pizzaArcade = (() => {
  const width = 1600, height = 1000;
  function load(file) {
    const image = new Image();
    image.src = 'arcade-art/' + file;
    return image;
  }

  const floorArt = load('arcade-floor.jpg');
  // A fighter stands about 60 world units tall. Cabinet tops are just above head height.
  // Each size drives both the drawing and its gameplay footprint.
  const fixtures = {
    cabinet: [46, 75], claw: [49, 78], booth: [100, 71],
    counter: [112, 77], divider: [85, 29], 'ball-pit': [132, 92]
  };
  const art = Object.fromEntries(Object.keys(fixtures).map(key => [key,load(key+'.webp')]));
  const furniture = [], walls = [];
  function furnish(kind, centers) {
    const [w,h] = fixtures[kind];
    for (const [cx,cy] of centers) {
      const bounds = [cx-w/2,cy-h/2,w,h];
      furniture.push({kind,bounds});
      if (kind !== 'ball-pit') walls.push(bounds);
    }
  }

  // Cabinet banks border open aisles. The dining booths face onto the tiled edges.
  furnish('cabinet', [
    [305,228],[357,228],[409,228], [640,220],[692,220],
    [1145,185],[1197,185],[1249,185], [250,474],[302,474],
    [700,660],[752,660], [1192,555],[1244,555],[1296,555],
    [445,790],[497,790],[549,790], [1040,817],[1092,817]
  ]);
  furnish('claw', [[470,228],[1380,185],[365,474],[818,660],[1358,555],[609,790],[1154,817]]);
  furnish('booth', [
    [100,102],[225,102],[350,102],[135,342],[135,668],
    [1485,356],[1485,676],[1290,910],[1420,910],[145,903],[275,903]
  ]);
  furnish('counter', [[667,83],[781,83],[895,83],[1490,87],[595,920],[709,920]]);
  furnish('divider', [
    [550,335],[637,335],[412,602],[499,602],[1010,461],
    [977,675],[1064,675],[230,770],[1340,730]
  ]);
  furnish('ball-pit', [[903,275]]);
  const pitOuter = furniture[furniture.length-1].bounds;
  const pit = [pitOuter[0]+6,pitOuter[1]+6,pitOuter[2]-12,pitOuter[3]-14];

  let room;
  const gamepadColors = ['#a46ded','#81e6e4','#ffc555','#fc7688','#6baef2'];

  function ready() {
    return floorArt.complete && floorArt.naturalWidth>0 &&
      Object.values(art).every(image => image.complete && image.naturalWidth>0);
  }

  function floor() {
    if (!room) {
      room = document.createElement('canvas');
      room.width = width; room.height = height;
      const paint = room.getContext('2d');
      paint.drawImage(floorArt,0,0,width,height);
      paint.shadowColor = 'rgba(43,18,45,.48)';
      paint.shadowOffsetX = 3; paint.shadowOffsetY = 5; paint.shadowBlur = 4;
      for (const [i,{kind,bounds}] of furniture.entries()) {
        const [x,y,w,h] = bounds;
        paint.save();
        if (kind === 'cabinet') paint.filter = ['none','hue-rotate(40deg)','hue-rotate(-58deg)'][i%3];
        if (kind === 'cabinet' && x > width/2) {
          paint.translate(x+w,y);
          paint.scale(-1,1);
          paint.drawImage(art[kind],0,0,w,h);
        } else paint.drawImage(art[kind],x,y,w,h);
        paint.restore();
      }
    }
    ctx.fillStyle='#422c39';
    ctx.fillRect(-map.width,-map.height,map.width*3,map.height*3);
    ctx.drawImage(room,0,0,map.width,map.height);
    if (!player) return;
    for (const actor of [player,...enemies,...allies]) {
      const age=time-(actor.lastWalk??-10);
      if (age>.35 || grassAt(actor)!==0) continue;
      // Shift narrow strips of the painted balls, fading the ripple toward its edge.
      const [x,y,w,h]=map.grass[0], sx=room.width/map.width, sy=room.height/map.height;
      const top=Math.max(y,actor.y-24), bottom=Math.min(y+h,actor.y+28);
      ctx.save();
      ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
      for(let row=top;row<bottom;row+=3) {
        const reach=32*Math.sqrt(Math.max(0,1-((row-actor.y)/30)**2));
        const left=Math.max(x,actor.x-reach), right=Math.min(x+w,actor.x+reach);
        if(right<=left)continue;
        const offset=Math.sin(time*12+row*.15)*2.6*(1-age/.35);
        ctx.drawImage(room,left*sx,row*sy,(right-left)*sx,3*sy,left+offset,row,right-left,3);
      }
      ctx.restore();
    }
  }

  function drawController(b, giant=false) {
    const color=b.dude?'#a45bff':b.control?'#cf83ff':gamepadColors[b.padIndex%5];
    const angle=Math.atan2(b.vy,b.vx);
    ctx.save();
    ctx.translate(b.x,b.y);ctx.rotate(angle);
    const trail=ctx.createLinearGradient(-30,0,-3,0);
    trail.addColorStop(0,'transparent');trail.addColorStop(1,color);
    ctx.fillStyle=trail;ctx.fillRect(-30,-1.5,27,3);
    ctx.rotate(-angle+.16*Math.sin((b.life??b.t)*13));
    if(giant)ctx.scale(2.1,2.1);
    if(b.control)ctx.scale(1.35,1.35);
    ctx.fillStyle=color;ctx.strokeStyle='#342849';ctx.lineWidth=1.4;
    ctx.beginPath();ctx.moveTo(-6,-5);ctx.quadraticCurveTo(-11,-6,-12,4);
    ctx.quadraticCurveTo(-13,11,-7,7);ctx.lineTo(-3,3);ctx.lineTo(4,3);
    ctx.lineTo(8,7);ctx.quadraticCurveTo(14,11,12,3);
    ctx.quadraticCurveTo(11,-6,7,-5);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#282641';ctx.fillRect(-9,-1,6,2);ctx.fillRect(-7,-3,2,6);
    if(b.dude){ctx.fillStyle='#ffdb64';ctx.beginPath();ctx.moveTo(-2,-3);ctx.lineTo(-1,-2);ctx.lineTo(0,-4);ctx.lineTo(1,-2);ctx.lineTo(2,-3);ctx.lineTo(1.5,-.5);ctx.lineTo(-1.5,-.5);ctx.fill()}
    circle(6,-1,1.6,'#feec96');circle(9,1,1.3,'#c53b72');
    ctx.restore();
  }

  return {ready, floor, walls, pit, drawController};
})();
