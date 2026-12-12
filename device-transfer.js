'use strict';

(() => {
  const official = new URL('https://tylerjameskemp.github.io/play-gummys-meteor-mayhem/');
  const launch = document.querySelector('#transferGame');
  const dialog = document.querySelector('#transferDialog');
  const qrSection = document.querySelector('#transferQrSection');
  const image = document.querySelector('#transferQr');
  const copy = document.querySelector('#copyTransferLink');
  const create = document.querySelector('#createTransfer');
  const status = document.querySelector('#transferStatus');
  const form = document.querySelector('#receiveTransfer');
  const input = document.querySelector('#transferLinkInput');
  const submit = document.querySelector('#submitTransfer');
  let shareUrl, countdown;

  function progressSnapshot() {
    const {trophies,coins,gems,freeBoxes,unlocked,levels,redeemedCodes} = progress;
    return {trophies,coins,gems,freeBoxes,unlocked,levels,redeemedCodes};
  }

  function drawQr(url) {
    const qr = qrcode(0,'M');
    qr.addData(url);
    qr.make();
    const width = qr.getModuleCount();
    const pixels = 6;
    const quiet = 4;
    image.width = image.height = (width+quiet*2)*pixels;
    const ink = image.getContext('2d');
    ink.fillStyle = '#fff';
    ink.fillRect(0,0,image.width,image.height);
    ink.fillStyle = '#000';
    for (let row=0;row<width;row++) {
      for (let column=0;column<width;column++) {
        if (qr.isDark(row,column)) ink.fillRect((column+quiet)*pixels,(row+quiet)*pixels,pixels,pixels);
      }
    }
  }

  function clearQr() {
    clearTimeout(countdown);
    shareUrl = null;
    qrSection.hidden = true;
    image.width = image.height = 0;
  }

  launch.addEventListener('click',()=>{
    status.textContent = '';
    if (!dialog.open) dialog.showModal();
  });

  create.addEventListener('click',async()=>{
    if (!gummyFriends.hasAccount()) {
      dialog.close();
      document.querySelector('#friendsLaunch').click();
      return;
    }
    create.disabled = true;
    clearQr();
    status.textContent = 'Making your QR code…';
    try {
      const {code,expiresAt} = await gummyFriends.createTransfer(progressSnapshot());
      if (!dialog.open) return;
      shareUrl = new URL(official);
      shareUrl.hash = 'connect='+code;
      drawQr(shareUrl.href);
      qrSection.hidden = false;
      status.textContent = 'Scan this from the other device within 10 minutes.';
      countdown = setTimeout(()=>{
        clearQr();
        status.textContent = 'This code has expired. Make another to continue.';
      },Math.max(0,new Date(expiresAt).getTime()-Date.now()));
    } catch(error) {
      status.textContent = error.message || 'Could not make a QR code.';
    } finally { create.disabled = false; }
  });

  copy.addEventListener('click',async()=>{
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl.href);
      status.textContent = 'Transfer link copied.';
    } catch { status.textContent = 'Scan the QR code with the other device.'; }
  });

  function readCode(value) {
    try {
      const url = new URL(value.trim());
      if (url.origin!==official.origin||url.pathname!==official.pathname) return '';
      return url.hash.match(/^#connect=([A-Za-z0-9_-]{60,5500})$/)?.[1] || '';
    } catch { return ''; }
  }

  form.addEventListener('submit',async event=>{
    event.preventDefault();
    const code = readCode(input.value);
    if (!code) {
      status.textContent = 'Use a transfer link made by this game.';
      return;
    }
    submit.disabled = true;
    status.textContent = 'Bringing over your game save…';
    try {
      await gummyFriends.claimTransfer(code);
      input.value = '';
      if (location.hash.startsWith('#connect=')) history.replaceState(null,'',location.pathname+location.search);
      status.textContent = 'Your progress and Friends account are ready on this device.';
    } catch(error) {
      status.textContent = error.message || 'Could not bring over your game save.';
    } finally { submit.disabled = false; }
  });

  dialog.addEventListener('close',clearQr);
  const scanned = readCode(location.href);
  if (scanned) {
    input.value = location.href;
    status.textContent = 'Tap Use this save to continue on this device.';
    dialog.showModal();
  }
})();
