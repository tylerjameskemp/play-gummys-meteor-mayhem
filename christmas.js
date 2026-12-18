'use strict';
window.christmasEvent = (() => {
  const trial = location.protocol === 'file:' && document.documentElement.hasAttribute('data-christmas-test');
  const menu = $('#snowMenu'), shop = $('#snowShop'), play = $('#playVillage');
  const go = document.createElement('button');
  go.id='snowOpen';
  go.textContent='🎄 Christmas Event';
  $('.lobby-nav').append(go);
  const tasks = [['Play 3 brawls',3,20],['Get 10 player KOs',10,40],['Defeat 100 zombies',100,60],['Win Zombie Apocalypse twice',2,80]];
  const winter = progress.christmas ??= {owned:[],balance:0,counts:[0,0,0,0]};
  const art = {}, snow = new Image();
  let village=false, preview=null, ready=false, loading=false, lastYear;
  const season = () => trial ? 2026 : christmasVillage.season();
  function updateSeason(){
    const year=season();
    if(year===lastYear)return;
    lastYear=year;
    go.hidden=shop.hidden=!year;
    if(!year)menu.hidden=true;
    if(year && winter.year!==year){
      if(winter.year){winter.balance=0;winter.counts=[0,0,0,0]}
      winter.year=year;
    }
    if(year || winter.owned.length) loadArt();
  }
  function step(index){
    updateSeason();
    if(!lastYear)return;
    const [,goal,prize]=tasks[index];
    if(winter.counts[index]>=goal)return;
    if(++winter.counts[index]===goal)winter.balance+=prize;
    saveProgress();
  }
  function begin(kind){
    if(!ready || !season() || (!trial && !progress.unlocked.includes(kind)))return;
    preview=trial?kind:null;
    village=true;
    hero=kind;
    menu.hidden=true;
    show('#shopScreen',false);show('#lobby',false);
    lobbyModePicker.value='zombies';
    lobbyModePicker.dispatchEvent(new Event('change'));
    refreshShop();
    start({withZombiePartners:true});
  }
  const calendar=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
  const today=()=>calendar.format(new Date());
  function dailyAvailable(){
    return !!season() && (!winter.claimed || winter.claimed<today());
  }
  function claimDaily(){
    if(!dailyAvailable())return 'Already collected today!';
    const day=today();
    // Another tab may already have opened this delivery.
    try{
      const saved=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');
      if(saved?.christmas?.claimed>=day)return 'Already collected today!';
    }catch{return 'Could not read your save. Please try again.'}
    const previous=winter.claimed;
    const gems=Math.random()<.10?5:0;
    const missing=['gummy','tank'].filter(k=>!winter.owned.includes(k));
    const skin=Math.random()<.01?missing[Math.floor(Math.random()*missing.length)]:null;
    winter.claimed=day;
    progress.coins+=50;
    progress.gems+=gems;
    if(skin)winter.owned.push(skin);
    if(!saveProgress()){
      winter.claimed=previous;
      progress.coins-=50;
      progress.gems-=gems;
      if(skin)winter.owned.pop();
      return 'Could not save. Please try again.';
    }
    refreshShop();
    return '🎁 +50 coins'+(gems?' · +5 gems':'')+(skin==='gummy'?' · Gingerbread Gummy!':skin==='tank'?' · Santa Tanky!':'');
  }
  function unlockSecret(){
    updateSeason();
    if(!lastYear)return;
    const missing=['gummy','tank'].filter(kind=>!winter.owned.includes(kind));
    if(!missing.length)return 'Both Christmas skins already collected!';
    const count=winter.owned.length;
    winter.owned.push(...missing);
    if(!saveProgress()){
      winter.owned.length=count;
      return 'Could not save. Please try again.';
    }
    refreshShop();
    return '🎁 Secret found! Gingerbread Gummy + Santa Tanky'
      +(progress.unlocked.includes('tank')?'':' · Unlock Tanky to wear his skin');
  }
  function buy(kind,coins){
    updateSeason();
    const wallet=coins?winter:progress, field=coins?'balance':'trophies', price=coins?100:500;
    if(!lastYear || winter.owned.includes(kind) || wallet[field]<price)return;
    wallet[field]-=price;
    winter.owned.push(kind);
    if(!saveProgress()){
      winter.owned.pop(); wallet[field]+=price;
      $('#snowStatus').textContent='Could not save. Your balance is unchanged.';
      return;
    }
    refreshShop();render();
  }
  function render(){
    $('#snowBalance').innerHTML='🏆 '+progress.trophies+(trial?' test':'')+' trophies &nbsp; · &nbsp; <img alt="" src="christmas-art/coin.png"> '+winter.balance+' Santa Coins';
    $('#questList').innerHTML=tasks.map(([task,goal,prize],i)=>'<div class="quest"><b>'+(winter.counts[i]===goal?'✓':'+')+prize+'</b>'+task+'<progress value="'+winter.counts[i]+'" max="'+goal+'"></progress>'+winter.counts[i]+' / '+goal+'</div>').join('');
    ['gummy','tank'].forEach((kind,i)=>{
      const card=menu.querySelectorAll('article')[i];
      card.querySelectorAll('button,small').forEach(b=>b.remove());
      const owned=winter.owned.includes(kind), unlocked=progress.unlocked.includes(kind);
      function button(label,cls,fn,disabled=false){
        const b=document.createElement('button');
        b.className=cls;b.textContent=label;b.onclick=fn;b.disabled=disabled;card.append(b);
      }
      if(trial || (owned && unlocked))button(owned?'Play in village':'Try in village · Free','try',()=>begin(kind),!ready);
      if(!owned){
        button('500 trophies','',()=>buy(kind,false),progress.trophies<500);
        button('Or 100 Santa Coins','pay',()=>buy(kind,true),winter.balance<100);
      }
      const note=document.createElement('small');
      note.textContent=!unlocked?'Skin only · Unlock Tanky to wear it':owned?(window.mayhemPass && window.mayhemPass.selectedSkin(kind)!=='winter'?'Owned · Equip in Heroes':'✓ Skin equipped'):'';
      card.append(note);
    });
    play.disabled=!ready;
  }
  function open(){
    updateSeason();if(!lastYear)return;
    render();menu.hidden=false;menu.scrollTop=0;
  }
  go.onclick=shop.onclick=open;
  $('#toLobby').onclick=()=>{menu.hidden=true};
  play.onclick=()=>begin(progress.unlocked.includes(hero)?hero:'gummy');
  if(trial){
    const reset=document.createElement('button');
    reset.id='newTrial';reset.textContent='Reset test save';menu.append(reset);
    reset.onclick=()=>{if(confirm('Reset just your Christmas test progress?')){localStorage.removeItem(SAVE_KEY);location.reload()}};
  }
  async function loadArt(){
    if(loading)return;
    loading=true;
    try {
      await Promise.all(['gummy','tanky','village'].map(async name=>{
        const img=name==='village'?snow:new Image();
        img.src='christmas-art/'+name+'.png';await img.decode();
        if(name==='village')return;
        const vehicle=name==='tanky',c=document.createElement('canvas');
        c.width=vehicle?576:768;c.height=vehicle?192:576;
        const paint=c.getContext('2d');
        paint.drawImage(img,0,0,c.width,c.height);
        const entry={image:c,vehicle};
        if(vehicle){
          const base=document.createElement('canvas');base.width=576;base.height=192;base.getContext('2d').drawImage(c,0,0);
          entry.roll=phase=>{
            paint.clearRect(0,0,192,192);paint.drawImage(base,0,0,192,192,0,0,192,192);
            for(const x of [41,78,115]){
              paint.save();paint.translate(x,149);paint.beginPath();paint.arc(0,0,12,0,Math.PI*2);paint.clip();paint.rotate(phase);paint.drawImage(base,-x,-149);paint.restore();
            }
            paint.save();paint.strokeStyle='#241935bb';paint.lineWidth=2;paint.setLineDash([1.6,7]);paint.lineDashOffset=-phase*17;paint.beginPath();paint.roundRect(17,127,122,44,22);paint.stroke();paint.restore();
          };
        }
        art[vehicle?'tank':'gummy']=entry;
      }));
      ready=true;
      window.squadLobby?.refresh();
      $('#snowStatus').textContent=trial?'Separate test save · Try either skin for free.':'Hard waves · Hide in the candy canes! Earn Santa Coins through Dec 26.';
      render();
    } catch {
      loading=false;
      $('#snowStatus').textContent='Could not load the Christmas artwork. Reload the game to try again.';
    }
  }
  updateSeason();
  setInterval(updateSeason,30000);
  document.addEventListener('visibilitychange',updateSeason);
  if(trial)open();
  return {dailyAvailable,claimDaily,unlockSecret,step,snow,inVillage:()=>village && !!season(),leave(){village=false;preview=null},
    costume:kind=>{if(!loading)loadArt();return art[kind]},
    skin:kind=>(preview===kind || winter.owned.includes(kind))?art[kind]:null};
})();
