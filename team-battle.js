'use strict';

const teamBattle = (() => {
  const goal = 12;
  const startingLives = 3;
  const homes = new Map();
  const lives = new Map();
  const score = [0, 0];
  const colors = ['#36adff', '#ff394a', '#fea543', '#a87bff', '#2fe9aa', '#f26fab'];
  const squadSizes = {duos: 2, trios: 3};
  let active = false, survival = false, personal = 0, winner = null;
  const picker = document.querySelector('#battleMode');
  const mission = document.querySelector('.menu-footer p');
  const soloMission = mission.textContent;
  picker.onchange = () => {
    const squadSize = squadSizes[picker.value];
    if (squadSize) {
      mission.textContent = `Fight for Blue with ${squadSize-1} ${squadSize===2?'teammate':'teammates'}. Three lives per fighter. Last team standing wins.`;
    } else {
      mission.textContent = picker.value === 'teams'
        ? 'Fight for Blue. Both teams respawn. First team to 12 knockouts wins.'
        : soloMission;
    }
  };

  function startRound() {
    const squadSize = squadSizes[picker.value];
    survival = Boolean(squadSize);
    active = survival || picker.value === 'teams';
    score.fill(0);
    personal = 0;
    winner = null;
    homes.clear();
    lives.clear();
    show('#teamScore', active && !survival);
    show('#squadStatus', survival);
    document.querySelector('.remaining').classList.toggle('hidden', active);
    if (!active) return;
    player.side = 0;
    const ordered = enemies.slice().sort((a,b) => dist(a,player) - dist(b,player));
    if (survival) {
      const fighters = [player,...ordered];
      fighters.forEach((actor,index) => {
        actor.side = Math.floor(index/squadSize);
        homes.set(actor,{...actor});
        lives.set(actor,startingLives);
      });
      updateSurvival(new Set(fighters.map(actor => actor.side)).size);
      return;
    }
    // Keep the nearest four spawn positions for Blue and the farthest five for Red.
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
    if (survival || !homes.has(victim) || winner !== null || !attacker || victim.side === side) return;
    score[side]++;
    if (attacker === player) personal++;
    friendMatch.recordKnockout(attacker);
    if (score[side] === goal) winner = side;
    updateScore();
  }

  function leaveRoundPosition(actor) {
    leaveCandyRemains(actor);
    for (const link of gamerControls) {
      if (link.caster === actor || link.target === actor) releaseGamerControl(link);
    }
  }

  function respawn(actor) {
    leaveRoundPosition(actor);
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
    friendMatch.clearGuestRecharge(actor);
    if (actor === player) {
      mech = cooldown = fireTimer = catTaps = tankTaps = catTapTimer = tankTapTimer = 0;
      rocketsReady = false; tankMode = true; tankGhost = null; bobNext = 'brush';
      prizePile.cancel(); camera.snap = true; mouse.down = false; resetTouchPads();
    }
  }

  function updateSurvival(teamsLeft) {
    const livesLeft = lives.get(player);
    $('#squadLives').textContent = livesLeft;
    $('#squadsLeft').textContent = teamsLeft;
    $('#squadHint').textContent = livesLeft ? 'LAST TEAM STANDING' : 'WATCHING YOUR TEAM';
  }

  function resolveSurvival() {
    const standing = new Set();
    for (const [actor,home] of homes) {
      const remaining = lives.get(actor);
      if (actor.hp <= 0 && remaining > 0) {
        lives.set(actor,remaining-1);
        if (remaining > 1) {
          respawn(actor);
        } else {
          leaveRoundPosition(actor);
          if (actor === player) {
            prizePile.cancel();
            camera.snap = true;
            resetTouchPads();
          }
        }
      }
      if (actor.hp > 0) standing.add(home.side);
    }
    updateSurvival(standing.size);
    if (standing.has(0) && standing.size > 1) return;
    const won = standing.has(0);
    finish(won);
    $('#resultLabel').textContent = picker.value === 'duos' ? 'DUO BRAWL' : 'TRIO BRAWL';
    $('#resultTitle').textContent = won ? 'BLUE WINS!' : 'BLUE IS OUT!';
    $('#resultDesc').textContent = won ? 'Last team standing! You earned 12 trophies.' : 'Your team used all its lives.';
  }

  function resolveFrame() {
    if (survival) { resolveSurvival(); return; }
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
  function watchTeammate() {
    if (!survival || player.hp > 0) return null;
    return enemies.find(actor => actor.hp > 0 && homes.get(actor)?.side === 0) || null;
  }

  return {startRound, knockout, resolveFrame, drawOutline, colors, watchTeammate,
    get active(){return active;}};
})();
