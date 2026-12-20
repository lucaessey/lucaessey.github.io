// A save is a single authenticated envelope. Only the unlocked tab holds its key.
const SpyVault = (() => {
  'use strict';
  const slot = 'spyhq.1';
  const utf8 = new TextEncoder();
  const random = size => crypto.getRandomValues(new Uint8Array(size));
  const decode = text => Uint8Array.from(atob(text), ch => ch.charCodeAt(0));
  function encode(bytes) {
    let result = '';
    for (let i = 0; i < bytes.length; i += 8192) {
      result += String.fromCharCode(...bytes.subarray(i, i + 8192));
    }
    return btoa(result);
  }

  async function derive(passphrase, salt) {
    const base = await crypto.subtle.importKey('raw', utf8.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      {name:'PBKDF2', hash:'SHA-256', iterations:600000, salt}, base,
      {name:'AES-GCM', length:256}, false, ['encrypt', 'decrypt']
    );
  }

  async function seal(key, salt, text) {
    const iv = random(12);
    const data = await crypto.subtle.encrypt({name:'AES-GCM', iv}, key, utf8.encode(text));
    return JSON.stringify({version:2, salt:encode(salt), iv:encode(iv), data:encode(new Uint8Array(data))});
  }

  async function open(key, envelope) {
    const bytes = await crypto.subtle.decrypt({name:'AES-GCM', iv:decode(envelope.iv)}, key, decode(envelope.data));
    return new TextDecoder().decode(bytes);
  }

  function valid(state) {
    return state && Array.isArray(state.agents) && state.agents.length === 3 &&
      ['history','custom','notes','owned'].every(field => Array.isArray(state[field]));
  }

  // Compare before replacing the slot so another tab's progress is never silently lost.
  async function connect(storage, original, password, initial) {
    const record = original === null ? null : JSON.parse(original);
    const unlock = record?.version === 2;
    const salt = unlock ? decode(record.salt) : random(16);
    const key = await derive(password, salt);
    const state = unlock ? JSON.parse(await open(key, record)) : (original === null ? initial : record);
    if (!valid(state)) throw Error('Unrecognized save');
    let current = original;
    async function write(text, migrating = false) {
      const next = await seal(key, salt, text);
      // Verify a legacy migration in memory before a single, atomic replacement.
      if (migrating && await open(key, JSON.parse(next)) !== text) throw Error('Save verification failed');
      const commit = () => {
        if (storage.getItem(slot) !== current) throw Error('Save changed in another tab');
        storage.setItem(slot, next);
        current = next;
      };
      if (!globalThis.navigator?.locks) return commit();
      // Let the lock release normally even if storage quota is exhausted.
      const failure = await navigator.locks.request('spyhq-save', () => {
        try { commit(); } catch (error) { return error; }
      });
      if (failure) throw failure;
    }
    if (!unlock) await write(JSON.stringify(state), true);
    if (storage.getItem(slot) !== current) throw Error('Save changed in another tab');
    let pending = Promise.resolve();
    return {
      state,
      save(value) {
        const snapshot = JSON.stringify(value);
        // Serialize edits. A failed write must not prevent a subsequent retry.
        pending = pending.catch(() => {}).then(() => write(snapshot));
        return pending;
      },
      flush: () => pending
    };
  }

  function start(launch) {
    const $ = selector => document.querySelector(selector);
    const form = $('#vault-form');
    const error = $('#vault-error');
    const password = $('#vault-password');
    const confirm = $('#vault-confirm');
    const guest = $('#vault-guest');
    const submit = $('#vault-submit');
    const warning = $('#storage-warning');
    let original, unlock;
    try {
      if (!globalThis.crypto?.subtle) throw Error();
      original = localStorage.getItem(slot);
      const saved = original === null ? null : JSON.parse(original);
      unlock = saved?.version === 2;
      if (original !== null && !unlock && !valid(saved)) throw Error();
      if (unlock) {
        $('#vault-title').textContent = 'Unlock SpyHQ';
        $('#vault-info').textContent = 'Enter your team passphrase to open the encrypted save on this device.';
        password.autocomplete = 'current-password';
        $('#vault-repeat').hidden = true;
        confirm.required = false;
        submit.textContent = 'Unlock';
      } else if (original !== null) {
        $('#vault-title').textContent = 'Protect your saved game';
        $('#vault-info').textContent = 'Your old save is still readable on this device. Set a team passphrase to encrypt it. Keep it safe. There is no recovery option.';
      }
    } catch {
      form.hidden = true;
      $('#vault-title').textContent = 'Private saving unavailable';
      $('#vault-info').textContent = 'Use a secure browser with site storage enabled. Any existing save is unchanged.';
    }

    function enter(session) {
      form.reset();
      original = null;
      $('#vault-gate').remove();
      document.body.classList.remove('locked');
      const lock = $('#vault-lock');
      $('#vault-status').textContent = session ? 'Encrypted save' : 'Guest · Progress ends on reload';
      lock.textContent = session ? 'Lock' : 'End session';
      let closing = false, dirty = false, change = 0, timer;
      function save(state) {
        if (!session || closing) return;
        const revision = ++change;
        dirty = true;
        session.save(state).then(() => {
          if (revision === change) { dirty = false; warning.hidden = true; }
        }).catch(() => { warning.hidden = false; });
      }
      async function close() {
        if (closing) return;
        closing = true;
        clearTimeout(timer);
        document.body.classList.add('locked');
        document.querySelectorAll('dialog[open]').forEach(d => d.close());
        try {
          if (session) await session.flush();
        } catch {
          // Preserve unsaved edits until the player explicitly discards them.
          if (!window.confirm('The last edit could not be saved. Lock and discard unsaved edits?')) {
            document.body.classList.remove('locked');
            closing = false;
            restart();
            return;
          }
        }
        dirty = false;
        location.reload();
      }
      function restart() {
        clearTimeout(timer);
        if (session && !closing) timer = setTimeout(close, 5 * 60 * 1000);
      }
      lock.addEventListener('click', close);
      window.addEventListener('pageshow', e => { if (e.persisted) close(); });
      if (session) {
        for (const type of ['pointerdown','keydown','input']) document.addEventListener(type, restart);
        restart();
        window.addEventListener('storage', e => { if (e.key === slot || e.key === null) close(); });
        window.addEventListener('beforeunload', e => {
          if (dirty) { e.preventDefault(); e.returnValue = true; }
        });
      }
      launch(session?.state ?? Game.initial(), save, !!session);
    }

    guest.addEventListener('click', () => enter(null));
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled) return;
      if (!unlock && password.value !== confirm.value) {
        error.textContent = 'The passphrases do not match.';
        return;
      }
      if (password.value.trim().length < 12) {
        error.textContent = 'Use at least 12 characters.';
        return;
      }
      submit.disabled = guest.disabled = true;
      error.textContent = unlock ? 'Unlocking…' : 'Protecting your save…';
      let session;
      try {
        session = await connect(localStorage, original, password.value, Game.initial());
      } catch {
        form.reset();
        error.textContent = unlock ? 'Could not unlock. Check your passphrase or reload if another tab changed the save.' :
          'Could not save. Check browser storage and reload before trying again.';
        submit.disabled = guest.disabled = false;
        password.focus();
        return;
      }
      enter(session);
    });
  }
  return {start, connect};
})();
if (typeof module !== 'undefined') module.exports = SpyVault;
