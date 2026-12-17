'use strict';

const gummyFriends = (() => {
  const host = gummyFriendsConfig.host;
  const key = gummyFriendsConfig.publishableKey;
  const storageKey = 'gummy-friends-session-v1';
  const profileKey = 'gummy-friends-profile-v1';
  const guestAvatarKey = 'gummy-guest-avatar';
  const skipKey = 'gummy-friends-skipped-v1';
  const dialog = document.querySelector('#friendsDialog');
  const status = document.querySelector('#friendsStatus');
  const signup = document.querySelector('#friendsSignup');
  const signedIn = document.querySelector('#friendsSignedIn');
  const search = document.querySelector('#friendsSearch');
  const found = document.querySelector('#friendsFound');
  const friendList = document.querySelector('#friendsList');
  const requests = document.querySelector('#friendRequests');
  const matches = document.querySelector('#friendBrawls');
  const launch = document.querySelector('#friendsLaunch');
  const squadStart = document.querySelector('#startHordeSquad');
  const browserOnline = location.protocol !== 'file:';
  let session, me, refreshTask, syncTask, profileTask, connecting;
  const rooms=new Map();
  let outgoingSquad=[], joinAttempt=0;
  let lastLists = '';
  // A fresh tab must never silently reopen a room from a previous session.
  const joining=new Set(), closing=new Set(), closeTasks=new Map();
  const closeKey='gummy-brawls-to-close-v1';
  try { for(const id of JSON.parse(localStorage.getItem(closeKey)||'[]'))closing.add(id); } catch {}
  function saveClosures(){
    try { localStorage.setItem(closeKey,JSON.stringify([...closing])); } catch {}
  }
  function closeRoom(id){
    joining.delete(id);
    closing.add(id);
    saveClosures();
    if(!closeTasks.has(id)){
      const task=api('close_brawl',{id}).then(()=>true,()=>false).finally(()=>closeTasks.delete(id));
      closeTasks.set(id,task);
    }
    return closeTasks.get(id);
  }

  async function leaveInvite(invite){
    const id=invite.id;
    if(connecting===id)joinAttempt++;
    const done=closeRoom(id);
    if(rooms.has(id))friendMatch.leave();
    if(!await done){
      status.textContent='Still closing the brawl. We’ll retry when you’re connected.';
      return;
    }
    status.textContent='Brawl closed. One of you can tap Play again.';
    await sync();
  }
  const modeNames={teams:'Team Battle',zombies:'Zombie Apocalypse',horde:'Zombie Horde'};
  try { session=JSON.parse(localStorage.getItem(storageKey)||'null'); } catch {}

  function cachedProfile() {
    try {
      const claims = session.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
      const cached = JSON.parse(localStorage.getItem(profileKey));
      if (cached?.id === JSON.parse(atob(claims)).sub) return cached;
    } catch {}
    return null;
  }

  function setProfile(profile) {
    if (profile?.id===me?.id && profile?.username===me?.username && profile?.avatar===me?.avatar) return;
    me=profile;
    if (profile) try { localStorage.setItem(profileKey,JSON.stringify(profile)); } catch {}
    document.querySelector('#friendsUsername').textContent=profile?.username || '';
    window.dispatchEvent(new Event('gummy-profile-change'));
  }

  function saveSession(next) {
    session=next;
    try {
      if (next) localStorage.setItem(storageKey,JSON.stringify(next));
      else localStorage.removeItem(storageKey);
    } catch {}
    if (!next) setProfile(null);
  }

  async function accessToken() {
    if (!session) return '';
    if (session.expires_at-Date.now()/1000>90) return session.access_token;
    if (!refreshTask) refreshTask=(async()=>{
      const response=await fetch(`${host}/auth/v1/token?grant_type=refresh_token`,{
        method:'POST',headers:{apikey:key,'Content-Type':'application/json'},
        body:JSON.stringify({refresh_token:session.refresh_token})
      });
      if (!response.ok) {
        if (response.status<500 && response.status!==429) { saveSession(null); showAccount(); }
        throw Error('Could not refresh your Friends account.');
      }
      const next=await response.json();
      saveSession({access_token:next.access_token,refresh_token:next.refresh_token,expires_at:Date.now()/1000+next.expires_in});
      return next.access_token;
    })().finally(()=>{ refreshTask=null; });
    return refreshTask;
  }

  async function api(action, data={}) {
    if (!browserOnline) throw Error('Open the online game to use Friends.');
    const token = action==='signup' ? '' : await accessToken();
    const headers={apikey:key,'Content-Type':'application/json'};
    if (token) headers.Authorization=`Bearer ${token}`;
    const result=await fetch(`${host}/functions/v1/gummy-friends`,{
      method:'POST',headers,body:JSON.stringify({action,...data}),
      signal:typeof window.AbortSignal?.timeout==='function'?AbortSignal.timeout(12000):undefined
    });
    const value=await result.json();
    if (!result.ok) throw Error(value.error || 'Friends is unavailable right now.');
    return value;
  }

  async function requestTransfer(action, data) {
    if (!browserOnline) throw Error('Open the official game to transfer your save.');
    const token = await accessToken();
    const headers = {apikey:key,'Content-Type':'application/json'};
    if (token) headers.Authorization = 'Bearer '+token;
    const response = await fetch(host+'/functions/v1/gummy-device-transfer',{
      method:'POST',headers,body:JSON.stringify({action,...data}),
      signal:typeof window.AbortSignal?.timeout==='function'?AbortSignal.timeout(12000):undefined
    });
    const value = await response.json();
    if (!response.ok) throw Error(value.error || 'Transfer is unavailable right now.');
    return value;
  }

  async function claimTransfer(code) {
    const result = await requestTransfer('claim',{code});
    if (!result.progress || (!session && !result.session)) throw Error('Could not read the transferred save.');
    const previous = progress;
    progress = result.progress;
    if (!saveProgress()) {
      progress = previous;
      throw Error('This browser could not save your progress. Make a new code and try another browser.');
    }
    if (result.session) {
      try {
        localStorage.setItem(storageKey,JSON.stringify(result.session));
        session = result.session;
        setProfile(cachedProfile());
      } catch {
        progress = previous;
        saveProgress();
        throw Error('This browser could not save your account. Make a new code and try another browser.');
      }
    }
    if (!progress.unlocked.includes(hero)) hero='gummy';
    refreshShop();
    showAccount();
    syncInBackground();
  }

  function showAccount() {
    signup.hidden=!!session;
    signedIn.hidden=!session;
    document.querySelector('#friendsTitle').textContent=session?'Friends':'Pick a username';
  }

  async function act(event, action) {
    const button=event.currentTarget;
    button.disabled=true;
    status.textContent='';
    try { await action(); }
    catch (error) { status.textContent=error.message || 'Please try again.'; }
    finally { button.disabled=false; }
  }

  function button(text, action, secondary=false) {
    const result=document.createElement('button');
    result.type='button';
    result.textContent=text;
    if (secondary) result.className='secondary';
    result.addEventListener('click',event=>act(event,action));
    return result;
  }

  function line(parent, title, detail, buttons=[]) {
    const row=document.createElement('li');
    const label=document.createElement('div');
    const name=document.createElement('strong');
    name.textContent=title;
    label.append(name);
    if (detail) {
      const hint=document.createElement('small');
      hint.textContent=detail;
      if (detail==='Online') hint.className='friend-online';
      label.append(hint);
    }
    const actions=document.createElement('div');
    actions.className='friend-actions';
    actions.append(...buttons);
    row.append(label,actions);
    parent.append(row);
  }

  function showSearch(row) {
    found.replaceChildren();
    const info=document.createElement('strong');
    info.textContent=row.username;
    found.append(info);
    const labels={accepted:'Friends',pending:row.incoming?'Check your requests':'Request sent',ignored:'Request sent'};
    if (row.status in labels) {
      const hint=document.createElement('span');
      hint.textContent=labels[row.status];
      found.append(hint);
    } else {
      found.append(button('Send request',async()=>showSearch(await api('request',{username:row.username}))));
    }
  }

  function render(data) {
    const mode=friendMatch.mode ?? zombieMatchMode();
    const zombieSquad=mode!=='teams';
    outgoingSquad=data.brawls.filter(invite=>invite.host===me.id&&invite.mode!=='teams');
    const hint=document.querySelector('#zombieInviteHint');
    hint.hidden=!zombieSquad;
    hint.textContent=mode==='horde'?'Invite up to nine online friends. Start when they’re ready and computer players fill open spots.'
      :'Invite two online friends. The squad starts when both join.';
    const incoming = data.brawls.filter(brawl=>brawl.guest===me.id&&brawl.status==='pending');
    const count = data.requests.length+incoming.length+data.brawls.filter(b=>b.status==='accepted'&&!joining.has(b.id)).length;
    launch.querySelector('b').hidden=!count;
    launch.querySelector('b').textContent=count;
    const lists=JSON.stringify([mode,data.friends,data.requests,data.brawls,[...joining],[...closing]]);
    if (lists===lastLists) return;
    lastLists=lists;
    requests.replaceChildren();
    const reply=(type,id,accept)=>async()=>{
      await api(type,{id,accept});
      if(type==='reply_brawl'&&accept)joining.add(id);
      await sync();
    };
    for(const request of data.requests) {
      line(requests,request.username,'Wants to be friends',[
        button('Accept',reply('reply',request.id,true)),button('Ignore',reply('reply',request.id,false),true)
      ]);
    }
    const mapNames=maps.map(map=>map.name);
    matches.replaceChildren();
    for (const request of incoming) {
      const modeName=modeNames[request.mode] ?? modeNames.teams;
      line(matches,request.username,`${modeName} · ${mapNames[request.mapIndex]}`,[
        button('Accept',reply('reply_brawl',request.id,true)),button('Ignore',reply('reply_brawl',request.id,false),true)
      ]);
    }
    for (const invite of data.brawls) {
      const pending=invite.status==='pending';
      if(pending&&invite.guest===me.id)continue;
      const retry=closing.has(invite.id);
      const actions=[];
      if(!pending&&!retry&&!joining.has(invite.id)){
        actions.push(button('Rejoin',async()=>{joining.add(invite.id);await sync();}));
      }
      actions.push(button(pending?'Cancel':'Leave',()=>leaveInvite(invite),true));
      const detail=retry?'Closing brawl…':pending?'Waiting for them to accept':
        joining.has(invite.id)?'Connecting…':'Open brawl · Leave to start fresh';
      line(matches,invite.username,detail,actions);
    }
    const blocked=data.brawls.some(b=>b.guest===me.id||b.mode!==mode||mode==='teams');
    friendList.replaceChildren();
    for(const friend of data.friends) {
      const alreadyInvited=data.brawls.some(invite=>invite.host===me.id&&invite.guest===friend.id);
      const play=friend.online&&!blocked&&!alreadyInvited ? [button(zombieSquad?'Invite':'Play',async()=>{
        try {
          const invite=await api('invite_brawl',{id:friend.id,mapIndex:zombieSquad?zombieApocalypse.mapIndex:selected,mode});
          joining.add(invite.id);
          status.textContent='Invite sent. Ask your friend to open Friends and tap Accept.';
        } catch(error){
          if(!error.message.includes('already open'))throw error;
          status.textContent='Check Brawl invites on both devices. Tap Accept to join or Leave to start fresh.';
        }
        await sync();
      })] : [];
      line(friendList,friend.username,friend.online?'Online':'Offline',play);
    }
    if (!data.friends.length) line(friendList,'Find a friend by their username.');
    document.querySelector('#friendRequestsHeading').hidden=!data.requests.length;
    document.querySelector('#friendBrawlsHeading').hidden=!matches.children.length;
  }

  async function sync() {
    if (!session || document.hidden || profileTask) return;
    if (!syncTask) syncTask=(async()=>{
      const data=await api('sync',{zombieApocalypse:true,zombieHorde:true});
      setProfile(data.me);
      if(friendMatch.waiting && rooms.size && !data.brawls.some(b=>rooms.has(b.id))){
        friendMatch.leave('That brawl closed. One of you can send a new invite.');
      }
      for(const id of closing){
        if(!data.brawls.some(b=>b.id===id)){closing.delete(id);saveClosures();}
        else if(!closeTasks.has(id))closeRoom(id);
      }
      render(data);
      if (connecting || state!=='menu' ||
        document.querySelector('#playerProfileDialog[open], #gameUpdate[open]')) return;
      for (const invite of data.brawls) {
        if (state!=='menu' || invite.status!=='accepted' || rooms.has(invite.id) || !joining.has(invite.id) || closing.has(invite.id)) continue;
        const sameSquad=friendMatch.waiting && invite.mode!=='teams' && invite.host===me.id
          && Array.from(rooms.values()).every(open=>open.mode===invite.mode&&open.host===me.id);
        if (!rooms.size || sameSquad) await join(invite);
      }
    })().finally(()=>{syncTask=null;});
    return syncTask;
  }

  async function updateProfile(changes) {
    if (!profileTask) profileTask=(async()=>{
      await syncTask?.catch(()=>{});
      const profile=await api('update_profile',changes);
      setProfile(profile);
      return profile;
    })().finally(()=>{profileTask=null;});
    return profileTask;
  }

  async function join(invite) {
    const attempt=joinAttempt;
    connecting=invite.id;
    status.textContent=`Connecting to ${invite.username}…`;
    if (!dialog.open) dialog.showModal();
    let connection;
    try {
      const reopen=async()=>gummyMatchRelay.open(host,key,await accessToken(),invite.id);
      connection=await reopen();
      if (attempt!==joinAttempt || state!=='menu' || closing.has(invite.id)) {
        connection.close();
        closeRoom(invite.id);
        return;
      }
      rooms.set(invite.id,invite);
      if (invite.mode!=='teams') status.textContent='Waiting for the squad…';
      friendMatch.connect(connection,invite.host===me.id,invite.mapIndex,invite.username,reason=>{
        rooms.delete(invite.id);
        closeRoom(invite.id);
        if (reason) {
          if (!dialog.open) dialog.showModal();
          status.textContent=reason;
        }
        sync().catch(()=>{});
      },()=>{
        for (const pending of outgoingSquad) if (!rooms.has(pending.id)) closeRoom(pending.id);
        dialog.close();
      },{mode:invite.mode,ownName:me.username,reopen,onWaiting:(ready,required)=>{
        if (invite.mode!=='teams') status.textContent=`Waiting for friends · ${ready} of ${required} connected`;
        squadStart.hidden=invite.mode!=='horde'||ready===0;
      }});
    } catch {
      connection?.close();
      rooms.delete(invite.id);
      await closeRoom(invite.id);
      if (attempt===joinAttempt) status.textContent='Could not join that brawl. Send a new invite to try again.';
    } finally { connecting=null; }
  }

  launch.addEventListener('click',()=>{
    showAccount();
    status.textContent='';
    if (!dialog.open) dialog.showModal();
    sync().catch(error=>{status.textContent=error.message;});
  });
  document.querySelector('#friendsClose').addEventListener('click',()=>dialog.close());
  document.querySelector('#friendsSkip').addEventListener('click',()=>dialog.close());
  squadStart.addEventListener('click',()=>{
    if (!friendMatch.startHorde()) status.textContent='Zombie Horde has ended for today.';
  });
  dialog.addEventListener('close',()=>{
    squadStart.hidden=true;
    if (state==='menu' && (friendMatch.waiting || connecting)) {
      joinAttempt++;
      if(connecting)closeRoom(connecting);
      const pending=outgoingSquad.filter(invite=>!rooms.has(invite.id));
      friendMatch.leave();
      for (const invite of pending) closeRoom(invite.id);
    }
    if (!session) try { localStorage.setItem(skipKey,'true'); } catch {}
  });
  signup.addEventListener('submit',event=>{
    event.preventDefault();
    act({currentTarget:signup.querySelector('[type=submit]')},async()=>{
      let avatar;
      try { avatar=localStorage.getItem(guestAvatarKey); } catch {}
      const account=await api('signup',{username:signup.elements.username.value,avatar});
      saveSession(account.session);
      setProfile(account.profile);
      showAccount();
      await sync();
    });
  });
  search.addEventListener('submit',event=>{
    event.preventDefault();
    found.replaceChildren();
    act({currentTarget:search.querySelector('[type=submit]')},async()=>showSearch(await api('find',{username:search.elements.friend.value})));
  });
  setProfile(cachedProfile());
  showAccount();
  if (browserOnline && navigator.onLine && !session && !location.hash.startsWith('#connect=')) {
    try { if (!localStorage.getItem(skipKey)) dialog.showModal(); } catch {}
  }
  function syncInBackground(){sync().catch(()=>{});}
  window.addEventListener('online',syncInBackground);
  document.addEventListener('visibilitychange',syncInBackground);
  setInterval(syncInBackground,5000);
  syncInBackground();
  return {refresh:sync,hasAccount:()=>Boolean(session),claimTransfer,
    onlineAvailable:browserOnline,getProfile:()=>me,updateProfile,
    createTransfer:gameSave=>requestTransfer('create',{progress:gameSave})};
})();
