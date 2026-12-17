'use strict';

const prizePile = (() => {
  const art = new Image();
  art.src = 'fighter-art/prize-plush.png';
  const rx = 58, ry = 38;
  const piles = [];
  const allowance = 3;
  let choosing = false, retry = false;

  function reset() {
    piles.length = 0;
    cancel();
  }
  function cancel() {
    if (choosing) camera.snap = true;
    choosing = false; retry = false;
    $('#hud').classList.remove('placing-prizes');
  }
  function remaining(owner) {
    return allowance - piles.filter(pile => pile.owner === owner).length;
  }
  function toggle() {
    if (choosing) { cancel(); return; }
    if (!remaining(player)) return;
    choosing = true; retry = false;
    $('#hud').classList.add('placing-prizes');
    updateCamera(canvas.width,canvas.height);
  }
  function contains(actor) {
    for (const pile of piles) {
      if (((actor.x-pile.x)/rx)**2 + ((actor.y-pile.y)/ry)**2 <= 1) return true;
    }
    return false;
  }
  function canPlace(x,y) {
    return x >= rx && y >= ry && x <= map.width-rx && y <= map.height-ry &&
      !map.walls.some(wall => circleRect(x,y,ry,wall));
  }
  function place(owner,x,y) {
    if (!remaining(owner) || !canPlace(x,y)) return false;
    piles.push({owner,x,y});
    return true;
  }
  function placeFromPointer(e) {
    if (!choosing || state !== 'playing' || hero !== 'pizzeria') return false;
    if (player.stun > 0 || enemyControl > 0) { cancel(); return true; }
    const bounds = canvas.getBoundingClientRect();
    const x = camera.x + ((e.clientX-bounds.left)*canvas.width/bounds.width-canvas.width/2)/camera.scale;
    const y = camera.y + ((e.clientY-bounds.top)*canvas.height/bounds.height-canvas.height/2)/camera.scale;
    if (friendMatch.guest ? canPlace(x,y) && friendMatch.placePile(x,y) : place(player,x,y)) {
      retry = false;
      if (!remaining(player)) cancel();
    } else retry = true;
    updateHud();
    return true;
  }
  function deployRival(owner) {
    if (!remaining(owner)) return Infinity;
    for (let i=0;i<12;i++) {
      const angle = owner.angle + i * Math.PI / 4;
      const distance = i === 0 ? 0 : i < 8 ? 110 : 200;
      const x=owner.x+Math.cos(angle)*distance, y=owner.y+Math.sin(angle)*distance;
      if (!contains({x,y}) && place(owner,x,y)) return 6;
    }
    return 1;
  }
  function draw() {
    for (const {x,y} of piles) {
      if (art.complete && art.naturalWidth) ctx.drawImage(art,x-rx-4,y-ry-10,2*rx+8,2*ry+12);
      else {
        circle(x-16,y,23,'#d58a86');circle(x+16,y-9,24,'#8fc6b0');circle(x+14,y+13,20,'#e7b16f');
      }
    }
    if (!choosing || !mouse.hasAim || state !== 'playing') return;
    const x = camera.x+(mouse.x-canvas.width/2)/camera.scale;
    const y = camera.y+(mouse.y-canvas.height/2)/camera.scale;
    ctx.save();
    ctx.strokeStyle = canPlace(x,y) ? '#fff2ae' : '#ff7467';
    ctx.fillStyle = '#ffffff24'; ctx.lineWidth = 2.5; ctx.setLineDash([7,5]);
    ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,0,TAU); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  return {place,
    pack:actor=>piles.map(({x,y,owner})=>({x,y,mine:actor===owner})),
    receive(data){
      piles.length=0;
      for(const {x,y,mine} of data)piles.push({x,y,owner:mine?player:null});
      if(choosing&&!remaining(player))cancel();
    },
    reset,cancel,toggle,contains,remaining,deployRival,placeFromPointer,draw,
    get choosing(){return choosing},get retry(){return retry}};
})();
