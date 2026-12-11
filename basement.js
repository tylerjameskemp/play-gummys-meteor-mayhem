'use strict';

const basement = (() => {
  const room = new Image();
  room.src = 'basement-art/fort.jpg';

  // Trace the wall bases on the original 1448 × 1086 painting.
  const scale = 1600 / 1448;
  const worldPoint = ([x,y]) => [x*scale,y*scale];
  function wall(points) {
    const outline = points.map(worldPoint);
    const xs=outline.map(p=>p[0]), ys=outline.map(p=>p[1]);
    const x=Math.min(...xs), y=Math.min(...ys);
    const bounds=[x,y,Math.max(...xs)-x,Math.max(...ys)-y];
    bounds.outline=outline;
    return bounds;
  }
  const walls = [
    // Shelves, workbench and equipment at the edges.
    [[0,0],[590,0],[0,421]],
    [[0,805],[160,900],[201,1002],[626,992],[889,1086],[0,1086]],
    [[1205,1086],[1189,1001],[1290,782],[1448,712],[1448,1086]],
    [[1205,0],[1448,0],[1448,423],[1341,400],[1328,230],[1240,204]],
    // Fort with a recessed entrance along its southern face.
    [[557,367],[658,278],[736,294],[810,319],[898,327],[975,395],[974,434],[854,566],[762,537],[770,472],[688,446],[657,499],[589,474],[586,417],[558,401]],
    [[322,444],[369,384],[347,367],[346,337],[461,257],[487,282],[392,362],[433,385],[430,410],[352,480],[322,466]],
    [[516,193],[582,142],[605,158],[604,186],[539,236],[517,224]],
    [[674,122],[692,100],[786,137],[784,174],[764,183],[675,151]],
    [[945,211],[987,167],[1014,180],[994,206],[1113,243],[1102,287],[1085,294],[945,247]],
    [[1102,425],[1177,320],[1208,334],[1203,369],[1158,408],[1231,439],[1226,474],[1211,485],[1103,451]],
    [[1290,580],[1307,547],[1422,588],[1420,642],[1291,606]],
    [[38,604],[165,487],[195,508],[193,544],[101,602],[210,644],[213,696],[38,632]],
    [[744,649],[773,613],[840,647],[935,575],[965,589],[965,627],[863,740],[745,691]],
    [[500,721],[520,692],[669,764],[667,811],[647,831],[501,752]],
    [[928,875],[952,839],[1056,892],[1116,768],[1145,786],[1141,833],[1086,952],[931,898]],
  ].map(wall);
  const boxes=[[333,222,59,43],[1158,263,66,46],[309,607,78,52],
               [1171,658,77,53],[691,841,83,49]].map(rect=>rect.map(v=>v*scale));
  const webs=[[242,317],[813,141],[1284,286],[1194,854],[282,875]].map(worldPoint);
  const start=worldPoint([495,578]);
  const rivals=[[379,142],[885,196],[1190,165],[1348,483],[1110,603],
    [877,846],[777,964],[421,863],[242,725],[235,471]].map(worldPoint);

  function circleHitsOutline(x,y,r,points) {
    let inside=false;
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const [ax,ay]=points[j], [bx,by]=points[i];
      if((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax) inside=!inside;
      const dx=bx-ax,dy=by-ay;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
      if((x-ax-t*dx)**2+(y-ay-t*dy)**2<r*r) return true;
    }
    return inside;
  }

  function drawWeb(x,y) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(1,.75);
    ctx.beginPath();
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4, b=a+Math.PI/4;
      ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*48,Math.sin(a)*48);
      for(const radius of [12,23,35,44]){
        ctx.moveTo(Math.cos(a)*radius,Math.sin(a)*radius);
        ctx.quadraticCurveTo(Math.cos((a+b)/2)*radius*.74,Math.sin((a+b)/2)*radius*.74,
          Math.cos(b)*radius,Math.sin(b)*radius);
      }
    }
    ctx.lineWidth=1.7;ctx.strokeStyle='#eee4f3a8';ctx.stroke();ctx.restore();
  }
  function floor() {
    if(room.complete && room.naturalWidth) ctx.drawImage(room,0,0,map.width,map.height);
    else {
      ctx.fillStyle='#847780';ctx.fillRect(0,0,map.width,map.height);
      for(const edge of walls){
        ctx.beginPath();edge.outline.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
        ctx.closePath();ctx.fillStyle='#ab7b51';ctx.fill();
      }
      boxes.forEach(drawOpenBox);
    }
    webs.forEach(([x,y])=>drawWeb(x,y));
  }

  return {walls, boxes, webs, start, rivals, floor, circleHitsOutline};
})();
