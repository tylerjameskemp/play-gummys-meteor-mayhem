'use strict';
window.skinTrios=(()=>{
  // IDs are saved and sent to friends. Keep these independent of display order.
  const crews=[
    ['sweets','Sweet Squad','gummy','commander','agent'],
    ['guards','Heavy Hitters','soldier','tank','army'],
    ['arcade','High Scores','gamer','dude','jack'],
    ['school','After School','banana','teacher','principal'],
    ['night','Night Watch','vampire','bomber','zen'],
    ['snack','Snack Attack','pizzeria','cat','chuck'],
    ['wild','Wild Cards','bob','hank','unicorse']
  ];
  const themes=[
    ['candy','Candy','🍬','9c1050','ff4d86','ffedc8'],
    ['toxic','Toxics','☣','3c086d','6ae829','edff51'],
    ['galaxy','Galaxy','✦','241659','8b39ed','ff9ee9'],
    ['ember','Lava','🔥','450d20','fe4111','ffcd29'],
    ['ocean','Ocean','🌊','021968','047ce9','46ffd7'],
    ['gold','Treasure','♛','512305','efa321','fffc9a'],
    ['volt','Lightning','ϟ','0e1648','304b9d','fff500']
  ];
  const packs=[];
  for(const [i,[key,type,icon,...colors]] of themes.entries()){
    const ramp=[[0,9,5,23],...colors.map((hex,n)=>[[48,108,179][n],...hex.match(/../g).map(c=>parseInt(c,16))]),[255,255,255,248]];
    for(let j=0;j<5;j++){
      const [crew,name,...members]=crews[(i+j)%crews.length];
      packs.push({id:'trio-'+key+'-'+crew,type,icon,name,members,ramp,glow:'#'+colors[1]});
    }
  }
  const byId=new Map(packs.map(pack=>[pack.id,pack]));
  const find=(kind,id)=>{
    const pack=byId.get(id);
    return pack?.members.includes(kind)?pack:null;
  };
  const choices=kind=>packs.filter(p=>p.members.includes(kind)).map(p=>p.id);
  // Older saves used the pack ID alone for all three members.
  const owns=(kind,id)=>{
    const {owned}=window.skinStore.wallet;
    return !!find(kind,id)&&(owned.includes(id)||owned.includes(id+':'+kind));
  };
  const price=6;
  const picker=$('#trioType'),shelf=$('#trioShelf'),list=$('#trioList'),notice=$('#skinNotice');
  for(const [,type,icon] of themes){
    const button=document.createElement('button');
    button.textContent=icon+' '+type;
    button.onclick=()=>showType(type);
    picker.append(button);
  }
  function purchase(pack,kind){
    const wallet=window.skinStore.wallet;
    if(!progress.unlocked.includes(kind)||wallet.coins<price||owns(kind,pack.id))return;
    wallet.coins-=price;wallet.owned.push(pack.id+":"+kind);
    if(!saveProgress()){
      wallet.owned.pop();wallet.coins+=price;
      notice.textContent='Could not save. Your Skin Coins are safe.';
      return;
    }
    window.skinStore.refresh();
    notice.textContent=pack.type+' skin unlocked! Tap Equip to wear it.';
    combatFeedback.celebrate(notice);
  }
  function refresh(){
    const balance=window.skinStore.wallet.coins;
    for(const card of list.children){
      const id=card.dataset.pack;
      for(const member of card.children){
        const kind=member.dataset.kind;
        if(!kind)continue;
        const buy=member.querySelector('button'),owned=owns(kind,id);
        const active=owned&&hero===kind&&window.mayhemPass.selectedSkin(kind)===id;
        const locked=!progress.unlocked.includes(kind);
        buy.disabled=locked||active||(!owned&&balance<price);
        buy.textContent=locked?'Locked':active?'✓ Equipped':owned?'Equip':'Buy · '+price;
        buy.classList.toggle('priced',!locked&&!owned);
        buy.setAttribute('aria-label',member.querySelector('span').textContent+' · '+byId.get(id).type+' · '+buy.textContent+(locked||owned?'':' Skin Coins'));
      }
    }
  }
  function showType(type){
    shelf.hidden=!type;
    $('#shopSkins').hidden=!!type;
    list.replaceChildren();
    [...picker.children].forEach((b,i)=>b.setAttribute('aria-pressed',String((themes[i-1]?.[1]||'')===type)));
    notice.textContent=type?'6 Skin Coins each. Pick any one of the three.':'5 Skin Coins each. Earn 2 per brawl and 1 extra for a win.';
    if(!type)return;
    for(const pack of packs.filter(p=>p.type===type)){
      const card=document.createElement('article');
      card.dataset.pack=pack.id;
      card.style.setProperty('--glow',pack.glow);
      const heading=document.createElement('strong');
      heading.textContent=pack.icon+' '+pack.type+' · '+pack.name;
      card.append(heading);
      for(const kind of pack.members){
        const member=document.createElement('div'),art=document.createElement('canvas'),label=document.createElement('span');
        label.textContent=document.querySelector('[data-hero="'+kind+'"] strong').textContent;
        member.dataset.kind=kind;
        const button=document.createElement('button');
        button.onclick=()=>{
          if(!owns(kind,pack.id))return purchase(pack,kind);
          const ok=window.mayhemPass.equip(kind,pack.id);
          notice.textContent=ok?pack.type+' · '+label.textContent+' equipped!':'Could not equip this skin.';
          window.skinStore.refresh();
        };
        member.append(art,label,button);card.append(member);
        window.mayhemPass.sample(art,kind,pack.id);
      }
      list.append(card);
    }
    list.scrollLeft=0;
    refresh();
  }
  $('#soloSkins').onclick=()=>showType('');
  return {find,choices,owns,refresh,showType};
})();
