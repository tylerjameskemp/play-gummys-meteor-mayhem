'use strict';
const combatFeedback=(()=>{
  let labels=[],lastKO=-10,chain=0,lastSound=-1,lastHeal=-1;
  function reset(){
    labels=[];lastKO=-10;chain=0;lastSound=lastHeal=-1;
  }
  function pop(ko){
    if(!audioCtx||audioCtx.state!=='running'||(!ko&&time-lastSound<.09))return;
    lastSound=time;
    (ko?[523,659,988]:[750]).forEach((pitch,i)=>{
      const at=audioCtx.currentTime+i*.062,osc=audioCtx.createOscillator(),gain=audioCtx.createGain();
      osc.type='sine';osc.frequency.setValueAtTime(pitch,at);
      osc.frequency.exponentialRampToValueAtTime(ko?pitch*1.03:330,at+.065);
      gain.gain.setValueAtTime(.042,at);gain.gain.exponentialRampToValueAtTime(.0001,at+(ko?.23:.07));
      osc.connect(gain);gain.connect(audioCtx.destination);osc.start(at);osc.stop(at+.24);
    });
  }
  function hit(actor,amount,ko){
    if(!(amount>0)||(!actor.zombie&&grassAt(actor)>=0))return;
    const recent=labels.find(n=>(n.actor===actor||(actor.brawlId!=null&&n.actor?.brawlId===actor.brawlId))&&time-n.start<.32);
    if(recent){recent.amount+=amount;recent.x=actor.x;recent.y=actor.y;recent.ko=ko}
    else labels.push({actor,x:actor.x,y:actor.y,amount,ko,start:time});
    if(labels.length>22)labels.shift();
    if(ko){
      chain=time-lastKO<3?chain+1:1;lastKO=time;
      if(!friendMatch.guest)shake=Math.max(shake,3);
    }
    pop(ko);
  }
  function heal(){
    if(time-lastHeal<.4)return;
    labels.push({x:player.x+24,y:player.y+18,heal:true,start:time});
    lastHeal=time;
  }
  function text(label,x,y,size,color){
    ctx.font='1000 '+size+'px system-ui';ctx.textAlign='center';ctx.lineJoin='round';
    ctx.lineWidth=size*.18;ctx.strokeStyle='#28143e';ctx.strokeText(label,x,y);
    ctx.fillStyle=color;ctx.fillText(label,x,y);
  }
  function draw(){
    if(!player||state!=='playing')return;
    ctx.save();
    labels=labels.filter(n=>time-n.start<.8);
    for(const n of labels){
      const age=(time-n.start)/.8;
      ctx.globalAlpha=Math.min(1,(1-age)*4);
      if(n.ko&&age<.65){
        for(let i=0;i<10;i++){
          const a=i*Math.PI/5,r=24+age*74;
          ctx.fillStyle=['#fff789','#f953ae','#5ef5ff'][i%3];
          ctx.fillRect(n.x+r*Math.cos(a),n.y-26+r*Math.sin(a),6,6);
        }
      }
      text(n.heal?'+':String(Math.max(1,Math.round(n.amount))),n.x,n.y-78-age*38,
        (n.heal?26:n.ko?25:19)+4*Math.sin(age*Math.PI),n.heal?'#65ff96':n.ko?'#ffdb4b':'#fffbe2');
    }
    ctx.globalAlpha=1;
    if(player.hp>0&&player.hp<=player.max*.25){
      ctx.save();ctx.setTransform(1,0,0,1,0,0);
      const w=canvas.width,h=canvas.height;
      const edge=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.hypot(w,h)/2);
      edge.addColorStop(.63,'#ff144000');edge.addColorStop(1,'#ff1440');
      ctx.globalAlpha=.28+.09*Math.sin(time*5);ctx.fillStyle=edge;ctx.fillRect(0,0,w,h);ctx.restore();
    }
    if(time-lastKO<1.05){
      ctx.setTransform(1,0,0,1,0,0);
      ctx.globalAlpha=Math.min(1,(1.05-time+lastKO)*5);
      text(['','KO!','DOUBLE KO!','TRIPLE KO!'][chain]||chain+' KOs!',canvas.width/2,canvas.height*.29,
        Math.min(canvas.width*.068,canvas.height*.055),'#ffe665');
    }
    ctx.restore();
  }
  return {reset,draw,hit,heal};
})();
