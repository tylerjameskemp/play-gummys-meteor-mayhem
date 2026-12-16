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
          if (socket.bufferedAmount<65536) transmit(topic,'broadcast',{type:'broadcast',event,payload},String(++serial));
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
  const updateInterval=55;
  const onlineRoster=['gummy','soldier','bob','tank','army'];
  const peers=new Map();
  let match, command=0, intervalStamp=0;
  const zombieMode=mode=>mode==='zombies'||mode==='horde';
  const hordeInterval=()=>Math.max(updateInterval,peers.size*48);

  function controls() {
    if (state!=='playing') return {x:0,y:0,angle:player.angle,fire:false,command};
    const x=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+moveTouch.x;
    const y=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)+moveTouch.y;
    return {x,y,angle:pointerAimAngle(player),fire:player.hp>0&&shootingInput(),command};
  }

  function beginRound() {
    battleMode.value=zombieMode(match.mode)?'zombies':match.mode;
    hordeSelected=match.mode==='horde';
    selectMap(match.arena);
    hero='gummy';
    show('#lobby',false);
    match.running=true;
    start({horde:match.mode==='horde',withZombiePartners:match.mode==='horde'});
    $('#again').textContent='BACK TO LOBBY';
    $('#quit').textContent='LEAVE BRAWL';
    match.onStart();
  }

  function configureFighters() {
    if (!match) return;
    if (zombieMode(match.mode)) {
      enemies=[];
      if (!match.hosting) return;
      player.brawlId=0;
      player.onlineName=match.name;
      for (const peer of peers.values()) {
        peer.actor={...player,brawlId:enemies.length+1,kind:'gummy',onlineName:peer.name};
        enemies.push(peer.actor);
      }
      return;
    }
    if (!match.hosting) return;
    const peer=peers.values().next().value;
    const guestActor=enemies.reduce((closest,actor)=>!closest||dist(player,actor)<dist(player,closest)?actor:closest,null);
    peer.actor=guestActor;
    enemies.forEach((actor,index)=>{
      actor.kind=actor===guestActor?'gummy':onlineRoster[index%onlineRoster.length];
      actor.hp=actor.max=HERO_HP[actor.kind];
      actor.brawlId=index+1;
    });
    player.hp=player.max=HERO_HP.gummy;
    player.brawlId=0;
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

  function driveGuest(dt) {
    if (!match?.running || !match.hosting) return;
    const now=performance.now();
    for (const peer of peers.values()) {
      const {actor,input}=peer;
      if (!actor || actor.hp<=0) continue;
      peer.fire=Math.max(0,peer.fire-dt);
      peer.charge=Math.max(0,peer.charge-dt);
      if (now-peer.lastSeen>(match.mode==='horde'?1300:350) || actor.stun>0 || actor.spawnUntil>time) continue;
      const speed=220*(inEnemyPuddle(actor)?.75:1)*(actor.webTimer>0?0:1);
      move(actor,input.x*speed*dt,input.y*speed*dt);
      actor.angle=input.angle;
      if (input.fire && peer.fire<=0) {
        shoot(actor,actor.angle,false,2);
        peer.fire=.14;
      }
      if (input.command===peer.lastCommand) continue;
      peer.lastCommand=input.command;
      if (peer.charge>0) continue;
      grenades.push({owner:actor,x:actor.x,y:actor.y,vx:Math.cos(input.angle)*420,
        vy:Math.sin(input.angle)*420,t:2,gummy:true});
      peer.charge=10;
    }
  }

  const actorFields=['x','y','r','hp','max','side','kind','angle','hit','lastWalk','walkPhase','walkAngle','brawlId',
    'onlineName','pet','swing','enemy','stun','mech','spawnUntil','grassTime','shieldUntil','rapidUntil','webTimer','yaw','gasTickAt','lives','reviveAt'];
  const zombieFields=[...actorFields,'zombie','swipeUntil','riseUntil','boss','shielded','openUntil','slamAt'];
  const shotFields=['x','y','vx','vy','radius','color','rocket','bobType','snack','padIndex','dude','hankRound','prize'];
  const grenadeFields=['x','y','t','gummy','hankBomb','bobBomb','dude','attachedTo'];
  const effectFields=['x','y','r','t','life','max','color','pixel','w','h'];
  const pick=(value,fields)=>Object.fromEntries(fields.filter(key=>value[key]!==undefined).map(key=>[key,key==='attachedTo'?!!value[key]:value[key]]));
  const pack=(values,fields)=>values.slice(-200).map(value=>pick(value,fields));

  function snapshot(peer) {
    const other=[{...player,kind:'gummy'},...enemies.filter(actor=>actor!==peer.actor)];
    return {
      time, player:pick(peer.actor,actorFields), enemies:pack(other,actorFields),
      allies:pack(allies,actorFields), bullets:pack(bullets,shotFields), grenades:pack(grenades,grenadeFields),
      gasStartedAt:meteorGas.startedAt, zombies:pack(meteorGas.zombies,zombieFields),
      puddles:pack(puddles,effectFields), particles:pack(particles,effectFields), strikes:pack(airstrikes,effectFields),
      ping:arenaOverview.sharedMark(peer.actor),
      cooldown:peer.charge, blue:$('#bluePoints').textContent, red:$('#redPoints').textContent, guestKnockouts:peer.knockouts,
      result:state==='result'?$('#resultTitle').textContent:null,
      apocalypse:zombieMode(match.mode)?zombieApocalypse.pack():undefined,
      interval:match.mode==='horde'?hordeInterval():undefined
    };
  }

  function applySnapshot(frame, peer) {
    if (!frame.player||!Number.isFinite(frame.player.x)||!Array.isArray(frame.enemies)) return;
    if (zombieMode(match.mode) && !frame.apocalypse) return;
    if (!match.running) beginRound();
    time=frame.time;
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
    if (match.mode==='horde') match.interval=clamp(frame.interval||updateInterval,updateInterval,432);
    $('#bluePoints').textContent=frame.blue;
    $('#redPoints').textContent=frame.red;
    $('#myKnockouts').textContent=frame.guestKnockouts;
    arenaOverview.receiveMark(frame.ping);
    if (zombieMode(match.mode)) zombieApocalypse.receive(frame.apocalypse);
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
      if (event==='snapshot' && body) { peer.lastSeen=performance.now(); applySnapshot(body,peer); }
      if (event==='waiting') peer.lastSeen=performance.now();
      return;
    }
    if (event==='ready') {
      peer.lastSeen=performance.now();
      if (match.running) return;
      peer.ready=true;
      const total=readyCount();
      match.onWaiting(total,match.required);
      if (total===match.required) {
        if (match.mode==='horde') startHorde();
        else beginRound();
      }
    } else if (event==='input' && body && Number.isFinite(body.angle) && Number.isFinite(body.x) && Number.isFinite(body.y)) {
      peer.lastSeen=performance.now();
      // Clamp before normalizing so very large input values cannot overflow into NaN.
      const x=clamp(body.x,-2,2), y=clamp(body.y,-2,2);
      const length=Math.max(1,Math.hypot(x,y));
      peer.input={x:x/length,y:y/length,angle:body.angle,fire:body.fire===true,
        command:Number.isInteger(body.command)?body.command:peer.lastCommand};
    } else if (match.running && event==='ping' && Number.isInteger(body?.id) && peer.actor?.hp<=0) {
      const target=[player,...enemies,...meteorGas.zombies].find(actor=>actor.brawlId===body.id);
      arenaOverview.pingFighter(target,peer.actor);
    }
  }

  function connect(connection,host,mapIndex,name,ended,started,{mode='teams',ownName,onWaiting=()=>{}}={}) {
    if (!match) {
      const required=mode==='horde'?zombieApocalypse.maxHordeGuests:mode==='zombies'?2:1;
      match={hosting:host,arena:mapIndex,mode,name:ownName,onStart:started,onWaiting,running:false,required,interval:updateInterval,
        previous:{hero,selected,mode:battleMode.value,hordeSelected,again:$('#again').innerHTML,quit:$('#quit').textContent}};
      intervalStamp=command=0;
    }
    if (match.running || match.mode!==mode || match.arena!==mapIndex || match.hosting!==host ||
        peers.size>=(host?match.required:1)) throw Error('The current brawl is already full.');
    const peer={connection,name,onEnd:ended,lastSeen:performance.now(),ready:false,charge:0,fire:0,
      lastCommand:0,knockouts:0,input:{x:0,y:0,angle:0,fire:false,command:0}};
    peers.set(connection,peer);
    connection.receive=(event,body)=>receive(peer,event,body);
    connection.disconnected=()=>disconnect(peer,'Lost the match connection.');
  }

  function readyCount() { return Array.from(peers.values()).filter(peer=>peer.ready).length; }

  function startHorde() {
    if (!match?.hosting || match.mode!=='horde' || match.running || !readyCount() || !zombieApocalypse.hordeSchedule().live) return false;
    for (const peer of peers.values()) if (!peer.ready) closePeer(peer,undefined,true);
    beginRound();
    return true;
  }

  function closePeer(peer,reason,sendLeave) {
    peers.delete(peer.connection);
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
    } else if (match?.hosting && zombieMode(match.mode) && !match.running && peers.size>1) {
      closePeer(peer,reason,false);
      match.onWaiting(readyCount(),match.required);
    } else menu(reason);
  }

  function tick(now) {
    if (!match) return;
    const timeout=match.running?8500:18000;
    for (const peer of peers.values()) {
      if (now-peer.lastSeen>timeout && state!=='result') { disconnect(peer,'The other player is no longer connected.'); return; }
    }
    const interval=match.mode==='horde'?(match.hosting?hordeInterval():match.interval):updateInterval;
    if (now-intervalStamp<(match.running?interval:750)) return;
    intervalStamp=now;
    for (const peer of peers.values()) {
      if (match.hosting) {
        if (match.running) peer.connection.send('snapshot',snapshot(peer));
        else if (zombieMode(match.mode)) peer.connection.send('waiting');
      } else if (match.running) {
        peer.connection.send('input',controls());
        aimTouch.tapped=false;
      } else peer.connection.send('ready');
    }
  }

  function leave(reason) {
    if (!match) return;
    const {previous}=match;
    match=null;
    $('#again').innerHTML=previous.again;
    $('#quit').textContent=previous.quit;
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
  return {connect,tick,configureFighters,driveGuest,leave,startHorde,
    useGuestSuper(){if(match?.running && !match.hosting && state==='playing' && player.hp>0 && cooldown<=0)command++;},
    sendPing(id){
      if (!match?.running || match.hosting || state!=='playing' || player.hp>0 || !Number.isInteger(id)) return false;
      peers.values().next().value.connection.send('ping',{id});
      return true;
    },
    isGuestActor:actor=>Boolean(peerFor(actor)),
    recordKnockout(actor){const peer=peerFor(actor); if(peer)peer.knockouts++;},
    clearGuestRecharge(actor){const peer=peerFor(actor); if(peer)peer.fire=peer.charge=0;},
    get guest(){return Boolean(match&&!match.hosting);},
    get mode(){return match?.mode;},
    get waiting(){return Boolean(match&&!match.running);},
    get active(){return Boolean(match);}
  };
})();
