'use strict';
/* Decorative scenery sits beyond the playable arena and never blocks movement. */
function sceneryShadow(x,y,rx,ry){ctx.save();ctx.translate(x,y);ctx.scale(1,ry/rx);circle(0,0,rx,'#132a3755');ctx.restore()}
function sceneryTree(x,y,variant){sceneryShadow(x+8,y+15,28,12);rr(x-6,y-4,13,29,5,'#745039');circle(x,y-10,24,variant?'#4f8851':'#407d54');circle(x-14,y-14,15,variant?'#71a45b':'#60a360');circle(x+11,y-19,16,variant?'#6c9a58':'#78b668');circle(x-5,y-24,10,'#a0c97988')}
function sceneryLamp(x,y){sceneryShadow(x+5,y+12,13,6);rr(x-3,y-18,6,32,2,'#4b4b4a');rr(x-8,y-30,16,15,3,'#57475a');rr(x-5,y-27,10,9,2,'#ffdd81');circle(x,y-23,17,'#ffd96b22')}
function sceneryRock(x,y,hot){sceneryShadow(x+7,y+11,28,11);ctx.fillStyle=hot?'#764f4b':'#797381';ctx.beginPath();ctx.moveTo(x-23,y+4);ctx.lineTo(x-14,y-15);ctx.lineTo(x+6,y-20);ctx.lineTo(x+23,y-5);ctx.lineTo(x+18,y+9);ctx.closePath();ctx.fill();ctx.fillStyle=hot?'#ad7662':'#a5a0aa';ctx.beginPath();ctx.moveTo(x-13,y-13);ctx.lineTo(x+6,y-18);ctx.lineTo(x+12,y-8);ctx.lineTo(x-2,y-7);ctx.closePath();ctx.fill()}
function sceneryStand(x,y,kind){sceneryShadow(x+9,y+17,31,12);rr(x-24,y-15,48,35,5,kind==='fair'?'#cd6a54':'#785b75');rr(x-27,y-21,54,9,3,kind==='fair'?'#ffe59d':'#5cc9c4');if(kind==='fair'){rr(x-24,y-29,48,11,3,'#f4d59e');for(let k=-20;k<20;k+=16)rr(x+k,y-29,8,11,2,'#e96c64')}else{rr(x-17,y-10,34,20,3,'#84e3dd');rr(x-11,y-5,22,10,3,'#28495d');circle(x+15,y+14,3,'#f4c65b')}}
function drawBattleScenery(){let palette=selected===0?'#a9ca80':selected===1?'#d9b181':selected===2?'#899e94':selected===3?'#4c4162':selected===4?'#636c6b':selected===5?'#5e9c61':selected===6?'#51434e':'#553a36';ctx.fillStyle=palette;ctx.fillRect(-180,-180,map.width+360,map.height+360);
 // Broad raised rim, plus a gentle cast shadow inside the boundary.
 rr(-18,-18,map.width+36,map.height+36,18,'#243c3d70');rr(-10,-10,map.width+20,map.height+20,14,selected===6?'#8e686e':selected===7?'#986858':selected===1?'#f0ca94':'#b6d1a1');
}
function drawBattleSceneryEdges(){ctx.save();ctx.fillStyle='#182d351c';ctx.fillRect(0,0,map.width,10);ctx.fillRect(0,0,10,map.height);ctx.fillStyle='#ffffff24';ctx.fillRect(0,map.height-8,map.width,4);ctx.fillRect(map.width-8,0,4,map.height);
 for(let i=0;i<9;i++){let x=(65+i*190)*map.width/1600,y=(65+i*112)*map.height/1000;
  if(selected===0||selected===2||selected===5){sceneryTree(x,-42,i%2);sceneryTree(x,map.height+40,(i+1)%2);if(i<8){sceneryTree(-45,y,i%2);sceneryTree(map.width+45,y,(i+1)%2)}}
  else if(selected===1){sceneryStand(x,-42,'fair');sceneryStand(x,map.height+42,'fair');if(i<8){sceneryLamp(-38,y);sceneryLamp(map.width+38,y)}}
  else if(selected===3){sceneryStand(x,-44,'arcade');sceneryStand(x,map.height+44,'arcade');if(i<8){sceneryStand(-45,y,'arcade');sceneryStand(map.width+45,y,'arcade')}}
  else if(selected===4){sceneryRock(x,-42,false);sceneryRock(x,map.height+42,false);if(i<8){sceneryLamp(-40,y);sceneryLamp(map.width+40,y)}}
  else {sceneryRock(x,-42,selected===7);sceneryRock(x,map.height+42,selected===7);if(i<8){sceneryRock(-45,y,selected===7);sceneryRock(map.width+45,y,selected===7)}}
 }ctx.restore()}
