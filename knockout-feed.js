'use strict';
const knockoutFeed=(()=>{
  // The host repeats a short history so a missed snapshot won't lose a KO.
  let recent=[],serial=0;
  const feed=()=>document.querySelector('#knockoutFeed');
  function reset(){
    serial=0;
    recent=[];
    feed().replaceChildren();
  }
  function fighter(actor){
    const kind=actor===player?hero:actor.kind;
    const name=actor.boss?'Zombie Boss':actor.zombie?'Zombie':
      actor.onlineName||(actor===player?'You':document.querySelector('[data-hero="'+kind+'"] strong')?.textContent)||'Ally';
    return [kind,name,!!actor.zombie];
  }
  function label(data){
    const [kind,name,zombie]=data;
    const chip=document.createElement('span');
    const text=document.createElement('bdi');
    text.textContent=String(name).slice(0,40);
    const portrait=HERO_TYPES.includes(kind)&&document.querySelector('[data-hero="'+kind+'"] .roster-portrait');
    if(portrait?.src){
      const img=document.createElement('img');
      img.alt='';img.src=portrait.src;
      if(zombie)img.className='undead';
      chip.append(img);
    }
    chip.append(text);
    return chip;
  }
  function display(entry){
    const [id,,from,to]=entry;
    const row=document.createElement('div'),badge=document.createElement('strong');
    badge.textContent='KO';
    row.setAttribute('aria-label',from[1]+' knocked out '+to[1]);
    row.append(label(from),badge,label(to));
    const root=feed();
    if(root.children.length>=3)root.firstElementChild.remove();
    root.append(row);
    setTimeout(()=>row.remove(),4200);
    serial=id;
  }
  function record(victim,attacker,gas){
    if(friendMatch.guest||allies.includes(victim))return;
    const from=attacker?fighter(attacker.owner||attacker):[null,gas?'Meteor gas':selected===7?'Lava':'Fire'];
    const entry=[serial+1,time,from,fighter(victim)];
    recent.push(entry);
    if(recent.length>3)recent.shift();
    display(entry);
  }
  function receive(entries){
    if(!Array.isArray(entries))return;
    for(const entry of entries.slice(-3)){
      if(Array.isArray(entry)&&Number.isSafeInteger(entry[0])&&entry[0]>serial&&
        Array.isArray(entry[2])&&Array.isArray(entry[3])&&
        typeof entry[2][1]==='string'&&typeof entry[3][1]==='string')display(entry);
    }
  }
  return {reset,record,receive,snapshot:()=>recent.filter(entry=>time-entry[1]<4)};
})();
