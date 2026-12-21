'use strict';
window.skinStore=(()=>{
  const price=5;
  const wallet=progress.skinStore??={coins:10,owned:[]};
  // Three dye colors per costume, ordered from shadows to highlights.
  const collection={
    glass:['Ruby Clue','440934','ef2162','fff772'],
    gummy:['Candy Comet','5420b8','ff358b','ffdf69'],
    soldier:['Night Patrol','091746','344599','41ffae'],
    gamer:['Arcade Blaze','631473','ff4930','fff026'],
    tank:['Deep Diver','112c73','009e84','ffff7d'],
    cat:['Midnight Magic','231453','6439ae','ff92bd'],
    army:['Cherry Bomb','551041','cf194e','ffaa5c'],
    dude:['Disco King','201766','6252fa','ff49af'],
    bob:['Paint Splash','53218b','0abac5','fff346'],
    banana:['Dragon Fruit','480b63','e42286','a9ff38'],
    teacher:['Peppermint','064254','07ba83','fff6c4'],
    pizzeria:['Pizza Inferno','3b1242','e52b18','ffdb3f'],
    hank:['Grape Soda','30165f','8f33c8','69ffe4'],
    chuck:['Raspberry Rush','561878','ff4b96','ffca57'],
    jack:['Electric Encore','072456','077fcd','b2ff39'],
    principal:['Ink Master','17164e','3558ca','ffbd45'],
    commander:['King Candy','4b0b5f','c83491','ffcf4c'],
    agent:['Moonlight','1a1753','6243d9','77f7ff'],
    zen:['Sunset Sensei','690c39','f24719','ffe441'],
    vampire:['Blood Moon','170b29','891045','ff3861'],
    bomber:['Toxic Knight','102839','00876d','d2ff18'],
    unicorse:['Cotton Candy','552199','fe53c8','61ffff']
  };
  const dyes={};
  for(const [kind,[,dark,mid,bright]] of Object.entries(collection)){
    const rgb=hex=>hex.match(/../g).map(n=>parseInt(n,16));
    dyes[kind]=[[0,9,5,23],[53,...rgb(dark)],[113,...rgb(mid)],[184,...rgb(bright)],[255,255,255,248]];
  }
  const owns=kind=>wallet.owned.includes(kind);
  const name=kind=>collection[kind]?.[0];
  const list=$('#shopSkins'),status=$('#skinNotice');
  const rates={coins:50,gems:5,trophies:12};
  const receipt=$('#tradeResult');
  function refreshTrades(){
    for(const [currency,cost] of Object.entries(rates)){
      $('#trade-'+currency).disabled=!(progress[currency]>=cost);
    }
  }
  for(const [currency,cost] of Object.entries(rates)){
    const button=$('#trade-'+currency),price=cost+' '+currency;
    button.querySelector('span').textContent=price;
    button.setAttribute('aria-label','Trade '+price+' for 1 Skin Coin');
    button.onclick=()=>{
      if(!(progress[currency]>=cost))return;
      progress[currency]-=cost;
      wallet.coins++;
      if(!saveProgress()){
        progress[currency]+=cost;
        wallet.coins--;
        receipt.textContent='Could not save. Nothing was spent.';
        return;
      }
      refreshShop();
      refresh();
      receipt.textContent='−'+price+' → +1 Skin Coin · You have '+wallet.coins;
    };
  }
  refreshTrades();
  function refresh(){
    window.skinTrios?.refresh();
    $('#skinBalance').textContent=wallet.coins;
    for(const card of list.children){
      const kind=card.dataset.kind,button=card.querySelector('button');
      const locked=!progress.unlocked.includes(kind),bought=owns(kind);
      const equipped=bought&&hero===kind&&window.mayhemPass?.selectedSkin(kind)==='shop';
      button.disabled=locked||equipped||(!bought&&wallet.coins<price);
      button.textContent=locked?'Hero locked':equipped?'✓ Equipped':bought?'Equip':'Buy · '+price;
      button.classList.toggle('priced',!locked&&!bought);
      button.setAttribute('aria-label',name(kind)+' · '+button.textContent+(locked||bought?'':' Skin Coins'));
    }
  }
  function buy(kind){
    if(!name(kind)||owns(kind)||!progress.unlocked.includes(kind)||wallet.coins<price)return;
    wallet.coins-=price;wallet.owned.push(kind);
    if(!saveProgress()){
      wallet.owned.pop();wallet.coins+=price;
      status.textContent='Could not save. Your Skin Coins are safe.';
      return;
    }
    refresh();
    status.textContent=name(kind)+' unlocked! Tap Equip to play.';
    combatFeedback.celebrate(status);
  }
  function open(){
    receipt.textContent='';
    refreshTrades();
    window.skinTrios?.showType('');
    status.textContent='5 Skin Coins each. Earn 2 per brawl and 1 extra for a win.';
    if(!list.children.length){
      const order=HERO_TYPES.filter(kind=>collection[kind]).sort((a,b)=>Number(progress.unlocked.includes(b))-Number(progress.unlocked.includes(a)));
      for(const kind of order){
        const card=document.createElement('article');
        card.dataset.kind=kind;
        card.style.setProperty('--glow','#'+collection[kind][2]);
        card.innerHTML='<small></small><canvas></canvas><strong></strong><button></button>';
        card.querySelector('small').textContent=document.querySelector('[data-hero="'+kind+'"] strong').textContent;
        card.querySelector('strong').textContent=name(kind);
        card.querySelector('button').onclick=()=>{
          if(!owns(kind))return buy(kind);
          const ok=window.mayhemPass.equip(kind,'shop');
          status.textContent=ok?name(kind)+' equipped!':'Could not equip this skin.';
          refresh();
        };
        list.append(card);
        window.mayhemPass.sample(card.querySelector('canvas'),kind,'shop');
      }
    }
    refresh();
  }
  for(const [key,direction] of [['skinPrev',-1],['skinNext',1]]){
    $('#'+key).onclick=()=>{
      const row=list.hidden?$('#trioList'):list;
      row.scrollBy({left:direction*row.clientWidth*.85,behavior:'smooth'});
    };
  }
  refresh();
  return {open,refresh,refreshTrades,owns,name,dyes,wallet};
})();
