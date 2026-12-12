'use strict';

const candyCommander = (() => {
  const kit = {name:'Candy Commander', damage:12, interval:2.8, recharge:12};
  const lines = [
    'Stop right there, cookie thief!',
    'Retreat, retreat! Get the treats!',
    "I'm gonna rain candy chaos down on you!"
  ];
  const colors = ['#ff768c','#4fdcde','#ffdc66'];
  let voiceContext = null;
  let calls = [];
  let speaking = null;

  function primeVoice(context) {
    if (!context || voiceContext === context) return;
    // Loading once in memory also works when the game is opened from a local file.
    calls = commanderCalls.map(encoded => {
      const pcm = atob(encoded);
      const buffer = context.createBuffer(1, pcm.length / 2, 22050);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        const word = pcm.charCodeAt(2*i) | (pcm.charCodeAt(2*i+1) << 8);
        samples[i] = (word >= 32768 ? word - 65536 : word) / 32768;
      }
      return buffer;
    });
    voiceContext = context;
  }

  function stopVoice() {
    if (speaking) {
      speaking.stop();
      speaking = null;
    }
  }

  function announce(actor, index) {
    actor.commandLine = lines[index];
    actor.captionUntil = time + 2.6;
    const human = actor === player;
    if (!voiceContext || voiceContext.state !== 'running') return;
    if (!human && (speaking || dist(actor,player)>420 || !visible(player,actor))) return;
    stopVoice();
    const source = voiceContext.createBufferSource();
    const gain = voiceContext.createGain();
    source.buffer = calls[index];
    gain.gain.value = human ? .95 : .54;
    source.connect(gain);
    gain.connect(voiceContext.destination);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      if (speaking === source) speaking = null;
    };
    speaking = source;
    source.start();
  }

  function fire(actor) {
    const index = actor.nextCommand ?? 0;
    const wave = shoot(actor,actor.angle,actor!==player,kit.damage);
    wave.snack = 'commandWave';wave.radius = 15;wave.color = colors[index];
    announce(actor,index);
    actor.nextCommand = (index+1)%lines.length;
    return kit.interval;
  }

  function spawnTank(owner) {
    allies = allies.filter(a=>a.owner!==owner);
    const tank = {kind:'candyTank',pet:'candyTank',owner,side:sideOf(owner),enemy:owner!==player,
      trail:[{x:owner.x,y:owner.y}],x:owner.x,y:owner.y,r:17,hp:100,max:100,angle:owner.angle,fire:3};
    move(tank,Math.cos(tank.angle)*50,Math.sin(tank.angle)*50);
    allies.push(tank);
    return kit.recharge;
  }

  function driveToward(tank, destination, stopDistance, speed, dt) {
    const gap = dist(tank,destination);
    if (gap <= stopDistance) return;
    tank.angle = Math.atan2(destination.y-tank.y,destination.x-tank.x);
    const travel = Math.min(speed*dt*(inEnemyPuddle(tank) ? .75 : 1),gap-stopDistance);
    move(tank,Math.cos(tank.angle)*travel,Math.sin(tank.angle)*travel);
  }

  function stepTank(tank,dt) {
    const owner = tank.owner;
    const trail = tank.trail;
    if (owner.hp>0 && dist(owner,trail[trail.length-1])>=20) {
      trail.push({x:owner.x,y:owner.y});
      if (trail.length>128) trail.shift();
    }
    const ping=arenaOverview.pingTarget(tank);
    if(ping)arenaOverview.approachPing(tank,ping,sideOf(tank)===sideOf(ping)?95:140,145,dt);
    const target = ping ? (canAttackPing(tank,ping,470) ? ping : null) : closestOpponent(tank,470);
    if (!target) {
      if (ping) return;
      if (owner.hp<=0) return;
      if (dist(tank,owner)<=58) {
        trail.length = 1;
        trail[0].x = owner.x;
        trail[0].y = owner.y;
        return;
      }
      // Follow the commander's footsteps when they turn a corner behind cover.
      while (trail.length>1 && dist(tank,trail[0])<8) trail.shift();
      if (trail.length>1) driveToward(tank,trail[0],0,210,dt);
      else driveToward(tank,owner,58,210,dt);
      return;
    }
    if(!ping)driveToward(tank,target,140,135,dt);
    tank.angle = Math.atan2(target.y-tank.y,target.x-tank.x);
    if (tank.fire>0) return;
    const shot = shoot(tank,tank.angle,tank.enemy,15);
    // A deployed tank aims independently of the player's mouse or touch aim.
    const speed = 385;
    shot.vx = speed*Math.cos(tank.angle);shot.vy = speed*Math.sin(tank.angle);
    shot.life = 1.3;shot.snack = 'peppermint';shot.color='#fa5c7d';
    tank.fire = 3+(tank.fire>-dt?Math.min(0,tank.fire):0);
  }

  function drawCaption(actor,y) {
    if (!(actor.captionUntil>time)) return;
    ctx.save();ctx.font='bold 11px Trebuchet MS, sans-serif';ctx.textAlign='center';
    const w=ctx.measureText(actor.commandLine).width+16;
    rr(actor.x-w/2,y-16,w,17,7,'#312039ed');
    ctx.fillStyle='#fff2d4';ctx.fillText(actor.commandLine,actor.x,y-4);ctx.restore();
  }

  return {kit,fire,spawnTank,stepTank,drawCaption,primeVoice,stopVoice};
})();
