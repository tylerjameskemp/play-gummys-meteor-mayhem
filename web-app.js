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
  const sharePanel = document.querySelector('#sharePanel');
  const gameQr = document.querySelector('#gameQr');
  const sendLink = document.querySelector('#sendLink');
  const manualShare = document.querySelector('#manualShare');
  const status = document.querySelector('#shareStatus');
  sendLink.hidden = !navigator.share;
  document.querySelector('#shareGame').onclick = () => {
    // Always share the public home page, even during local tests or a save transfer.
    manualShare.hidden = true;
    status.textContent = 'Your save stays private.';
    if (!gameQr.hasAttribute('src')) {
      try {
        const code = qrcode(0,'M');
        code.addData(publicLink);
        code.make();
        gameQr.src = code.createDataURL(8,32);
      } catch {
        gameQr.hidden = true;
        document.querySelector('#shareTitle').textContent = 'Share the game';
        sharePanel.querySelector('p').textContent = 'Send the game link to a friend.';
      }
    }
    sharePanel.showModal();
  };
  async function copyGameLink() {
    try {
      await navigator.clipboard.writeText(publicLink);
      status.textContent = 'Game link copied!';
    } catch {
      manualShare.value = publicLink;
      manualShare.hidden = false;
      manualShare.focus();
      manualShare.select();
      status.textContent = 'Copy the selected link.';
    }
  }
  document.querySelector('#copyLink').onclick = copyGameLink;
  sendLink.onclick = async () => {
    try { await navigator.share({title:'Gummy’s Meteor Mayhem',url:publicLink}); }
    catch (error) { if (error.name !== 'AbortError') await copyGameLink(); }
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
    const offer = document.querySelector('#gameUpdate');
    const notice = document.querySelector('#gameUpdateNotice');
    const update = document.querySelector('#gameUpdateNow');
    const later = document.querySelector('#gameUpdateLater');
    const updateStatus = document.querySelector('#gameUpdateStatus');
    let controller = workers.controller;
    let registration;
    let needsReload = false;
    let lastCheck = 0;
    let checking = false;
    let deferred, applying;

    function availableRelease() {
      const waiting = registration?.waiting;
      if (controller && waiting && waiting!==controller) return waiting;
      return needsReload ? controller : null;
    }

    function offerUpdate(force = false) {
      const release = availableRelease();
      notice.hidden = !release;
      if (!release || (!force && release===deferred)) return;
      const onMenu = !lobby.classList.contains('hidden') || !setup.classList.contains('hidden');
      if (document.hidden || !onMenu || document.querySelector('dialog[open]')) return;
      updateStatus.hidden = true;
      offer.showModal();
    }

    function updateBetweenBrawls() {
      if (applying && needsReload && (controller===applying || applying.state==='redundant')) {
        location.reload();
        return;
      }
      offerUpdate();
    }

    function deferUpdate() {
      if (applying) return;
      deferred = availableRelease();
      offer.close();
    }

    notice.addEventListener('click',()=>offerUpdate(true));
    later.addEventListener('click',deferUpdate);
    offer.addEventListener('cancel',event=>{
      event.preventDefault();
      deferUpdate();
    });
    update.addEventListener('click',()=>{
      const release = availableRelease();
      if (!release || applying) return;
      applying = release;
      update.disabled = later.disabled = true;
      updateStatus.textContent = 'Updating…';
      updateStatus.hidden = false;
      if (release===controller && needsReload) {
        location.reload();
        return;
      }
      release.postMessage('activate-in-lobby');
      window.setTimeout(()=>{
        applying = null;
        update.disabled = later.disabled = false;
        updateStatus.textContent = 'The update is taking longer than expected. Try again, or choose Later.';
      },12000);
    });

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
