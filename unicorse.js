'use strict';

// Original pixel sprites. Each row starts at the given x offset.
// All four ponies share the same hoof cycle, driven by distance travelled.
const unicorse = (() => {
  const kit = {name:'Unicorse',shot:'rainbowPoop',damage:25,interval:2.5,recharge:12};
  const friends = {
    unicornRed:    {hp:110, speed:88, damage:6, mane:'#ff484e',shade:'#ba254f'},
    unicornBlue:   {hp:40, speed:98, damage:24, mane:'#46b6ff',shade:'#4252cc'},
    unicornYellow: {hp:35, speed:245,damage:6, mane:'#ffe848',shade:'#ef8d23'}
  };
  const ink='#411833';
  function canvas(size){
    const c=document.createElement('canvas');
    c.width=c.height=size;
    c.getContext('2d').imageSmoothingEnabled=false;
    return c;
  }
  // One cell per 2×2 block in the original 86×66 game capture.
  // The right edge of the wing meets scenery in the capture.
  const original=[
    '..xxx',
    '..xwx',
    '..xwwx',
    '..xwwwx.xxxx',
    '...xwwxxxmmxxx......xxxxx',
    '...xwwwxmmmmmxx...xxwwwwx',
    '...xxwwxmmmmmmx..xwwwwwwwx',
    '....xxxxmxxmmmx.xxwwwwwwwx',
    '..xxwwwwxwxmmmx.xwwwwwwxxx',
    '.xwwwwwwwwxmmmxxxwwwxxxx',
    'xwwwwwwwwwxxmmmxwwwwwwwwx',
    'xwwwwxxwwwwxmmmxwwwwwwwwwx',
    'xwwwwwwwwwwxmmmxwwwwwwwxxx',
    '.xxxwwwwwwwxmmxwwwxxxxxx',
    '..xwwwwwwwwxmmxwwwwwwx',
    '..xxxxxxwwwxmxwwwwwwwx',
    '.......xwwwxxwwwwwwwxxxxx',
    '.......xwwwwxwwwwxxxxmmmxx',
    '.......xwwwwwwwwwwxmmmmmmxx',
    '.......xwwwwwwxxxxxmmmmmmmxx',
    '.......xwwwwwwwwwwwxxxmmmmmx',
    '.......xxwwwwwwwwwwwxxxmmmmx',
    '........xwwwwwwwwwwwx.xmmmmx',
    '........xwwwwwwwwwwwx..xmmmxx',
    '.......xxwwwxxxxxwwwwx.xmmmmx',
    '.......xwwwwx...xxwwwx..xmmmx',
    '.......xwwwwx....xwwwx...xxxx',
    '.......xwwwwx....xwwwx',
    '.......xxxxxx....xxxxx'
  ];
  // Diagonal bands wrap around the taper. Shade the left edge of each turn.
  const spiral=['#ff539c','#ff953f','#ffec58','#58ed92','#45cfff','#b773ff'];
  function originalFrame(phase,zombie){
    const c=canvas(40),g=c.getContext('2d'),idle=phase<0;
    const fur=zombie?'#89e970':'#f8f0d2', outline='#4f3148';
    const lift=!idle && phase%4===2?1:0;
    const stride=[[-3,0],[-2,0],[0,0],[2,0],[3,0],[2,2],[0,3],[-2,2]];
    function leg(x,offset,far){
      const [step,up]=stride[(phase+offset)%8];
      for(let y=22-lift;y<=28-up;y++){
        const dx=Math.round(step*Math.max(0,y-22+lift)/(6-up+lift));
        g.fillStyle=outline;g.fillRect(x+dx,y+9,5,1);
        if(y<28-up){
          g.fillStyle=far?(zombie?'#51af52':'#d6b4b6'):fur;
          g.fillRect(x+dx+1,y+9,3,1);
        }
      }
    }
    if(!idle){leg(15,4,true);leg(23,1,true)}
    original.forEach((row,y)=>{
      for(let x=0;x<row.length;x++){
        if(row[x]==='.' || (!idle && y>=25 && x<22))continue;
        const horn=y<=6 && x<=6 && row[x]==='w';
        g.fillStyle=horn?spiral[Math.floor((x+y-4)/1.6)]:
          zombie && y===11 && (x===5||x===6)?'#ffeb29':
          row[x]==='x'?outline:row[x]==='m'?'#af7abe':fur;
        g.fillRect(x+5,y+9-lift,1,1);
        if(horn && row[x-1]==='x'){
          g.fillStyle='#55104738';g.fillRect(x+5,y+9-lift,1,1);
        }
      }
    });
    if(!idle){leg(12,0,false);leg(21,5,false)}
    return c;
  }
  function pony(palette,phase,zombie=false){
    const c=canvas(40), pen=c.getContext('2d');
    const colors={w:zombie?'#89e970':'#fff5df',s:zombie?'#51af52':'#e9bdca',
      m:palette.mane,d:palette.shade,g:'#ffd052',h:'#fff59a',x:ink,p:'#ff91a3',e:zombie?'#ffec25':ink};
    function stamp(x,y,rows){
      for(const [j,row] of rows.entries())for(let i=0;i<row.length;i++){
        const color=colors[row[i]];
        if(color){pen.fillStyle=color;pen.fillRect(x+i,y+j,1,1)}
      }
    }
    const idle=phase<0, bounce=idle?0:phase%4===2?-1:0;
    // Hooves stay on the ground through stance and fold under the body on recovery.
    const stride=[[-3,0],[-2,0],[0,0],[2,0],[3,0],[2,2],[0,3],[-2,2]];
    function leg(x,offset,far){
      const [dx,lift]=idle?[far?2:-1,far?1:0]:stride[(phase+offset)%8];
      const fur=far?'s':'w';
      for(let y=25+bounce;y<=36-lift;y++){
        const bend=lift && y<32 ? 1 : 0;
        const pos=x+Math.round(dx*Math.max(0,(y-28)/(8-lift)))+bend;
        stamp(pos-1,y,['x'+(y>=35-lift?'sss':fur.repeat(3))+'x']);
      }
    }
    leg(17,4,true);leg(28,1,true);
    stamp(27,19+bounce,[
      ' mmmmm','mmmmmmm','mddmmmmmm','d  ddmmmm','     dmmmm','      dmmm','      dmmd','       dmd',idle?'        dd':'       dd']);
    stamp(11,12+bounce,[
      ' wwww',' wwwww',' wwwww',' wwwwww',' wwwwww',' wwwwwww',
      ' wwwwwww',' wwwwwwwwwwwwww',' wwwwwwwwwwwwwwww',' wwwwwwwwwwwwwwwww',
      ' wwwwwwwwwwwwwwwww',' wwwwwwwwwwwwwwwww',' wwwwwwwwwwwwwwwww',
      ' wwwwwwwwwwwwwwwww','  wwwwwwwwwwwwwwws','  swwwwwwwwwwwwwss','   ssssssssssssss']);
    leg(13,0,false);leg(22,5,false);
    stamp(3,3+bounce,[
      '   h','   hg','    hg','    hgg   w','     gg  wwmmm','    wwwwwwwmmmm',
      '   wwwwwwwwmmmmm','  wwwwwwwwwxmmmm','  wwwxxxxwwxmmmd',' wwwxeewexwxmmmd',
      'wwwwxexwexwxmmd','wwwwwwwwwwxmmmd','wpwwwwwwwwxmmd','swwwwwwwwwxmmmd',
      ' ssssswwwwwdmmd','      wwwww dd']);
    // A single arched, happy eye like the little friends in the reference.
    stamp(6,11+bounce,['wwwwwww','wweeeww','wewwwew','wewwwew','wwwwwww']);
    if(zombie)stamp(7,12+bounce,['xeeex','xeeex','xxxxx']);
    const frame=canvas(40),out=frame.getContext('2d');
    for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]])out.drawImage(c,x,y);
    out.globalCompositeOperation='source-in';out.fillStyle=ink;out.fillRect(0,0,40,40);
    out.globalCompositeOperation='source-over';out.drawImage(c,0,0);
    return frame;
  }
  const cycle=draw=>Array.from({length:9},(_,i)=>draw(i-1));
  const heroFrames=cycle(i=>originalFrame(i,false)), undead=cycle(i=>originalFrame(i,true));
  const companions=Object.fromEntries(Object.entries(friends).map(([key,p])=>[key,cycle(i=>pony(p,i))]));
  function frame(actor,walking){
    const frames=companions[actor.pet] || (actor.zombie?undead:heroFrames);
    return frames[walking?1+Math.floor((actor.walkPhase||0)*4/Math.PI)%8:0];
  }
  const poop=canvas(16),p=poop.getContext('2d');
  const bands=['#ff74aa','#fff257','#56e2fc','#c682ff'];
  [[7,10],[7,11],[5,11],[5,12],[3,12],[3,13],[3,13],[1,14],[1,14],[1,14],[1,14],[2,13],[3,12]].forEach(([left,right],y)=>{
    for(let x=left;x<=right;x++){
      const color=bands[Math.min(3,Math.floor((y+(x>10?1:x<6?-1:0))/3.5))];
      p.fillStyle=x===left||x===right||y===0||y===12?ink:color;
      p.fillRect(x,y+2,1,1);
    }
  });
  // Use the same standing sprite as the arena so no scenery from the capture
  // appears behind the wing or tail on hero cards.
  function portrait(){
    const card=canvas(80),g=card.getContext('2d');
    function block(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
    block(0,0,80,80,'#83dcec');
    bands.forEach((color,i)=>{for(let x=0;x<80;x+=2)block(x,4+i*4+Math.floor((80-x)/4),2,4,color)});
    for(const [x,y] of [[0,10],[54,16],[29,4]]){
      block(x,y,26,4,'#fffbe8');block(x+5,y-3,12,4,'#fffbe8');
    }
    block(0,46,80,34,'#75d586');block(0,48,80,3,'#b7ef83');
    for(let i=0;i<42;i++)block((i*31)%80,53+(i*19)%27,3,1,'#50bc81');
    for(const [x,y] of [[8,60],[71,62],[58,73],[22,75],[5,44]]){
      block(x-2,y,5,1,'#fff');block(x,y-2,1,5,'#fff');block(x,y,1,1,'#ff678b');
    }
    block(20,66,40,3,'#429b79');
    g.drawImage(heroFrames[0],1,-9,80,80);
    const sharp=canvas(640);
    sharp.getContext('2d').drawImage(card,0,0,640,640);
    return sharp.toDataURL();
  }
  function unite(owner){
    let i=-1;
    for(const [pet,stats] of Object.entries(friends)){
      const angle=owner.angle+i++*1.15;
      allies.push({pet,owner,side:sideOf(owner),enemy:owner!==player,x:owner.x,y:owner.y,
        r:11,hp:stats.hp,max:stats.hp,angle,launch:.22,fire:0,swing:0});
    }
    sound('pow');
    return kit.recharge;
  }
  return {kit,friends,frame,poop,portrait,unite};
})();
