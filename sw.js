// The release builder supplies the complete asset list and hashes its contents.
const prefix = 'gummy-meteor-mayhem:' + self.registration.scope + ':';
const version = prefix + '42283329ed90cafd';
const files = ["app.webmanifest", "arcade-art/arcade-floor.jpg", "arcade-art/ball-pit.webp", "arcade-art/booth.webp", "arcade-art/cabinet.webp", "arcade-art/claw.webp", "arcade-art/counter.webp", "arcade-art/divider.webp", "arcade-art/gamer.png", "arcade-art/pizza-arcade.jpg", "arcade-art/thrown-pizza.png", "arena-overview.css", "arena-overview.js", "arena-region.js", "backyard-art/grass.png", "backyard-art/gummy.png", "backyard-art/timber-tall.png", "backyard-art/timber-wide.png", "backyard-art/yard.jpg", "backyard.js", "basement-art/cat.png", "basement-art/fort.jpg", "basement.js", "battle-fighters.js", "battle-grass.js", "battle-models.js", "battle-scenery.js", "bomber.js", "candy-commander.js", "cheese-giveaway.js", "commander-calls.js", "device-transfer.css", "device-transfer.js", "fairgrounds-art/booth.png", "fairgrounds-art/fair.jpg", "fairgrounds-art/mech.png", "fairgrounds-art/soldier.png", "fighter-art/agent-bazooka.png", "fighter-art/agent.png", "fighter-art/army.png", "fighter-art/banana.png", "fighter-art/bananaMon.png", "fighter-art/bob-running.png", "fighter-art/bob-stare.png", "fighter-art/bomber-run.png", "fighter-art/bomber.png", "fighter-art/candy-cane-skeleton.png", "fighter-art/candyTank.png", "fighter-art/chickenJockey.png", "fighter-art/chuck.png", "fighter-art/commander.png", "fighter-art/dude.png", "fighter-art/gummy-skeleton.png", "fighter-art/hank.png", "fighter-art/jack.png", "fighter-art/nutcracker.png", "fighter-art/pilot.png", "fighter-art/pizzeria.png", "fighter-art/principal.png", "fighter-art/prize-plush.png", "fighter-art/skeleton.png", "fighter-art/sugar-pile.png", "fighter-art/tanky.png", "fighter-art/teacher.png", "fighter-art/vampire-run.png", "fighter-art/vampire.png", "fighter-art/zen-run.png", "fighter-art/zen-turn.png", "fighter-art/zen.png", "friend-match.js", "friends-config.js", "friends.css", "friends.js", "game.js", "golf-art/fairway.jpg", "golf-art/overhead.jpg", "golf-art/tower.png", "golf.js", "hank.js", "hero-art/agent.jpg", "hero-art/army.jpg", "hero-art/banana.jpg", "hero-art/bob.jpg", "hero-art/bomber.jpg", "hero-art/cat.jpg", "hero-art/chuck.jpg", "hero-art/commander.jpg", "hero-art/dude.jpg", "hero-art/gamer.jpg", "hero-art/gummy.jpg", "hero-art/hank.jpg", "hero-art/jack.jpg", "hero-art/pizzeria.jpg", "hero-art/principal.jpg", "hero-art/soldier.jpg", "hero-art/tank.jpg", "hero-art/teacher.jpg", "hero-art/vampire.jpg", "hero-art/zen.jpg", "heroes-clubhouse.png", "icons/blaster.png", "icons/candy-goggles-180.png", "icons/candy-goggles-32.png", "icons/candy-goggles-mark.png", "icons/candy-goggles-pixel.png", "icons/candy-meteor-152.png", "icons/candy-meteor-167.png", "icons/candy-meteor-180.png", "icons/candy-meteor-192.png", "icons/candy-meteor.png", "icons/character-pack.webp", "icons/goggles-tab.png", "icons/goggles-touch.png", "icons/goggles.png", "icons/gold-coin.png", "icons/green-gem.png", "icons/lunchbox-closed.webp", "icons/lunchbox-open.webp", "index.html", "lobby-meteor-logo.webp", "lobby-meteor-mayhem-candies.png", "local-tester.js", "menus.css", "meteor-art/meteor.jpg", "meteor-art/overhead.jpg", "meteor-gas.js", "meteor.js", "neighborhood-art/block-party.jpg", "neighborhood-art/wall-tall.webp", "neighborhood-art/wall-wide.webp", "pizza-arcade.js", "prize-pile.js", "qrcode.js", "responsive.css", "shop-candy-market.png", "snack-rivals.js", "special-move-art.js", "style.css", "team-battle.js", "vampire.js", "volcano-art/arena.jpg", "volcano-art/overhead.jpg", "volcano.js", "web-app.js", "zen-sensei.js"];
const paths = new Set(files.map(file => new URL(file, self.registration.scope).pathname));
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    // A failed install keeps the previous complete release active.
    await cache.addAll(files.map(file => new Request(new URL(file, self.registration.scope), {cache:'reload'})));
  })());
});
// A match in another tab must keep its original assets until it finishes.
self.addEventListener('message', event => {
  if (event.data !== 'activate-in-lobby' || !event.source) return;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({type:'window', includeUncontrolled:true});
    const gameWindows = windows.filter(client => client.url.startsWith(self.registration.scope));
    if (gameWindows.length === 1 && gameWindows[0].id === event.source.id) await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== version) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.href.split('?')[0] === self.registration.scope) url.pathname += 'index.html';
  if (!paths.has(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    return await cache.match(url.origin + url.pathname) || fetch(event.request);
  })());
});
