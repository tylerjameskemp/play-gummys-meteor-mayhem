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
  let relay, hosting, arena, partner, onEnd, onStart, guestActor, running, previous;
  let input={}, command=0, lastCommand=0, guestCharge=0, guestFire=0, guestKnockouts=0;
  let intervalStamp=0, peerStamp=0, startedAt=0;

  function controls() {
    if (state!=='playing') return {x:0,y:0,angle:player.angle,fire:false,command};
    const x=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+moveTouch.x;
    const y=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)+moveTouch.y;
    const touch=Math.hypot(aimTouch.x,aimTouch.y)>.2;
    let angle=player.angle;
    if(touch) angle=Math.atan2(aimTouch.y,aimTouch.x);
    else if(mouse.hasAim) angle=Math.atan2(mouse.y-(canvas.height/2+(player.y-camera.y)*camera.scale),
      mouse.x-(canvas.width/2+(player.x-camera.x)*camera.scale));
    return {x,y,angle,fire:mouse.down||touch,command};
  }

  function beginRound() {
    battleMode.value='teams';
    selectMap(arena);
    hero='gummy';
    show('#lobby',false);
    running=true;
    start();
    $('#again').textContent='BACK TO LOBBY';
    $('#quit').textContent='LEAVE BRAWL';
    onStart();
  }

  function configureFighters() {
    if (!relay||!hosting) return;
    guestActor=enemies.reduce((closest,actor)=>!closest||dist(player,actor)<dist(player,closest)?actor:closest,null);
    enemies.forEach((actor,index)=>{
      actor.kind=actor===guestActor?'gummy':onlineRoster[index%onlineRoster.length];
      actor.hp=actor.max=HERO_HP[actor.kind];
      actor.brawlId=index+1;
    });
    player.hp=player.max=HERO_HP.gummy;
    player.brawlId=0;
    guestActor.onlineName=partner;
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
    if (!running||!hosting||!guestActor||guestActor.hp<=0) return;
    guestFire=Math.max(0,guestFire-dt);
    guestCharge=Math.max(0,guestCharge-dt);
    if (performance.now()-peerStamp>350||guestActor.stun>0) return;
    const speed=220*(inEnemyPuddle(guestActor)?.75:1)*(guestActor.webTimer>0?0:1);
    move(guestActor,input.x*speed*dt,input.y*speed*dt);
    guestActor.angle=input.angle;
    if (input.fire&&guestFire<=0) {
      shoot(guestActor,guestActor.angle,false,2);
      guestFire=.14;
    }
    if (input.command!==lastCommand) {
      lastCommand=input.command;
      if (guestCharge>0) return;
      grenades.push({owner:guestActor,x:guestActor.x,y:guestActor.y,vx:Math.cos(input.angle)*420,
        vy:Math.sin(input.angle)*420,t:2,gummy:true});
      guestCharge=10;
    }
  }

  const actorFields=['x','y','r','hp','max','side','kind','angle','hit','lastWalk','walkPhase','walkAngle','brawlId',
    'onlineName','stun','mech','spawnUntil','grassTime','shieldUntil','rapidUntil','webTimer','yaw','gasTickAt'];
  const zombieFields=[...actorFields,'zombie','swipeUntil','riseUntil'];
  const shotFields=['x','y','vx','vy','radius','color','rocket','bobType','snack','padIndex','dude','hankRound','prize'];
  const grenadeFields=['x','y','t','gummy','hankBomb','bobBomb','dude','attachedTo'];
  const effectFields=['x','y','r','t','life','max','color','pixel','w','h'];
  const pick=(value,fields)=>Object.fromEntries(fields.filter(key=>value[key]!==undefined).map(key=>[key,key==='attachedTo'?!!value[key]:value[key]]));
  const pack=(values,fields)=>values.slice(-200).map(value=>pick(value,fields));

  function snapshot() {
    const other=[{...player,kind:'gummy'},...enemies.filter(actor=>actor!==guestActor)];
    return {
      time, player:pick(guestActor,actorFields), enemies:pack(other,actorFields),
      allies:pack(allies,actorFields), bullets:pack(bullets,shotFields), grenades:pack(grenades,grenadeFields),
      gasStartedAt:meteorGas.startedAt, zombies:pack(meteorGas.zombies,zombieFields),
      puddles:pack(puddles,effectFields), particles:pack(particles,effectFields), strikes:pack(airstrikes,effectFields),
      ping:arenaOverview.sharedMark(guestActor),
      cooldown:guestCharge, blue:$('#bluePoints').textContent, red:$('#redPoints').textContent, guestKnockouts,
      result:state==='result'?$('#resultTitle').textContent:null
    };
  }

  function applySnapshot(frame) {
    if (!frame.player||!Number.isFinite(frame.player.x)||!Array.isArray(frame.enemies)) return;
    if (!running) beginRound();
    time=frame.time;
    player=frame.player;
    enemies=frame.enemies;
    meteorGas.receive(frame.gasStartedAt,frame.zombies);
    if (enemies[0]) enemies[0].onlineName=partner;
    allies=frame.allies;
    bullets=frame.bullets;
    grenades=frame.grenades;
    puddles=frame.puddles;
    particles=frame.particles;
    airstrikes=frame.strikes;
    cooldown=frame.cooldown;
    $('#bluePoints').textContent=frame.blue;
    $('#redPoints').textContent=frame.red;
    $('#myKnockouts').textContent=frame.guestKnockouts;
    arenaOverview.receiveMark(frame.ping);
    if (frame.result&&state==='playing') {
      finish(frame.result==='BLUE WINS!');
      $('#resultLabel').textContent='ONLINE TEAM BATTLE';
      $('#resultTitle').textContent=frame.result;
    }
    if (state==='playing') updateHud();
  }

  function connect(connection,host,mapIndex,name,ended,started) {
    relay=connection;
    hosting=host;
    arena=mapIndex;
    partner=name;
    onEnd=ended;
    onStart=started;
    previous={hero,selected,mode:battleMode.value,again:$('#again').innerHTML,quit:$('#quit').textContent};
    running=false;
    startedAt=peerStamp=performance.now();
    intervalStamp=command=lastCommand=guestFire=guestCharge=guestKnockouts=0;
    input={x:0,y:0,angle:0,fire:false,command:0};
    relay.receive=(event,body)=>{
      if(event==='leave'){ end('Your friend left the brawl.'); return; }
      if(hosting&&event==='ready'){
        peerStamp=performance.now();
        if(!running)beginRound();
      } else if(hosting&&event==='input'&&body&&Number.isFinite(body.angle)&&Number.isFinite(body.x)&&Number.isFinite(body.y)){
        peerStamp=performance.now();
        const length=Math.max(1,Math.hypot(body.x,body.y));
        input={x:body.x/length,y:body.y/length,angle:body.angle,fire:body.fire===true,
          command:Number.isInteger(body.command)?body.command:lastCommand};
      } else if(hosting&&running&&event==='ping'&&Number.isInteger(body?.id)&&guestActor?.hp<=0){
        const target=body.id===player.brawlId?player:enemies.find(actor=>actor.brawlId===body.id);
        arenaOverview.pingFighter(target,guestActor);
      } else if(!hosting&&event==='snapshot'&&body){
        peerStamp=performance.now();
        applySnapshot(body);
      }
    };
    relay.disconnected=()=>end('Lost the match connection. Invite your friend again to retry.');
  }

  function tick(now) {
    if(!relay) return;
    const timeout=running?8500:18000;
    if(now-(running?peerStamp:startedAt)>timeout&&state!=='result') {
      end('The other player is no longer connected.');
      return;
    }
    if(now-intervalStamp<updateInterval) return;
    intervalStamp=now;
    if(hosting&&running) relay.send('snapshot',snapshot());
    else if(!hosting&&running) relay.send('input',controls());
    else if(!hosting) relay.send('ready');
  }

  function leave(reason) {
    if (!relay) return;
    const connection=relay;
    relay=null;
    running=false;
    guestActor=null;
    connection.disconnected=()=>{};
    connection.send('leave');
    connection.close();
    $('#again').innerHTML=previous.again;
    $('#quit').textContent=previous.quit;
    hero=previous.hero;
    battleMode.value=previous.mode;
    selectMap(previous.selected);
    refreshShop();
    const callback=onEnd;
    onEnd=null;
    callback?.(reason);
  }

  function end(reason) {
    menu(reason);
  }

  return {connect,tick,configureFighters,driveGuest,leave,
    sendPing(id){
      if(!relay||!running||state!=='playing'||player.hp>0||!Number.isInteger(id))return false;
      relay.send('ping',{id});
      return true;
    },
    isGuestActor:actor=>actor===guestActor,
    recordKnockout(actor){if (actor===guestActor) guestKnockouts++;},
    clearGuestRecharge(actor){if (actor===guestActor) guestFire=guestCharge=0;},
    useGuestSuper(){if(state==='playing' && player.hp>0)command++;},
    get guest(){return Boolean(relay&&!hosting);},
    get waiting(){return Boolean(relay&&!running);},
    get active(){return Boolean(relay);}
  };
})();
