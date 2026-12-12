(() => {
  const publicLink = 'https://tylerjameskemp.github.io/play-gummys-meteor-mayhem/';
  const dialog = document.querySelector('#appHelp');
  const transferDialog = document.querySelector('#transferDialog');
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
    const registration = await workers.register('./sw.js', {updateViaCache:'none'});
    const lobby = document.querySelector('#lobby');
    let controller = workers.controller;
    let needsReload = false;
    let lastCheck = 0;

    function updateInLobby() {
      if (document.hidden || lobby.classList.contains('hidden') || dialog.open || transferDialog?.open) return;
      if (needsReload) {
        location.reload();
        return;
      }
      registration.waiting?.postMessage('activate-in-lobby');
    }

    function checkForRelease() {
      if (document.hidden) return;
      updateInLobby();
      if (Date.now() - lastCheck < 60000) return;
      lastCheck = Date.now();
      registration.update().catch(() => {}); // Keep playing when offline.
    }

    workers.addEventListener('controllerchange', () => {
      needsReload = Boolean(controller);
      controller = workers.controller;
      updateInLobby();
    });
    function watchDownload() {
      const worker = registration.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed') updateInLobby();
      });
    }
    registration.addEventListener('updatefound', watchDownload);
    watchDownload();
    new MutationObserver(checkForRelease).observe(lobby, {attributes:true, attributeFilter:['class']});
    dialog.addEventListener('close', updateInLobby);
    transferDialog?.addEventListener('close', updateInLobby);
    document.addEventListener('visibilitychange', checkForRelease);
    window.addEventListener('online', checkForRelease);
    window.setInterval(checkForRelease, 60000);
    checkForRelease();
  }
})();
