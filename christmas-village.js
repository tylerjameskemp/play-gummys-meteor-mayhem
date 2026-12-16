'use strict';
const christmasVillage = (() => {
  const calendar = new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'numeric',day:'numeric'});
  function season(now = Date.now()) {
    const [month,day,year] = calendar.format(now).split('/').map(Number);
    return month === 12 && day <= 26 ? year : 0;
  }
  // Keep the same world coordinates for the art tour and the playable arena.
  const walls = [
    // Outer cottages and market stalls, clockwise from the north-west.
    [0,0,341,218],[57,213,135,30],[493,0,538,152],[558,147,94,27],
    [1147,0,389,191],[1250,186,286,49],[1337,220,142,32],
    [1305,324,231,328],[1294,538,54,72],
    [1245,750,291,274],[1310,724,190,49],
    [503,846,511,178],[680,827,155,42],[0,759,316,265],[179,811,164,75],
    [0,319,217,341],[191,525,64,80],
    // Stepped outlines around the three inner roofs, the sleigh and the tree.
    [449,271,138,132],[494,250,121,95],[463,381,62,40],[583,301,53,48],
    [941,264,135,138],[906,298,46,55],[992,392,68,32],
    [450,600,152,90],[489,557,73,57],[482,681,79,39],
    [965,614,106,84],[690,457,157,115],[715,413,106,54],[715,564,106,24],
    // Candy cane lights have solid bases, leaving the snow lanes open.
    ...[[370,154],[606,163],[1173,149],[241,456],[1293,456],[674,351],[1010,489],
        [603,729],[941,726],[368,892],[601,892],[927,894],[1170,895]].map(([x,y])=>[x-10,y-14,20,23])
  ];
  const arena={name:'Abandoned Christmas Village',sub:'CHRISTMAS EVENT',icon:'🎄',width:1536,height:1024,
    viewFraction:.16,ground:'#aabbe4',walls,
    grass:[[418,433,98,43],[418,543,97,30],[1030,438,92,38],[1032,544,84,34],[625,715,93,43],[813,716,103,40],[616,250,98,39],[821,251,90,37],[584,388,70,54],[873,393,65,53],[589,570,66,54],[884,575,65,55]]};
  const gates=[[395,45],[1094,46],[54,274],[1480,282],[55,700],[1465,699],[437,960],[1094,968]];
  const spawns=[[767,681],[689,665],[845,665],[740,764],[800,763],[756,619],[792,634],[702,629],[860,687],[777,795]];
  // Paint each patch once. The individual rows also draw in front of a hiding fighter.
  const patches = new Map();
  const grass = new Image();
  grass.onload = () => patches.clear();
  grass.src = 'backyard-art/grass.png';
  function drawTufts(c,w,random,front) {
    if (!grass.naturalWidth) return;
    const count=Math.ceil(w/14);
    for(let i=0;i<count;i++){
      const height=(front?14:22)+random()*6;
      const width=w/count*(front?1.8:2.1);
      c.save();
      c.translate((i+.5)*w/count+random()*3-1.5,random()*3+(front?2:0));
      c.scale(random()<.5?-1:1,1);
      c.drawImage(grass,-width/2,-height,width,height);
      c.restore();
    }
  }
  function paintPatch(rect) {
    const [x,y,w,h]=rect, rows=[];
    let seed=x*1024+y;
    function random(){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    }
    const count=Math.ceil(h/18);
    for(let r=0;r<count;r++){
      const layer=document.createElement('canvas');
      layer.width=(w+32)*2;layer.height=116;
      const c=layer.getContext('2d');
      c.scale(2,2);c.translate(16,48);
      const base=y+(r+1)*h/count-3;
      drawTufts(c,w,random,false);
      const across=Math.max(3,Math.round(w/20));
      for(let i=0;i<across;i++){
        const height=27+random()*8-r*1.5;
        c.save();c.translate((i+.5)*w/across+random()*4-2,random()*4-2);
        c.rotate((random()-.5)*.47);c.scale(random()<.5?-1:1,1);
        c.beginPath();c.moveTo(-4,-7);c.lineTo(-4,-height);
        c.arc(1,-height,5,Math.PI,Math.PI*2);c.lineTo(6,-height+2);
        c.lineCap='round';
        c.strokeStyle='#54203f';c.lineWidth=8;c.stroke();
        const red=c.createLinearGradient(-7,0,-1,0);
        red.addColorStop(0,'#9e1638');red.addColorStop(.38,'#ff4556');red.addColorStop(1,'#b80828');
        c.strokeStyle=red;c.lineWidth=6;c.stroke();
        c.lineCap='butt';c.setLineDash([4,5]);c.strokeStyle='#fff9ed';c.stroke();
        c.setLineDash([]);c.translate(-1.2,0);c.strokeStyle='#ffffff70';c.lineWidth=1.3;c.stroke();
        c.restore();
      }
      drawTufts(c,w,random,true);
      rows.push({layer,base});
    }
    patches.set(rect,rows);
    return rows;
  }
  function drawCanes(ink,actor) {
    for(const rect of arena.grass){
      const [x,y,w,h]=rect;
      if(actor && (actor.x<=x || actor.x>=x+w || actor.y<=y || actor.y>=y+h))continue;
      if(!actor){
        ink.save();
        ink.translate(x+w/2,y+h-1);
        ink.scale(w*.64,12);
        const shade=ink.createRadialGradient(0,0,0,0,0,1);
        shade.addColorStop(0,'rgba(32,38,91,.42)');
        shade.addColorStop(1,'rgba(32,38,91,0)');
        ink.fillStyle=shade;
        ink.fillRect(-1,-1,2,2);
        ink.restore();
      }
      const rows=patches.get(rect) || paintPatch(rect);
      for(const {layer,base} of rows){
        if(actor && base<actor.y-4)continue;
        ink.drawImage(layer,x-16,base-48,w+32,58);
      }
    }
  }
  return {arena,gates,spawns,season,drawCanes};
})();
