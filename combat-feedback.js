'use strict';
const combatFeedback=(()=>{
  let bestChain=0;
  let labels=[],lastKO=-10,chain=0,lastSound=-1,lastHeal=-1;
  function reset(){
    window.mayhemPass?.reset();
    bestChain=0;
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
    if(amount>0)window.mayhemPass?.hit(ko);
    if(!(amount>0)||(!actor.zombie&&grassAt(actor)>=0))return;
    const recent=labels.find(n=>(n.actor===actor||(actor.brawlId!=null&&n.actor?.brawlId===actor.brawlId))&&time-n.start<.32);
    if(recent){recent.amount+=amount;recent.x=actor.x;recent.y=actor.y;recent.ko=ko}
    else labels.push({actor,x:actor.x,y:actor.y,amount,ko,start:time});
    if(labels.length>22)labels.shift();
    if(ko){
      chain=time-lastKO<3?chain+1:1;lastKO=time;
      bestChain=Math.max(bestChain,chain);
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
  function chime(notes){
    try{
      audioCtx??=new (window.AudioContext||window.webkitAudioContext)();
      if(audioCtx.state==='suspended')audioCtx.resume();
      notes.forEach((freq,i)=>{
        const start=audioCtx.currentTime+i*.095;
        const tone=audioCtx.createOscillator(),gain=audioCtx.createGain();
        tone.frequency.value=freq;
        gain.gain.setValueAtTime(0,start);
        gain.gain.linearRampToValueAtTime(.055,start+.01);
        gain.gain.exponentialRampToValueAtTime(.0001,start+.42);
        tone.connect(gain);gain.connect(audioCtx.destination);
        tone.start(start);tone.stop(start+.44);
      });
    }catch{} // Audio may be unavailable before the first gesture.
  }
  function celebrate(anchor,win=false){
    chime(win?[392,523,659,784,1047]:[659,880,1047,1319]);
    if(!anchor.animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const box=anchor.getBoundingClientRect();
    const x=box.left+box.width/2,y=box.top+box.height/2;
    anchor.animate([{scale:'.82'},{scale:'1.08',offset:.55},{scale:'1'}],{duration:420});
    const burst=document.createElement('div');
    burst.className='candy-burst';
    burst.setAttribute('aria-hidden','true');
    document.body.append(burst);
    const reach=Math.min(innerWidth*.46,innerHeight*.51);
    for(let i=0;i<(win?36:22);i++){
      const piece=document.createElement('i');
      piece.style.backgroundColor=['#ff4185','#ffdf52','#50ffe6','#fffced','#b98aff'][i%5];
      burst.append(piece);
      const angle=i*2.4, radius=reach*(.56+.42*Math.sin(i*7)**2);
      const dx=radius*Math.cos(angle),dy=radius*Math.sin(angle);
      const frames=Array.from({length:13},(_,j)=>{
        const t=j/12;
        const px=x+dx*t,py=y+(dy-reach*.76)*t+reach*1.35*t*t;
        return {transform:'translate('+px+'px,'+py+'px) rotate('+(i*41+t*530)+'deg)',opacity:Math.min(1,4*(1-t))};
      });
      piece.animate(frames,{duration:900+i%6*75,fill:'forwards'});
    }
    setTimeout(()=>burst.remove(),1400);
  }
  function result(win){
    const medal=$('#matchMedal');
    medal.hidden=!win&&bestChain<2;
    medal.textContent=bestChain>=2?'⚡ BEST STREAK · '+bestChain+' KOs':'🏆 BRAWL CHAMPION';
    if(win)celebrate($('#resultTitle'),true);
  }
  return {reset,draw,hit,heal,celebrate,chime,result};
})();
