'use strict';

const teamBattle = (() => {
  const goal = 12;
  const homes = new Map();
  const score = [0, 0];
  const colors = ['#36adff', '#ff394a'];
  let active = false, personal = 0, winner = null;
  const picker = document.querySelector('#battleMode');
  const mission = document.querySelector('.menu-footer p');
  const soloMission = mission.textContent;
  picker.onchange = () => {
    mission.textContent = picker.value === 'teams'
      ? 'Fight for Blue. Both teams respawn. First team to 12 knockouts wins.'
      : soloMission;
  };

  function startRound() {
    active = picker.value === 'teams';
    score.fill(0);
    personal = 0;
    winner = null;
    homes.clear();
    show('#teamScore', active);
    document.querySelector('.remaining').classList.toggle('hidden', active);
    if (!active) return;
    player.side = 0;
    // Keep the nearest four spawn positions for Blue and the farthest five for Red.
    const ordered = enemies.slice().sort((a,b) => dist(a,player) - dist(b,player));
    enemies = [...ordered.slice(0,4), ...ordered.slice(-5)];
    enemies.forEach((actor,index) => { actor.side = index < 4 ? 0 : 1; });
    for (const actor of [player,...enemies]) homes.set(actor, {...actor});
    updateScore();
  }

  function updateScore() {
    $('#bluePoints').textContent = score[0];
    $('#redPoints').textContent = score[1];
    $('#myKnockouts').textContent = personal;
  }

  function knockout(victim, attacker, side) {
    if (!homes.has(victim) || winner !== null || !attacker || victim.side === side) return;
    score[side]++;
    if (attacker === player) personal++;
    if (score[side] === goal) winner = side;
    updateScore();
  }

  function respawn(actor) {
    leaveCandyRemains(actor);
    for (const link of gamerControls) {
      if (link.caster === actor || link.target === actor) releaseGamerControl(link);
    }
    const friends = [player,...enemies].filter(other => other !== actor && other.hp > 0);
    const home = homes.get(actor);
    let best = home, clearance = -1;
    for (const spot of homes.values()) {
      if (spot.side !== home.side) continue;
      const space = Math.min(...friends.map(other => dist(other, spot)));
      if (space > clearance) { best = spot; clearance = space; }
    }
    // Retain identity so projectiles, summons, and map objects keep their original owner.
    for (const field of Object.keys(actor)) delete actor[field];
    Object.assign(actor,home,{x:best.x,y:best.y,hp:home.max,spawnUntil:time+1.5});
    if (actor === player) {
      mech = cooldown = fireTimer = catTaps = tankTaps = catTapTimer = tankTapTimer = 0;
      rocketsReady = false; tankMode = true; tankGhost = null; bobNext = 'brush';
      prizePile.cancel(); camera.snap = true; mouse.down = false; resetTouchPads();
    }
  }

  function resolveFrame() {
    if (winner !== null) {
      finish(winner === 0);
      $('#resultLabel').textContent = 'TEAM BATTLE';
      $('#resultTitle').textContent = winner === 0 ? 'BLUE WINS!' : 'RED WINS!';
      $('#resultDesc').textContent = 'Blue ' + score[0] + ' · Red ' + score[1] + ' · Your KOs: ' + personal
        + (winner === 0 ? ' · +12 trophies' : '');
      return;
    }
    for (const actor of homes.keys()) if (actor.hp <= 0) respawn(actor);
  }

  const silhouettes = new WeakMap();
  function drawOutline(image,sx,sy,sw,sh,size,top,side) {
    let sheets = silhouettes.get(image);
    if (!sheets) { sheets = []; silhouettes.set(image,sheets); }
    if (!sheets[side]) {
      const sheet = document.createElement('canvas');
      sheet.width = Math.ceil(image.width/2); sheet.height = Math.ceil(image.height/2);
      const ink = sheet.getContext('2d');
      ink.drawImage(image,0,0,sheet.width,sheet.height);
      ink.globalCompositeOperation = 'source-in';
      ink.fillStyle = colors[side]; ink.fillRect(0,0,sheet.width,sheet.height);
      sheets[side] = sheet;
    }
    for (const [dx,dy] of [[-2,0],[2,0],[0,-2],[0,2]]) {
      ctx.drawImage(sheets[side],sx/2,sy/2,sw/2,sh/2,-size/2+dx,top+dy,size,size);
    }
  }
  return {startRound, knockout, resolveFrame, drawOutline, colors, get active(){return active;}};
})();
