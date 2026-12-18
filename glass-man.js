'use strict';
const glassMan=(()=>{
  const kit={name:'Glass Man',shot:'glassShard',damage:10,interval:2,recharge:12,windowDamage:50};
  const hats={classic:['#632b15','#e69046','#321912'],frost:['#152d63','#4bcfff','#e4ffff'],
    pass:['#2b1353','#933ee6','#ffdc55'],shop:['#440934','#ef2162','#fff772'],
    mint:['#093034','#00c493','#fff580'],honey:['#7b2914','#ffab1c','#fffbd5'],
    pearl:['#657188','#ffffff','#332448'],rose:['#691759','#ff89c2','#f3fbff'],ember:['#460d1c','#e64113','#ffc84e']};
  const names={mint:'Mint Mist',honey:'Honeycomb',pearl:'Pearl',rose:'Rose Quartz',ember:'Ember'};
  const cache=new Map();
  function surface(size){
    const c=document.createElement('canvas');c.width=c.height=size;return c;
  }
  function shape(g,path,fill,stroke,width=2){
    g.beginPath();
    for(const [op,...args] of path)g[op](...args);
    if(fill){g.fillStyle=fill;g.fill()}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
  }
  function hat(g,id){
    const [dark,light,band]=hats[id]||hats.classic;
    g.save();g.translate(193,94);g.rotate(-.11);
    const felt=g.createLinearGradient(-80,-50,70,0);
    felt.addColorStop(0,dark);felt.addColorStop(.5,light);felt.addColorStop(1,dark);
    g.beginPath();g.ellipse(0,1,105,19,0,0,Math.PI*2);g.fillStyle=dark;g.fill();
    shape(g,[['moveTo',-71,-3],['quadraticCurveTo',-61,-87,-27,-72],['quadraticCurveTo',0,-60,29,-74],['quadraticCurveTo',62,-87,72,-3],['closePath']],felt,'#341c22',4);
    shape(g,[['moveTo',-67,-27],['quadraticCurveTo',0,-15,67,-32],['lineTo',72,-8],['quadraticCurveTo',0,8,-71,-5]],band,'#281528',2);
    shape(g,[['moveTo',-111,-11],['bezierCurveTo',-48,10,40,-39,110,-11],['bezierCurveTo',77,-15,-63,45,-111,-11]],felt,'#321a20',4);
    g.restore();
  }
  // Keep the original coordinates for the stage. Frame just the square
  // illustration for the roster, profile and unlock screens.
  const portrait=document.querySelector('[data-hero="glass"] .roster-portrait');
  const card=new Image();
  card.onload=()=>{
    const square=surface(980);
    square.getContext('2d').drawImage(card,137,15,980,980,0,0,980,980);
    try{
      const url=square.toDataURL('image/jpeg',.97);
      for(const img of document.images)if(img.src===card.src)img.src=url;
      portrait.src=url;
    }catch(error){
      if(error.name!=='SecurityError')throw error;
    }
  };
  card.src=portrait.src;
  // Trace the approved 1254px card in its native coordinates. Keep the
  // reflections inside the glass and let the lobby show between the limbs.
  const crown='M364 258 L365 235 Q385 70 502 86 C590 90 594 0 701 148 L714 156 L730 190';
  const outline=crown+`
    C855 152 930 213 835 290 C896 429 762 502 679 515
    C722 520 746 550 800 566 Q836 557 866 536
    C865 490 893 449 930 468 L908 400 L1050 337 L977 465
    Q1022 481 1008 531 Q1013 558 985 583 Q967 628 903 608
    Q811 655 735 601 Q744 648 720 677 Q780 715 830 799 L842 811
    C933 811 985 875 980 931 C978 978 681 962 680 918
    Q679 885 696 854 Q693 778 651 729 Q593 745 536 730
    Q501 770 489 855 Q506 887 502 920 C495 958 228 977 236 917
    Q247 822 357 813 L369 799 Q419 714 463 680 Q429 630 469 573
    C330 579 281 531 240 436 Q186 361 251 295 L258 291 Q274 257 364 258 Z
    M322 414 Q336 400 338 374 L389 386 Q404 466 502 505
    Q358 510 322 414 Z`;
  function body(id,zombie=false){

    if(!card.naturalWidth)return null;
    if(!Object.hasOwn(hats,id))id='classic';
    const key=id+(zombie?'-gas':'');
    if(cache.has(key))return cache.get(key);
    const c=surface(800),g=c.getContext('2d');
    g.setTransform(.84,0,0,.84,-128,-15);
    g.clip(new Path2D(outline),'evenodd');
    g.imageSmoothingQuality='high';
    g.drawImage(card,0,0,1254,1254);
    if(id!=='classic'){
      const [,light,band]=hats[id];
      g.save();
      g.clip(new Path2D(crown+' Q918 138 835 290 L756 205 C622 260 541 351 396 302 L351 287 L281 289 L256 293 L258 265 Z'));
      g.globalCompositeOperation='color';g.fillStyle=light;g.fillRect(240,45,660,280);
      g.fillStyle=band;g.globalAlpha=.68;g.globalCompositeOperation='source-over';
      g.fill(new Path2D('M364 257 L365 234 Q441 161 648 138 L699 149 L730 190 C571 207 470 253 364 257'));
      g.restore();
    }
    if(zombie){
      g.globalCompositeOperation='color';g.fillStyle='#7fde27';g.fillRect(200,40,880,940);
      g.fillStyle='#ffdb00';g.fillRect(523,310,65,85);g.fillRect(696,277,60,86);
    }
    cache.set(key,c);return c;
  }
  function paint(canvas,id,size){
    const art=body(id);
    if(!art){

      card.addEventListener('load',()=>{
        if(canvas.isConnected && (!canvas.dataset.kind||canvas.dataset.kind==='glass'))paint(canvas,id,size);
      },{once:true});
      return;
    }
    canvas.width=canvas.height=size;
    canvas.getContext('2d').drawImage(art,0,0,size,size);
  }
  function draw(actor,isPlayer){
    const id=isPlayer?window.mayhemPass?.selectedSkin('glass'):actor.outfit;
    const walking=time-(actor.lastWalk??-1)<.12;
    const phase=actor.walkPhase||0;
    ctx.save();ctx.translate(actor.x,actor.y+(walking?2*Math.sin(phase*2):0));
    const zombieArt=actor.zombie&&body(id,true);
    if(zombieArt)ctx.drawImage(zombieArt,-35,-67,70,70);
    else{
      ctx.translate(0,-26);ctx.scale(Math.cos(actor.angle)<0?-.16:.16,.16);
      ctx.rotate(walking?.09*Math.sin(phase):0);
      ctx.translate(-193,-94);hat(ctx,id);
    }
    ctx.restore();
  }
  function drawShot(b){
    ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx));
    if(b.snack==='glassWindow'){
      ctx.rotate(time*5);
      ctx.fillStyle='#63ddffbf';ctx.fillRect(-17,-19,34,38);
      ctx.strokeStyle='#153465';ctx.lineWidth=6;ctx.strokeRect(-17,-19,34,38);
      ctx.strokeStyle='#fff3be';ctx.lineWidth=3;ctx.strokeRect(-17,-19,34,38);
      ctx.fillStyle='#fff3be';ctx.fillRect(-1,-19,2,38);ctx.fillRect(-17,-1,34,2);
      shape(ctx,[['moveTo',-14,-5],['lineTo',-5,-15],['moveTo',5,14],['lineTo',14,4]],null,'white',3);
    }else{
      shape(ctx,[['moveTo',16,0],['lineTo',-8,-6],['lineTo',-13,5],['closePath']], '#74e9ff','#164679',2);
      shape(ctx,[['moveTo',13,0],['lineTo',-8,-4],['lineTo',-5,1]],'#fff');
    }
    ctx.restore();
  }
  return {kit,names,paint,draw,drawShot};
})();
