(() => {
  const publicLink = 'https://tylerjameskemp.github.io/play-gummys-meteor-mayhem/';
  const dialog = document.querySelector('#appHelp');
  const link = document.querySelector('#appLink');
  const install = document.querySelector('#installGame');
  let installPrompt;
  function help(title, message, showLink = false) {
    document.querySelector('#appHelpTitle').textContent = title;
    document.querySelector('#appHelpText').textContent = message;
    link.hidden = !showLink;
    link.value = publicLink;
    dialog.showModal();
    if (showLink) { link.focus(); link.select(); }
  }
  document.querySelector('#shareGame').onclick = async () => {
    if (navigator.share) {
      try { await navigator.share({title:'Gummy’s Meteor Mayhem',url:publicLink}); return; }
      catch (error) { if (error.name === 'AbortError') return; }
    }
    try {
      await navigator.clipboard.writeText(publicLink);
      help('Link copied!', 'Paste it into a message to invite a friend.');
    } catch { help('Share the game', 'Copy this link and send it to a friend.', true); }
  };
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); installPrompt = event;
  });
  window.addEventListener('appinstalled', () => { installPrompt = null; install.hidden = true; });
  install.hidden = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  install.onclick = async () => {
    if (installPrompt) {
      const prompt = installPrompt;
      installPrompt = null;
      await prompt.prompt();
      return;
    }
    if (location.origin !== new URL(publicLink).origin) {
      help('Install the game', 'Open the public game link, then choose Install game there.', true);
    } else if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
      help('Add to Home Screen', 'In Safari, tap Share, then Add to Home Screen. If asked, turn on Open as Web App and tap Add.');
    } else {
      help('Install the game', 'Open your browser menu and choose Install app or Add to Home screen if available. You can also bookmark this game.');
    }
  };
  if (document.querySelector('meta[name="game-release"]') && 'serviceWorker' in navigator) {
    watchGameUpdates().catch(() => {});
  }

  async function watchGameUpdates() {
    const workers = navigator.serviceWorker;
    const build = document.querySelector('meta[name="game-build"]')?.content;
    const lobby = document.querySelector('#lobby');
    const setup = document.querySelector('#menu');
    let controller = workers.controller;
    let registration;
    let needsReload = false;
    let lastCheck = 0;
    let checking = false;

    function updateBetweenBrawls() {
      const onMenu = !lobby.classList.contains('hidden') || !setup.classList.contains('hidden');
      if (document.hidden || !onMenu || document.querySelector('dialog[open]')) return;
      if (needsReload) {
        location.reload();
        return;
      }
      registration?.waiting?.postMessage('activate-in-lobby');
    }

    async function checkForRelease(force = false) {
      if (document.hidden || !registration) return;
      updateBetweenBrawls();
      if (checking || (!force && Date.now() - lastCheck < 60000)) return;
      checking = true;
      lastCheck = Date.now();
      workers.controller?.postMessage('report-game-build');
      try { await registration.update(); }
      catch { /* Keep playing when offline. */ }
      finally {
        checking = false;
        updateBetweenBrawls();
      }
    }

    workers.addEventListener('controllerchange', () => {
      needsReload ||= Boolean(controller && controller!==workers.controller);
      controller = workers.controller;
      controller?.postMessage('report-game-build');
      updateBetweenBrawls();
    });
    workers.addEventListener('message', event => {
      if (event.source!==workers.controller || event.data?.type!=='game-build' || !build) return;
      if (event.data.build!==build) needsReload = true;
      updateBetweenBrawls();
    });

    registration = await workers.register('./sw.js',{updateViaCache:'none'});
    function watchDownload() {
      const worker = registration.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state==='installed') updateBetweenBrawls();
      });
    }
    registration.addEventListener('updatefound',watchDownload);
    watchDownload();
    const menuObserver = new MutationObserver(()=>checkForRelease());
    for (const screen of [lobby,setup]) {
      menuObserver.observe(screen,{attributes:true,attributeFilter:['class']});
    }
    for (const openable of document.querySelectorAll('dialog')) {
      openable.addEventListener('close',updateBetweenBrawls);
    }
    document.addEventListener('visibilitychange',()=>checkForRelease(true));
    window.addEventListener('pageshow',()=>checkForRelease(true));
    window.addEventListener('online',()=>checkForRelease(true));
    window.setInterval(checkForRelease,60000);
    checkForRelease(true);
  }
})();
