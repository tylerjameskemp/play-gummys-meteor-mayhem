'use strict';

const moveArt = (() => {
  // Paint the candy once at high resolution so its small face stays sharp when zoomed.
  const bear = document.createElement('canvas');
  bear.width = 200;
  bear.height = 240;
  const ink = bear.getContext('2d');
  ink.scale(4, 4);
  ink.translate(25, 30);

  function jelly(x, y, rx, ry, tilt = 0) {
    ink.save();
    ink.translate(x, y);
    ink.rotate(tilt);
    ink.scale(rx, ry);
    const glaze = ink.createRadialGradient(-.4, -.55, .05, .1, .18, 1.3);
    glaze.addColorStop(0, '#ffafad');
    glaze.addColorStop(.32, '#ff526c');
    glaze.addColorStop(.71, '#ef164c');
    glaze.addColorStop(1, '#ae124f');
    ink.fillStyle = glaze;
    ink.beginPath(); ink.arc(0, 0, 1, 0, Math.PI * 2); ink.fill();
    ink.restore();
  }

  jelly(-11,-19,6,6); jelly(11,-19,6,6);
  jelly(0,8,12,15);
  jelly(-13,6,5.5,8,.35); jelly(13,6,5.5,8,-.35);
  jelly(0,-9,15,13);
  jelly(-8.5,20,7,5.8); jelly(8.5,20,7,5.8);
  jelly(0,-6,7,4.8);
  function mark(x,y,rx,ry,color) {
    ink.fillStyle=color;
    ink.beginPath(); ink.ellipse(x,y,rx,ry,0,0,Math.PI*2); ink.fill();
  }
  mark(-6,-11,1.6,2,'#631334'); mark(6,-11,1.6,2,'#631334');
  mark(0,-7.5,2.7,1.8,'#7f1640');
  mark(-11.5,-21,2.6,1.1,'#fff2df'); mark(-6,-16,4.5,1.2,'#ffd8cc');
  mark(-4,7,2,4,'#ffb0a7'); mark(-10,18.6,2.6,1,'#ffc3b2');

  function throwBear(g) {
    if (g.attachedTo) {
      ctx.save();
      ctx.translate(g.x+14,g.y-27);
      const pulse=1+.12*Math.sin(24*g.t);
      ctx.scale(pulse,pulse);
      ctx.beginPath();ctx.arc(0,0,19,-Math.PI/2,-Math.PI/2+Math.PI*g.t);
      ctx.lineWidth=4;ctx.strokeStyle=g.t<.5?'#ff4167':'#ffe474';ctx.stroke();
      ctx.rotate(.18);
      if(!projectileArt.icon(ctx,'bear',0,0,0,25))ctx.drawImage(bear,-13,-16,26,32);
      ctx.restore();
      return;
    }
    const age = Math.max(0, 2-g.t);
    const hop = 12*Math.abs(Math.sin(age*Math.PI));
    ctx.save();
    ctx.translate(g.x,g.y);
    ctx.fillStyle = '#32332555';
    ctx.beginPath(); ctx.ellipse(2,4,11,4,0,0,TAU); ctx.fill();
    ctx.translate(0,-12-hop);
    ctx.rotate(.24*Math.sin(age*8));
    if(!projectileArt.icon(ctx,'bear',0,0,0,39))ctx.drawImage(bear,-21,-25,42,50);
    ctx.restore();
  }

  function splatter(p) {
    const age = Math.max(0,6-p.t);
    const burst = Math.min(1,age/.23);
    const spread = .32+.68*(1-(1-burst)**3);
    ctx.save();
    ctx.translate(p.x,p.y);
    ctx.globalAlpha = Math.min(1,p.t*2)*.9;
    ctx.rotate((p.x+p.y)%6);
    ctx.scale(spread,spread);
    const syrup = ctx.createRadialGradient(-18,-14,3,0,0,p.r);
    syrup.addColorStop(0,'#ff8b9a'); syrup.addColorStop(.52,'#ff436b');
    syrup.addColorStop(1,'#c81850');
    ctx.fillStyle=syrup; ctx.strokeStyle='#a72b50'; ctx.lineWidth=2;
    ctx.beginPath();
    for(let i=0;i<=144;i++){
      const a=TAU*i/144;
      const lobe=(.5+.5*Math.cos(9*a+.9*Math.sin(3*a)))**3;
      const r=p.r*(.70+.25*lobe+.035*Math.sin(5*a));
      const x=Math.cos(a)*r,y=Math.sin(a)*r;
      if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.closePath();ctx.fill();ctx.stroke();
    for(let i=0;i<12;i++){
      const angle=i*2.4, distance=p.r*(.90+.13*Math.sin(i*5));
      const rise=age<.45?Math.sin(Math.PI*age/.45)*(10+i%3*6):0;
      const x=distance*Math.cos(angle),y=distance*Math.sin(angle)-rise;
      ctx.fillStyle='#e92f65';ctx.beginPath();ctx.ellipse(x,y,4+i%3,3+i%2,angle,0,TAU);ctx.fill();
      circle(x-1,y-1,1.3,'#ffcec7');
    }
    for(const [x,y,rx] of [[-22,-25,12],[12,-18,6],[27,23,9],[-33,12,5]]){
      ctx.fillStyle='#ffb5b5';ctx.beginPath();ctx.ellipse(x,y,rx,2,-.35,0,TAU);ctx.fill();
    }
    ctx.restore();
  }

  function rocket(b) {
    ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx));
    const flare=5+3*Math.sin(time*43+b.x*.03);
    function shape(points,fill,stroke) {
      ctx.beginPath();ctx.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
      ctx.closePath();ctx.fillStyle=fill;ctx.fill();
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.4;ctx.stroke();}
    }
    shape([-9,-3,-15,-4,-14-flare,0,-15,4,-9,3],'#ff932f');
    shape([-9,-2,-14-flare*.5,0,-9,2],'#fff1a2');
    shape([-1,-4,-11,-10,-10,-3,-10,3,-11,10,-1,4],'#df3e49','#56384a');
    rr(-11,-4.5,19,9,3,'#cedee3');rr(-8,-3.5,13,2,1,'#ffffff');
    rr(-11,-4,3,8,1,'#596173');
    shape([5,-5,16,0,5,5],'#ef414a','#663944');
    ctx.restore();
  }

  function soundWave(b) {
    ctx.lineCap='round';
    for(let i=0;i<3;i++){
      const extent=7+i*3.5, x=-10+i*9;
      ctx.beginPath();ctx.moveTo(x-3,-extent);
      ctx.quadraticCurveTo(x+7,0,x-3,extent);
      ctx.strokeStyle='#66334e';ctx.lineWidth=5;ctx.stroke();
      ctx.strokeStyle=b.color;ctx.lineWidth=3;ctx.stroke();
    }
  }
  const pizza = new Image();
  pizza.src = 'arcade-art/thrown-pizza.png';

  function drawPizza() {
    ctx.rotate(time * 5);
    ctx.drawImage(pizza, -21, -21, 42, 42);
  }
  return {throwBear,splatter,rocket,soundWave,drawPizza,pizza};
})();
