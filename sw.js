// The release builder assigns the build ID and lists every playable asset.
const build = '5e3fa0a74301e7ed';
const scope = self.registration.scope;
const prefix = 'gummy-meteor-mayhem:' + scope + ':';
const version = prefix + build;
const settings = prefix + 'release-state';
const statePath = new URL('./__gummy_release_state__/',scope).href;
const activeKey = statePath + 'active';
const clientKey = id => statePath + 'client/' + id;
const files = ["app.webmanifest", "arcade-art/arcade-floor.jpg", "arcade-art/ball-pit.webp", "arcade-art/booth.webp", "arcade-art/cabinet.webp", "arcade-art/claw.webp", "arcade-art/counter.webp", "arcade-art/divider.webp", "arcade-art/gamer.png", "arcade-art/pizza-arcade.jpg", "arcade-art/thrown-pizza.png", "arena-overview.css", "arena-overview.js", "arena-region.js", "baby-doggo.js", "backyard-art/grass.png", "backyard-art/gummy.png", "backyard-art/timber-tall.png", "backyard-art/timber-wide.png", "backyard-art/yard.jpg", "backyard.js", "basement-art/cat.png", "basement-art/fort.jpg", "basement.js", "battle-fighters.js", "battle-grass.js", "battle-models.js", "battle-scenery.js", "bomber.js", "candy-commander.js", "candy-shop.css", "cheese-giveaway.js", "christmas-art/coin.png", "christmas-art/gummy.png", "christmas-art/helpers.png", "christmas-art/pine.png", "christmas-art/return.png", "christmas-art/skins.png", "christmas-art/tanky.png", "christmas-art/valley.png", "christmas-art/village.png", "christmas-art/workshop.png", "christmas-village.js", "christmas.css", "christmas.js", "combat-feedback.js", "commander-calls.js", "device-transfer.css", "device-transfer.js", "fairgrounds-art/booth.png", "fairgrounds-art/fair.jpg", "fairgrounds-art/mech.png", "fairgrounds-art/soldier.png", "fighter-art/agent-bazooka.png", "fighter-art/agent.png", "fighter-art/army.png", "fighter-art/banana.png", "fighter-art/bananaMon.png", "fighter-art/bob-running.png", "fighter-art/bob-stare.png", "fighter-art/bomber-run.png", "fighter-art/bomber.png", "fighter-art/candy-cane-skeleton.png", "fighter-art/candyTank.png", "fighter-art/captain.webp", "fighter-art/chickenJockey.png", "fighter-art/chuck.png", "fighter-art/commander.png", "fighter-art/cosmic.webp", "fighter-art/doggo-toys.png", "fighter-art/doggo.png", "fighter-art/dragon.webp", "fighter-art/dude.png", "fighter-art/gummy-skeleton.png", "fighter-art/hank.png", "fighter-art/jack.png", "fighter-art/moonshadow.webp", "fighter-art/nutcracker.png", "fighter-art/pandas.png", "fighter-art/pilot.png", "fighter-art/pizzeria.png", "fighter-art/principal.png", "fighter-art/prize-plush.png", "fighter-art/skeleton.png", "fighter-art/snack-shots.png", "fighter-art/special-shots.png", "fighter-art/sugar-pile.png", "fighter-art/tanky.png", "fighter-art/teacher.png", "fighter-art/vampire-run.png", "fighter-art/vampire.png", "fighter-art/weapon-shots.png", "fighter-art/zen-run.png", "fighter-art/zen-turn.png", "fighter-art/zen.png", "fighter-art/zombie-merge.png", "friend-match.js", "friends-config.js", "friends.css", "friends.js", "game.js", "glass-man.js", "golf-art/fairway.jpg", "golf-art/overhead.jpg", "golf-art/tower.png", "golf.js", "hank.js", "hero-art/agent.jpg", "hero-art/army.jpg", "hero-art/banana.jpg", "hero-art/bob.jpg", "hero-art/bomber.jpg", "hero-art/captain.webp", "hero-art/cat.jpg", "hero-art/chuck.jpg", "hero-art/commander.jpg", "hero-art/cosmic.webp", "hero-art/doggo.png", "hero-art/dragon.webp", "hero-art/dude.jpg", "hero-art/gamer.jpg", "hero-art/glass.png", "hero-art/gummy-stage.png", "hero-art/gummy.jpg", "hero-art/hank.jpg", "hero-art/holiday-portraits.png", "hero-art/holiday-stage.png", "hero-art/jack.jpg", "hero-art/moonshadow.webp", "hero-art/pandas.png", "hero-art/pizzeria.jpg", "hero-art/principal.jpg", "hero-art/rare-stage.png", "hero-art/soldier.jpg", "hero-art/stage-0.png", "hero-art/stage-1.png", "hero-art/stage-2.png", "hero-art/stage-3.png", "hero-art/stage-4.png", "hero-art/tank.jpg", "hero-art/teacher.jpg", "hero-art/vampire.jpg", "hero-art/zen.jpg", "hero-costumes.js", "heroes-clubhouse.png", "icons/blaster.png", "icons/candy-goggles-180.png", "icons/candy-goggles-32.png", "icons/candy-goggles-mark.png", "icons/candy-goggles-pixel.png", "icons/candy-meteor-152.png", "icons/candy-meteor-167.png", "icons/candy-meteor-180.png", "icons/candy-meteor-192.png", "icons/candy-meteor.png", "icons/character-pack.webp", "icons/goggles-tab.png", "icons/goggles-touch.png", "icons/goggles.png", "icons/gold-coin.png", "icons/green-gem.png", "icons/lobby-buttons.png", "icons/lunchbox-closed.webp", "icons/lunchbox-open.webp", "index.html", "knockout-feed.css", "knockout-feed.js", "lobby-buttons.css", "lobby-meteor-logo.webp", "lobby-meteor-mayhem-candies.png", "local-tester.js", "mayhem-pass.css", "mayhem-pass.js", "menus.css", "meteor-art/meteor.jpg", "meteor-art/overhead.jpg", "meteor-gas.js", "meteor.js", "neighborhood-art/block-party.jpg", "neighborhood-art/boss-district-plaza.jpg", "neighborhood-art/ruined-buildings.png", "neighborhood-art/ruined-city-details.png", "neighborhood-art/ruined-city-materials.jpg", "neighborhood-art/ruined-city.jpg", "neighborhood-art/wall-tall.webp", "neighborhood-art/wall-wide.webp", "panda-cubs.js", "pizza-arcade.js", "player-profile.css", "player-profile.js", "portrait-spans.js", "prize-pile.js", "projectile-art.js", "qrcode.js", "responsive.css", "shop-candy-market.png", "skin-portraits.js", "skin-store.js", "skin-trios.js", "snack-rivals.js", "special-move-art.js", "squad-lobby.css", "squad-lobby.js", "style.css", "team-battle.js", "unicorse.js", "vampire.js", "volcano-art/arena.jpg", "volcano-art/overhead.jpg", "volcano.js", "web-app.js", "zen-sensei.js", "zombie-apocalypse.css", "zombie-apocalypse.js"];
const paths = new Set(files.map(file => new URL(file,scope).pathname));

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache = await caches.open(version);
    // Activate only when the whole new release is available for offline play.
    await cache.addAll(files.map(file=>new Request(new URL(file,scope),{cache:'reload'})));
  })());
});

self.addEventListener('message',event=>{
  if (!event.source?.url?.startsWith(scope)) return;
  if (event.data==='activate-in-lobby') event.waitUntil(self.skipWaiting());
  if (event.data==='report-game-build') event.source.postMessage({type:'game-build',build});
});

async function previousRelease(store,names) {
  const active = await (await store.match(activeKey))?.text();
  if (active && names.includes(active)) return active;
  // Existing installations can upgrade from the worker before client pinning.
  for (const name of [...names].reverse()) {
    if (name!==version && await caches.match(new URL('index.html',scope),{cacheName:name})) return name;
  }
  return null;
}

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const store = await caches.open(settings);
    const names = (await caches.keys()).filter(name=>name.startsWith(prefix) && name!==settings);
    const previous = await previousRelease(store,names);
    const keep = new Set([version]);
    const live = new Set([activeKey]);
    const windows = await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for (const client of windows) {
      if (!client.url.startsWith(scope)) continue;
      const key = clientKey(client.id);
      live.add(key);
      let pinned = await (await store.match(key))?.text();
      if (!pinned && previous) {
        pinned = previous;
        await store.put(key,new Response(pinned));
      }
      if (pinned) keep.add(pinned);
    }
    await Promise.all((await store.keys()).filter(key=>!live.has(key.url)).map(key=>store.delete(key)));
    await Promise.all(names.filter(name=>!keep.has(name)).map(name=>caches.delete(name)));
    await store.put(activeKey,new Response(version));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch',event=>{
  const {request} = event;
  const url = new URL(request.url);
  if (request.method!=='GET' || !url.href.startsWith(scope)) return;
  url.search = '';
  if (url.href===scope) url.pathname += 'index.html';
  const navigation = request.mode==='navigate';
  if (!paths.has(url.pathname) && (navigation || !event.clientId)) return;
  event.respondWith((async()=>{
    const store = await caches.open(settings);
    if (navigation) {
      // Reloads always start from the newest complete release.
      const id = event.resultingClientId || event.clientId;
      if (id) await store.delete(clientKey(id));
    } else if (event.clientId) {
      const pinned = await (await store.match(clientKey(event.clientId)))?.text();
      if (pinned) {
        const previous = await caches.match(url.href,{cacheName:pinned});
        if (previous) return previous;
      }
    }
    return await caches.match(url.href,{cacheName:version}) || fetch(request);
  })());
});
