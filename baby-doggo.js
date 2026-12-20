'use strict';

const babyDoggo=(()=>{
  const kit={name:'Baby Doggo',damage:10,interval:.75,recharge:12};
  const poses=new Image(),toys=new Image();
  poses.src='fighter-art/doggo.png';
  toys.src='fighter-art/doggo-toys.png';
  // Bone first, followed by the eight different toys in a fan.
  const frames=[
    [10,85,431,254,29],[449,20,366,368,19],[870,11,372,386,23],
    [0,481,438,241,29],[440,423,381,371,25],[854,405,380,402,23],
    [10,821,419,420,22],[450,806,368,439,21],[826,820,423,419,22]
  ];
  function toss(actor,burst){
    actor.lastThrow=time;
    const count=burst?frames.length-1:1;
    for(let i=0;i<count;i++){
      const angle=actor.angle+(i-(count-1)/2)*.11;
      const b=shoot(actor,angle,actor!==player,kit.damage);
      b.dogToy=burst?i+1:0;
      b.radius=burst?8:6;
      b.color=burst?'#ffc448':'#fff3d1';
    }
    return burst?kit.recharge:kit.interval;
  }
  function drawToy(b){
    if(!toys.naturalWidth)return false;
    const [x,y,w,h,size]=frames[b.dogToy];
    const height=h*size/w;
    ctx.save();ctx.translate(b.x,b.y);
    ctx.rotate(Math.atan2(b.vy,b.vx));
    const streak=ctx.createLinearGradient(-27,0,0,0);
    streak.addColorStop(0,'transparent');streak.addColorStop(1,b.enemy?'#ff7953':'#ffedbb');
    ctx.fillStyle=streak;ctx.fillRect(-27,-2,27,4);
    ctx.rotate(b.life*(b.dogToy?6:12));
    ctx.drawImage(toys,x,y,w,h,-size/2,-height/2,size,height);
    ctx.restore();return true;
  }
  function paint(canvas) {
    const image=window.heroCostumes.sheet('doggo',canvas.dataset.outfit,poses);
    if(!image.naturalWidth){
      image.addEventListener('load',()=>{if(canvas.dataset.kind==='doggo')paint(canvas)},{once:true});
      return;
    }
    canvas.width=canvas.height=362;
    canvas.getContext('2d').drawImage(image,0,362,362,362,0,0,362,362);
  }
  function draw(actor,isPlayer) {
    const outfit=isPlayer?window.mayhemPass?.selectedSkin('doggo'):actor.outfit;
    const costume=window.heroCostumes.sheet('doggo',outfit,poses);
    if(!poses.naturalWidth)return;
    const throwing=time-(actor.lastThrow??-1)<.19;
    const walking=time-(actor.lastWalk??-1)<.12;
    const angle=walking&&!throwing?actor.walkAngle??actor.angle:actor.angle;
    const row=Math.sin(angle)<-.42?2:Math.sin(angle)>.42?1:0;
    const phase=actor.walkPhase||0;
    const col=throwing?3:walking?[1,0,2,0][Math.floor(phase*2/Math.PI)%4]:0;
    ctx.save();ctx.translate(actor.x,actor.y);
    ctx.fillStyle='#1d173b55';ctx.beginPath();ctx.ellipse(0,2,19,6,0,0,TAU);ctx.fill();
    if(Math.cos(angle)<0)ctx.scale(-1,1);
    const lift=walking?Math.abs(Math.sin(phase))*3:0;
    ctx.drawImage(costume.naturalWidth?costume:poses,col*362,row*362,362,362,-33,-60-lift,66,66);
    ctx.restore();
  }
  return {kit,toss,drawToy,paint,draw};
})();
