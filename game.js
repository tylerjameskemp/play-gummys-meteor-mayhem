'use strict';
const canvas=document.querySelector('#game'),ctx=canvas.getContext('2d');
const $=s=>document.querySelector(s), TAU=Math.PI*2;
const baseWidth = 1600, baseHeight = 1000;
const expandedScale = 1.2;
const maps=[{name:"Gummy's Backyard",sub:'THE ORIGINAL SUGAR RUSH',icon:'🌼',ground:'#85bd64',grid:'#78ac5a',walls:[[340,180,200,65],[850,130,65,200],[1170,270,190,65],[540,440,70,180],[1020,520,210,65],[260,750,220,65],[1250,750,65,170]],grass:[[130,320,180,170],[620,160,180,150],[1160,450,200,140],[670,720,200,160],[80,750,120,140]],scale:expandedScale,deco:'flower'},{name:'Fairgrounds',sub:'WHERE IT ALL BEGAN',icon:'🎪',ground:'#d9ad70',grid:'#c99d65',walls:[[300,200,210,65],[690,130,65,210],[1110,200,220,65],[400,470,65,200],[850,420,230,65],[1250,580,65,180],[640,760,230,65]],grass:[[90,150,160,150],[930,120,160,160],[150,560,180,150],[620,500,160,150],[1100,780,190,130]],scale:expandedScale,deco:'confetti'},{name:'Neighborhood',sub:'BLOCK PARTY GONE BAD',sceneryMargin:192,icon:'🏠',ground:'#a8bb94',grid:'#98aa87',walls:[[230,180,220,90],[660,200,220,90],[1110,140,180,90],[430,450,90,180],[1030,430,90,180],[170,740,230,90],[650,700,230,90],[1200,740,200,90],[285,540,85,34],[875,330,37,90]],grass:[[70,350,170,150],[470,80,150,150],[1250,330,180,160],[580,450,190,160],[900,760,160,140],[265,405,125,85],[940,305,105,80]],deco:'street'},{name:'Arcade',sub:'PIZZA & PRIZES',icon:'🕹️',ground:'#c47c69',grid:'#ae6f5f',walls:pizzaArcade.walls,grass:[pizzaArcade.pit],viewFraction:.62,deco:'arcade'},{name:"Unstoppable Gamer's Basement",sub:'THE UNDERGROUND ARENA',icon:'📦',ground:'#999b97',grid:'#7e827e',walls:basement.walls,grass:basement.boxes,height:1200,deco:'basement'},{name:'Super Golf Land',sub:'A VERY WILD ROUND',icon:'⛳',ground:'#75bd68',grid:'#6bad5d',scale:expandedScale,deco:'golf'},{name:'Meteor Mayhem',sub:'BATTLE ON THE METEOR',icon:'☄️',ground:'#90668d',grid:'#795576',width:meteorArena.width,height:meteorArena.height,walls:meteorArena.walls,grass:[],craters:meteorArena.craters,deco:'meteor'},{name:'Volcano',sub:'THE FLOOR IS LAVA',icon:'🌋',ground:'#554450',grid:'#493944',width:volcanoArena.width,height:volcanoArena.height,walls:volcanoArena.walls,grass:volcanoArena.grass,deco:'volcano'}];
maps.push(zombieApocalypse.arena);
// Positions in the layout are authored on the original 1600 by 1000 field.
for (const arena of maps) {
  const scale = arena.scale ?? 1;
  arena.width = arena.width ?? baseWidth * scale;
  arena.height = arena.height ?? baseHeight * scale;
  if (arena.deco === 'golf') {
    Object.assign(arena, golfCourse.layout(arena.width, arena.height));
    continue;
  }
  if (scale === 1) continue;
  // Outdoor cover keeps its size, leaving wider lanes between pieces.
  function expandRect([x, y, w, h]) {
    return [(x + w/2) * scale - w/2, (y + h/2) * scale - h/2, w, h];
  }
  arena.walls = arena.walls.map(expandRect);
  arena.grass = arena.grass.map(expandRect);
}
document.querySelector('[data-hero="unicorse"] img').src=unicorse.portrait();

const HERO_HP={doggo:120,pandas:150,glass:50,agent:140,commander:150,principal:145,jack:130,chuck:140,hank:120,pizzeria:140,gummy:160,soldier:150,gamer:145,tank:140,army:145,cat:135,bob:120,dude:110,banana:120,teacher:140,zen:150,vampire:vampire.maxHealth,bomber:150,unicorse:125};const HERO_DETAILS={
doggo:{summary:'A little aviator with a spiky bone and a plane full of toys.',damage:'10 per spiky bone',rate:'Every 0.75 seconds',special:'Toy Storm',description:'Throws eight different dog toys in a fan. Each toy deals 10 damage. Recharge time is 12 seconds.'},
pandas:{summary:'Four fluffy kung fu masters share one health bar and take turns swinging their bamboo sticks.',damage:'5 per swing',rate:'4 swings per second',special:'Sugar Rush',description:'You’re invincible during the dash and the attack! The cubs surround the first rival they hit and take turns striking 10 times a second for 2 seconds. Each hit deals 3 damage, up to 60 total.'},
glass:{summary:'An invisible detective. Only his detective hat gives him away! Rivals need to get close to spot him.',damage:'10 per glass shard',rate:'Every 2 seconds',special:'Window Toss',description:'Hurl a spinning window for 50 damage on impact. Recharges in 12 seconds.'},
unicorse:{summary:"An 8-bit visitor from another game! Unicorse fires rainbow poop and calls in three colorful friends.",damage:'25 per rainbow poop',rate:'Every 2.5 seconds',special:'Unicorn Friends Unite!',description:'Red takes the hits, Yellow races ahead, and Blue hits hardest. Each friend attacks once per second. Summon a fresh team every 12 seconds.'},
bomber:{summary:'A candy-plane pilot who throws grenades and calls for an air drop.',damage:bomber.grenadeDamage+' per grenade in a small radius',rate:'One grenade every '+bomber.interval+' seconds',special:'X Drop',description:'Toss a signal canister. Two candy bomber planes drop a trail of bombs in an X. Each bomb deals '+bomber.bombDamage+' damage. Recharges in '+bomber.recharge+' seconds.'},
vampire:{summary:'A close-range fighter who recovers 5 HP whenever a bite damages an enemy, up to 150 HP.',damage:vampire.damage+' per regular bite',rate:'2 bites per second',special:'Bat Ambush',description:'Turn into a bat and swoop toward a rival. Teleport onto them for two quick '+vampire.superDamage+'-damage bites, restoring 5 HP for each bite that deals damage. Recharges in 12 seconds.'},
zen:{summary:'A barefoot black belt who fights up close with a three-hit combo.',damage:'10 punch · 10 punch · 15 kick',rate:'Punch, punch, kick',special:'Zen Charge',description:'Meditate in place for 1.5 seconds while invulnerable. Aim to turn while meditating or steer during the charge. The first enemy you hit takes 50 damage. Recharges in 12 seconds.'},
agent:{summary:"Gummy's mom keeps two gumdrop pistols on hand and a much bigger surprise in reserve.",damage:'10 per gumdrop · 2 per volley',rate:'One pair every 2 seconds',special:'Candy Bazooka',description:'Equip a candy bazooka loaded with three jawbreakers. Aim and fire each for 30 damage. After the third shot, you switch back to pistols and the 12-second recharge begins.'},
commander:{summary:"Gummy's dad calls the shots through a peppermint-striped megaphone. Each of his three catchphrases sends out a candy-colored sound wave.",damage:'12 per sound wave',rate:'One call every 2.8 seconds',special:'Candy Tank',description:'Deploy a 100-HP candy tank. It drives toward visible rivals and fires a 15-damage peppermint every three seconds. Between fights, it follows you. Recharges in 12 seconds.'},
principal:{summary:'The Principal brings his lesson plan to the arena, with a blue math book in hand and three English books tucked under his arm.',damage:'15 per math book',rate:'One throw every 2 seconds',special:'English Learning Volley',description:'Throw three EL books together. The middle book leads, and the two side books trail it on parallel paths. Each deals 15 damage. Recharges in 12 seconds.'},
jack:{summary:'A rock singer with a rainbow stage jacket, a booming voice and a chicken jockey waiting backstage.',damage:'25 microphone · 15 camera',rate:'One throw every 0.9 seconds',special:'Chicken Jockey',description:'Alternate a microphone and a wider camera. Summon a 50-HP chicken jockey that chases the first rival it spots and bites for 15 damage every two seconds. Recharges in 12 seconds.'},
chuck:{summary:'An arcade mouse with a giveaway show, a pocket full of prize money, and a suitcase packed with cheese.',damage:'20 cheese · 5 cash to rivals',rate:'One throw every 0.9 seconds',special:'Suitcase Giveaway',description:'Alternate cheese and cash. Cash heals a teammate for 15% of their maximum HP. Your suitcase marks a red circle ahead, then rains cheese and money for 15 damage to everyone inside. Recharges in 12 seconds.'},
hank:{summary:"His red top hat stays put, even when both snipers are firing. Look for his gold-toothed grin and the two bright bombs on his belt.",damage:'5 per shot · 2 shots per volley',rate:'One pair every 1.5 seconds',special:'Rapid Fire',description:'Alternate seven quick 5-damage shots between his two snipers, then toss two bombs. Each blast deals 20 damage to nearby rivals. Recharges in 12 seconds.'},
pizzeria:{summary:"The pizza chef and prize-counter robot is the third member of the arcade crew, alongside Unbeatable Gamer and Super Duper Un-beatable Dude.",damage:'20 per pizza',rate:'One every 3 seconds',special:'Prize Pile',description:'Open the full map and tap or click up to three clear spots. Each pile of prize-counter stuffies hides anyone who steps inside and stays there for the whole brawl.'},
banana:{summary:"Gummy’s arch-nemesis wears a banana-peel hood and a leaf collar. Her eyes are hazel. A gold patch fills about one-fifth of the colored part of her left eye, in the upper outer corner.",damage:'50 per banana',rate:'One every 5 seconds',special:'Banana-mon',description:'Deploy three little bananas with eyes, arms, legs and banana swords. Each strikes for 4 damage every 2 seconds.'},
teacher:{summary:"Gummy’s other arch-nemesis brings her almond tin to battle.",damage:'4 per almond',rate:'5 almonds per second',special:'Nutcracker',description:'Deploy a nutcracker that walks in a small circle. It spits five cracked-almond pieces at a visible rival, dealing 3 damage each. Health Teachers are immune to the pieces.'},
gummy:{summary:'A candy soldier with a rapid-fire paintball launcher.',damage:'2 per candy',rate:'Every 0.14 seconds',special:'Gummy Grenade',description:'Sticks to enemies it hits and explodes after 2 seconds. The splash slows enemies by 25% and deals 2 damage per second for 6 seconds.'},soldier:{summary:'A pistol-wielding soldier with a powerful mech.',damage:'10 per shot',rate:'Every 2 seconds',special:'Mech and Rockets',description:'Enter a mech for 12 seconds. Rapid shots deal 2 damage; activate the special again for five rockets, 25 damage each.'},gamer:{summary:'One of the arcade crew, this controller-throwing gamer can take control of a rival.',damage:'2 per controller · 5 per volley',rate:'Every 0.65 seconds',special:'Control',description:'Control a rival for up to 30 seconds. Gamer stands still and cannot fire while you move and shoot as the rival. Double-tap the special to return early.'},tank:{summary:'A tank commander who can fight from inside or outside the tank.',damage:'8 in tank · 4 on foot',rate:'Every 0.6 seconds',special:'Tank Special',description:'Tap once for 60 seconds of Rapid Fire. Tap three times for a 10-second force field that halves damage. Each ability recharges for 15 seconds after it ends. Tap four times to leave the tank.'},cat:{summary:'A stylish cat with a top hat, monocle and big sniper.',damage:'15 per sniper shot',rate:'Every 1.5 seconds',special:'Lick and Claw',description:'Tap once near a visible rival to stun them for 20 seconds; tap twice to claw for 10 damage.'},army:{summary:'A commander who calls in friendly mini soldiers.',damage:'5 per shot',rate:'Every 2 seconds',special:'Airstrike',description:'Mark an area for an airstrike that lands after 2 seconds and deals 20 damage. A mini soldier joins every 7 seconds.'},dude:{summary:'The caped member of the arcade crew throws a mighty volley of controllers.',damage:'7 per controller · 7 per volley',rate:'Every 0.8 seconds',special:'Giant Controller',description:'Throws a giant controller that explodes after 1.5 seconds for 50 damage to everyone nearby, including himself.'},bob:{summary:'A painter who alternates between a paintbrush and a wide blue stare.',damage:'25 brush · 10 stare',rate:'Every 0.65 seconds',special:'Paintbrush Burst',description:'Throws a bomb that bursts after 1.5 seconds, releasing 12 paintbrushes for 25 damage each.'}};const HERO_RARITY={doggo:'Epic',pandas:'Epic',gummy:'Starter',soldier:'Rare',gamer:'Rare',tank:'Epic',cat:'Epic',army:'Legendary',dude:'Legendary',bob:'Legendary',banana:'Epic',teacher:'Epic',pizzeria:'Super Rare',hank:'Epic',chuck:'Super Rare',jack:'Rare',principal:'Epic',commander:'Rare',agent:'Rare',zen:'Legendary',vampire:'Super Rare',bomber:'Legendary',glass:'Super Rare',unicorse:'Legendary'};const HERO_TYPES=['gummy','soldier','gamer','tank','cat','army','dude','bob','banana','teacher','pizzeria','hank','chuck','jack','principal','commander','agent','zen','vampire','bomber','unicorse','glass','pandas','doggo'];const SAVE_KEY='gummy-meteor-mayhem-progress-v1';let progress;try{progress=JSON.parse(localStorage.getItem(SAVE_KEY)||'null')}catch(e){}if(!progress||!Array.isArray(progress.unlocked))progress={trophies:0,coins:0,gems:0,unlocked:['gummy'],levels:{}};for(const key of ['trophies','coins','gems'])if(!Number.isFinite(progress[key])||progress[key]<0)progress[key]=0;if(!progress.unlocked.includes('gummy'))progress.unlocked.push('gummy');if(!progress.levels||typeof progress.levels!=='object')progress.levels={};if(!Number.isSafeInteger(progress.freeBoxes)||progress.freeBoxes<0)progress.freeBoxes=0;if(!Array.isArray(progress.redeemedCodes))progress.redeemedCodes=[];function saveProgress(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(progress));return true}catch(e){return false}}
let bobNext="brush";let catTaps=0,catTapTimer=0,musicClock=0,musicNote=0,allies=[],airstrikes=[],allyTimer=0,candyRemains=[],audioCtx=null,tankMode=true,tankGhost=null,tankGhostFire=0,tankTaps=0,tankTapTimer=0;let hero=HERO_TYPES.includes(progress.selectedHero)&&progress.unlocked.includes(progress.selectedHero)?progress.selectedHero:'gummy',mech=0,rocketsReady=false,controlled=null,controlTime=0,lastControlTap=0,enemyControl=0;let heroBeforeTrial=null;let selected=0,state='menu',player,enemies=[],bullets=[],grenades=[],puddles=[],particles=[],camera={x:0,y:0,scale:1},keys={},mouse={x:0,y:0,down:false,hasAim:false},moveTouch={x:0,y:0},aimTouch={id:null,x:0,y:0,angle:null,tapped:false},last=0,time=0,shake=0,fireTimer=0,cooldown=0;
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);let map=maps[0];
function show(id,on){$(id).classList.toggle('hidden',!on)}
const arenaPreviews = [
  'backyard-art/yard.jpg',
  'fairgrounds-art/fair.jpg',
  'neighborhood-art/block-party.jpg',
  'arcade-art/arcade-floor.jpg',
  'basement-art/fort.jpg',
  'golf-art/overhead.jpg',
  'meteor-art/overhead.jpg',
  'volcano-art/overhead.jpg',
  'neighborhood-art/ruined-city.jpg'
];
const lobbyModePicker = $('#battleMode');
function showOnlineHero(){
  const label=$('#onlineHero');
  if(label)label.textContent=$('#lobbyHero').textContent;
}
document.addEventListener('DOMContentLoaded',showOnlineHero);
const arenaButtons = maps.map((arena,index)=>{
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'map';
  button.dataset.index = index;
  const picture = document.createElement('img');
  picture.src = arenaPreviews[index];
  picture.alt = '';
  picture.loading = 'lazy';
  const title = document.createElement('strong');
  title.textContent = arena.name;
  button.append(picture,title);
  button.onclick = ()=>selectMap(index);
  $('#maps').appendChild(button);
  return button;
});
function refreshLobbyMode() {
  $('#lobbyMode').textContent = hordeSelected ? 'Zombie Horde' : lobbyModePicker.selectedOptions[0].textContent;
}
let regularArena=0;
let hordeSelected=false;
lobbyModePicker.addEventListener('change',()=>{
  hordeSelected=false;
  selectMap(lobbyModePicker.value==='zombies'?zombieApocalypse.mapIndex:regularArena);
});

function zombieMatchMode() {
  if (lobbyModePicker.value!=='zombies') return 'teams';
  return hordeSelected && zombieApocalypse.hordeSchedule().live ? 'horde' : 'zombies';
}

function refreshBattleOptions() {
  const apocalypse=lobbyModePicker.value==='zombies';
  const event=zombieApocalypse.hordeSchedule();
  if (!event.live) hordeSelected=false;
  $('#zombieModeOptions').hidden=!apocalypse;
  const hordeButton=$('#chooseZombieHorde');
  hordeButton.disabled=!event.live;
  hordeButton.setAttribute('aria-pressed',String(hordeSelected));
  $('#chooseZombieApocalypse').setAttribute('aria-pressed',String(!hordeSelected));
  $('#zombieHordeTiming').textContent=event.live?'Open until midnight Eastern':'Next event '+event.nextLabel+' · Eastern time';
  $('#start').firstChild.textContent=apocalypse?(hordeSelected?'INVITE FRIENDS ':'INVITE TWO FRIENDS '):'LET’S BRAWL ';
  $('#startZombieSquad').hidden=!apocalypse;
  $('.menu-footer p').textContent=!apocalypse ? teamBattle.missionText() : hordeSelected
    ? 'Take a squad of ten through six bigger waves and five bosses. Win all seven rounds for 96 trophies.'
    : 'Survive six waves and beat the Zombie Merge for 48 trophies. Bring two friends or roll two random teammates.';
  refreshLobbyMode();
}

function selectMap(i) {
  const apocalypse=lobbyModePicker.value==='zombies';
  if (apocalypse) i=zombieApocalypse.mapIndex;
  else if (i===zombieApocalypse.mapIndex) i=regularArena;
  if (!apocalypse) regularArena=i;
  selected = i;
  map = maps[i];
  show('#backyardOption',i===0);
  show('#fairOption',i===1);
  show('#tryBasementCat',i===4&&!progress.unlocked.includes('cat'));
  show('#tryVolcanoBob',i===7);
  $('#lobbyMap').textContent = map.name;
  $('#lobbyArenaArt').src = arenaPreviews[i];
  refreshBattleOptions();
  for (const [index,button] of arenaButtons.entries()) {
    button.hidden=apocalypse !== (index===zombieApocalypse.mapIndex);
    button.classList.toggle('active',index===i);
    button.setAttribute('aria-pressed',String(index===i));
  }
}
const lunchboxes = {
  common: {name: 'Common', price: 12, heroPercent: 25},
  rare: {name: 'Rare', price: 24, heroPercent: 35},
  epic: {name: 'Epic', price: 36, heroPercent: 45},
  legendary: {name: 'Legendary', price: 60, heroPercent: 60}
};
let selectedBox = 'common';
const boxTierButtons = document.querySelectorAll('[data-box-tier]');
for (const button of boxTierButtons) {
  const key = button.dataset.boxTier;
  const box = lunchboxes[key];
  button.textContent = box.name + ' 🏆 ' + box.price;
  button.setAttribute('aria-label', box.name+' lunchbox, '+box.price+' trophies, '+box.heroPercent+' percent chance of a locked hero');
  button.onclick = () => { selectedBox = key; refreshLunchbox(); };
}

function refreshLunchbox() {
  const box = lunchboxes[selectedBox];
  $('#shopBoxes').dataset.tier = selectedBox;
  $('#boxTierName').textContent = box.name.toUpperCase();
  $('#boxOdds').textContent = HERO_TYPES.some(h => !progress.unlocked.includes(h))
    ? box.heroPercent + '% chance to unlock a new hero.'
    : 'All heroes unlocked. Hero rewards give 50 coins.';
  for (const button of boxTierButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.boxTier === selectedBox));
  }
  const free = selectedBox === 'common' && progress.freeBoxes > 0;
  const missing = box.price - progress.trophies;
  $('#boxFunds').textContent = free ? progress.freeBoxes + ' free left' :
    missing > 0 ? 'Earn ' + missing + ' more ' + (missing === 1 ? 'trophy.' : 'trophies.') : 'Ready to open!';
  $('#openBox').textContent = free ? 'Open free lunchbox' : 'Open · ' + box.price + ' trophies';
  $('[data-box-tier="common"]').textContent = progress.freeBoxes ? 'Common · FREE' : 'Common 🏆 ' + lunchboxes.common.price;
  $('[data-box-tier="common"]').setAttribute('aria-label', 'Common lunchbox, ' +
    (progress.freeBoxes ? 'free' : lunchboxes.common.price + ' trophies'));
  $('#openBox').disabled = !free && missing > 0;
}

const currencyBoxPrice = 36;
const currencyOdds = [50, 35, 15];
const currencyBoxes = {
  coins: {name:'Coin Box', amounts:[100, 200, 300]},
  gems: {name:'Gem Box', amounts:[10, 20, 30]}
};

function currencyPrize(key, roll) {
  let cutoff = 0;
  for (const [index, chance] of currencyOdds.entries()) {
    cutoff += chance;
    if (roll < cutoff / 100) return currencyBoxes[key].amounts[index];
  }
}

for (const [key, box] of Object.entries(currencyBoxes)) {
  const card = $('#currencyOffer').content.firstElementChild.cloneNode(true);
  card.dataset.tier = key;
  card.querySelector('h3').textContent = box.name;
  box.amounts.forEach((amount, i) => {
    const item = document.createElement('li');
    const odds = document.createElement('strong');
    odds.textContent = currencyOdds[i] + '%';
    item.append(odds, amount + ' ' + key);
    card.querySelector('ul').append(item);
  });
  box.status = card.querySelector('small');
  box.button = card.querySelector('button');
  box.button.textContent = 'Open · ' + currencyBoxPrice + ' trophies';
  box.button.setAttribute('aria-label', 'Open ' + box.name + ' for ' + currencyBoxPrice + ' trophies');
  box.button.onclick = () => {
    if (rewardShowing || progress.trophies < currencyBoxPrice) return;
    const amount = currencyPrize(key, Math.random());
    progress.trophies -= currencyBoxPrice;
    progress[key] += amount;
    if (!saveProgress()) {
      progress.trophies += currencyBoxPrice;
      progress[key] -= amount;
      box.status.textContent = 'Couldn’t save. You still have your trophies.';
      return;
    }
    refreshShop();
    showBoxScene(amount + ' ' + key + '!', key, null, key.slice(0,-1));
  };
  $('#currencyBoxes').append(card);
}

function refreshCurrencyBoxes() {
  const missing = currencyBoxPrice - progress.trophies;
  for (const box of Object.values(currencyBoxes)) {
    box.button.disabled = missing > 0;
    box.status.textContent = missing > 0
      ? 'Earn ' + missing + ' more ' + (missing === 1 ? 'trophy.' : 'trophies.')
      : 'Ready to open!';
  }
}

const CHARACTER_PACK_PRICE = 108;
let rewardShowing = false;
function refreshCharacterPack() {
  const owned = HERO_TYPES.filter(h => progress.unlocked.includes(h)).length;
  const available = owned < HERO_TYPES.length;
  $('#collectionCount').textContent = owned + ' / ' + HERO_TYPES.length + ' heroes collected';
  $('#collectionBar').max = HERO_TYPES.length;
  $('#collectionBar').value = owned;
  const missing = Math.max(0, CHARACTER_PACK_PRICE - progress.trophies);
  $('#buyCharacterPack').disabled = !available || missing > 0;
  $('#packAvailability').textContent = !available ? 'You own every hero!' :
    missing ? 'Earn '+missing+' more '+(missing === 1 ? 'trophy' : 'trophies')+' to open this pack.' : 'Guaranteed new hero';
}

$('#buyCharacterPack').onclick = () => {
  const pool = HERO_TYPES.filter(h => !progress.unlocked.includes(h));
  if (rewardShowing || !pool.length || progress.trophies < CHARACTER_PACK_PRICE) return;
  const kind = pool[Math.floor(Math.random()*pool.length)];
  const name = document.querySelector('[data-hero="'+kind+'"] strong').textContent;
  progress.unlocked.push(kind);
  progress.trophies -= CHARACTER_PACK_PRICE;
  if (!saveProgress()) {
    progress.unlocked.pop();
    progress.trophies += CHARACTER_PACK_PRICE;
    $('#packAvailability').textContent = 'Couldn’t save this pack. You still have your trophies.';
    return;
  }
  refreshShop();
  showBoxScene(name+' · '+HERO_RARITY[kind], 'pack', kind);
};

function rosterPortraitUrl(kind) {
  return document.querySelector('[data-hero="'+kind+'"] .roster-portrait')?.src || 'hero-art/'+kind+'.jpg';
}

const TRIO_PACK_PRICE = 240;
const trioPacks = [
  {name:'Gummy’s Family Trio', heroes:['gummy','commander','agent']},
  {name:'Army Trio', heroes:['soldier','tank','army']},
  {name:'School Trio', heroes:['banana','teacher','principal']}
];
const trioOffers = trioPacks.map(pack => {
  const card = document.createElement('article');
  card.className = 'trio-offer';
  const title = document.createElement('h4');
  title.textContent = pack.name;
  const roster = document.createElement('ul');
  const members = pack.heroes.map(kind => {
    const member = document.createElement('li');
    const portrait = document.createElement('img');
    portrait.src = rosterPortraitUrl(kind);
    portrait.alt = '';
    portrait.loading = 'lazy';
    const name = document.createElement('span');
    name.textContent = document.querySelector('[data-hero="'+kind+'"] strong').textContent;
    const ownership = document.createElement('small');
    member.append(portrait,name,ownership);
    roster.append(member);
    return {kind,name:name.textContent,ownership};
  });
  const status = document.createElement('p');
  status.setAttribute('role','status');
  const buy = document.createElement('button');
  buy.type = 'button';
  buy.className = 'shop-action';
  buy.textContent = `BUY · ${TRIO_PACK_PRICE} TROPHIES`;
  buy.setAttribute('aria-label', `Buy ${pack.name} for ${TRIO_PACK_PRICE} trophies`);
  buy.onclick = () => {
    const missing = members.filter(({kind}) => !progress.unlocked.includes(kind));
    if (rewardShowing || progress.trophies < TRIO_PACK_PRICE || !missing.length) return;
    const before = progress.unlocked;
    progress.unlocked = before.concat(missing.map(({kind}) => kind));
    progress.trophies -= TRIO_PACK_PRICE;
    if (!saveProgress()) {
      progress.unlocked = before;
      progress.trophies += TRIO_PACK_PRICE;
      status.textContent = 'Couldn’t save the pack. You still have your trophies.';
      return;
    }
    refreshShop();
    status.textContent = 'Unlocked ' + missing.map(({name}) => name).join(', ') + '!';
  };
  card.append(title,roster,buy,status);
  $('#trioPackOffers').append(card);
  return {members,buy,status};
});

function refreshTrioPacks() {
  const shortfall = Math.max(0,TRIO_PACK_PRICE-progress.trophies);
  for (const {members,buy,status} of trioOffers) {
    let locked = 0;
    for (const {kind,ownership} of members) {
      const owned = progress.unlocked.includes(kind);
      ownership.textContent = owned ? 'Owned' : 'Locked';
      if (!owned) locked++;
    }
    buy.disabled = !locked || shortfall>0;
    buy.textContent = locked ? `BUY · ${TRIO_PACK_PRICE} TROPHIES` : 'TRIO COMPLETE';
    status.textContent = !locked ? 'You own this trio.' : shortfall ?
      `Earn ${shortfall} more ${shortfall===1?'trophy':'trophies'}.` : `Unlock ${locked} ${locked===1?'hero':'heroes'}.`;
  }
}

function refreshShop(message){$('#lobbyTrophies').textContent='🏆 '+progress.trophies;$('#lobbyCoinCount').textContent=progress.coins;$('#lobbyGemCount').textContent=progress.gems;let chosen=document.querySelector('[data-hero="'+hero+'"] strong');const heroName=chosen?.textContent?.toUpperCase() || hero.toUpperCase();
const shopPortrait=$('#shopHeroPortrait'), portraitUrl=rosterPortraitUrl(hero);
if(shopPortrait.src!==portraitUrl)shopPortrait.src=portraitUrl;
$('#shopHeroArt').classList.toggle('gamer-gear',hero==='gamer');
const lobbyPortrait = $('#lobbyPortrait');
if (lobbyPortrait.src!==portraitUrl) lobbyPortrait.src = portraitUrl;
$('#lobbyHero').textContent = chosen?.textContent || heroName;
showOnlineHero();
$('#lobbyHeroLevel').textContent = 'Level '+(progress.levels[hero]||1);
window.squadLobby?.refresh();
$('#shopHero').textContent=heroName+' · LVL '+(progress.levels[hero]||1);
$('#selectedHeroName').textContent=heroName;$('#selectedHeroRarity').textContent=HERO_RARITY[hero].toUpperCase()+' · LEVEL '+(progress.levels[hero]||1);$('#setupHero').textContent=heroName;$('#heroesCount').textContent=progress.unlocked.filter(h=>HERO_TYPES.includes(h)).length+' / '+HERO_TYPES.length+' UNLOCKED';$('#heroesTrophies').textContent='🏆 '+progress.trophies;$('#walletTrophies').textContent=progress.trophies;
window.skinStore?.refreshTrades();
$('#walletCoins').textContent=progress.coins;
$('#walletGems').textContent=progress.gems;


document.querySelectorAll('[data-hero]').forEach(b=>{let h=b.dataset.hero,unlocked=progress.unlocked.includes(h);b.disabled=false;b.classList.toggle('locked',!unlocked);b.setAttribute('aria-label',b.querySelector('strong').textContent+(unlocked?', unlocked':', locked')+', view stats');b.classList.toggle('active',h===hero);let tag=b.querySelector('.rarity');if(!tag){tag=document.createElement('small');tag.className='rarity';b.appendChild(tag)}b.dataset.rarity=HERO_RARITY[h];tag.textContent=HERO_RARITY[h]+' · '+(unlocked?'LEVEL '+(progress.levels[h]||1):'LOCKED')});refreshLunchbox();refreshCurrencyBoxes();refreshCharacterPack();refreshTrioPacks();
const capped=hero==='vampire'||hero==='glass', atMax=(progress.levels[hero]||1)>=10;
const level = progress.levels[hero] || 1;
const maxed = capped || atMax;
$('#healthPreview').textContent = heroHealth(hero) + ' HP' + (maxed ? ' · MAX' : ' → ' + heroHealth(hero,level+1) + ' HP');
$('#levelTrack').style.setProperty('--level', (capped ? 10 : level) * 10 + '%');
$('#shopMessage').textContent = message || (maxed ? 'Maximum health reached' :
  progress.coins < upgradeCosts.coins && progress.gems < upgradeCosts.gems ?
    'Need ' + (upgradeCosts.coins-progress.coins) + ' more coins or ' + (upgradeCosts.gems-progress.gems) + ' more ' + (upgradeCosts.gems-progress.gems === 1 ? 'gem.' : 'gems.') : 'Choose how to pay for +10 HP');
for (const [id, currency] of [['#upgradeCoin','coins'],['#upgradeGem','gems']]) {
  const button = $(id);
  button.disabled = maxed || progress[currency] < upgradeCosts[currency];
  button.dataset.currency = currency.slice(0,-1);
  button.textContent = upgradeCosts[currency] + ' ' + currency;
  button.setAttribute('aria-label', 'Upgrade for ' + button.textContent);
}
$('.upgrade-buttons').hidden = maxed;
}
let viewedHero = 'gummy';
const upgradeCosts = {coins: 50, gems: 5};

function heroHealth(kind, level=progress.levels[kind]||1) {
  if(kind==='glass')return HERO_HP.glass;
  return kind==='vampire' ? vampire.maxHealth : HERO_HP[kind]+10*(level-1);
}

function refreshProfileUpgrade(kind) {
  const canUpgrade = kind!=='glass' && kind!=='vampire' && progress.unlocked.includes(kind);
  show('#detailUpgrade', canUpgrade);
  if (!canUpgrade) return;

  const level = progress.levels[kind] || 1;
  const atMax = level >= 10;
  $('#detailUpgradeTitle').textContent = atMax ? 'Max level' : 'Upgrade to level ' + (level + 1);
  $('#detailUpgradeEffect').textContent = atMax ? 'Level 10 / 10' : '+10 health';
  show('#detailUpgradeChoices', !atMax);
  $('#detailUpgradeCoins').disabled = atMax || progress.coins < upgradeCosts.coins;
  $('#detailUpgradeGems').disabled = atMax || progress.gems < upgradeCosts.gems;
  $('#detailBalance').textContent = 'You have ' + progress.coins + ' coins and ' + progress.gems + ' gems.';
}

function showHeroDetail(h){viewedHero=h;let d=HERO_DETAILS[h],unlocked=progress.unlocked.includes(h),button=document.querySelector('[data-hero="'+h+'"] strong'),name=button?button.textContent:h,level=unlocked?(progress.levels[h]||1):1,portrait=$('#detailPortrait');$('#detailName').textContent=name.toUpperCase();$('#detailPortraitName').textContent=name.toUpperCase();$('#detailPortraitRarity').textContent=HERO_RARITY[h].toUpperCase();$('#detailSummary').textContent=d.summary;$('#detailRarity').textContent=HERO_RARITY[h].toUpperCase();$('#detailLevel').textContent=unlocked?'LEVEL '+level:'BASE STATS';$('#detailAvailability').textContent=unlocked?'UNLOCKED':'LOCKED';$('#detailHealth').textContent=heroHealth(h,level)+' HP';$('#detailDamage').textContent=d.damage;$('#detailRate').textContent=d.rate;$('#detailSpeed').textContent='220 units / second';$('#detailSpecialName').textContent=d.special;$('#detailSpecialText').textContent=d.description;$('#detailNote').textContent=h==='glass'?'Glass Man always has 50 HP.':h==='vampire'?'Health is capped at 150 HP.':unlocked?'Health includes your current hero level. Movement speed is the same for all heroes.':'Locked hero: showing level 1 stats. Unlock heroes from mystery lunchboxes.';$('#detailTrophies').textContent='🏆 '+progress.trophies;portrait.src=rosterPortraitUrl(h);$('#detailArt').classList.toggle('gamer-gear',h==='gamer');show('#trySnackHero',h==='doggo'||h==='pandas'||(!!snackRivals.kits[h]||h==='zen'||h==='vampire'||h==='bomber')&&!unlocked);
$('#detailSelect').disabled=!unlocked;$('#detailSelect').innerHTML=unlocked?(hero===h?'SELECTED ✓':'SELECT HERO <span>✓</span>'):'LOCKED';refreshProfileUpgrade(h);
$('#detailUpgradeMessage').textContent = '';
show('#heroesScreen',false);show('#heroDetail',true);$('#detailBack').focus();window.mayhemPass?.wardrobe(h)}const rarityOrder = ['Starter', 'Rare', 'Super Rare', 'Epic', 'Legendary'];
const heroCards = Array.from(document.querySelectorAll('#heroes > [data-hero]'));
const rarityRank = card => rarityOrder.indexOf(HERO_RARITY[card.dataset.hero]);
heroCards.sort((a, b) => rarityRank(a) - rarityRank(b));
for (const card of heroCards) {
  $('#heroes').appendChild(card);
  card.onclick = () => showHeroDetail(card.dataset.hero);
}
$('#trySnackHero').onclick=()=>{
  if(!snackRivals.kits[viewedHero]&&!['zen','vampire','bomber'].includes(viewedHero))return;
  show('#heroDetail',false);
  if(['pandas','doggo'].includes(viewedHero) && lobbyModePicker.value==='zombies'){
    lobbyModePicker.value='solo';
    selectMap(regularArena);
  }
  startHeroTrial(selected,viewedHero);
};$('#detailBack').onclick=()=>{show('#heroDetail',false);show('#heroesScreen',true);refreshShop();let card=document.querySelector('[data-hero="'+viewedHero+'"]');if(card)card.focus()};$('#detailSelect').onclick=()=>{if(!progress.unlocked.includes(viewedHero))return;hero=viewedHero;progress.selectedHero=hero;saveProgress();refreshShop();showHeroDetail(viewedHero)};$('#detailShop').onclick=()=>{show('#heroDetail',false);$('#lobbyShop').onclick()};
function upgradeHero(kind, currency) {
  const level = progress.levels[kind] || 1;
  const cost = upgradeCosts[currency];
  if (!progress.unlocked.includes(kind)) return 'Unlock this hero first.';
  if (kind==='glass') return 'Glass Man always has 50 HP.';
  if (kind==='vampire') return 'Vampire’s health stays at 150 HP.';
  if (level >= 10) return 'This hero is already at maximum level.';
  if (progress[currency] < cost) return 'Not enough ' + currency + ' yet.';

  progress[currency] -= cost;
  progress.levels[kind] = level + 1;
  if (!saveProgress()) {
    progress[currency] += cost;
    progress.levels[kind] = level;
    return 'Couldn’t save the upgrade. You still have your ' + currency + '.';
  }
  return 'Level ' + (level + 1) + '! Maximum health increased by 10.';
}

function upgradeFromProfile(currency) {
  const message = upgradeHero(viewedHero, currency);
  const level = progress.levels[viewedHero] || 1;
  $('#detailLevel').textContent = 'LEVEL ' + level;
  $('#detailHealth').textContent = heroHealth(viewedHero,level) + ' HP';
  refreshProfileUpgrade(viewedHero);
  refreshShop();
  $('#detailUpgradeMessage').textContent = message;
}

$('#upgradeCoin').onclick = () => refreshShop(upgradeHero(hero, 'coins'));
$('#upgradeGem').onclick = () => refreshShop(upgradeHero(hero, 'gems'));
$('#detailUpgradeCoins').onclick = () => upgradeFromProfile('coins');
$('#detailUpgradeGems').onclick = () => upgradeFromProfile('gems');
$('#openBox').onclick=()=>{
  if (rewardShowing) return;
  const box = lunchboxes[selectedBox];
  if (selectedBox === 'common' && progress.freeBoxes > 0) progress.freeBoxes--;
  else if (progress.trophies >= box.price) progress.trophies -= box.price;
  else {
    $('#boxOdds').textContent = 'You need '+(box.price-progress.trophies)+' more trophies for this '+box.name+' lunchbox.';
    return;
  }
  // Keep the existing two-to-one split between coins and gems on non-hero rolls.
  const roll = Math.random(), currencyChance = (100 - box.heroPercent) / 100;
  let msg, currency, newHero;
  if (roll < currencyChance * 2 / 3) { progress.coins += 50; msg = '50 coins!'; currency = 'coin'; }
  else if (roll < currencyChance) { progress.gems += 5; msg = '5 gems!'; currency = 'gem'; }
  else {
    const missing = HERO_TYPES.filter(kind => !progress.unlocked.includes(kind));
    const weights = {Rare:55,'Super Rare':41,Epic:27,Legendary:15};
    const tiers = Object.keys(weights).filter(rarity => missing.some(kind => HERO_RARITY[kind]===rarity));
    if (!tiers.length) {
      progress.coins += 50;
      currency = 'coin';
      msg = 'All heroes unlocked: 50 bonus coins!';
    } else {
      let pick = Math.random()*tiers.reduce((total,rarity) => total+weights[rarity],0);
      const tier = tiers.find(rarity => (pick-=weights[rarity])<0) || tiers[tiers.length-1];
      const pool = missing.filter(kind => HERO_RARITY[kind]===tier);
      newHero = pool[Math.floor(Math.random()*pool.length)];
      progress.unlocked.push(newHero);
      const name = document.querySelector('[data-hero="'+newHero+'"] strong').textContent;
      msg = 'New '+tier+' hero unlocked: '+name+'!';
    }
  }
  const saved = saveProgress();
  refreshShop(msg+(saved?'':' Progress could not be saved in this browser.'));
  showBoxScene(msg,selectedBox,newHero,currency);
};
$('#promoForm').addEventListener('submit',async event=>{event.preventDefault();let input=$('#promoInput'),code=input.value.trim().toUpperCase().replace(/\s+/g,'');if(!code){$('#promoMessage').textContent='Enter a promo code first.';return}if(code==='WELCOMESEVENTHREETWO')code='WELCOME732';if(code==='CATSEVENTHREEFIFTYTWO')code='CAT7352';if(!['BOX399','WELCOME732','CAT7352'].includes(code)){
  if (await localTester.matches(code)) {
    const missing = HERO_TYPES.filter(kind => !progress.unlocked.includes(kind));
    if (missing.length) {
      const before = progress.unlocked;
      progress.unlocked = before.concat(missing);
      if (!saveProgress()) {
        progress.unlocked = before;
        $('#promoMessage').textContent = 'Could not save the unlock. Please try again.';
        return;
      }
    }
    input.value = '';
    refreshShop();
    $('#promoMessage').textContent = missing.length ? 'Every hero is unlocked. Time to test!' : 'Every hero is already unlocked.';
    return;
  }
$('#promoMessage').textContent='That code is not recognized. Check it and try again.';return}if(progress.redeemedCodes.includes(code)){$('#promoMessage').textContent='You already redeemed this code.';return}progress.redeemedCodes.push(code);let reward;if(code==='BOX399'){progress.freeBoxes+=2;reward='Two free Common lunchboxes have been added.'}else if(code==='CAT7352'){
  const owned=progress.unlocked.includes('cat');
  if(!owned)progress.unlocked.push('cat');
  reward=owned?'Top Hat Cat is already in your Heroes.':'Top Hat Cat unlocked! Choose him in Heroes.';
  show('#tryBasementCat',false);
}else{for(const h of ['gamer','soldier'])if(!progress.unlocked.includes(h))progress.unlocked.push(h);progress.coins+=100;reward='Unbeatable Gamer and Totally Normal Military Soldier unlocked, plus 100 coins!'}let saved=saveProgress();$('#promoMessage').textContent=reward+(saved?'':' Your browser could not save your progress.');input.value='';refreshShop()});refreshShop();function showBoxScene(message, tier, newHero, currency = '') {
  const scene = $('#boxScene'), button = $('#boxContinue'), pack = tier === 'pack';
  rewardShowing = true;
  scene.dataset.tier = tier;
  const specialBox = currencyBoxes[tier];
  $('#boxRevealTier').textContent = specialBox ? specialBox.name.toUpperCase() : pack ? 'CHARACTER PACK' : lunchboxes[tier].name.toUpperCase()+' LUNCHBOX';
  scene.classList.toggle('hero-reward', Boolean(newHero));
  if (newHero) $('#packRewardPortrait').src = rosterPortraitUrl(newHero);
  scene.classList.remove('opened');
  $('#boxSubtitle').textContent = specialBox ? 'OPENING YOUR ' + specialBox.name.toUpperCase() + '...' : pack ? 'OPENING YOUR PACK...' : 'OPENING YOUR LUNCHBOX...';
  $('#boxReward').textContent = '';
  $('#boxReward').dataset.currency = '';
  button.classList.add('hidden');
  scene.classList.remove('hidden');
  setTimeout(() => {
    scene.classList.add('opened');
    $('#boxSubtitle').textContent = newHero ? 'NEW HERO!' : 'YOU GOT';
    $('#boxReward').dataset.currency = currency;
    $('#boxReward').textContent = message;
    button.classList.remove('hidden');
    button.focus();
  },1200);
}
$('#boxContinue').onclick = () => {
  const tier = $('#boxScene').dataset.tier;
  show('#boxScene',false);
  rewardShowing = false;
  const action = currencyBoxes[tier]?.button ?? (tier === 'pack' ? $('#buyCharacterPack') : $('#openBox'));
  (action.disabled ? action.closest('.offer-card') : action).focus({preventScroll:true});
};
const GAMER_CONTROL_SECONDS = 30;
const gamerControls = new Set();

function releaseGamerControl(link) {
  const { caster, target } = link;
  caster.controlLink = null;
  delete target.remoteCaster;
  if (caster === player) {
    controlled = null;
    controlTime = 0;
    lastControlTap = 0;
  } else if (target === player) {
    enemyControl = 0;
  } else {
    target.charmedUntil = 0;
  }
  gamerControls.delete(link);
}

function takeControl(caster, target) {
  if (caster.hp <= 0 || target.hp <= 0 || target.zombie || isInvulnerable(target)) return;
  for (const link of gamerControls) {
    if (link.target === caster) return;
  }
  for (const link of gamerControls) {
    if (link.caster === caster || link.target === target || link.caster === target) {
      releaseGamerControl(link);
    }
  }
  const link = { caster, target, endsAt: time + GAMER_CONTROL_SECONDS };
  caster.controlLink = link;
  gamerControls.add(link);
  if (caster === player) {
    controlled = target;
    controlTime = GAMER_CONTROL_SECONDS;
    lastControlTap = 0;
  } else if (target === player) {
    enemyControl = GAMER_CONTROL_SECONDS;
  } else {
    if(friendMatch.isGuestActor(caster)) target.remoteCaster=caster;
    target.charmedSide = sideOf(caster);
    target.charmedUntil = link.endsAt;
  }
}

function updateGamerControls() {
  for (const link of gamerControls) {
    const remaining = link.endsAt - time;
    if (remaining <= 0 || link.target.hp <= 0 || link.caster.hp <= 0) {
      releaseGamerControl(link);
    } else if (link.caster === player) {
      controlTime = remaining;
    } else if (link.target === player) {
      enemyControl = remaining;
    }
  }
}

function start({withZombiePartners=false,horde=false}={}) {
  pandaCubs.reset();
  if (horde && !friendMatch.guest && !zombieApocalypse.hordeSchedule().live) {
    if (state==='result') menu();
    refreshBattleOptions();
    return;
  }
  if(zombieApocalypse.active()&&!friendMatch.active&&!withZombiePartners){$('#friendsLaunch').click();return}knockoutFeed.reset();combatFeedback.reset();gamerControls.clear();candyCommander.stopVoice();prizePile.reset();giveaway.reset();bomber.reset();bobNext="brush";try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();audioCtx.resume();candyCommander.primeVoice(audioCtx)}catch(e){}catTaps=0;catTapTimer=0;musicClock=0;musicNote=0;allies=[];airstrikes=[];allyTimer=0;candyRemains=[];tankMode=true;tankGhost=null;tankGhostFire=0;tankTaps=0;tankTapTimer=0;enemyControl=0;mech=0;rocketsReady=false;controlled=null;controlTime=0;lastControlTap=0;map=maps[selected];camera.snap=true;const spawnScale=map.scale??1,health=heroHealth(hero);player={x:(selected===3?465:180)*spawnScale,y:(selected===3?490:180)*spawnScale,r:19,hp:health,max:health,angle:0,hit:0};if(selected===4)[player.x,player.y]=basement.start;if(selected===6)[player.x,player.y]=meteorArena.start;if(selected===7)[player.x,player.y]=volcanoArena.start;camera.x=player.x;camera.y=player.y;enemies=[];let spots=selected===4?basement.rivals:selected===6?meteorArena.rivals:selected===7?volcanoArena.rivals:[[1400,150],[1300,500],[1450,850],[800,850],[150,850],[800,350],[200,500],[550,850],[1050,300],[1450,650]];const rosterOffset=Math.floor(Math.random()*HERO_TYPES.length);const rivalKinds=spots.map((_,i)=>HERO_TYPES[(i+rosterOffset)%HERO_TYPES.length]);if(!zombieApocalypse.active())spots.forEach((p,i)=>enemies.push({side:i+1,x:p[0]*spawnScale,y:p[1]*spawnScale,r:19,hp:HERO_HP[rivalKinds[i]],max:HERO_HP[rivalKinds[i]],angle:Math.PI,hit:0,fire:rand(.5,2),wander:rand(0,TAU),turn:0,kind:rivalKinds[i],special:rand(4,9),mech:0,rockets:false,allyTimer:rand(2,7),stun:0,color:['#e55b87','#f0a140','#7d8ddb','#dc765a','#6aa9af','#c379b5'][i],name:['FIZZY','BOP','ZIG','RASCAL','POP','MELT'][i]}));for(const actor of [player,...enemies]){if(map.walls.some(w=>circleRect(actor.x,actor.y,actor.r,w))){let found=false;for(let radius=24;radius<600&&!found;radius+=16){for(let angle=0;angle<TAU;angle+=Math.PI/12){let x=clamp(actor.x+Math.cos(angle)*radius,actor.r,map.width-actor.r),y=clamp(actor.y+Math.sin(angle)*radius,actor.r,map.height-actor.r);if(!map.walls.some(w=>circleRect(x,y,actor.r,w))){actor.x=x;actor.y=y;found=true;break}}}}}bullets=[];grenades=[];puddles=[];particles=[];cooldown=0;fireTimer=0;mouse.down=false;aimTouch.angle=null;resetTouchPads();friendMatch.configureFighters();const superButton=$('#grenade');superButton.querySelector('small').textContent=hero==='pizzeria'?'PLUSH':'SUPER';superButton.setAttribute('aria-label',hero==='pizzeria'?'Place stuffies':'Use special ability');teamBattle.startRound();meteorGas.reset();zombieApocalypse.startRound(withZombiePartners,horde);arenaOverview.reset();state='playing';show('#menu',false);show('#result',false);show('#paused',false);show('#hud',true);updateHud()}
function circleRect(x,y,r,a){if(a.outline){if(x+r<a[0]||x-r>a[0]+a[2]||y+r<a[1]||y-r>a[1]+a[3])return false;return basement.circleHitsOutline(x,y,r,a.outline)}let nx=clamp(x,a[0],a[0]+a[2]),ny=clamp(y,a[1],a[1]+a[3]);return (x-nx)**2+(y-ny)**2<r*r}
function golferPositions(){return selected===5?Array.from({length:5},(_,i)=>({x:(time*45+i*map.width/5)%(map.width+100)-50,y:(130+i*170)*map.scale,r:16})):[]}
function move(o,dx,dy){let beforeX=o.x,beforeY=o.y;let steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/8)),sx=dx/steps,sy=dy/steps;for(let i=0;i<steps;i++){let x=clamp(o.x+sx,o.r,map.width-o.r);if(!map.walls.some(w=>circleRect(x,o.y,o.r,w))&&!golferPositions().some(g=>Math.hypot(x-g.x,o.y-g.y)<o.r+g.r))o.x=x;let y=clamp(o.y+sy,o.r,map.height-o.r);if(!map.walls.some(w=>circleRect(o.x,y,o.r,w))&&!golferPositions().some(g=>Math.hypot(o.x-g.x,y-g.y)<o.r+g.r))o.y=y}let traveled=Math.hypot(o.x-beforeX,o.y-beforeY);if(traveled>.01){o.walkPhase=(o.walkPhase||0)+traveled*.075;o.lastWalk=time;o.walkAngle=Math.atan2(o.y-beforeY,o.x-beforeX)}}
function grassAt(o){
 if(prizePile.contains(o))return map.grass.length;
 if(map.craters)return map.craters.findIndex(crater=>meteorArena.contains(o,crater));
 if(selected===5)return map.grass.findIndex(area=>circleRect(o.x,o.y,.01,area));
 if(selected===7)return o.grassTime>=60?-1:volcanoArena.grassIndex(o);
 let index=map.grass.findIndex(g=>o.x>g[0]&&o.x<g[0]+g[2]&&o.y>g[1]&&o.y<g[1]+g[3]);return index}
function clearArenaPath(a,b,radius=.01) {
  const steps=Math.ceil(dist(a,b)/12);
  for(let i=1;i<=steps;i++) {
    const x=a.x+(b.x-a.x)*i/steps, y=a.y+(b.y-a.y)*i/steps;
    if(map.walls.some(wall=>circleRect(x,y,radius,wall)))return false;
  }
  return true;
}
function visible(a,b){
  if(!b.zombie && (b===player?hero:b.kind)==='glass' && dist(a,b)>190)return false;
  return grassAt(b)<0 && clearArenaPath(a,b);
}
function musicTone(which,n){if(!audioCtx||audioCtx.state!=='running')return;try{let melody=which===1?[262,330,392,523,392,330,294,349]:[330,392,494,659,494,392,440,523],t=audioCtx.currentTime,o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=which===1?'triangle':'square';o.frequency.value=melody[n%melody.length];g.gain.setValueAtTime(.012,t);g.gain.exponentialRampToValueAtTime(.001,t+.12);o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+.13)}catch(e){}}
function voiceYell(){try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume();let t=audioCtx.currentTime;for(let i=0;i<2;i++){let osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),start=t+i*.22;osc.type='sawtooth';osc.frequency.setValueAtTime(480,start);osc.frequency.exponentialRampToValueAtTime(260,start+.16);gain.gain.setValueAtTime(.045,start);gain.gain.exponentialRampToValueAtTime(.001,start+.17);osc.connect(gain);gain.connect(audioCtx.destination);osc.start(start);osc.stop(start+.18)}}catch(e){}}
function sound(type){if(type==='defeat'){voiceYell();return}try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume();let osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),t=audioCtx.currentTime;osc.type=type==='pow'?'square':'sawtooth';osc.frequency.setValueAtTime(type==='pow'?190:430,t);osc.frequency.exponentialRampToValueAtTime(type==='pow'?65:130,t+(type==='pow'?.09:.4));gain.gain.setValueAtTime(.035,t);gain.gain.exponentialRampToValueAtTime(.001,t+(type==='pow'?.1:.4));osc.connect(gain);gain.connect(audioCtx.destination);osc.start(t);osc.stop(t+(type==='pow'?.1:.4))}catch(e){}}
// Each rival starts on its own side. Summons and attacks inherit their owner's side.
function sideOf(actor) {
  if (actor === controlled) return 0;
  if (actor.charmedUntil > time) return actor.charmedSide;
  return actor.side ?? 0;
}
function opponents(side) {
  return [player, ...enemies, ...allies, ...meteorGas.zombies].filter(actor => actor.hp > 0 && sideOf(actor) !== side);
}
function closestOpponent(actor, range, skip) {
  let nearest = null;
  for (const other of opponents(sideOf(actor))) {
    if(skip && skip(other))continue;
    const distance = dist(actor, other);
    if (distance < range && visible(actor, other)) {
      nearest = other;
      range = distance;
    }
  }
  return nearest;
}
function opponentInFront(actor, angle, reach, facing, needsVisibility=false) {
  let nearest=null, closest=Infinity;
  for(const target of opponents(sideOf(actor))) {
    if(target.spawnUntil>time || (needsVisibility && grassAt(target)>=0))continue;
    const distance=dist(actor,target);
    if(distance>=closest || distance>reach+target.r)continue;
    const heading=Math.atan2(target.y-actor.y,target.x-actor.x);
    if(distance>1 && Math.cos(heading-angle)<facing)continue;
    if(!clearArenaPath(actor,target,4))continue;
    nearest=target;
    closest=distance;
  }
  return nearest;
}
function inEnemyPuddle(actor) {
  return puddles.some(p => p.side !== sideOf(actor) && dist(actor,p) < p.r);
}
const stareFace = new Image();
stareFace.src='fighter-art/bob-stare.png';

function drawStare(shot){
  const dx=shot.x-shot.originX,dy=shot.y-shot.originY;
  const distance=Math.hypot(dx,dy);
  const heading=Math.atan2(shot.vy,shot.vx);
  const length=Math.min(65,distance);
  // The game tests hits on the ground plane. Project the launch up to Bob's eyes.
  const eyeHeight=battleFighters.appearance(shot.shooter||{},'bob',shot.shooter===player)?45:20;
  const y=shot.y-eyeHeight*Math.max(0,1-distance/85);
  const tailX=shot.x-Math.cos(heading)*length;
  const tailY=shot.y-Math.sin(heading)*length-eyeHeight*Math.max(0,1-(distance-length)/85);
  ctx.save();
  if(length>0){
    const beam=ctx.createLinearGradient(tailX,tailY,shot.x,y);
    beam.addColorStop(0,'rgba(41,135,255,0)');
    beam.addColorStop(1,'rgba(67,211,255,.92)');
    ctx.strokeStyle=beam;ctx.lineWidth=13;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(tailX,tailY);ctx.lineTo(shot.x,y);ctx.stroke();
  }
  const size=23+13*Math.min(1,distance/45);
  if(stareFace.complete&&stareFace.naturalWidth){
    ctx.drawImage(stareFace,shot.x-size/2,y-size/2,size,size);
  }else circle(shot.x,y,size/2,'#64dfff');
  ctx.restore();
}

function shoot(o,angle,enemy=false,damage=2,rocket=false,control=false,bobType,barrelOffset=0){
  let x = o.x + Math.cos(angle)*25, y = o.y + Math.sin(angle)*25;
  const remote=friendMatch.isGuestActor(o) || o.remoteCaster;
  if(remote) enemy=false;
  const kind = o.remoteCaster ? 'gamer' : o===player ? hero : o.kind;
  if (kind!=='commander') sound('pow');
  const padShot = kind==='gamer' || (!enemy && hero==='gamer' && o===controlled);
  const padIndex=padShot?Math.max(0,Math.min(4,2+Math.round((angle-o.angle)/.12))):undefined;
  if (padShot) o.lastThrow=time;
  const centeredThrow = kind==='doggo' || kind==='glass' || kind==='unicorse' || kind==='hank' || kind==='chuck' || kind==='jack' || kind==='principal' || kind==='commander' || kind==='candyTank' || kind==='agent';
  if (centeredThrow) {
    x=o.x+10*Math.cos(angle)-barrelOffset*Math.sin(angle);
    y=o.y+10*Math.sin(angle)+barrelOffset*Math.cos(angle);
  }
  if (battleFighters.appearance(o,kind,o===player)) {
    if(bobType==='stare'){x=o.x;y=o.y}else if(!centeredThrow) ({x,y} = battleFighters.muzzle(o,kind));
    let aimPoint;
    if(remote) aimPoint=o.onlineAim;
    else if (enemy) aimPoint = o.target;
    else if ((o===player || o===controlled) && shootingInput()) aimPoint = pointerAimPoint();
    if (aimPoint && (aimPoint.x !== x || aimPoint.y !== y)) {
      const spread = angle - o.angle;
      angle = Math.atan2(aimPoint.y-y, aimPoint.x-x) + spread;
    }
  }
  if(bobType==='stare'){
    x=o.x;y=o.y;
  }
  const speed = enemy ? 350 : 600;
  const shot={credit:o===controlled ? player : o.remoteCaster || o.owner || o,bobType,padIndex,dude:kind==='dude',side:sideOf(o),shooter:o,damage,rocket,control,catShot:kind==='cat',
    x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:enemy?1.5:1.1,enemy,
    color:bobType==='stare'?'#70d8ff':enemy?'#ff826c':['#ed5d55','#f8c943','#5caee0','#8fd26c'][Math.floor(rand(0,4))]};
  if(bobType==='stare'){
    shot.originX=x;shot.originY=y;shot.radius=18;
  }else if(bobType==='brush'){
    shot.color='#32bdff';shot.radius=5;
  }
  if(!rocket && !control && !bobType){
    shot.weapon=projectileArt.weapon(kind,o,damage,o.rapidUntil>time);
  }
  bullets.push(shot);
  for(let i=0;i<3;i++)particles.push({x,y:bobType==='stare'?y-20:y,vx:rand(-50,50),vy:rand(-50,50),life:.2,max:.2,color:bobType==='stare'?'#81eaff':'#fff2ab',r:rand(2,5)});
  return shot;
}
// Expirations use match time so they continue without targets and pause with the round.
const tankRapidSeconds = 60, tankShieldSeconds = 10, tankRechargeSeconds = 15;
function startTankRapid(actor) {
  if (time < (actor.rapidReadyAt ?? 0)) return false;
  actor.rapidUntil = time + tankRapidSeconds;
  actor.rapidReadyAt = actor.rapidUntil + tankRechargeSeconds;
  return true;
}
function startTankShield(actor) {
  if (time < (actor.shieldReadyAt ?? 0)) return;
  actor.shieldUntil = time + tankShieldSeconds;
  actor.shieldReadyAt = actor.shieldUntil + tankRechargeSeconds;
}
function isInvulnerable(actor) {
  return pandaCubs.busy(actor) || zenSensei.invulnerable(actor);
}
function takeDamage(actor, amount, attacker, side = attacker ? sideOf(attacker) : undefined, gas = false) {
  if (actor.boss && (actor.shielded || time>=actor.openUntil)) return;
  if (actor.hp<=0 || isInvulnerable(actor) || ((teamBattle.active || zombieApocalypse.active()) && (actor.spawnUntil>time || (attacker && side===sideOf(actor))))) return;
  const before=actor.hp;
  actor.hp -= !gas && actor.shieldUntil > time ? amount * .5 : amount;
  if(attacker&&attacker!==actor){
    const damage=before-Math.max(0,actor.hp);
    if(attacker===player)combatFeedback.hit(actor,damage,actor.hp<=0);
    else if(friendMatch.isGuestActor(attacker))friendMatch.feedback(attacker,{
      x:actor.x,y:actor.y,brawlId:actor.brawlId,zombie:actor.zombie,damage,ko:actor.hp<=0
    });
  }
  if (actor.hp <= 0) knockoutFeed.record(actor,attacker,gas);
  if (actor.hp <= 0 && attacker === player && actor !== player) {
    if (actor.zombie) window.christmasEvent?.step(2);
    else if (enemies.includes(actor)) window.christmasEvent?.step(1);
  }
  if (amount > 0 && (actor === player || friendMatch.isGuestActor(actor))) {
    actor.nextHealAt = time + 5;
  }
  if (teamBattle.active && actor.hp <= 0) teamBattle.knockout(actor,attacker,side);
}

function regenerateHealth(actor) {
  if (actor.hp <= 0 || actor.hp >= actor.max || actor.nextHealAt == null) return;
  if (time >= actor.nextHealAt) {
    actor.hp = Math.min(actor.max, actor.hp + 1);
    if(actor===player)combatFeedback.heal();
    else friendMatch.feedback(actor,{heal:true});
    actor.nextHealAt += .1;
  }
}
function showTankTimers() {
  const rapid = Math.max(0,(player.rapidUntil ?? 0)-time);
  const recharge = Math.max(0,(player.rapidReadyAt ?? 0)-time);
  const shield = Math.max(0,(player.shieldUntil ?? 0)-time);
  const shieldRecharge = Math.max(0,(player.shieldReadyAt ?? 0)-time);
  const status = [];
  if (rapid) status.push('RAPID '+Math.ceil(rapid)+'s');
  else if (recharge) status.push('RAPID IN '+Math.ceil(recharge)+'s');
  if (shield) status.push('SHIELD '+Math.ceil(shield)+'s');
  else if (shieldRecharge) status.push('SHIELD IN '+Math.ceil(shieldRecharge)+'s');
  $('#specialText').textContent = status.length ? status.join(' · ') : '1 / 3 / 4 TAPS';
  const charge = rapid ? rapid/tankRapidSeconds : recharge ? 1-recharge/tankRechargeSeconds : 1;
  $('#charge').style.width = (charge*100)+'%';
}

function stepGrenade(g, dx, dy, golfers) {
  const x = g.x+dx, y = g.y+dy;
  if (x<10 || x>map.width-10 || y<10 || y>map.height-10 ||
      map.walls.some(wall => circleRect(x,y,10,wall)) ||
      golfers.some(golfer => Math.hypot(x-golfer.x,y-golfer.y)<golfer.r+10)) {
    g.vx = g.vy = 0;
    return false;
  }
  g.x = x;
  g.y = y;
  return true;
}

function moveGummyGrenade(g, dt, combatants, golfers) {
  const side = sideOf(g);
  if (g.attachedTo) {
    const target = g.attachedTo;
    if (target.spawnUntil > time) {
      // A Team Battle respawn reuses the actor at a new position.
      g.attachedTo = null;
    } else {
      g.x = target.x;
      g.y = target.y;
      if (target.hp <= 0 || sideOf(target) === side) g.attachedTo = null;
    }
    return;
  }

  const distance = Math.hypot(g.vx,g.vy)*dt;
  if (!distance) return;
  const steps = Math.ceil(distance/8);
  const dx = g.vx*dt/steps, dy = g.vy*dt/steps;
  for (let step=0; step<steps; step++) {
    if (!stepGrenade(g,dx,dy,golfers)) return;
    const target = combatants.find(actor => actor !== g.owner && actor.hp > 0 &&
      !(actor.spawnUntil > time) && sideOf(actor) !== side && dist(g,actor) < actor.r+10);
    if (!target) continue;
    g.attachedTo = target;
    g.x = target.x;
    g.y = target.y;
    g.vx = g.vy = 0;
    return;
  }
  const drag = Math.pow(.4,dt);
  g.vx *= drag;
  g.vy *= drag;
}

function updateGrenades(dt, combatants) {
  if (!grenades.length) return;
  const golfers = golferPositions();
  for (const g of grenades) {
    if (g.gummy) {
      moveGummyGrenade(g,Math.min(dt,g.t),combatants,golfers);
    } else if (stepGrenade(g,g.vx*dt,g.vy*dt,golfers)) {
      const drag = Math.pow(.08,dt);
      g.vx *= drag;
      g.vy *= drag;
    }
    g.t -= dt;
    if (g.t > 0) continue;
    if (g.bomber) {bomber.land(g);continue;}
    if (g.hankBomb) {
      hank.explode(g);
    } else if (g.bobBomb) {
      for (let i=0; i<12; i++) {
        shoot(g,i*TAU/12,!!g.enemy,25);
        const shot = bullets[bullets.length-1];
        shot.bobType = 'brush';
        shot.radius = 5;
        shot.color = ['#ff4fb4','#ff8c35','#a959ff','#39d3ff','#ffe242','#66d44a'][i%6];
      }
      sound('pow');
    } else if (g.dude) {
      for (const target of combatants) {
        if (dist(target,g)<120) takeDamage(target,50,g.owner,sideOf(g));
      }
      sound('pow');
    } else {
      puddles.push({owner:g.owner,x:g.x,y:g.y,r:85,t:6,enemy:g.enemy,side:sideOf(g)});
    }
    shake = 7;
    const colors = g.dude ? ['#54dcff','#a2fdff','#ffe375'] : ['#ff6c82','#ffbd57','#fbf1b7'];
    for (let i=0; i<25; i++) {
      particles.push({x:g.x,y:g.y,vx:rand(-180,180),vy:rand(-180,180),life:rand(.3,.8),
        max:.8,pixel:g.dude,color:colors[i%3],r:rand(3,9)});
    }
  }
  grenades = grenades.filter(g => g.t > 0);
}
// Shared by the local player and friends simulated by the host.
function fighterSuper(actor,kind,aim) {
  const {x,y,angle}=actor, side=sideOf(actor);
  if(kind==='zen'){zenSensei.begin(actor);return zenSensei.recharge}
  if(kind==='vampire'){
    vampire.begin(actor,aim?null:closestOpponent(actor,vampire.range));
    return vampire.recharge;
  }
  if(kind==='bomber')return bomber.toss(actor,true,aim);
  if(snackRivals.kits[kind])return snackRivals.deploy(actor,kind);
  if(kind==='army'){
    airstrikes.push({owner:actor,x:clamp(x+Math.cos(angle)*190,20,map.width-20),
      y:clamp(y+Math.sin(angle)*190,20,map.height-20),t:2,enemy:false,side});
    return 14;
  }
  if(kind==='gamer'){shoot(actor,angle,false,0,false,true);return 12}
  const gummy=kind==='gummy',speed=gummy?420:300;
  grenades.push({owner:actor,x,y,side,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
    t:gummy?2:1.5,gummy,bobBomb:kind==='bob',dude:kind==='dude'});
  return kind==='dude'?12:10;
}

function grenade(){
  if(friendMatch.recovering)return;
  if(friendMatch.guest){friendMatch.useGuestSuper();return}
  if(state!=='playing'||player.hp<=0||enemyControl>0||player.stun>0)return;
  if(hero==='pizzeria'){if(cooldown<=0){prizePile.toggle();mouse.down=false;resetTouchPads();updateHud()}return}
  if(hero==='cat'){catTaps++;catTapTimer=.4;return}
  if(hero==='tank'){tankTaps++;tankTapTimer=.45;return}
  if(hero==='gamer'&&controlTime>0){
    const now=performance.now();
    if(lastControlTap&&now-lastControlTap<500)releaseGamerControl(player.controlLink);
    else lastControlTap=now;
    return;
  }
  if(hero==='soldier'){
    if(mech>0&&rocketsReady){
      for(let i=-2;i<=2;i++)shoot(player,player.angle+i*.13,false,25,true);
      rocketsReady=false;
    }else if(cooldown<=0){mech=12;rocketsReady=true;cooldown=20}
    return;
  }
  if(cooldown<=0&&!player.jawbreakers&&!zenSensei.busy(player)&&!vampire.busy(player))
    cooldown=fighterSuper(player,hero,pointerAimPoint());
}

function controllerVolley(actor,enemy) {
  for(let i=-3;i<=3;i++)shoot(actor,actor.angle+i*.075,enemy,7);
  return .8;
}

function fighterAttack(actor,kind,dt,aim,origin=actor){
  if(kind==='zen')return zenSensei.strike(actor);
  if(kind==='vampire')return vampire.strike(actor);
  if(kind==='bomber')return bomber.toss(actor,false,aim);
  if(snackRivals.kits[kind])return snackRivals.fire(actor,kind,dt);
  switch(kind){
    case 'bob': {
      const type=actor.bobNext?'stare':'brush';
      shoot(actor,actor.angle,false,type==='brush'?25:10,false,false,type);
      actor.bobNext=!actor.bobNext;
      if(actor===player)bobNext=actor.bobNext?'stare':'brush';
      return .65;
    }
    case 'dude':
      return controllerVolley(actor,false);
    case 'army':shoot(actor,actor.angle,false,5);return 2;
    case 'cat':shoot(actor,actor.angle,false,15);return 1.5;
    case 'tank':
      shoot(actor,actor.angle,false,(actor===player?tankMode:!actor.onFoot)?8:4);
      return actor.rapidUntil>time?.1:.6;
    case 'gamer':
      for(let i=-2;i<=2;i++)shoot(origin,origin.angle+i*.12,false,2);
      return .65;
    case 'soldier': {
      const armored=(actor===player?mech:actor.mech)>0;
      shoot(actor,actor.angle+rand(-.035,.035),false,armored?2:10);
      return armored?.10:2;
    }
    default:shoot(actor,actor.angle,false,2);return .14;
  }
}
function updateHud(){meteorGas.hud();$('#hp').style.width=(100*Math.max(0,player.hp)/player.max)+'%';$('#hpText').textContent=Math.max(0,Math.ceil(player.hp))+' / '+player.max;$('#count').textContent=enemies.length;$('#tip').textContent=player.webTimer>0?'CAUGHT IN A WEB: '+Math.ceil(player.webTimer)+'s':enemyControl>0?'MIND CONTROLLED: '+Math.ceil(enemyControl)+'s':selected===4&&grassAt(controlled||player)>=0?'HIDDEN IN A BOX':map.craters&&grassAt(controlled||player)>=0?'HIDDEN IN A CRATER': 'WASD to move · Mouse to aim & fire · Space for special';if(zombieApocalypse.active() && grassAt(controlled||player)>=0)$('#tip').textContent='HIDDEN IN THE BUSHES';if(prizePile.contains(controlled||player))$('#tip').textContent='HIDDEN IN THE STUFFIES';$('#charge').style.width=(100*(1-cooldown/(snackRivals.kits[hero]?.recharge??10)))+'%';$('#specialText').innerHTML=hero==='soldier'?(mech>0?(rocketsReady?'ROCKETS READY':'MECH '+Math.ceil(mech)+'s'):(cooldown<=0?'MECH READY':Math.ceil(cooldown)+'s')):(cooldown<=0?'READY <kbd>SPACE</kbd>':Math.ceil(cooldown)+'s');document.querySelector('.special span').textContent=snackRivals.kits[hero]?HERO_DETAILS[hero].special.toUpperCase():hero==='bob'?'PAINTBRUSH BURST':hero==='dude'?'GIANT CONTROLLER':hero==='army'?'AIRSTRIKE':hero==='cat'?'STUNNING LICK':hero==='tank'?'TANK SPECIAL':hero==='soldier'?'MECH / ROCKETS':hero==='gamer'?'CONTROL':'GUMMY GRENADE';document.querySelector('.health span').textContent=snackRivals.kits[hero]?snackRivals.kits[hero].name.toUpperCase():hero==='bob'?'BOB':hero==='dude'?'SUPER DUDE':hero==='army'?'ARMY SECRETARY':hero==='cat'?'CAT':hero==='tank'?'TANKY':hero==='soldier'?'SOLDIER':hero==='gamer'?'GAMER':'GUMMY';if(hero==='bob')$('#tip').textContent='NEXT: '+(bobNext==='brush'?'PAINTBRUSH (25)':'THE STARE (10)')+' · SPACE: PAINTBRUSH BURST';if(hero==='agent' && player.jawbreakers>0){
 $('#specialText').textContent=player.jawbreakers+' / '+snackRivals.kits.agent.magazine+' JAWBREAKERS';
 $('#charge').style.width=(100*player.jawbreakers/snackRivals.kits.agent.magazine)+'%';
}
if(hero==='zen'){
  document.querySelector('.health span').textContent='ZEN SENSEI';
  document.querySelector('.special span').textContent='ZEN CHARGE';
  $('#charge').style.width=(100*Math.max(0,1-cooldown/zenSensei.recharge))+'%';
  if(zenSensei.invulnerable(player))$('#specialText').textContent='MEDITATING';
  else if(player.zenChargeLeft>0)$('#specialText').textContent='CHARGING';
  $('#tip').textContent=zenSensei.busy(player)?'Aim to turn · Zen Charge':'Aim and attack up close · Punch 10, punch 10, kick 15';
}
if(hero==='vampire'){
  document.querySelector('.health span').textContent='VAMPIRE';
  document.querySelector('.special span').textContent='BAT AMBUSH';
  $('#charge').style.width=(100*Math.max(0,1-cooldown/vampire.recharge))+'%';
  if(vampire.flying(player))$('#specialText').textContent='SWOOPING';
  else if(vampire.busy(player))$('#specialText').textContent='DOUBLE BITE';
  $('#tip').textContent='Bite up close · '+vampire.damage+' damage · +5 HP on hit';
}
if(hero==='bomber'){
  document.querySelector('.health span').textContent=bomber.name.toUpperCase();
  document.querySelector('.special span').textContent='X DROP';
  $('#charge').style.width=(100*Math.max(0,1-cooldown/bomber.recharge))+'%';
  $('#tip').textContent=fireTimer>0?'Grenade ready in '+Math.ceil(fireTimer)+'s':'Aim to throw · 50 damage in a small radius';
}
if(hero==='tank')showTankTimers();if(hero==='gamer')$('#specialText').textContent=controlTime>0?'CONTROLLING '+Math.ceil(controlTime)+'s':cooldown>0?Math.ceil(cooldown)+'s':'READY';if(hero==='pizzeria'){
 const left=prizePile.remaining(player);
 $('#specialText').textContent=left ? left+' PILES LEFT' : 'ALL 3 PLACED';
 $('#charge').style.width=(left/3*100)+'%';
 if(prizePile.choosing)$('#prizeHelp').textContent=(prizePile.retry?'Choose clear ground':'Tap a spot for your stuffies')+' · '+left+' left';
}
$('#grenade').disabled=player.hp<=0;
if(map===christmasVillage.arena && grassAt(player)>=0 && !prizePile.contains(player))$('#tip').textContent='HIDDEN IN THE CANDY CANES';
if(player.hp<=0)$('#tip').textContent='Watching your team';
$('#grenade').style.opacity=player.hp>0&&cooldown<=0&&!player.jawbreakers&&(hero!=='pizzeria'||prizePile.remaining(player)>0)?'1':'.45'}
function finish(win,trophies=12){candyCommander.stopVoice();prizePile.cancel();if(state!=='playing')return;
window.christmasEvent?.step(0);
if(win && zombieApocalypse.active() && !zombieApocalypse.hordeActive()) window.christmasEvent?.step(3);
if(win){progress.trophies+=trophies;saveProgress();refreshShop()}state='result';show('#hud',false);show('#result',true);$('#resultLabel').textContent=win?'THE DUST HAS SETTLED':'THE TOWN GOT YOU';$('#resultTitle').innerHTML=win?'SWEET<br>VICTORY!':'SUGAR<br>CRASH!';$('#resultDesc').textContent=win?'You earned '+trophies+' trophies! Spend them on a lunchbox in the shop.':'The candy soldier fought bravely. Pick yourself up and give it another shot.';combatFeedback.result(win);window.mayhemPass?.finish(win)}
function canAttackPing(actor,target,range) {
  return sideOf(actor)!==sideOf(target) && dist(actor,target)<range && clearArenaPath(actor,target);
}
function driveAllies(dt) {
  for(const ally of allies) {
    ally.stun=Math.max(0,(ally.stun||0)-dt);
    if(ally.stun>0||ally.hp<=0)continue;
    ally.fire-=dt;
    if(ally.pet){snackRivals.step(ally,dt);continue}
    const ping=arenaOverview.pingTarget(ally);
    if(ping)arenaOverview.approachPing(ally,ping,sideOf(ally)===sideOf(ping)?95:130,108,dt);
    const target=ping?(canAttackPing(ally,ping,500)?ping:null):closestOpponent(ally,500);
    if(!target)continue;
    const angle=Math.atan2(target.y-ally.y,target.x-ally.x);
    ally.angle=angle;
    if(ally.fire<=0){shoot(ally,angle,ally.enemy,5);ally.fire=2}
    if(!ping&&dist(ally,target)>180)move(ally,Math.cos(angle)*55*dt,Math.sin(angle)*55*dt);
  }
}
function fireRivalWeapon(e,dt=0) {
  if(snackRivals.kits[e.kind]){e.fire=snackRivals.fire(e,e.kind,dt);return}
  switch (e.kind) {
    case 'bob': {
      const stare = !!e.bobNext;
      shoot(e,e.angle,true,stare?10:25,false,false,stare?'stare':'brush');
      e.bobNext=!stare;
      e.fire=.65;
      break;
    }
    case 'dude':
      e.fire=controllerVolley(e,true);
      break;
    case 'gamer':
      for(let i=-2;i<=2;i++)shoot(e,e.angle+i*.12,true,2);
      e.fire=.65;
      break;
    case 'cat': shoot(e,e.angle,true,15); e.fire=1.5; break;
    case 'tank': shoot(e,e.angle,true,e.rapidUntil>time?2:8); e.fire=e.rapidUntil>time?.1:.6; break;
    case 'army': shoot(e,e.angle,true,5); e.fire=2; break;
    default: {
      const pistol=e.kind==='soldier' && e.mech<=0;
      shoot(e,e.angle+rand(-.05,.05),true,pistol?10:2);
      e.fire=pistol?2:e.mech>0?.1:.14;
    }
  }
}
function update(dt){time+=dt;pandaCubs.step(dt);if(selected===7){for(const a of [player,...enemies,...allies]){let inside=volcanoArena.grassIndex(a)>=0;a.grassTime=inside?(a.grassTime||0)+dt:0;a.lavaCooldown=Math.max(0,(a.lavaCooldown||0)-dt);let inLava=volcanoArena.inLava(a);if(inLava&&a.lavaCooldown<=0){takeDamage(a,20);a.lavaCooldown=1}}}if(catTapTimer>0){catTapTimer-=dt;if(catTapTimer<=0){let target=closestOpponent(player,90);if(catTaps>=2){if(target){takeDamage(target,10,player);for(let i=0;i<10;i++)particles.push({x:target.x,y:target.y,vx:rand(-100,100),vy:rand(-100,100),life:.3,max:.3,color:'#fff3be',r:3});sound('slash')}}else if(cooldown<=0&&target&&!isInvulnerable(target)){target.stun=20;cooldown=12}catTaps=0}}if(selected===1||selected===3){musicClock-=dt;if(musicClock<=0){musicClock=selected===1?.3:.16;musicTone(selected,musicNote++)}}if(selected===6){for(const a of [player,...enemies]){let nearFire=meteorArena.fires.some(pit=>meteorArena.contains(a,pit));a.fireCooldown=Math.max(0,(a.fireCooldown||0)-dt);if(nearFire&&a.fireCooldown<=0){takeDamage(a,10);a.fireCooldown=1}}}if(hero==='army'&&player.hp>0){allyTimer-=dt;if(allyTimer<=0){allies.push({owner:player,x:player.x,y:player.y,r:12,hp:50,max:50,fire:0,enemy:false});allyTimer=7}}driveAllies(dt);for(const strike of airstrikes){strike.t-=dt;if(strike.t<=0){let targets=opponents(strike.side);for(const e of targets)if(dist(e,strike)<90)takeDamage(e,20,strike.owner,strike.side);shake=8;for(let i=0;i<20;i++)particles.push({x:strike.x,y:strike.y,vx:rand(-130,130),vy:rand(-130,130),life:.6,max:.6,color:i%2?'#ffc95b':'#ef7352',r:rand(4,10)})}}airstrikes=airstrikes.filter(a=>a.t>0);if(tankGhost&&player.rapidUntil>time){tankGhostFire-=dt;let target=closestOpponent(tankGhost,Infinity);if(target&&tankGhostFire<=0){shoot(tankGhost,Math.atan2(target.y-tankGhost.y,target.x-tankGhost.x),false,2);tankGhostFire=.15}}if(tankGhost&&player.rapidUntil<=time){tankGhost=null;tankMode=true}if(tankTapTimer>0){
  tankTapTimer-=dt;
  if(tankTapTimer<=0){
    if(tankTaps>=4){
      tankMode=false;tankGhost=null;player.shieldUntil=0;shake=12;
    }else if(tankTaps===3){
      startTankShield(player);
    }else{
      const started=startTankRapid(player);
      if(started && tankMode){
        tankGhost={owner:player,x:player.x,y:player.y};
        tankGhostFire=0;tankMode=false;
      }
    }
    tankTaps=0;
  }
}
if(selected===4){for(const a of [player,...enemies]){a.webTimer=Math.max(0,(a.webTimer||0)-dt);let near=basement.webs.some(([x,y])=>Math.hypot(a.x-x,a.y-y)<38+a.r);if(near&&!a.inWeb&&!pandaCubs.busy(a))a.webTimer=5;a.inWeb=near}}updateGamerControls();mech=Math.max(0,mech-dt);player.hit=Math.max(0,player.hit-dt);cooldown=Math.max(0,cooldown-dt);fireTimer-=dt;
if(player.hp>0){
let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+moveTouch.x,dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)+moveTouch.y,l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}player.stun=Math.max(0,(player.stun||0)-dt);if((controlled||player).webTimer>0||player.stun>0){dx=0;dy=0}if(enemyControl>0&&!(controlled||player).webTimer){dx=Math.cos(time*2);dy=Math.sin(time*2)}if(controlled)move(controlled,dx*220*dt,dy*220*dt);else if(!pandaCubs.busy(player)&&!zenSensei.busy(player)&&!vampire.busy(player))move(player,dx*220*(inEnemyPuddle(player)?.75:1)*dt,dy*220*(inEnemyPuddle(player)?.75:1)*dt);const aimOrigin=controlled||player;aimOrigin.angle=pointerAimAngle(aimOrigin);if(touchShooting())aimTouch.angle=aimOrigin.angle;if(pandaCubs.busy(player))fireTimer=0;
else if(zenSensei.busy(player))zenSensei.step(player,dt);
else if(vampire.busy(player))vampire.step(player,dt);
else if(!prizePile.choosing&&enemyControl<=0&&player.stun<=0&&shootingInput()&&fireTimer<=0){const carry=(hero==='doggo'||hero==='pandas')&&fireTimer>=-dt?fireTimer:0;
  fireTimer=fighterAttack(player,hero,dt,pointerAimPoint(),aimOrigin)+carry}
}
aimTouch.tapped=false;
friendMatch.driveGuest(dt);
for(const e of enemies){
const cityPartner=e.partnerOffset!==undefined;
if(cityPartner && e.spawnUntil>time)continue;
if(e.kind==='tank')e.special=e.rapidReadyAt===undefined?e.special-dt:e.rapidReadyAt-time;e.stun=Math.max(0,(e.stun||0)-dt);if(e.hp<=0||e===controlled||e.controlLink||e.remoteCaster||e.stun>0||friendMatch.isGuestActor(e))continue;e.hit=Math.max(0,e.hit-dt);e.fire-=dt;e.turn-=dt;
if(e.kind==='zen'||e.kind==='vampire'){
  e.special-=dt;
  const kit=e.kind==='zen'?zenSensei:vampire;
  if(kit.busy(e)){kit.step(e,dt);continue}
}
if(e.kind==='pandas'){e.special-=dt;if(pandaCubs.busy(e))continue}
if(e.kind==='bomber')e.special-=dt;
const ping=arenaOverview.pingTarget(e);
if(ping)arenaOverview.approachPing(e,ping,sideOf(e)===sideOf(ping)?95:e.kind==='zen'||e.kind==='vampire'?56:125,145,dt);
const target=ping?(canAttackPing(e,ping,600)?ping:null):cityPartner?zombieApocalypse.partnerTarget(e,dt):closestOpponent(e,600);
e.target=target;
if(target&&e.kind==='pandas'){pandaCubs.fight(e,target,dt);continue}
if(target&&e.kind==='zen'){zenSensei.fight(e,target,dt,Boolean(ping));continue}
if(target&&e.kind==='vampire'){vampire.fight(e,target,dt,Boolean(ping));continue}
if(target&&e.kind==='bomber'){bomber.fight(e,target,dt,Boolean(ping));continue}
if(target){const d=dist(e,target);e.angle=Math.atan2(target.y-e.y,target.x-e.x);if(e.kind==='army'){e.allyTimer-=dt;if(e.allyTimer<=0){allies.push({owner:e,x:e.x,y:e.y,r:12,hp:50,max:50,fire:0,side:sideOf(e),enemy:true});e.allyTimer=7}}if(e.kind!=='tank')e.special-=dt;e.mech=Math.max(0,e.mech-dt);if(e.fire<=0&&d<490)fireRivalWeapon(e,dt);if(e.special<=0&&!e.jawbreakers&&d<440){if(e.kind==='pizzeria')e.special=prizePile.deployRival(e);else if(snackRivals.kits[e.kind])e.special=snackRivals.deploy(e,e.kind);else if(e.kind==='bob'||e.kind==='dude'){grenades.push({owner:e,x:e.x,y:e.y,vx:Math.cos(e.angle)*300,vy:Math.sin(e.angle)*300,t:1.5,bobBomb:e.kind==='bob',dude:e.kind==='dude',side:sideOf(e),enemy:true});e.special=12}else if(e.kind==='gummy'){grenades.push({owner:e,x:e.x,y:e.y,vx:Math.cos(e.angle)*300,vy:Math.sin(e.angle)*300,t:2,side:sideOf(e),enemy:true,gummy:cityPartner});e.special=10}else if(e.kind==='soldier'){if(e.mech<=0){e.mech=12;e.rockets=true;e.special=2}else if(e.rockets){for(let i=-2;i<=2;i++)shoot(e,e.angle+i*.13,true,25,true);e.rockets=false;e.special=20}}else if(e.kind==='gamer'){shoot(e,e.angle,true,0,false,true);e.special=12}else if(e.kind==='cat'){if(d<90&&!isInvulnerable(target)){target.stun=20;e.special=12}}else if(e.kind==='tank'){if(startTankRapid(e))startTankShield(e)}else if(e.kind==='army'){airstrikes.push({owner:e,x:target.x,y:target.y,t:2,enemy:true,side:sideOf(e)});e.special=14}}if(!ping){let speed=d>260?85:d<145?-65:0;let slow=inEnemyPuddle(e)?.75:1;move(e,Math.cos(e.angle)*speed*slow*dt*(e.webTimer>0?0:1),Math.sin(e.angle)*speed*slow*dt*(e.webTimer>0?0:1))}}else if(!ping&&!cityPartner){if(e.turn<=0){e.wander=rand(0,TAU);e.turn=rand(1,3)}e.angle=e.wander;
  let slow=inEnemyPuddle(e)?.75:1;move(e,Math.cos(e.wander)*45*slow*dt*(e.webTimer>0?0:1),Math.sin(e.wander)*45*slow*dt*(e.webTimer>0?0:1))}}
const combatants=[player,...enemies,...allies,...meteorGas.zombies];
giveaway.update(combatants);
for(const actor of combatants)if(actor.hankBurst)hank.step(actor,dt);
for(const b of bullets){let steps=Math.max(1,Math.ceil(Math.hypot(b.vx,b.vy)*dt/8));for(let i=0;i<steps&&b.life>0;i++){b.x+=b.vx*dt/steps;b.y+=b.vy*dt/steps;if(b.formationLeft>0)snackRivals.shapeBookVolley(b,dt/steps);if(b.x<0||b.x>map.width||b.y<0||b.y>map.height||(map.walls.some(w=>circleRect(b.x,b.y,b.radius||4,w))||golferPositions().some(g=>dist(b,g)<g.r+(b.radius||4)))){b.life=0;break}for(const t of combatants){if(t.hp<=0||t===b.shooter||(sideOf(t)===b.side&&b.prize!=='cash')||(b.snack==='shard'&&snackRivals.isTeacher(t)))continue;if(dist(b,t)<t.r+(b.radius||5)){
if(b.prize==='cash' && sideOf(t)===b.side){
  t.hp=Math.min(t.max,t.hp+.15*t.max);
  for(let j=0;j<5;j++)particles.push({x:t.x,y:t.y-8,vx:rand(-30,30),vy:rand(-52,-16),life:.35,max:.35,color:'#83f5b3',r:3});
  b.life=0;break;
}
if (pandaCubs.busy(t)) continue;
if (b.control && !allies.includes(t)) {
  if (!t.boss && (!teamBattle.active || !(t.spawnUntil>time))) takeControl(b.shooter, t);
} else takeDamage(t,b.damage,b.credit || b.shooter?.owner || b.shooter,b.side);t.hit=.12;b.life=0;if(b.catShot){shake=6;sound('defeat');for(let k=0;k<16;k++)particles.push({x:b.x,y:b.y,vx:rand(-150,150),vy:rand(-150,150),life:.5,max:.5,color:k%2?'#ffcf64':'#ff7755',r:rand(3,8)})}for(let j=0;j<5;j++)particles.push({x:b.x,y:b.y,vx:rand(-100,100),vy:rand(-100,100),life:.35,max:.35,color:b.color,r:rand(2,5)});break}}}b.life-=dt}bullets=bullets.filter(b=>b.life>0);
updateGrenades(dt,combatants);
bomber.update();
for(const p of puddles){p.t-=dt;for(const t of opponents(p.side))if(dist(t,p)<p.r+t.r)takeDamage(t,2*dt,p.owner,p.side)}puddles=puddles.filter(p=>p.t>0);if(!zombieApocalypse.active())meteorGas.update(dt);allies=allies.filter(a=>a.hp>0);let defeated=enemies.filter(e=>e.hp<=0);if(!teamBattle.active && !zombieApocalypse.active() && defeated.length){sound('defeat');for(const e of defeated)leaveCandyRemains(e)}if(!teamBattle.active && !zombieApocalypse.active())enemies=enemies.filter(e=>e.hp>0);advanceCandyRemains(dt);for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}particles=particles.filter(p=>p.life>0);shake=Math.max(0,shake-dt*20);
if(teamBattle.active) teamBattle.resolveFrame();
else if(zombieApocalypse.active()) zombieApocalypse.update(dt);
regenerateHealth(player);
if (friendMatch.active) {
  for (const actor of enemies) if (friendMatch.isGuestActor(actor)) regenerateHealth(actor);
}
updateHud();
if(teamBattle.active || zombieApocalypse.active()) return;
if(player.hp<=0){
  if(!arenaOverview.watching){leaveCandyRemains(player);sound('defeat');arenaOverview.watch()}
  if(enemies.length<=1)finish(false);
}else if(!enemies.length)finish(true)}
function rr(x,y,w,h,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function circle(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()}
// The dark opening matches the rectangle used for concealment.
function drawOpenBox([x,y,w,h]) {
  ctx.save();
  ctx.translate(x,y);
  ctx.lineJoin='round';
  ctx.lineWidth=1.5;
  ctx.strokeStyle='#815535';
  function panel(color,points) {
    ctx.beginPath();
    ctx.moveTo(points[0][0],points[0][1]);
    for(const [px,py] of points.slice(1)) ctx.lineTo(px,py);
    ctx.closePath();
    ctx.fillStyle=color;
    ctx.fill();
    ctx.stroke();
  }
  rr(-3,5,w+12,h+11,6,'#37333142');
  rr(0,0,w,h,2,'#694733');
  panel('#9d704b',[[0,0],[w,0],[w-8,9],[8,9]]);
  panel('#835d42',[[0,0],[8,9],[8,h-6],[0,h]]);
  panel('#dbac75',[[0,0],[w,0],[w-6,-10],[5,-12]]);
  panel('#d3a170',[[0,0],[0,h],[-10,h-6],[-9,6]]);
  panel('#e2b580',[[w,0],[w+11,6],[w+10,h-5],[w,h]]);
  panel('#b88154',[[0,h],[w,h],[w-3,h+10],[3,h+10]]);
  panel('#eec696',[[0,h],[w,h],[w-7,h+6],[5,h+6]]);
  ctx.restore();
}
function drawNeighborhoodWall([x,y,w,h]) {
  rr(x+5,y+8,w,h,4,'#33493260');
  rr(x,y,w,h,4,'#864e44');
  rr(x,y,w,h-9,4,'#e5b796');
  for (let row=0; row*16<h-11; row++) {
    for (let offset=row%2 ? -19 : 0; offset<w; offset+=38) {
      const left=Math.max(0,offset)+2, right=Math.min(w,offset+38)-1;
      const height=Math.min(14,h-11-row*16);
      if (right>left && height>0) {
        rr(x+left,y+2+row*16,right-left,height,2,row%3===1?'#cc8975':'#d5947e');
      }
    }
  }
}
function world(){if(zombieApocalypse.active()){zombieApocalypse.drawFloor();return}if(selected===5){golfCourse.floor();return}if(selected===7){volcanoArena.floor();return}if(selected===6){meteorArena.floor();return}if(selected===4){basement.floor();return}if(selected===3 && pizzaArcade.ready()){pizzaArcade.floor();return}if(backyard.ready()){backyard.floor();return}drawBattleScenery();ctx.fillStyle=map.ground;ctx.fillRect(0,0,map.width,map.height);ctx.strokeStyle=map.grid;ctx.lineWidth=2;ctx.globalAlpha=.08;for(let x=0;x<map.width;x+=80){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,map.height);ctx.stroke()}for(let y=0;y<map.height;y+=80){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(map.width,y);ctx.stroke()}ctx.globalAlpha=1;for(let i=0;i<70;i++){let x=(i*197+83)%map.width,y=(i*347+29)%map.height;ctx.fillStyle=i%2?'#ffffff12':'#273f3114';ctx.beginPath();ctx.ellipse(x,y,15+(i%4)*4,6+(i%3)*2,0,0,TAU);ctx.fill()}for(let i=0;i<180;i++){let x=(i*311+41)%map.width,y=(i*197+63)%map.height;ctx.fillStyle=i%3?'#ffffff24':'#426e4926';ctx.beginPath();ctx.arc(x,y,2+i%4,0,TAU);ctx.fill()}if(selected===3){for(let i=0;i<45;i++){let x=(i*337+55)%map.width,y=(i*173+31)%map.height;ctx.fillStyle=i%2?'#ffdd7188':'#89e8e888';ctx.fillRect(x,y,8,8);ctx.fillRect(x+16,y,8,8);ctx.fillRect(x+8,y+8,8,8)}}if(selected===2){ctx.fillStyle='#87998a';ctx.fillRect(0,330,map.width,65);ctx.fillRect(0,640,map.width,55);ctx.strokeStyle='#e5e1bb99';ctx.setLineDash([22,20]);ctx.beginPath();ctx.moveTo(0,362);ctx.lineTo(map.width,362);ctx.stroke();ctx.setLineDash([])}for(const g of map.grass){drawGrassPatch(g,false)}for(const w of map.walls){if(selected===2){drawNeighborhoodWall(w);continue}if(selected===3&&w[2]===55&&w[3]===60){rr(w[0]+4,w[1]+8,w[2],w[3],7,'#29213b88');rr(...w,7,'#22243f');rr(w[0]+5,w[1]+5,w[2]-10,32,4,'#f16b9d');rr(w[0]+9,w[1]+9,w[2]-18,24,2,'#72dfdf');circle(w[0]+17,w[1]+47,5,'#ffce4b');circle(w[0]+38,w[1]+47,4,'#fa7188');continue}rr(w[0]+4,w[1]+9,w[2],w[3],9,'#34503e70');rr(...w,9,selected===1?'#d16b53':selected===2?'#b47765':'#b18057');rr(w[0]+4,w[1]+4,w[2]-8,w[3]-15,6,selected===1?'#f1a07b':selected===2?'#d69b83':'#d7a572');rr(w[0]+8,w[1]+5,w[2]-16,5,2,'#ffe1b966');ctx.strokeStyle='#7e533e55';ctx.lineWidth=3;for(let x=w[0]+30;x<w[0]+w[2];x+=50){ctx.beginPath();ctx.moveTo(x,w[1]+8);ctx.lineTo(x,w[1]+w[3]-12);ctx.stroke()}}}
function character(o,isPlayer){
 if(o.hp<=0)return;
 const kind=isPlayer?hero:o.kind;
 if(kind==='glass'){
   glassMan.draw(o,isPlayer);
   if(!o.zombie)return;
 }
 const art=battleFighters.appearance(o,kind,isPlayer);
 const submerged=!prizePile.contains(o) && (selected===3||selected===4||map.craters) && grassAt(o)>=0;
 if(submerged){
   const depth=art?(art.vehicle?96:79)*battleFighters.fighterScale:23;
   ctx.save();ctx.beginPath();ctx.ellipse(o.x,o.y-3,28,16,0,0,TAU);ctx.clip();ctx.translate(0,depth);
 }
 if(kind!=='glass'){
   if(kind==='doggo')babyDoggo.draw(o,isPlayer);else if(kind==='pandas')pandaCubs.draw(o,isPlayer);else if(art)battleFighters.draw(o,isPlayer,kind,art);else drawBattleModel(o,isPlayer);
 }
 if(submerged)ctx.restore();
 if(kind==='zen')zenSensei.drawEffects(o);
 const inCandyCanes=map===christmasVillage.arena && grassAt(o)>=0 && !prizePile.contains(o);
 if(inCandyCanes)christmasVillage.drawCanes(ctx,o);
 else if(backyard.ready() || zombieApocalypse.active())backyard.foreground(o);
 let spriteHeight=art?.vehicle?130:106;
 if (kind==='zen') spriteHeight=125;
 if (kind==='bomber'||kind==='vampire') spriteHeight=116;
 const flightLabelLift=kind==='vampire' && vampire.flying(o)?19:0;
 const labelY=submerged?o.y+14:kind==='doggo'?o.y-30:kind==='pandas'?o.y-22:art?o.y+38-spriteHeight*battleFighters.fighterScale-flightLabelLift:o.y;let width=42;rr(o.x-width/2,labelY-38,width,6,3,'#263f42');rr(o.x-width/2+1,labelY-37,(width-2)*Math.max(0,o.hp/o.max),4,2,teamBattle.active?teamBattle.colors[sideOf(o)]:isPlayer?'#a8f27b':zombieApocalypse.active()&&sideOf(o)===0?teamBattle.colors[0]:'#ff7b70');ctx.textAlign='center';ctx.font='bold 9px Trebuchet MS';ctx.fillStyle='#fff';
 const username=isPlayer && typeof gummyFriends!=='undefined' ? gummyFriends.getProfile()?.username : '';
 const name=inCandyCanes && isPlayer ? 'HIDDEN' : username || o.onlineName;
 if(name)ctx.fillText(name,o.x,labelY-43);else ctx.fillText(kind==='zen'?'ZEN SENSEI':kind==='vampire'?'VAMPIRE':kind==='bomber'?bomber.name.toUpperCase():snackRivals.kits[kind]?snackRivals.kits[kind].name.toUpperCase():isPlayer?(hero==='bob'?'BOB':hero==='dude'?'SUPER DUDE':hero==='army'?'ARMY SECRETARY':hero==='cat'?'CAT':hero==='tank'?'TANKY':hero==='soldier'?'SOLDIER':hero==='gamer'?'GAMER':'GUMMY'):(o.kind==='bob'?'BOB':o.kind==='dude'?'SUPER DUDE':o.kind==='gummy'?'GUMMY':o.kind==='soldier'?'SOLDIER':o.kind==='gamer'?'GAMER':o.kind==='tank'?'TANKY':o.kind==='cat'?'CAT':'ARMY SECRETARY'),o.x,labelY-43);if(kind==='commander')candyCommander.drawCaption(o,labelY-56)}
function updateCamera(cw, ch) {
  if (prizePile.choosing) {
    // Reserve a strip at the top for the placement instructions and Done button.
    const scale = canvas.clientHeight ? ch / canvas.clientHeight : 1;
    const inset = Math.min(ch*.25, 78*scale);
    camera.scale = Math.min(cw*.95/map.width,(ch-inset-12*scale)/map.height);
    camera.x = map.width/2;
    camera.y = map.height/2 - inset/(2*camera.scale);
    return;
  }
  // Keep the visible area consistent when the screen rotates.
  const visibleArea = (map.viewFraction ?? .25) * map.width * map.height;
  camera.scale = Math.max(Math.sqrt(cw * ch / visibleArea), cw / map.width, ch / map.height);
  const halfW = cw / (2 * camera.scale), halfH = ch / (2 * camera.scale);
  // The block party has painted sidewalks outside the playable street.
  const margin = map.sceneryMargin ?? 0;
  const minX = halfW-margin, maxX = map.width-halfW+margin;
  const minY = halfH-margin, maxY = map.height-halfH+margin;
  if (arenaOverview.watching && state==='playing') {
    camera.x=arenaOverview.focus.x=clamp(arenaOverview.focus.x,minX,maxX);
    camera.y=arenaOverview.focus.y=clamp(arenaOverview.focus.y,minY,maxY);
    return;
  }
  const focus = controlled || player;
  if (state === 'menu' || !focus) {
    camera.x = map.width / 2;
    camera.y = map.height / 2;
    return;
  }
  if (state === 'playing') {
    // At the fort entrance keep both the roof and the approaching fighter in view.
    const fortView = selected === 4 ? Math.max(0,1 - Math.hypot(focus.x-basement.start[0],focus.y-basement.start[1])/360) : 0;
    const sideLook = halfW * .24 * fortView;
    const lookAhead = selected === 1 || selected === 3 ? halfH * .16 : halfH * .4 * fortView;
    const follow = camera.snap ? 1 : .16;
    camera.x += (clamp(focus.x + sideLook, minX, maxX) - camera.x) * follow;
    camera.y += (clamp(focus.y - lookAhead, minY, maxY) - camera.y) * follow;
    camera.snap = false;
  }
  camera.x = clamp(camera.x, minX, maxX);
  camera.y = clamp(camera.y, minY, maxY);
}
const defeatCycle = [
  {name: 'gummy-skeleton', height: 66},
  {name: 'sugar-pile', height: 27},
  {name: 'candy-cane-skeleton', height: 66}
].map(({name, height}) => {
  const image = new Image();
  image.src = 'fighter-art/' + name + '.png';
  return {name, height, image};
});

function leaveCandyRemains(fighter) {
  const art = defeatCycle[candyRemains.length % defeatCycle.length];
  candyRemains.push({x: fighter.x, y: fighter.y, rise: 0, art});
}

function advanceCandyRemains(dt) {
  for (const remains of candyRemains) remains.rise = Math.min(1, remains.rise + dt);
}

function drawCandyRemains(remains) {
  const {image, height, name} = remains.art;
  if (!image.complete || !image.naturalWidth) return;
  const width = height * image.naturalWidth / image.naturalHeight;
  const settling = (1 - remains.rise) ** 2;
  const sugar = name === 'sugar-pile';
  ctx.save();
  ctx.translate(remains.x, remains.y);
  ctx.fillStyle = 'rgba(46, 36, 58, .26)';
  ctx.beginPath();
  ctx.ellipse(2, 1, width * (sugar ? .45 : .35), 4, 0, 0, TAU);
  ctx.fill();
  if (sugar) {
    // A low heap of grains settles outward while its base stays on the floor.
    ctx.scale(1 - .25 * settling, 1 + .25 * settling);
    ctx.drawImage(image, -width / 2, -height, width, height);
  } else {
    ctx.beginPath();
    ctx.rect(-width / 2, -height, width, height + 1);
    ctx.clip();
    ctx.drawImage(image, -width / 2, 23 * settling - height, width, height);
  }
  ctx.restore();
}

function draw(){let cw=canvas.width,ch=canvas.height;ctx.clearRect(0,0,cw,ch);updateCamera(cw,ch);ctx.save();ctx.translate(cw/2+(shake?rand(-shake,shake):0),ch/2+(shake?rand(-shake,shake):0));ctx.scale(camera.scale,camera.scale);ctx.translate(-camera.x,-camera.y);world();meteorGas.drawArea(ctx);prizePile.draw();giveaway.drawMarks();if(selected<4 && !backyard.ready() && !(selected===3 && pizzaArcade.ready()))drawBattleSceneryEdges();if(selected===5){for(const [i,{x,y}] of golferPositions().entries()){circle(x,y,13,'#f0ba8f');rr(x-10,y+9,20,18,5,i%2?'#f36e6e':'#f1e0a4');ctx.strokeStyle='#eee5c9';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x+9,y+5);ctx.lineTo(x+23,y+26);ctx.lineTo(x+30,y+26);ctx.stroke()}}for(const a of allies){if((teamBattle.active?sideOf(a)!==0:a.enemy) && grassAt(a)>=0)continue;if(a.pet){snackRivals.drawUnit(a);continue}const art=battleFighters.appearance(a,'soldier',false);
if(art)battleFighters.draw(a,false,'soldier',art,.55);
else {circle(a.x,a.y-4,7,'#866b4f');circle(a.x,a.y-12,5,'#cf9c73');rr(a.x-6,a.y-18,12,5,2,'#687946')}
rr(a.x-15,a.y-36,30,4,2,'#263f42');rr(a.x-14,a.y-35,28*Math.max(0,a.hp/50),2,1,teamBattle.active?teamBattle.colors[sideOf(a)]:a.enemy?'#ff7b70':'#a8f27b')}for(const strike of airstrikes){circle(strike.x,strike.y,10,'#59685c');circle(strike.x,strike.y-10-(2-strike.t)*10,8,'#eeeecc88');ctx.strokeStyle='#ffb45a';ctx.beginPath();ctx.arc(strike.x,strike.y,90,0,TAU);ctx.stroke();for(let i=-1;i<=1;i++){let px=strike.x+i*40+(2-strike.t)*45,py=strike.y-120+i*12;ctx.fillStyle='#e7e1c7';ctx.fillRect(px-12,py-3,24,6);ctx.fillRect(px-3,py-10,6,20)}}for(const remains of candyRemains)drawCandyRemains(remains);for(const tankGhost of friendMatch.ghosts()){rr(tankGhost.x-23,tankGhost.y-20,46,40,8,'#596e4f');rr(tankGhost.x-5,tankGhost.y-6,35,12,4,'#96a879')}for(const p of puddles)moveArt.splatter(p);for(const g of grenades){if(g.attachedTo)continue;if(g.bomber){bomber.drawProjectile(g);continue}if(g.hankBomb){hank.drawBomb(g);continue}if(g.dude){if(!projectileArt.draw(ctx,g,true))pizzaArcade.drawController(g,true);continue}if(!g.bobBomb){moveArt.throwBear(g);continue}circle(g.x+3,g.y+6,12,'#294e4055');if(projectileArt.icon(ctx,'paintBomb',g.x,g.y-3)){
  circle(g.x,g.y+2,7,'#261746bb');ctx.fillStyle='white';ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.fillText(Math.ceil(g.t),g.x,g.y+5);continue}
circle(g.x,g.y,12,g.bobBomb?'#f5bd4c':'#f25c7e');circle(g.x-4,g.y-4,4,'#ffc0c0');ctx.fillStyle='#fff';ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.fillText(Math.ceil(g.t),g.x,g.y+4)}if(player){for(const e of enemies)if(arenaOverview.watching||grassAt(e)<0||e===controlled||((teamBattle.active || zombieApocalypse.active()) && sideOf(e)===0))character(e,false);character(player,true);meteorGas.drawZombies()}for(const g of grenades)if(g.attachedTo)moveArt.throwBear(g);giveaway.drawAir();bomber.drawRaids();for(const b of bullets){if(b.dogToy!==undefined&&babyDoggo.drawToy(b))continue;if(projectileArt.shot(ctx,b))continue;if(b.rocket){moveArt.rocket(b)}else if(b.prize){giveaway.drawShot(b)}else if(b.hankRound){hank.drawShot(b)}else if(b.snack){snackRivals.drawShot(b)}else if(b.padIndex!==undefined||b.dude){pizzaArcade.drawController(b)}else if(b.bobType==='stare'){drawStare(b)}else if(b.bobType==='brush'){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx));rr(-15,-2,23,4,2,'#aa6534');rr(3,-5,6,10,2,'#e5d6b8');rr(8,-6,7,12,3,b.color);rr(10,-3,7,3,1,b.color);ctx.restore()}else{circle(b.x,b.y,7,'#443c3a88');circle(b.x,b.y,5,b.color);circle(b.x-1,b.y-2,2,'#fff8')}}for(const p of particles){ctx.globalAlpha=Math.max(0,p.life/p.max);if(p.pixel){ctx.fillStyle=p.color;ctx.fillRect(p.x-p.r/2,p.y-p.r/2,p.r,p.r)}else circle(p.x,p.y,p.r,p.color)}ctx.globalAlpha=1;combatFeedback.draw();arenaOverview.drawMark();ctx.restore();arenaOverview.drawMap()}
function resize(){let d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(canvas.clientWidth*d);canvas.height=Math.round(canvas.clientHeight*d)}window.addEventListener('resize',resize);if(window.ResizeObserver)new ResizeObserver(resize).observe(canvas);resize();function frame(t){let dt=Math.min((t-last)/1000||0,.04);last=t;arenaOverview.update(dt,t);friendMatch.checkConnection(t);if(state==='playing'&&!friendMatch.guest&&!friendMatch.recovering)update(dt);else if(state==='result')advanceCandyRemains(dt);friendMatch.tick(t);draw();requestAnimationFrame(frame)}requestAnimationFrame(frame);
window.addEventListener('keydown',e=>{if(e.target&&(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||e.target.isContentEditable))return;keys[e.key.toLowerCase()]=true;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase()))e.preventDefault();if(e.code==='Space'&&!e.repeat)grenade();if(e.key==='Escape')togglePause()});window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
// Pointer events drive gameplay. Cancel Safari's parallel long-press and
// two-finger gestures only on controls that don't rely on synthesized clicks.
function preventArenaGesture(event) {
  if (state==='playing' && event.cancelable) event.preventDefault();
}
for (const surface of [canvas,$('#movePad'),$('#grenade'),$('#minimap')]) {
  for (const type of ['touchstart','touchmove','gesturestart','gesturechange']) {
    surface.addEventListener(type,preventArenaGesture,{passive:false});
  }
}
for (const surface of [canvas,$('#hud')]) {
  for (const type of ['contextmenu','selectstart','dragstart']) {
    surface.addEventListener(type,preventArenaGesture);
  }
}
function trackPointer(e, point) {
  const bounds = canvas.getBoundingClientRect();
  point.x = (e.clientX-bounds.left)*canvas.width/bounds.width;
  point.y = (e.clientY-bounds.top)*canvas.height/bounds.height;
}
function touchShooting() {
  return aimTouch.id!==null || aimTouch.tapped;
}
function shootingInput() {
  return mouse.down || touchShooting();
}
function pointerAimPoint() {
  const point = touchShooting() ? aimTouch : mouse.hasAim ? mouse : null;
  if (!point) return null;
  return {x:camera.x+(point.x-canvas.width/2)/camera.scale,
    y:camera.y+(point.y-canvas.height/2)/camera.scale};
}
function pointerAimAngle(actor) {
  const point = pointerAimPoint();
  if (!point || Math.hypot(point.x-actor.x,point.y-actor.y)<1) return actor.angle;
  return Math.atan2(point.y-actor.y,point.x-actor.x);
}
function trackTouchAim(event) {
  trackPointer(event,aimTouch);
  mouse.hasAim=false;
  aimTouch.angle=pointerAimAngle(controlled||player);
}

$('#prizeDone').onclick=()=>{prizePile.cancel();updateHud()};
canvas.addEventListener('pointermove',event=>{
  if (arenaOverview.pointerMove(event)) return;
  if (event.pointerId===aimTouch.id) trackTouchAim(event);
  else if (event.pointerType==='mouse') {
    trackPointer(event,mouse);
    mouse.hasAim=true;
  }
});
for (const name of ['pointerup','pointercancel','lostpointercapture']) {
  canvas.addEventListener(name,event=>{
    arenaOverview.pointerEnd(event);
    if (event.pointerId!==aimTouch.id) return;
    aimTouch.id=null;
    // A quick tap can start and end before the next animation frame.
    if (event.type!=='pointerup') aimTouch.tapped=false;
  });
}
canvas.addEventListener('pointerdown',event=>{
  if (arenaOverview.pointerDown(event)) return;
  if (prizePile.placeFromPointer(event)) { event.preventDefault(); return; }
  if (event.button!==0 || state!=='playing' || player.hp<=0) return;
  if (event.pointerType==='mouse') {
    trackPointer(event,mouse);
    mouse.hasAim=mouse.down=true;
  } else if (aimTouch.id===null) {
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    aimTouch.id=event.pointerId;
    aimTouch.tapped=true;
    trackTouchAim(event);
  }
});
window.addEventListener('pointerup',e=>{if(e.pointerType==='mouse')mouse.down=false});
window.addEventListener('blur',()=>{mouse.down=false;keys={};if(state==='playing')togglePause()});

function setupMovePad() {
  const pad=$('#movePad'), stick=pad.querySelector('.stick');
  let owner=null;
  function change(event) {
    const bounds=pad.getBoundingClientRect(), max=bounds.width*.32;
    const dx=event.clientX-bounds.left-bounds.width/2, dy=event.clientY-bounds.top-bounds.height/2;
    const divisor=Math.max(max,Math.hypot(dx,dy));
    moveTouch.x=dx/divisor;
    moveTouch.y=dy/divisor;
    stick.style.transform=`translate(${moveTouch.x*max}px,${moveTouch.y*max}px)`;
    if (aimTouch.angle===null && Math.hypot(moveTouch.x,moveTouch.y)>.2) {
      mouse.hasAim=false;
      player.angle=Math.atan2(moveTouch.y,moveTouch.x);
    }
  }
  function reset() {
    const previous=owner;
    owner=null;
    moveTouch.x=moveTouch.y=0;
    stick.style.transform='';
    if (previous!==null && pad.hasPointerCapture(previous)) pad.releasePointerCapture(previous);
  }
  pad.addEventListener('pointerdown',event=>{
    event.preventDefault();
    if (owner!==null || state!=='playing' || player.hp<=0 || arenaOverview.watching) return;
    owner=event.pointerId;
    pad.setPointerCapture(owner);
    change(event);
  });
  pad.addEventListener('pointermove',event=>{if(event.pointerId===owner)change(event)});
  for (const name of ['pointerup','pointercancel','lostpointercapture']) {
    pad.addEventListener(name,event=>{if(event.pointerId===owner)reset()});
  }
  return reset;
}
const resetMovePad=setupMovePad();
function resetTouchPads() {
  resetMovePad();
  const owner = aimTouch.id;
  aimTouch.id=null;
  aimTouch.tapped=false;
  if (owner!==null && canvas.hasPointerCapture(owner)) canvas.releasePointerCapture(owner);
}
$('#grenade').addEventListener('pointerdown',event=>{
  event.preventDefault();
  if (state!=='playing') return;
  if (event.pointerType!=='mouse' && aimTouch.angle!==null) {
    mouse.hasAim=false;
    player.angle=touchShooting() ? pointerAimAngle(player) : aimTouch.angle;
  }
  grenade();
});
function togglePause(){if(state==='playing'){candyCommander.stopVoice();prizePile.cancel();resetTouchPads();state='paused';show('#paused',true);show('#hud',false)}else if(state==='paused'){state='playing';show('#paused',false);show('#hud',true)}}$('#pause').onclick=togglePause;$('#resume').onclick=togglePause;function menu(reason){window.christmasEvent?.leave();arenaOverview.reset();const online=friendMatch.active;friendMatch.leave(typeof reason==='string'?reason:undefined);if(heroBeforeTrial!==null){hero=heroBeforeTrial;heroBeforeTrial=null;refreshShop()}state='menu';show('#lobby',online);show('#hud',false);show('#paused',false);show('#result',false);show('#menu',!online);refreshBattleOptions()}function openSetup(section){state='menu';show('#lobby',false);show('#menu',true);refreshShop();refreshBattleOptions();if(section){let target=$(section);if(target&&target.scrollIntoView)target.scrollIntoView({block:'center'})}}function openHeroes(fromSetup){show('#lobby',false);show('#menu',false);show('#shopScreen',false);show('#heroesScreen',true);refreshShop();$('#heroesScreen').dataset.fromSetup=fromSetup?'yes':'no'}$('#lobbyHeroes').onclick=()=>openHeroes(false);$('#setupChangeHero').onclick=()=>openHeroes(true);$('#heroesBack').onclick=()=>{show('#heroesScreen',false);if($('#heroesScreen').dataset.fromSetup==='yes')openSetup();else{show('#lobby',true);refreshShop();$('#lobbyHeroes').focus()}};$('#heroBattle').onclick=()=>{show('#heroesScreen',false);openSetup('#maps')};$('#heroesShop').onclick=()=>{show('#heroesScreen',false);$('#lobbyShop').onclick()};$('#lobbyShop').onclick=()=>{show('#lobby',false);show('#menu',false);show('#shopScreen',true);refreshShop();window.skinStore?.open();$('.shop-scroll').scrollTop=0};$('#shopBack').onclick=()=>{show('#shopScreen',false);show('#lobby',true);refreshShop();$('#lobbyShop').focus()};$('#lobbyArena').onclick=()=>openSetup('#battleMode');
$('#lobbyFighter').onclick=()=>{openHeroes(false);showHeroDetail(hero);};
$('#lobbyPlay').onclick=()=>openSetup();$('#lobbyBack').onclick=()=>{show('#menu',false);show('#lobby',true);refreshShop()};$('#quit').onclick=menu;$('#back').onclick=menu;function startHeroTrial(mapIndex, trialHero) {
  if(state!=='menu' || selected!==mapIndex)return;
  heroBeforeTrial=hero;
  hero=trialHero;
  start();
}
$('#tryBasementCat').onclick=()=>startHeroTrial(4,'cat');
$('#tryVolcanoBob').onclick=()=>startHeroTrial(7,'bob');
$('#again').onclick=()=>friendMatch.active?menu():start({withZombiePartners:zombieApocalypse.withPartners,horde:zombieApocalypse.hordeActive()});
$('#start').onclick=()=>start();
$('#startZombieSquad').onclick=()=>start({withZombiePartners:true,horde:hordeSelected});
$('#chooseZombieApocalypse').onclick=()=>{hordeSelected=false;refreshBattleOptions();};
$('#chooseZombieHorde').onclick=()=>{hordeSelected=zombieApocalypse.hordeSchedule().live;refreshBattleOptions();};
setInterval(()=>{if(state==='menu' && lobbyModePicker.value==='zombies')refreshBattleOptions();},15000);
selectMap(0);

for (const shortcut of document.querySelectorAll('[data-shelf]')) {
  shortcut.onclick = () => {
    const shelf = document.getElementById(shortcut.dataset.shelf);
    shelf.scrollIntoView({block:'start'});
    (shelf.id === 'shopCodes' ? $('#promoInput') : shelf).focus({preventScroll:true});
  };
}
