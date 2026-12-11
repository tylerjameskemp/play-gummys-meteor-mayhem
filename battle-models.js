'use strict';
/* Original lightweight 3D models projected onto the game's existing arena. */
const BATTLE_MODELS={
 gummy:{skin:'#f4ae84',outfit:'#d94e60',dark:'#394e50',hair:'#c63f2c',accent:'#f9d463'},
 soldier:{skin:'#d0a783',outfit:'#627f51',dark:'#3c533b',hair:'#4a5239',accent:'#d9c57d'},
 gamer:{skin:'#e1a778',outfit:'#7654a5',dark:'#33344e',hair:'#252539',accent:'#e6c15a'},
 tank:{skin:'#89513a',outfit:'#5e7652',dark:'#30483b',hair:'#292f28',accent:'#d7c57e'},
 cat:{skin:'#d9a45f',outfit:'#343c51',dark:'#282c38',hair:'#d6964d',accent:'#e8c96e'},
 army:{skin:'#d7a681',outfit:'#57704e',dark:'#38483e',hair:'#654439',accent:'#dcc977'},
 dude:{skin:'#89513a',outfit:'#66539c',dark:'#363448',hair:'#29252b',accent:'#efce6e'},
 bob:{skin:'#d7a47e',outfit:'#527265',dark:'#344e4a',hair:'#50331f',accent:'#f7c25d'}
};
function modelColor(hex,factor){let n=parseInt(hex.slice(1),16),r=(n>>16)&255,g=(n>>8)&255,b=n&255;return 'rgb('+Math.round(Math.min(255,r*factor))+','+Math.round(Math.min(255,g*factor))+','+Math.round(Math.min(255,b*factor))+')'}
function modelProject(x,y,z,a){let c=Math.cos(a),s=Math.sin(a),rx=x*c-y*s,ry=x*s+y*c;return {x:rx,y:ry*.72-z*.68,depth:ry+z*.12}}
function modelSphere(faces,cx,cy,cz,rx,ry,rz,color,a){const rings=5,sides=8;for(let i=0;i<rings;i++){let p1=-Math.PI/2+i*Math.PI/rings,p2=-Math.PI/2+(i+1)*Math.PI/rings;for(let j=0;j<sides;j++){let t1=j*Math.PI*2/sides,t2=(j+1)*Math.PI*2/sides;let pts=[[p1,t1],[p1,t2],[p2,t2],[p2,t1]].map(([p,t])=>modelProject(cx+rx*Math.cos(p)*Math.cos(t),cy+ry*Math.cos(p)*Math.sin(t),cz+rz*Math.sin(p),a));let shade=.72+.23*(i/rings)+.10*Math.cos((t1+t2)/2);faces.push({pts,depth:pts.reduce((n,p)=>n+p.depth,0)/4,color:modelColor(color,shade)})}}}
function modelBox(faces,x,y,z,w,d,h,color,a){let p=[[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z],[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]].map(v=>modelProject(...v,a));for(const [ids,shade] of [[[0,1,5,4],.78],[[1,2,6,5],.9],[[2,3,7,6],.68],[[3,0,4,7],.76],[[4,5,6,7],1.13]]){let pts=ids.map(i=>p[i]);faces.push({pts,depth:pts.reduce((n,q)=>n+q.depth,0)/4,color:modelColor(color,shade)})}}
function drawBattleModel(o,isPlayer){let kind=isPlayer?hero:o.kind,style=BATTLE_MODELS[kind]||BATTLE_MODELS.gummy,faces=[],walking=state==='playing'&&time-(o.lastWalk===undefined?-100:o.lastWalk)<.14,phase=o.walkPhase||0,step=walking?Math.sin(phase)*5:0,bob=walking?Math.abs(Math.sin(phase))*1.4:0,a=o.angle||0;
 ctx.save();ctx.translate(o.x+(o.stun>0?Math.sin(time*45)*3:0),o.y);ctx.globalAlpha=grassAt(o)>=0?.76:1;ctx.save();ctx.scale(1,.55);circle(3,16,25,'#102c3655');ctx.restore();
 if(isPlayer){ctx.strokeStyle='#a6f4d4bb';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,26,18,0,0,Math.PI*2);ctx.stroke()}
 // Legs swing in opposite directions only when the model moves.
 modelSphere(faces,-6+step,-8,5,6,5,5,style.dark,a);modelSphere(faces,-6-step,8,5,6,5,5,style.dark,a);
 modelSphere(faces,-3,0,16+bob,12,11,10,style.outfit,a);modelSphere(faces,1,0,29+bob,11,10,11,style.skin,a);
 modelSphere(faces,3,-4,32+bob,1.8,1.8,1.8,'#273942',a);modelSphere(faces,3,4,32+bob,1.8,1.8,1.8,'#273942',a);
 if(kind==='gummy'){modelSphere(faces,-5,0,36+bob,11,10,7,style.hair,a);modelSphere(faces,-7,-11,32+bob,6,6,6,style.hair,a);modelSphere(faces,-7,11,32+bob,6,6,6,style.hair,a);modelBox(faces,-13,-8,10+bob,9,16,15,'#70a88e',a);modelBox(faces,7,-5,16+bob,22,10,7,'#e76e88',a);modelSphere(faces,15,0,27+bob,7,7,5,'#f4cf6e',a)}
 else if(kind==='soldier'||kind==='army'||kind==='tank'){modelSphere(faces,0,0,36+bob,11,10,6,style.outfit,a);modelBox(faces,7,-3,17+bob,18,6,5,style.dark,a);if(kind==='tank'&&(isPlayer?tankMode:true)){modelBox(faces,-19,-18,3,34,36,10,'#4b664a',a);modelBox(faces,-12,-12,13,25,24,8,'#779267',a);modelBox(faces,8,-3,18,22,6,5,style.dark,a)}}
 else if(kind==='gamer'||kind==='dude'){modelSphere(faces,-2,0,36+bob,11,10,5,style.hair,a);modelSphere(faces,-1,-10,31+bob,4,3,5,'#5a4c9b',a);modelSphere(faces,-1,10,31+bob,4,3,5,'#5a4c9b',a);modelBox(faces,9,-9,16+bob,11,18,4,'#4b4c66',a);if(kind==='dude'){modelBox(faces,-14,-9,12+bob,5,18,16,'#ce5962',a);modelBox(faces,-7,-7,35+bob,14,14,10,'#38304d',a);modelBox(faces,4,-9,28+bob,4,18,4,'#262c39',a)}}
 else if(kind==='cat'){modelSphere(faces,-6,-8,37+bob,4,4,6,style.hair,a);modelSphere(faces,-6,8,37+bob,4,4,6,style.hair,a);modelBox(faces,-8,-8,35+bob,14,16,10,'#30313c',a);modelBox(faces,6,-3,16+bob,28,6,5,'#303c43',a);modelSphere(faces,7,-4,32+bob,3,3,3,style.accent,a)}
 else if(kind==='bob'){modelSphere(faces,-5,0,37+bob,12,11,8,style.hair,a);modelSphere(faces,-9,-9,32+bob,6,6,6,style.hair,a);modelSphere(faces,-9,9,32+bob,6,6,6,style.hair,a);modelBox(faces,8,-3,17+bob,20,6,5,'#835a3a',a);modelBox(faces,25,-5,16+bob,8,10,7,'#eac665',a)}
 faces.sort((x,y)=>x.depth-y.depth);ctx.lineJoin='round';for(const f of faces){ctx.beginPath();ctx.moveTo(f.pts[0].x,f.pts[0].y);for(let i=1;i<f.pts.length;i++)ctx.lineTo(f.pts[i].x,f.pts[i].y);ctx.closePath();ctx.fillStyle=o.hit>0?'#fff3e3':f.color;ctx.fill();ctx.strokeStyle='#1b313b44';ctx.lineWidth=.55;ctx.stroke()}
 if((kind==='tank'&&o.shieldUntil>time)||o===controlled||(isPlayer&&enemyControl>0)){ctx.strokeStyle=o===controlled?'#d7b0ff':'#9df3f1';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,-11,29,27,0,0,Math.PI*2);ctx.stroke()}
 ctx.restore();
}
