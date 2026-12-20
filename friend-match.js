'use strict';

const gummyMatchRelay = {
  open(url,key,accessToken,id) {
    return new Promise((resolve,reject)=>{
      const endpoint=new URL('/realtime/v1/websocket',url);
      endpoint.protocol='wss:';
      endpoint.searchParams.set('apikey',key);
      endpoint.searchParams.set('vsn','1.0.0');
      const socket=new WebSocket(endpoint);
      const topic=`realtime:brawl:${id}`;
      let joined=false, serial=0, heartbeat;
      const transmit=(to,event,payload,ref)=>{
        if (socket.readyState===WebSocket.OPEN) socket.send(JSON.stringify({topic:to,event,payload,ref}));
      };
      const timeout=setTimeout(()=>{socket.close();reject(Error('Match connection timed out.'));},10000);
      const relay={
        receive(){}, disconnected(){},
        send(event,payload={}) {
          if (event==='leave'||socket.bufferedAmount<16384) transmit(topic,'broadcast',{type:'broadcast',event,payload},String(++serial));
        },
        close(){socket.close();}
      };
      socket.addEventListener('open',()=>{
        transmit(topic,'phx_join',{
          config:{private:true,broadcast:{ack:false,self:false},presence:{enabled:false},postgres_changes:[]},
          access_token:accessToken,
        },'join');
      });
      socket.addEventListener('message',message=>{
        if (typeof message.data!=='string'||message.data.length>100000) return;
        let packet;
        try{ packet=JSON.parse(message.data); }catch{return;}
        if (packet.topic!==topic) return;
        if (packet.event==='phx_reply'&&packet.ref==='join') {
          clearTimeout(timeout);
          if (packet.payload.status!=='ok') {reject(Error('Could not join the match.'));socket.close();return;}
          joined=true;
          heartbeat=setInterval(()=>transmit('phoenix','heartbeat',{},String(++serial)),25000);
          resolve(relay);
        } else if (packet.event==='phx_error'||packet.event==='phx_close') {
          socket.close();
        } else if (packet.event==='broadcast') {
          relay.receive(packet.payload.event,packet.payload.payload);
        }
      });
      socket.addEventListener('close',()=>{
        clearTimeout(timeout);
        clearInterval(heartbeat);
        if (joined) relay.disconnected(); else reject(Error('Could not connect to the match.'));
      });
    });
  }
};

const friendMatch = (()=>{
  const updateInterval=65;
  const onlineRoster=['gummy','soldier','bob','tank','army'];
  const peers=new Set();
  const holdMs=90000, silenceMs=1500;
  // Only exchange a roster ID, cosmetic and level. The host calculates HP and all damage.
  function loadout(kind,level,outfit){
    if(!globalThis.heroCostumes?.name(kind,outfit)&&!(kind==='glass'&&Object.hasOwn(glassMan.names,outfit))&&!['pass','winter','frost','shop'].includes(outfit)&&!globalThis.skinTrios?.find(kind,outfit))outfit=undefined;
    return HERO_TYPES.includes(kind)
      ? {kind,...(outfit?{outfit}:{}),level:Number.isInteger(level)?clamp(level,1,10):1}
      : {kind:'gummy',level:1};
  }
  function equip(actor,choice){
    actor.kind=choice.kind;actor.outfit=choice.outfit;
    actor.hp=actor.max=heroHealth(choice.kind,choice.level);
  }
  let match, command=0, intervalStamp=0;
  const zombieMode=mode=>mode==='zombies'||mode==='horde';
  const hordeInterval=()=>Math.max(updateInterval,peers.size*48);

  function controls() {
    if (state!=='playing'||match.recovering) return {x:0,y:0,angle:player.angle,fire:false,command};
    const x=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+moveTouch.x;
    const y=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)+moveTouch.y;
    return {x,y,angle:pointerAimAngle(controlled||player),aim:pointerAimPoint(),fire:player.hp>0&&!prizePile.choosing&&shootingInput(),command};
  }

  // Only stage a party when everyone supports the lobby. Older clients still
  // enter directly, and the original ready handshake stays alive until Play.
  function stageParty(){
    if(!match.onLobby||![...peers].every(p=>p.supportsLobby))return beginRound();
    match.staged=true;
    match.onLobby(true,[...peers].map(p=>({...p.choice,name:p.name})),match.mode,match.arena);
  }
  function startParty(){
    if(match?.hosting&&match.staged&&!match.running)beginRound();
  }
  function beginRound() {
    match.staged=false;
    battleMode.value=zombieMode(match.mode)?'zombies':match.mode;
    hordeSelected=match.mode==='horde';
    selectMap(match.arena);
    hero=match.choice.kind;
    show('#lobby',false);
    match.running=true;
    shake=0;
    start({horde:match.mode==='horde',withZombiePartners:match.mode==='horde'||match.fillSquad});
    $('#again').textContent='BACK TO LOBBY';
    $('#quit').textContent='LEAVE BRAWL';
    match.onStart();
  }

  function configureFighters() {
    if (!match) return;
    equip(player,match.choice);
    player.brawlId=0;
    player.onlineName=match.name;
    if (zombieMode(match.mode)) {
      enemies=[];
      if (!match.hosting) return;

      for (const peer of peers.values()) {
        peer.actor={...player,brawlId:enemies.length+1,onlineName:peer.name,mech:0,stun:0,fire:0,special:0,allyTimer:0};
        equip(peer.actor,peer.choice);
        enemies.push(peer.actor);
      }
      return;
    }
    if (!match.hosting) return;
    const peer=peers.values().next().value;
    const guestActor=enemies.reduce((closest,actor)=>!closest||dist(player,actor)<dist(player,closest)?actor:closest,null);
    peer.actor=guestActor;
    enemies.forEach((actor,index)=>{
      equip(actor,actor===guestActor?peer.choice:loadout(onlineRoster[index%onlineRoster.length],1));
      actor.brawlId=index+1;
    });
    guestActor.fire=guestActor.special=guestActor.allyTimer=0;
    guestActor.onlineName=peer.name;
    for (const [dx,dy] of [[76,38],[-76,38],[76,-38],[-76,-38],[0,84],[0,-84]]) {
      const point={x:player.x+dx,y:player.y+dy};
      const r=guestActor.r;
      if(point.x<r||point.x>map.width-r||point.y<r||point.y>map.height-r||
        map.walls.some(wall=>circleRect(point.x,point.y,r,wall))||
        enemies.some(actor=>actor!==guestActor&&dist(actor,point)<actor.r+r)||
        (selected===7&&volcanoArena.inLava(point))) continue;
      Object.assign(guestActor,point);
      break;
    }
  }

  function guestSuper(peer,taps) {
    const {actor:a,input}=peer;
    if(a.kind==='pizzeria')return; // Positions arrive separately from the map picker.
    if(a.kind==='cat'||a.kind==='tank'){
      peer.taps=(peer.taps||0)+taps;
      peer.tapWait=a.kind==='cat'?.4:.45;
    }else if(a.kind==='gamer'&&a.controlLink){
      if(taps>1||peer.releaseUntil>time){releaseGamerControl(a.controlLink);peer.releaseUntil=0}
      else peer.releaseUntil=time+.5;
    }else if(a.kind==='soldier'){
      if(a.mech>0&&a.rockets){
        for(let i=-2;i<=2;i++)shoot(a,a.angle+i*.13,false,25,true);
        a.rockets=false;
      }else if(a.special<=0){a.mech=12;a.rockets=true;a.special=20}
    }else if(a.special<=0&&!a.jawbreakers&&!zenSensei.busy(a)&&!vampire.busy(a)){
      a.special=fighterSuper(a,a.kind,input.aim);
    }
  }

  function resolveTaps(peer){
    const {actor:a,taps}=peer;
    peer.taps=0;
    if(a.kind==='cat'){
      const target=closestOpponent(a,90);
      if(!target)return;
      if(taps>=2){takeDamage(target,10,a);sound('slash')}
      else if(a.special<=0&&!isInvulnerable(target)){target.stun=20;a.special=12}
    }else if(taps>=4){
      a.onFoot=true;peer.ghost=null;a.shieldUntil=0;
    }else if(taps===3)startTankShield(a);
    else if(startTankRapid(a)&&!a.onFoot){
      peer.ghost={owner:a,x:a.x,y:a.y,side:sideOf(a),fire:0};
      a.onFoot=true;
    }
  }

  function driveGuest(dt) {
    if (!match?.running || !match.hosting) return;
    const now=performance.now();
    for (const peer of peers.values()) {
      const {actor:a,input}=peer;
      if (!a || a.hp<=0) continue;
      a.fire-=dt;
      a.hit=Math.max(0,a.hit-dt);
      a.mech=Math.max(0,a.mech-dt);
      if(a.kind!=='tank')a.special=Math.max(0,a.special-dt);
      if(a.kind==='army'&&(a.allyTimer-=dt)<=0){
        allies.push({owner:a,x:a.x,y:a.y,r:12,hp:50,max:50,fire:0,enemy:false,side:sideOf(a)});
        a.allyTimer=7;
      }
      if(peer.ghost){
        const ghost=peer.ghost,target=closestOpponent(ghost,Infinity);
        if(!(a.rapidUntil>time)){peer.ghost=null;a.onFoot=false}
        else if(target&&(ghost.fire-=dt)<=0){
          shoot(ghost,Math.atan2(target.y-ghost.y,target.x-ghost.x),false,2);
          ghost.fire=.15;
        }
      }
      if(peer.taps&&(peer.tapWait-=dt)<=0)resolveTaps(peer);
      if (now-peer.lastSeen>(match.mode==='horde'?1300:350) || a.stun>0 || a.spawnUntil>time || a.charmedUntil>time) continue;
      const origin=a.controlLink?.target||a;
      origin.angle=input.angle;
      origin.onlineAim=input.aim;
      if(zenSensei.busy(a))zenSensei.step(a,dt);
      else if(vampire.busy(a))vampire.step(a,dt);
      else {
        const speed=220*(inEnemyPuddle(origin)?.75:1)*(origin.webTimer>0?0:1);
        move(origin,input.x*speed*dt,input.y*speed*dt);
        if(input.fire&&a.fire<=0)a.fire=fighterAttack(a,a.kind,dt,input.aim,origin);
      }
      if(input.command>peer.lastCommand){
        guestSuper(peer,Math.min(4,input.command-peer.lastCommand));
        peer.lastCommand=input.command;
      }
    }
  }

  function ghosts(){
    if(match&&!match.hosting)return match.ghosts||[];
    return [tankGhost,...Array.from(peers.values(),p=>p.ghost)].filter(Boolean);
  }

  const actorFields=['x','y','r','hp','max','side','kind','outfit','angle','hit','lastWalk','walkPhase','walkAngle','brawlId',
    'bobNext','rockets','onFoot','rapidReadyAt','shieldReadyAt','jawbreakers','lastThrow','captionUntil','commandLine',
    'zenStrike','zenStrikeUntil','zenMeditatingUntil','zenAttackAngle','zenChargeLeft',
    'vampireSuper','vampireBiteUntil','vampireBiteAngle','bomberThrow','bomberAngle','bomberThrowUntil',
    'onlineName','pet','swing','enemy','stun','mech','spawnUntil','grassTime','shieldUntil','rapidUntil','webTimer','yaw','gasTickAt','lives','reviveAt'];
  const zombieFields=[...actorFields,'zombie','swipeUntil','riseUntil','boss','shielded','openUntil','slamAt'];
  const shotFields=['dogToy','life','weapon','control','enemy','x','y','vx','vy','radius','originX','originY','color','rocket','bobType','snack','padIndex','dude','hankRound','prize'];
  const grenadeFields=['x','y','t','bomber','color','gummy','hankBomb','bobBomb','dude','attachedTo'];
  const effectFields=['x','y','r','t','life','max','color','pixel','w','h'];
  // Keep clocks exact. Subpixel precision is enough for drawing moving objects.
  const spatial=new Set(['x','y','vx','vy','r','originX','originY','walkPhase','angle','walkAngle','hit','life','t']);
  function pick(value,fields){
    const result={};
    for(const key of fields){
      const field=value[key];
      if(field==null)continue;
      if(key==='attachedTo')result[key]=true;
      else if(key==='vampireSuper')result[key]={phase:field.phase};
      else result[key]=spatial.has(key)&&typeof field==='number'?Math.round(field*100)/100:field;
    }
    return result;
  }
  const pack=(values,fields)=>values.slice(-200).map(value=>pick(value,fields));

  function snapshot(peer) {
    const other=[{...player,kind:hero,mech,rockets:rocketsReady,onFoot:!tankMode},...enemies.filter(actor=>actor!==peer.actor)];
    return {
      knockouts:knockoutFeed.snapshot(),
      feedback:peer.feedback?.splice(0),sequence:++peer.sequence, held:match.remaining, lastCommand:peer.lastCommand, time, player:pick(peer.actor,actorFields), enemies:pack(other,actorFields),
      allies:pack(allies,actorFields), bullets:pack(bullets,shotFields), grenades:pack(grenades,grenadeFields),
      gasStartedAt:meteorGas.startedAt, zombies:pack(meteorGas.zombies,zombieFields),
      puddles:pack(puddles,effectFields), particles:pack(particles.slice(-32),effectFields), strikes:pack(airstrikes,effectFields),
      ping:arenaOverview.sharedMark(peer.actor),
      ghosts:ghosts().map(({x,y})=>({x,y})), piles:prizePile.pack(peer.actor), raids:bomber.pack(), drops:giveaway.pack(),
      steering:peer.actor.controlLink?.target.brawlId, controlLeft:Math.max(0,(peer.actor.controlLink?.endsAt||0)-time),
      weaponWait:peer.actor.fire, cooldown:peer.actor.special, blue:$('#bluePoints').textContent, red:$('#redPoints').textContent, guestKnockouts:peer.knockouts,
      result:state==='result'?$('#resultTitle').textContent:null,
      squad:teamBattle.squadFrame(peer.actor),
      apocalypse:zombieMode(match.mode)?zombieApocalypse.pack():undefined,
      interval:match.mode==='horde'?hordeInterval():undefined
    };
  }

  // Only the joining screen blends positions. Damage, respawns and teleports
  // still come directly from the host, even after a burst of delayed packets.
  function blendPositions(frame,now){
    const previous=new Map([...enemies,player,...meteorGas.zombies].map(a=>[a.brawlId,a]));
    match.motion=[];
    match.blendAt=now;
    match.blendDuration=clamp(now-match.receivedAt,35,Math.min(120,match.interval*1.35));
    for(const actor of [frame.player,...frame.enemies,...(frame.zombies||[])]){
      const old=previous.get(actor.brawlId);
      if(!old||actor.brawlId==null||old.kind!==actor.kind||old.hp<=0||actor.hp<=0||
        old.spawnUntil!==actor.spawnUntil||dist(old,actor)>90)continue;
      match.motion.push({actor,x:old.x,y:old.y,dx:actor.x-old.x,dy:actor.y-old.y});
      actor.x=old.x;actor.y=old.y;
    }
  }

  function applySnapshot(frame, peer) {
    if (!frame.player||!Number.isFinite(frame.player.x)||!Array.isArray(frame.enemies)) return;
    if (zombieMode(match.mode) && !frame.apocalypse) return;
    if(Number.isInteger(frame.sequence)){
      if(frame.sequence<=peer.sequence)return;
      peer.sequence=frame.sequence;
    }
    const now=performance.now();
    peer.lastSeen=now;
    match.hostHold=frame.held||0;
    if (!match.running) {
      // A guest rejoining from Friends adopts the original fighter and command counter.
      if(HERO_TYPES.includes(frame.player.kind))match.choice.kind=frame.player.kind;
      command=frame.lastCommand||0;
      beginRound();
    }
    else if(state==='playing'&&!frame.result)blendPositions(frame,now);
    else match.motion=null;
    match.receivedAt=now;
    time=frame.time;
    knockoutFeed.receive(frame.knockouts);
    player=frame.player;
    enemies=frame.enemies;
    meteorGas.receive(frame.gasStartedAt,frame.zombies);
    if (enemies[0]) enemies[0].onlineName=peer.name;
    allies=frame.allies;
    bullets=frame.bullets;
    grenades=frame.grenades;
    puddles=frame.puddles;
    particles=frame.particles;
    airstrikes=frame.strikes;
    cooldown=frame.cooldown;
    if(HERO_TYPES.includes(player.kind))hero=player.kind;
    fireTimer=frame.weaponWait||0;
    mech=player.mech||0; rocketsReady=!!player.rockets; tankMode=!player.onFoot;
    controlled=frame.steering==null?null:enemies.find(a=>a.brawlId===frame.steering)||null;
    controlTime=frame.controlLeft||0;
    match.ghosts=frame.ghosts;
    bobNext=player.bobNext?'stare':'brush';
    prizePile.receive(frame.piles||[]);
    for(const event of frame.feedback||[]){
      if(event.heal)combatFeedback.heal();
      else combatFeedback.hit(event,event.damage,event.ko);
    }
    bomber.receive(frame.raids||[]);
    giveaway.receive(frame.drops||[]);
    if (match.mode==='horde') match.interval=clamp(frame.interval||updateInterval,updateInterval,432);
    $('#bluePoints').textContent=frame.blue;
    $('#redPoints').textContent=frame.red;
    $('#myKnockouts').textContent=frame.guestKnockouts;
    arenaOverview.receiveMark(frame.ping);
    if (zombieMode(match.mode)) zombieApocalypse.receive(frame.apocalypse);
    else if(frame.squad)teamBattle.receiveSquad(frame.squad,frame.result);
    else if (frame.result && state==='playing') {
      finish(frame.result==='BLUE WINS!');
      $('#resultLabel').textContent='ONLINE TEAM BATTLE';
      $('#resultTitle').textContent=frame.result;
    }
    if (state==='playing') updateHud();
  }

  function receive(peer,event,body) {
    if (event==='leave') { disconnect(peer,'Your friend left the brawl.'); return; }
    if (!match.hosting) {
      if (event==='snapshot' && body) applySnapshot(body,peer);
      if (event==='waiting') peer.lastSeen=performance.now();
      if(event==='lineup'&&!match.running&&match.onLobby&&Array.isArray(body?.friends)){
        peer.lastSeen=performance.now();
        if(!match.staged){
          match.staged=true;
          const others=body.friends.slice(0,9).map(f=>({...loadout(f?.kind,f?.level,f?.outfit),name:String(f?.name||'Friend').slice(0,24)}));
          match.onLobby(false,others,match.mode,match.arena);
        }
      }
      return;
    }
    if (event==='ready') {
      peer.lastSeen=performance.now();
      if (match.running) return;
      if(match.staged)return;
      peer.supportsLobby=body?.lobby===true;
      if (!peer.ready) peer.choice=loadout(body?.kind,body?.level,body?.outfit);
      peer.ready=true;
      const total=readyCount();
      match.onWaiting(total,match.required);
      if (total===match.required) {
        if (match.mode==='horde') startHorde();
        else stageParty();
      }
    } else if (event==='input' && body && Number.isFinite(body.angle) && Number.isFinite(body.x) && Number.isFinite(body.y)) {
      peer.lastSeen=performance.now();
      // Input may still arrive when the snapshots in the other direction are lost.
      peer.missingFramesAt=body.missingFrames ? peer.missingFramesAt??peer.lastSeen : null;
      // Clamp before normalizing so very large input values cannot overflow into NaN.
      const x=clamp(body.x,-2,2), y=clamp(body.y,-2,2);
      const length=Math.max(1,Math.hypot(x,y));
      const aim=Number.isFinite(body.aim?.x)&&Number.isFinite(body.aim?.y)
        ? {x:clamp(body.aim.x,0,map.width),y:clamp(body.aim.y,0,map.height)}:null;
      peer.input={aim,x:x/length,y:y/length,angle:body.angle,fire:body.fire===true,
        command:Number.isInteger(body.command)?body.command:peer.lastCommand};
    } else if (match.running && !match.recovering && event==='pile' && peer.actor?.kind==='pizzeria' &&
        peer.actor.hp>0 && !(peer.actor.stun>0) && Number.isFinite(body?.x) && Number.isFinite(body?.y)) {
      prizePile.place(peer.actor,body.x,body.y);
    } else if (match.running && !match.recovering && event==='ping' && Number.isInteger(body?.id) && peer.actor?.hp<=0) {
      const target=[player,...enemies,...meteorGas.zombies].find(actor=>actor.brawlId===body.id);
      arenaOverview.pingFighter(target,peer.actor);
    }
  }

  function connect(connection,host,mapIndex,name,ended,started,{mode='teams',ownName,onWaiting=()=>{},onLobby,reopen}={}) {
    if (!match) {
      const required=mode==='horde'?zombieApocalypse.maxHordeGuests:mode==='zombies'?2:1;
      match={choice:loadout(hero,progress.levels[hero],globalThis.mayhemPass?.selectedSkin(hero)),hosting:host,arena:mapIndex,mode,name:ownName,onStart:started,onWaiting,onLobby,running:false,required,interval:updateInterval,
        previous:{hero,selected,mode:battleMode.value,hordeSelected,again:$('#again').innerHTML,quit:$('#quit').textContent}};
      intervalStamp=command=0;
    }
    if (match.running || match.mode!==mode || match.arena!==mapIndex || match.hosting!==host ||
        peers.size>=(host?match.required:1)) throw Error('The current brawl is already full.');
    const peer={connection,reopen,name,onEnd:ended,lastSeen:performance.now(),ready:false,
      sequence:0,lastCommand:0,knockouts:0,input:{x:0,y:0,angle:0,fire:false,command:0}};
    peers.add(peer);
    attach(peer,connection);
  }

  function attach(peer,connection){
    peer.connection=connection;
    peer.offline=false;
    connection.receive=(event,body)=>{
      if(event==='snapshot'||event==='input'||event==='ready')peer.awaiting=false;
      receive(peer,event,body);
    };
    connection.disconnected=()=>{
      if(!match?.running || state==='result')return disconnect(peer,'Lost the match connection.');
      peer.offline=true;
      peer.retryAt=0;
    };
  }

  // Replace only the transport. Keep the same actor, score, timers and sequence.
  async function reconnect(peer,now){
    if(!peer.reopen || peer.retrying || now<(peer.retryAt||0) || navigator.onLine===false)return;
    peer.retrying=true;
    const old=peer.connection,seen=peer.lastSeen;
    try {
      const next=await peer.reopen();
      if(!peers.has(peer) || (!peer.offline && peer.lastSeen!==seen && peer.missingFramesAt==null)){
        next.close();
        return;
      }
      old.receive=old.disconnected=()=>{};
      old.close();
      attach(peer,next);
      peer.awaiting=true;
      peer.retryAt=performance.now()+8000;
      intervalStamp=0;
    } catch {
      peer.retryAt=performance.now()+2500;
    } finally {peer.retrying=false;}
  }

  function checkConnection(now){
    if(!match?.running||state==='result'||match.checkedAt===now)return;
    match.checkedAt=now;
    let remaining=0;
    for(const peer of peers){
      const silent=now-peer.lastSeen;
      if(!peer.offline && !peer.awaiting && silent<silenceMs && peer.missingFramesAt==null){
        peer.holdStart=null;
        continue;
      }
      peer.holdStart??=Math.min(now,peer.lastSeen+silenceMs,peer.missingFramesAt??Infinity);
      const elapsed=now-peer.holdStart;
      if(elapsed>=holdMs){
        disconnect(peer,'Reconnection timed out. Send a new invite to play again.');
        return;
      }
      remaining=Math.max(1,Math.min(remaining||holdMs/1000,Math.ceil((holdMs-elapsed)/1000)));
      if(peer.offline||elapsed>=(match.hosting?5000:3000))reconnect(peer,now);
    }
    match.remaining=remaining;
    const seconds=remaining||match.hostHold||0;
    if(match.recovering===seconds)return;
    if(seconds&&!match.recovering){
      mouse.down=false;keys={};resetTouchPads();
    }
    match.recovering=seconds;
    const banner=$('#brawlConnection');
    banner.hidden=!seconds;
    if(seconds)banner.textContent='Brawl paused · Reconnecting… '+seconds+'s · Keep this game open';
  }

  function readyCount() { return Array.from(peers.values()).filter(peer=>peer.ready).length; }

  function startZombieSquad(){
    if(match?.mode==='horde')return startHorde();
    if(!match?.hosting||match.mode!=='zombies'||match.running||!readyCount())return false;
    for(const peer of peers)if(!peer.ready)closePeer(peer,undefined,true);
    match.fillSquad=true;
    stageParty();
    return true;
  }

  function startHorde() {
    if (!match?.hosting || match.mode!=='horde' || match.running || !readyCount() || !zombieApocalypse.hordeSchedule().live) return false;
    for (const peer of peers.values()) if (!peer.ready) closePeer(peer,undefined,true);
    stageParty();
    return true;
  }

  function closePeer(peer,reason,sendLeave) {
    peers.delete(peer);
    peer.connection.disconnected=()=>{};
    peer.connection.receive=()=>{};
    if (sendLeave) peer.connection.send('leave');
    peer.connection.close();
    peer.onEnd?.(reason);
  }

  function disconnect(peer,reason) {
    if (match?.hosting && match.mode==='horde' && match.running) {
      zombieApocalypse.replaceGuest(peer.actor);
      closePeer(peer,undefined,false);
    } else if (match?.hosting && zombieMode(match.mode) && !match.running && !match.staged && peers.size>1) {
      closePeer(peer,reason,false);
      match.onWaiting(readyCount(),match.required);
    } else menu(reason);
  }

  function tick(now) {
    if (!match) return;
    if(match.motion){
      const fraction=clamp((now-match.blendAt)/match.blendDuration,0,1);
      for(const {actor,x,y,dx,dy} of match.motion){
        actor.x=x+dx*fraction;actor.y=y+dy*fraction;
      }
      if(fraction===1)match.motion=null;
    }
    if(match.running)checkConnection(now);
    else for(const peer of peers){
      if(now-peer.lastSeen>18000){disconnect(peer,'Your friend could not connect.');return}
    }
    if(!match)return;
    const interval=match.mode==='horde'?(match.hosting?hordeInterval():match.interval):updateInterval;
    if (now-intervalStamp<(match.running?interval:750)) return;
    intervalStamp=now;
    for (const peer of peers.values()) {
      if (match.hosting) {
        if (match.running) peer.connection.send('snapshot',snapshot(peer));
        else if(match.staged){
          const friends=[{...match.choice,name:match.name},...[...peers].filter(p=>p!==peer).map(p=>({...p.choice,name:p.name}))];
          peer.connection.send('lineup',{friends});
        }else if (zombieMode(match.mode)) peer.connection.send('waiting');
      } else if (match.running) {
        peer.connection.send('input',{...controls(),missingFrames:!!match.remaining});
        aimTouch.tapped=false;
      } else peer.connection.send('ready',{...match.choice,lobby:!!match.onLobby});
    }
  }

  function leave(reason) {
    if (!match) return;
    const {previous}=match;
    match=null;
    $('#brawlConnection').hidden=true;
    $('#again').innerHTML=previous.again;
    $('#quit').textContent=previous.quit;
    controlled=null;controlTime=0;
    hero=previous.hero;
    hordeSelected=previous.hordeSelected;
    battleMode.value=previous.mode;
    selectMap(previous.selected);
    refreshShop();
    for (const peer of peers.values()) closePeer(peer,reason,true);
  }

  function peerFor(actor) {
    for (const peer of peers.values()) if (peer.actor===actor) return peer;
  }
  return {connect,startParty,tick,configureFighters,driveGuest,leave,startHorde,startZombieSquad,ghosts,
    placePile(x,y){peers.values().next().value.connection.send('pile',{x,y});return true;},
    useGuestSuper(){
      if(!match?.running||match.hosting||match.recovering||state!=='playing'||player.hp<=0)return;
      if(hero==='pizzeria'){prizePile.toggle();mouse.down=false;resetTouchPads();updateHud();return;}
      command++;
    },
    sendPing(id){
      if (!match?.running || match.hosting || state!=='playing' || player.hp>0 || !Number.isInteger(id)) return false;
      peers.values().next().value.connection.send('ping',{id});
      return true;
    },
    feedback(actor,event){
      const peer=peerFor(actor);
      if(!peer)return;
      peer.feedback??=[];
      if(peer.feedback.length<12)peer.feedback.push(event);
    },
    isGuestActor:actor=>Boolean(peerFor(actor)),
    recordKnockout(actor){const peer=peerFor(actor); if(peer)peer.knockouts++;},
    clearGuestRecharge(actor){const peer=peerFor(actor); if(peer){actor.fire=actor.special=actor.mech=0;peer.lastCommand=peer.input.command;peer.taps=peer.tapWait=0;peer.ghost=null;}},
    get recovering(){return Boolean(match?.recovering);},
    checkConnection,
    get guest(){return Boolean(match&&!match.hosting);},
    get mode(){return match?.mode;},
    get staged(){return Boolean(match?.staged);},
    get waiting(){return Boolean(match&&!match.running);},
    get active(){return Boolean(match);}
  };
})();
