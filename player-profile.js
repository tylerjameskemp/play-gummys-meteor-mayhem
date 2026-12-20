'use strict';

(() => {
  const button = document.querySelector('#playerProfile');
  const dialog = document.querySelector('#playerProfileDialog');
  const form = document.querySelector('#playerProfileForm');
  const username = form.elements.username;
  const avatar = document.querySelector('#playerProfileAvatar');
  const name = document.querySelector('#playerProfileName');
  const guestOptions = document.querySelector('#playerProfileGuest');
  const signup = document.querySelector('#playerProfileSignup');
  const choices = document.querySelector('#playerProfileChoices');
  const save = document.querySelector('#playerProfileSave');
  const close = document.querySelector('#playerProfileClose');
  const status = document.querySelector('#playerProfileStatus');
  const guestKey = 'gummy-guest-avatar';
  const portraits = new Map();
  let guestAvatar = 'gummy';
  let editingAccount, ready, saving;
  try { guestAvatar = localStorage.getItem(guestKey) || 'gummy'; } catch {}

  for (const card of document.querySelectorAll('#heroes [data-hero]')) {
    const id = card.dataset.hero;
    const hero = card.querySelector('strong').textContent;
    const portrait = card.querySelector('.roster-portrait');
    const label = document.createElement('label');
    const choice = document.createElement('input');
    const face = document.createElement('span');
    const picture = document.createElement('img');
    label.title = hero;
    choice.type = 'radio';
    choice.name = 'avatar';
    choice.value = id;
    choice.setAttribute('aria-label',hero);
    face.className = 'profile-face';
    face.dataset.heroFace = id;
    picture.alt = '';
    picture.loading = 'lazy';
    picture.src = portrait.src;
    face.append(picture);
    label.append(choice,face);
    choices.append(label);
    portraits.set(id,portrait);
  }

  function avatarFor(id) {
    return portraits.has(id) ? id : 'gummy';
  }

  function outfitBadge(picture,id) {
    const outfit=window.mayhemPass?.selectedSkin?.(id)||'classic';
    const face=picture.parentElement;
    let overlay=face.querySelector('canvas');
    if(outfit==='classic'){
      overlay?.remove();
      return;
    }
    if(!overlay){
      overlay=document.createElement('canvas');
      overlay.setAttribute('aria-hidden','true');
      face.append(overlay);
    }
    if(overlay.dataset.kind!==id||overlay.dataset.outfit!==outfit)
      window.skinPortraits.paint(overlay,id,outfit,384);
  }
  window.refreshSkinBadges=()=>{
    renderBadge();
    for(const face of choices.querySelectorAll('.profile-face'))
      outfitBadge(face.querySelector('img'),face.dataset.heroFace);
  };

  function renderBadge() {
    const profile = gummyFriends.getProfile();
    const id = avatarFor(profile?.avatar || (gummyFriends.hasAccount() ? 'gummy' : guestAvatar));
    avatar.parentElement.dataset.heroFace = id;
    avatar.src = portraits.get(id).src;
    outfitBadge(avatar,id);
    name.textContent = profile?.username || (gummyFriends.hasAccount() ? 'My account' : 'Guest');
  }

  function prepareEditor() {
    const profile = gummyFriends.getProfile();
    editingAccount = gummyFriends.hasAccount();
    ready = !editingAccount || Boolean(profile);
    form.elements.avatar.value = avatarFor(editingAccount ? profile?.avatar : guestAvatar);
    username.value = profile?.username || '';
    username.disabled = !ready || !editingAccount;
    document.querySelector('#playerProfileAccount').hidden = !editingAccount;
    guestOptions.hidden = editingAccount || !gummyFriends.onlineAvailable;
    save.disabled = !ready;
    status.textContent = ready ? '' : 'Loading your profile…';
  }

  window.addEventListener('gummy-profile-change',() => {
    renderBadge();
    if (dialog.open && !saving && (!ready || editingAccount !== gummyFriends.hasAccount())) prepareEditor();
  });

  button.addEventListener('click',() => {
    prepareEditor();
    dialog.showModal();
    if (editingAccount) gummyFriends.refresh().catch(() => {
      if (dialog.open && !ready) status.textContent = 'Couldn’t load your profile. Reopen it when you’re online.';
    });
  });
  close.addEventListener('click',() => dialog.close());
  signup.addEventListener('click',() => {
    dialog.close();
    document.querySelector('#friendsLaunch').click();
  });
  dialog.addEventListener('cancel',event => {
    if (saving) event.preventDefault();
  });

  form.addEventListener('submit',async event => {
    event.preventDefault();
    if (!ready || saving) return;
    const selected = form.elements.avatar.value;
    if (editingAccount && !gummyFriends.hasAccount()) {
      prepareEditor();
      return;
    }
    if (!editingAccount) {
      try { localStorage.setItem(guestKey,selected); } catch {
        status.textContent = 'This browser couldn’t save your picture.';
        return;
      }
      guestAvatar = selected;
      renderBadge();
      dialog.close();
      return;
    }

    saving = username.disabled = save.disabled = close.disabled = true;
    choices.closest('fieldset').disabled = true;
    status.textContent = 'Saving…';
    try {
      await gummyFriends.updateProfile({username:username.value,avatar:selected});
      dialog.close();
    } catch (error) {
      status.textContent = navigator.onLine ? error.message : 'Go online to save your account changes.';
    } finally {
      saving = username.disabled = save.disabled = close.disabled = false;
      choices.closest('fieldset').disabled = false;
      if (dialog.open && !gummyFriends.hasAccount()) prepareEditor();
    }
  });

  renderBadge();
})();
