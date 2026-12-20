'use strict';

// Capture the firing mode at launch, even if the hero switches weapons in flight.
const projectileArt = (() => {
  function weapon(kind,actor,damage,rapid){
    switch(kind){
      case 'gummy':return 'candy';
      case 'soldier':return damage===10?'pistol':'mech';
      case 'tank':return damage===4?'sidearm':rapid?'rapid':'shell';
      case 'cat':return 'paw';
      case 'army':return 'star';
      case 'dude':return 'crown';
      default:if(!kind && actor.owner)return damage===5?'scout':'rapid';
    }
  }
  const inks={candy:'#ff498d',pistol:'#ffae32',mech:'#2deaff',sidearm:'#89f252',
    rapid:'#ff5e18',shell:'#ffac26',paw:'#ffe27d',star:'#91ff9f',scout:'#d7ff75',crown:'#cf79ff'};
  const atlas=new Image();
  atlas.src='fighter-art/weapon-shots.png';
  // Atlas crop in pixels, followed by the visual width in world units.
  // Projectile collision radii are independent of the decorative fins and wrappers.
  const frames={
    candy:[38,36,488,244,25], paw:[578,86,512,162,33],
    pistol:[54,351,462,185,20], mech:[593,307,490,264,26],
    shell:[36,600,490,211,28], rapid:[591,605,499,198,24],
    sidearm:[54,863,457,185,22], star:[678,808,293,267,19],
    scout:[133,1087,284,277,15], crown:[603,1076,436,308,29]
  };

  function draw(c,b,giant=false){
    const id=giant?'crown':b.weapon;
    if(!frames[id] || !atlas.naturalWidth)return false;
    const [sx,sy,sw,sh,w]=frames[id];
    const width=giant?58:w,height=width*sh/sw;
    const angle=Math.atan2(b.vy,b.vx),life=b.life??b.t??0;
    const ink=b.enemy?'#ff6248':inks[id];
    c.save();
    c.translate(b.x,b.y);
    c.rotate(angle);
    const length=width*.5+18;
    const tail=c.createLinearGradient(-length,0,0,0);
    tail.addColorStop(0,ink+'00');
    tail.addColorStop(.68,ink+'cc');
    tail.addColorStop(1,'#fffce9');
    c.fillStyle=tail;
    c.beginPath();c.moveTo(-length,0);c.lineTo(0,-3);c.lineTo(0,3);c.fill();
    if(id==='crown')c.rotate(-angle+.14*Math.sin(life*10));
    if(id==='star'||id==='scout')c.rotate(life*6);
    if(id==='candy')c.rotate(life*8);
    c.imageSmoothingEnabled=true;
    c.imageSmoothingQuality='high';
    c.drawImage(atlas,sx,sy,sw,sh,-width/2,-height/2,width,height);
    c.restore();
    return true;
  }
  const snacks=new Image(),specials=new Image();
  snacks.src='fighter-art/snack-shots.png';
  specials.src='fighter-art/special-shots.png';
  // Coordinates include a small transparent gutter to keep neighboring objects out.
  const items={
    gumdrop:[snacks,4,8,301,299,15],mint:[snacks,323,10,296,297,15],
    jawbreaker:[snacks,633,10,294,297,23],peppermint:[snacks,945,10,299,297,19],
    pizza:[snacks,3,321,310,306,38],banana:[snacks,314,316,310,300,30],
    almond:[snacks,648,325,268,289,17],shard:[snacks,942,325,268,288,12],
    cheese:[snacks,8,637,305,296,24],cash:[snacks,316,642,310,275,26],
    suitcase:[snacks,630,634,309,296,39],rainbowPoop:[snacks,948,630,298,304,30],
    mathBook:[snacks,6,941,311,309,25],englishBook:[snacks,323,940,306,308,25],
    microphone:[snacks,655,938,264,310,23],camera:[snacks,941,970,309,262,25],
    glassShard:[specials,4,65,305,200,29],glassWindow:[specials,323,14,288,292,40],
    brush:[specials,636,15,302,293,29],paintBomb:[specials,966,0,274,311,31],
    bear:[specials,35,317,239,307,36],rocket:[specials,317,371,307,206,36],
    gold:[specials,632,404,304,134,24],aqua:[specials,946,404,302,134,24],
    goldBomb:[specials,26,628,261,307,22],aquaBomb:[specials,342,628,258,307,22],
    grenade:[specials,653,628,261,307,22],signal:[specials,966,628,263,307,22],
    pad:[specials,0,978,314,254,26],control:[specials,318,944,306,300,34],
    airBomb:[specials,632,995,306,199,24],commandWave:[specials,980,949,264,300,29]
  };
  function icon(c,id,x=0,y=0,angle=0,width){
    const frame=items[id];
    if(!frame||!frame[0].naturalWidth)return false;
    const [sheet,sx,sy,sw,sh,w]=frame;
    width=width||w;
    const height=width*sh/sw;
    c.save();c.translate(x,y);c.rotate(angle);
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    c.drawImage(sheet,sx,sy,sw,sh,-width/2,-height/2,width,height);
    c.restore();
    return true;
  }
  function shot(c,b){
    if(b.bobType==='stare')return false;
    if(b.weapon)return draw(c,b);
    let id=b.snack||b.prize||b.bobType;
    if(b.rocket)id='rocket';
    else if(b.hankRound)id=b.color==='#ffe369'?'gold':'aqua';
    else if(b.control)id='control';
    else if(b.padIndex!==undefined)id='pad';
    else if(id==='gumdrop'&&b.color==='#64e1aa')id='mint';
    if(!items[id])return false;
    const a=Math.atan2(b.vy,b.vx),life=b.life??0;
    let tilt=.15*Math.sin(life*10);
    switch(id){
      case 'rocket':case 'gold':case 'aqua':case 'glassShard':case 'commandWave':tilt=a;break;
      case 'brush':case 'microphone':case 'almond':case 'shard':tilt=a+Math.PI/4;break;
      case 'pizza':case 'banana':case 'peppermint':case 'jawbreaker':
      case 'cheese':case 'cash':case 'glassWindow':tilt=life*5;break;
    }
    if(id==='rocket'||id==='pad'||id==='control'||id==='gold'||id==='aqua'){
      c.save();c.translate(b.x,b.y);c.rotate(a);
      const trail=c.createLinearGradient(-33,0,0,0);
      trail.addColorStop(0,'transparent');trail.addColorStop(1,id==='rocket'?'#ffad36':b.color||'#86fff3');
      c.fillStyle=trail;c.fillRect(-33,-2,30,4);c.restore();
    }
    return icon(c,id,b.x,b.y,tilt);
  }
  return {weapon,draw,atlas,shot,icon,items};
})();
