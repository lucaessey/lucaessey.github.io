(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const main = $('main');
  const dialog = $('dialog');
  const key = 'spyhq.1';
  const pages = { missions:['Missions','crosshair'], intel:['Intel Vault','folder-closed'], shop:['Spy Shop','gift'] };
  const categories = ['Clue', 'Code', 'Plan', 'Report', 'Other'];
  const types = {key:'Retrieval', signal:'Communication', gate:'Recon', nightfall:'HQ'};
  const jobIcons = ['megaphone', 'zap', 'eye'];
  let state = Game.initial();
  let board = 'available';
  let query = '';
  let preview;
  let noticeTimer;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2);
  const escape = value => String(value).replace(/[&<>"']/g, char => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[char]);
  const date = value => new Date(value).toLocaleDateString(undefined, {year:'numeric',month:'short',day:'numeric'});
  const icon = (name, size=20) => `<svg aria-hidden="true" class="icon ${name}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${iconPaths[name]}</svg>`;
  const coin = `<svg aria-hidden="true" class="coin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#ffcb54"/><circle cx="12" cy="12" r="8.7" stroke="#bb7419" fill="none"/><path fill="#91500c" d="m12 5 2 4.3 4.7.6-3.5 3.4.9 4.7-4.1-2.3L7.9 18l.9-4.7-3.5-3.4 4.7-.6Z"/></svg>`;
  const points = (n, plus=false) => `<span class="points">${coin}${plus ? '+' : ''}${n} ${n === 1 ? 'pt' : 'pts'}</span>`;
  const page = () => Object.hasOwn(pages, location.hash.slice(1)) ? location.hash.slice(1) : 'missions';

  function load() {
    try {
      const stored = localStorage.getItem(key);
      if (stored) state = JSON.parse(stored);
    } catch { $('#storage-warning').hidden = false; }
  }

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(state));
      $('#storage-warning').hidden = true;
    } catch { $('#storage-warning').hidden = false; }
  }

  function toast(text) {
    const el = $('#notice');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => el.classList.remove('show'), 3000);
  }

  function avatar(i) {
    const head = [
      '<path d="M6 18 12 6l7 1 8-1 5 12Q19 15 6 18ZM2 21q18-6 36 0v1H2Z"/>',
      '<path d="M8 21C5 3 27-1 31 12l5-2-4 7 3 3-5 2-3-7-3 4-6-5-3 5-3-1-2 4Z"/>',
      '<path d="M7 25C3-1 35-4 33 25l3 12H4Zm4-3h18l-9-8Z"/>'
    ][i];
    return `<svg aria-hidden="true" class="avatar agent-${i}" viewBox="0 0 40 40">
      <path d="M0 42q3-10 12-11L9 21h22l-3 10q9 1 12 11Z"/><path d="M10 22q2-10 10-10t10 10l-2 9-8 6-8-6Z" fill="var(--skin)"/>
      ${head}<path d="M10 23h20l-2 5h-6l-2-3-2 3h-6Z"/><path d="m14 31 6 5 6-5-2 9h-8Z" fill="var(--skin)"/>
      <path d="m18 36 2-2 2 2-1 1 1 3h-4l1-3Z"/></svg>`;
  }

  function header() {
    $('nav').innerHTML = Object.entries(pages).map(([id,[name,image]]) =>
      `<a href="#${id}" ${page() === id ? 'aria-current="page"' : ''}>${icon(image,19)}${name}</a>`).join('');
    const locked = !state.owned.includes('music');
    const playing = Soundtrack.playing;
    const label = locked ? 'Unlock spy music for 1 point' : playing ? 'Pause spy music' : 'Play spy music';
    $('.controls').innerHTML = `
      <button class="sound ${playing ? 'playing' : ''}" aria-label="${label}" title="${label}" data-action="music">
        ${icon(playing ? 'audio-lines' : 'music-2', 22)}${locked ? icon('lock-keyhole',12) : ''}
      </button>
      <a href="#shop" class="balance" aria-label="${Game.balance(state)} points, visit Spy Shop">${points(Game.balance(state))}</a>
      <button class="crew" data-action="crew" aria-label="Edit agents" title="Edit agents">
        ${state.agents.map((_,i) => avatar(i)).join('')}${icon('chevron-down',16)}
      </button>`;
  }

  function metadata(m) {
    return `<div class="metadata">
      <span class="level tier-${m.tier}"><i><b></b><b></b><b></b></i>${m.difficulty}</span>
      <span>${icon('clock',16)}${m.minutes} min</span>
      ${points(m.points,true)}
    </div>`;
  }

  function heading(title, action, label) {
    return `<div class="page-heading"><h1>${title}</h1>${action ?
      `<button class="secondary" data-action="${action}">${icon('plus',19)}${label}</button>` : ''}</div>`;
  }

  function hero() {
    const m = state.active || Game.assignment(state, 'hq');
    const active = Boolean(state.active);
    return `<section class="hero cover-${m.art}">
      <div class="hero-content">
        <div class="kicker">${icon('radio',20)} ${active ? 'Mission in progress' : 'HQ Assignment'} <i></i> <span>Mission ${String(m.number).padStart(3,'0')}</span></div>
        <h2>${escape(m.title)}</h2>
        <p>${escape(m.objective)}</p>
        ${metadata(m)}
        <div class="hero-actions">
          <button class="primary" data-action="${active ? 'resume' : 'start-hq'}">${icon('play',17)}${active ? 'Resume Mission' : 'Start Mission'}</button>
          ${active ? `<span class="progress">${m.done.filter(Boolean).length}/3 jobs done</span>` :
          `<button data-action="remix" class="square secondary" title="Get a different HQ assignment" aria-label="Get a different HQ assignment">${icon('shuffle',20)}</button>`}
        </div>
      </div>
    </section>`;
  }

  function available() {
    return [
      ...state.custom.filter(c => c.id !== state.active?.customId).map(c => Game.assignment(state, 'custom', c)),
      ...['key','signal','gate'].filter(kind => state.active?.kind !== kind).map(kind => Game.assignment(state, kind))
    ];
  }

  function missionCard(m, index, past) {
    const tag = m.kind === 'custom' ? 'Custom' : types[m.art];
    return `<button class="mission-card panel" data-action="${past ? 'history' : 'preview'}" data-id="${index}">
      <div class="card-art cover-${m.art}">
        <span class="tag">${past ? icon('circle-check',15)+' Completed' : tag}</span>
      </div>
      <div class="card-body">
        <div class="card-title"><h3>${escape(m.title)}</h3>${icon('arrow-right')}</div>
        ${metadata(m)}
      </div>
    </button>`;
  }

  function missions() {
    const past = board === 'completed';
    const list = past ? state.history : available();
    main.innerHTML = heading('Mission Control', 'create', 'Create Mission') + hero() + `
      <section class="board">
        <div class="section-heading"><h2>Mission Board</h2>
          <div class="switch">
            <button data-action="available" aria-pressed="${!past}">Available</button>
            <button data-action="completed" aria-pressed="${past}">Completed${state.history.length ? ` (${state.history.length})` : ''}</button>
          </div>
        </div>
        ${list.length ? `<div class="grid">${list.map((m,i) => missionCard(m,i,past)).join('')}</div>`
          : empty('trophy','No completed missions yet', 'Finish a mission to collect points and see your team’s history here.')}
      </section>`;
  }

  function empty(image, title, message) {
    return `<div class="empty panel">${icon(image,40)}<h3>${title}</h3><p>${message}</p></div>`;
  }

  function modal(title, body, label='', extra='') {
    dialog.className = extra;
    dialog.innerHTML = `<button class="close" data-action="close" aria-label="Close">${icon('x')}</button>
      ${label ? `<div class="kicker">${label}</div>` : ''}<h2 id="dialog-title">${escape(title)}</h2>${body}`;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    (dialog.querySelector('[autofocus]') || dialog.querySelector('.close')).focus({preventScroll:true});
  }

  function footer(label, action, other='', attrs='') {
    return `<div class="footer">${other}<button class="primary" ${action ? `data-action="${action}"` : 'type="submit"'} ${attrs}>${label}</button></div>`;
  }

  function crewForm() {
    modal('Your Agents', `
      <p>Choose a codename for each player. Jobs rotate after every mission.</p>
      <form data-form="crew">
        ${state.agents.map((name,i) => `<label class="agent-field">${avatar(i)}
          <input aria-label="Agent ${i+1}" name="agent" required pattern=".*\\S.*" maxlength="18" value="${escape(name)}"></label>`).join('')}
        ${footer('Save Agents')}
      </form>`, icon('users-round') + ' Team setup');
  }

  const safePlay = 'Only use game props and agreed play areas. Keep the adventure pretend.';
  function safety(m) {
    if (m.kind === 'gate' && !m.title.includes('Garage')) {
      return 'Play inside, or go into the yard with an adult’s permission and company. Stay together.';
    }
    return safePlay;
  }

  function missionForm(custom) {
    const m = custom || {title:'',objective:'',art:'key',id:''};
    modal(custom ? 'Edit Mission' : 'Create Mission', `<form data-form="mission" data-id="${m.id}">
      <label>Mission name<input autofocus name="title" required maxlength="44" placeholder="Operation Firefly" value="${escape(m.title)}"></label>
      <label>Objective<textarea name="objective" required rows="3" maxlength="400" placeholder="What should your team do?">${escape(m.objective)}</textarea></label>
      <fieldset><legend>Cover art</legend><div class="covers">
        ${['key','signal','gate'].map(id => `<label class="cover-${id}"><input type="radio" name="art" value="${id}" ${m.art === id ? 'checked' : ''} aria-label="${types[id]}"><span>${icon('check',15)}</span></label>`).join('')}
      </div></fieldset>
      <p class="hint">HQ adds a memory challenge and assigns three jobs when you start. ${safePlay}</p>
      ${footer(custom ? 'Save Changes' : 'Create Mission')}
    </form>`, icon('clipboard-list')+' Custom assignment');
  }

  function teamNames(m, j) {
    const agents = m.agents || state.agents;
    return m.team[j].map(i => `<span class="member">${avatar(i)}${escape(agents[i])}</span>`).join('');
  }

  function briefing(m, mode) {
    const active = mode === 'active';
    const past = mode === 'past';
    preview = m;
    let buttons;
    if (past) {
      buttons = footer('Close', 'close', `<small>${date(m.date)}</small>`);
    } else if (active) {
      buttons = footer('Complete Mission', 'finish', '<button class="plain danger" data-action="abort">Abandon</button>',m.done.every(Boolean) ? '' : 'disabled');
    } else {
      const edit = m.kind === 'custom' ? `<button class="plain danger" data-action="remove-custom" aria-label="Delete mission">${icon('trash-2',19)}</button>
        <button class="plain" data-action="edit-custom">${icon('pencil',16)} Edit</button>` : '';
      buttons = footer('Start Mission', 'start-side', edit);
    }
    const label = past ? 'Mission complete' : active ? 'Mission in progress' : 'Mission briefing';
    modal(m.title, `${metadata(m)}<p class="brief">${escape(m.objective)}</p>
      <div class="job-heading"><h3>${active ? 'Check off your jobs' : 'Agent jobs'}</h3>
      ${active ? `<button class="plain" data-action="jobs">${icon('users-round',16)} Change jobs</button>` : ''}</div>
      <div class="jobs">${Game.jobs.map((job,j) => `
        <label class="job ${m.done[j] ? 'done' : ''}">
          ${active ? `<input type="checkbox" data-job="${j}" ${m.done[j] ? 'checked' : ''}>` : icon(jobIcons[j],19)}
          <span><strong>${job}</strong><span class="task">${escape(m.tasks[j])}</span></span>
          <span class="members">${teamNames(m,j)}</span>
        </label>`).join('')}</div>
      ${past ? '' : `<p class="hint">${safety(m)}</p>`}
      ${active ? `<textarea aria-label="Mission intel" id="report" maxlength="3000" rows="2" placeholder="Optional intel to save in the vault…">${escape(m.report || '')}</textarea>` : ''}
      ${buttons}`, icon(past ? 'circle-check' : 'radio') + label, 'briefing');
  }

  function jobForm() {
    const m = state.active;
    modal('Assign Jobs', `<p>Pick one or more agents for each job.</p>
      <form data-form="jobs">
        ${Game.jobs.map((job,j) => `<fieldset><legend>${job}</legend><div class="job-choice">
          ${state.agents.map((name,i) => `<label><input type="checkbox" name="job${j}" value="${i}" ${m.team[j].includes(i) ? 'checked' : ''}>${escape(name)}</label>`).join('')}
        </div></fieldset>`).join('')}
        <div class="form-error" role="alert"></div>
        ${footer('Save Jobs', '', `<button type="button" class="plain" data-action="rotate">${icon('shuffle',18)} Shuffle</button>`)}
      </form>`, icon('users-round') + ' Team setup');
  }

  function start(mission) {
    state.active = mission;
    save();
    missions();
    window.scrollTo(0,0);
    briefing(mission, 'active');
  }

  function finish() {
    const filed = Boolean(state.active?.report?.trim());
    const m = state.active;
    if (!Game.complete(state, uid(), Date.now())) return;
    save();
    render();
    modal('Mission Complete!', `<div class="success-icon">${icon('trophy',46)}</div>
      <h3>${escape(m.title)}</h3>
      <div class="score">${points(m.points,true)}</div>
      <p>${filed ? 'Your report is in the Intel Vault. ' : ''}The next assignment is tougher, and the jobs have rotated.</p>
      <div class="footer"><button class="secondary" data-action="visit-shop">Spy Shop</button>
      <button class="primary" data-action="next">Next Mission ${icon('arrow-right',17)}</button></div>`,'','success');
  }

  function notes() {
    const filtered = state.notes.filter(n => [n.title,n.category,n.body].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
    $('#files').innerHTML = !state.notes.length
      ? empty('folder-open', 'Your vault is empty', 'Add your first clue or file a report when you finish a mission.')
      : !filtered.length ? empty('search','No matching intel','Try another search.')
      : `<div class="grid">${filtered.map(n => `
        <button data-action="edit-note" data-id="${n.id}" class="panel note">
          <div class="file-head">${icon('file-text',18)}${escape(n.category)}<small>${date(n.date)}</small></div>
          <h3>${escape(n.title)}</h3><p>${escape(n.body)}</p>
        </button>`).join('')}</div>`;
  }

  function intel() {
    main.innerHTML = heading('Intel Vault','new-note','Add Intel') + `
      <div class="tools"><label class="search">${icon('search',18)}<input id="search" type="search" aria-label="Search intel" placeholder="Search intel…" value="${escape(query)}"></label>
      <small>Files and progress are saved in this browser only.</small></div>
      <div id="files"></div>`;
    notes();
  }

  function noteForm(note) {
    const n = note || {id:'',title:'',category:'Clue',body:''};
    modal(note ? 'Edit Intel' : 'Add Intel', `<form data-form="note" data-id="${n.id}">
      <label>Title<input name="title" maxlength="80" required autofocus placeholder="Name this file" value="${escape(n.title)}"></label>
      <label>Category<select name="category">${categories.map(c => `<option ${n.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <label>Notes<textarea name="body" rows="7" maxlength="10000" placeholder="Record your clues, codes or plans…" required>${escape(n.body)}</textarea></label>
      <small>Keep private details out of the game. Anyone using this browser can read these files.</small>
      ${footer('Save Intel','',note ? `<button type="button" class="plain danger" data-action="remove-note" data-id="${n.id}">${icon('trash-2',17)} Delete</button>` : '')}
    </form>`, icon('folder-closed')+' Intel Vault');
  }

  function shop() {
    const unlocked = state.owned.includes('music');
    const playing = Soundtrack.playing;
    const musicButton = unlocked
      ? `${icon(playing ? 'pause' : 'play',16)} ${playing ? 'Pause' : 'Play'} Music`
      : `${icon('lock-keyhole',16)} Unlock for 1 pt`;
    main.innerHTML = heading('Spy Shop') + `
      <section class="music panel ${playing ? 'playing' : ''}">
        <div class="record"><div>${icon('music-2',34)}</div></div>
        <div class="album">
          <div class="kicker">${icon('audio-lines',18)} HQ Soundtrack</div>
          <h2>Spy Music</h2>
          <p>Give your missions a secret agent soundtrack.</p>
          <div class="music-actions">
            <button class="primary" data-action="music">${musicButton}</button>
            ${unlocked ? `<label class="volume">${icon('volume-2',18)}<input type="range" id="volume" aria-label="Music volume" value="${state.volume}" min="0" max="1" step="0.01"></label>` : ''}
          </div>
        </div>
      </section>
      <div class="section-heading"><h2>Spy Tips</h2><span>${state.owned.filter(id => id !== 'music').length} of ${Game.rewards.length - 1} unlocked</span></div>
      <div class="grid">${Game.rewards.slice(1).map(item => {
        const owned = state.owned.includes(item.id);
        return `<button data-action="reward" data-id="${item.id}" class="tip panel ${owned ? 'unlocked' : ''}">
          <div class="tip-head">${icon(item.icon,23)}${item.tier}${icon(owned ? 'lock-keyhole-open' : 'lock-keyhole',17)}</div>
          <h3>${item.title}</h3>
          <div>${owned ? 'Read tip' : points(item.cost)}${icon('arrow-right',18)}</div>
        </button>`;
      }).join('')}</div>`;
  }

  function reward(id) {
    const item = Game.rewards.find(r => r.id === id);
    if (state.owned.includes(id)) {
      modal(item.title, `<p>${item.text}</p>${footer('Got it', 'close')}`, icon(item.icon) + ' '+item.tier+' tip');
      return;
    }
    const needed = item.cost - Game.balance(state);
    const title = id === 'music' ? 'Spy Music' : item.title;
    const ask = `Spend ${item.cost} ${item.cost === 1 ? 'point' : 'points'} to unlock this ${id === 'music' ? 'soundtrack' : 'spy tip'} for your team?`;
    const info = `Earn ${needed} more ${needed === 1 ? 'point' : 'points'} on missions to unlock this reward.`;
    modal(title, `<p>${needed > 0 ? info : ask}</p>
      ${footer(needed > 0 ? 'View Missions' : 'Unlock', needed > 0 ? 'next' : 'buy',points(item.cost),`data-id="${id}"`)}`,
      icon('lock-keyhole') + ' Spy Shop');
  }

  async function music() {
    if (!state.owned.includes('music')) return reward('music');
    try {
      await Soundtrack.toggle(state.volume);
      header();
      if (page() === 'shop') shop();
    } catch {
      toast('Audio could not start. Try playing again in a browser with sound enabled.');
    }
  }

  function render() {
    header();
    document.title = 'SpyHQ · ' + (page() === 'missions' ? 'Mission Control' : pages[page()][0]);
    ({missions, intel, shop})[page()]();
  }

  function commit(message) {
    save();
    dialog.close();
    render();
    if (message) toast(message);
  }

  function confirmAction(title, text, label, action, id='') {
    modal(title, `<p>${text}</p>${footer(label, action, '<button class="plain" data-action="close">Cancel</button>',`data-id="${id}"`)}`);
  }

  function goTo(where) {
    dialog.close();
    board = 'available';
    if (page() === where) render();
    else location.hash = where;
    window.scrollTo(0,0);
  }

  const actions = {
    close: () => dialog.close(),
    crew: crewForm,
    create: () => missionForm(),
    remix: () => {
      state.remix = (state.remix + 1) % Game.variants;
      save();
      missions();
    },
    available: () => { board = 'available'; missions(); },
    completed: () => { board = 'completed'; missions(); },
    preview: id => briefing(available()[id], 'preview'),
    history: id => briefing(state.history[id], 'past'),
    'start-hq': () => start(Game.assignment(state,'hq')),
    'start-side': () => state.active ?
      confirmAction('Switch missions?', 'Your current mission’s checkmarks and unsaved report will be lost.', 'Switch Mission', 'switch')
      : start(preview),
    switch: () => start(preview),
    resume: () => briefing(state.active, 'active'),
    jobs: jobForm,
    rotate: () => {
      const inputs = [...dialog.querySelectorAll('input')];
      const current = new FormData(dialog.querySelector('form'));
      const team = Game.nextTeam(Game.jobs.map((_, j) => current.getAll('job' + j).map(Number)));
      inputs.forEach((input, i) => input.checked = i % 3 === team[Math.floor(i / 3)][0]);
    },
    finish,
    abort: () => confirmAction('Abandon mission?', 'You’ll lose this checklist and any unsaved report. You can start again anytime.', 'Abandon', 'abandon'),
    abandon: () => { state.active = null; commit('Mission abandoned'); },
    'edit-custom': () => missionForm(state.custom.find(c => c.id === preview.customId)),
    'remove-custom': () => confirmAction('Delete mission?', 'This will permanently remove this custom mission.', 'Delete', 'delete-custom',preview.customId),
    'delete-custom': id => {state.custom = state.custom.filter(m => m.id !== id); commit('Mission deleted');},
    'new-note': () => noteForm(),
    'edit-note': id => noteForm(state.notes.find(n => n.id === id)),
    'remove-note': id => confirmAction('Delete intel?', 'This file will be removed from the vault permanently.', 'Delete', 'delete-note', id),
    'delete-note': id => {state.notes = state.notes.filter(n => n.id !== id); commit('Intel deleted');},
    next: () => goTo('missions'),
    'visit-shop': () => goTo('shop'),
    music, reward,
    buy: id => {
      if (!Game.unlock(state,id)) return reward(id);
      commit();
      if (id === 'music') {
        toast('Spy Music unlocked');
        music();
      } else reward(id);
    }
  };

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (button) actions[button.dataset.action](button.dataset.id);
    if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    }
  });

  document.addEventListener('input', event => {
    const input = event.target;
    if (input.matches('input, textarea')) input.setCustomValidity('');
    if (input.id === 'search') { query = input.value; notes(); }
    if (input.id === 'volume') {
      state.volume = Number(input.value);
      Soundtrack.setVolume(state.volume);
      save();
    }
    if (input.id === 'report') {
      state.active.report = input.value;
      save();
    }
    if (input.hasAttribute('data-job')) {
      state.active.done[input.dataset.job] = input.checked;
      input.closest('label').classList.toggle('done',input.checked);
      $('[data-action="finish"]').disabled = !state.active.done.every(Boolean);
      save();
      missions();
    }
  });

  dialog.addEventListener('submit', event => {
    event.preventDefault();
    const form = event.target;
    const data = new FormData(form);
    const id = form.dataset.id || uid();
    for (const input of form.querySelectorAll('[required]')) {
      if (!input.value.trim()) {
        input.setCustomValidity('Enter some text to continue.');
        input.reportValidity();
        return;
      }
    }
    switch (form.dataset.form) {
      case 'crew':
        state.agents = data.getAll('agent').map(name => name.trim());
        commit('Agents updated');
        break;
      case 'jobs': {
        const team = Game.jobs.map((_,j) => data.getAll('job'+j).map(Number));
        if (team.some(members => !members.length)) {
          $('.form-error').textContent = 'Assign at least one agent to every job.';
          return;
        }
        state.active.team = team;
        save();
        briefing(state.active,'active');
        break;
      }
      case 'mission': {
        const custom = {id, title:data.get('title').trim(), objective:data.get('objective').trim(), art:data.get('art')};
        state.custom = [custom, ...state.custom.filter(c => c.id !== id)];
        board = 'available';
        commit('Mission saved to your board');
        $('.board').scrollIntoView({block:'nearest'});
        break;
      }
      case 'note': {
        const note = {id, title:data.get('title').trim(), category:data.get('category'), body:data.get('body').trim(), date:Date.now()};
        state.notes = [note, ...state.notes.filter(n => n.id !== id)];
        query = '';
        commit('Intel saved');
        break;
      }
    }
  });

  window.addEventListener('hashchange', () => {
    dialog.close();
    render();
    window.scrollTo(0,0);
  });
  window.addEventListener('storage', event => {
    if (event.key !== key) return;
    const editing = dialog.querySelector('form[data-form="note"], form[data-form="mission"], form[data-form="crew"]');
    load();
    if (!editing) dialog.close();
    render();
    Soundtrack.setVolume(state.volume);
    toast('Progress updated in another tab');
  });
  load();
  render();
})();
