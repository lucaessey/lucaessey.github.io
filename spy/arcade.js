// Some Android browsers report a fine pointer, even with a touchscreen.
function prefersArcadeTouch(device, mediaMatch, pointerType) {
  return mediaMatch || pointerType==='touch' || pointerType==='pen' ||
    device.maxTouchPoints>0 || device.userAgentData?.mobile===true ||
    /Android|iPhone|iPad|iPod/i.test(device.userAgent);
}

// Each player's view and pad rotate together, so both share the same game axes.
const arcadeKeys = [
  {left:'KeyA',right:'KeyD',up:'KeyW',down:'KeyS',action:'KeyF'},
  {left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',action:'Enter'}
];
function arcadeButtons(game, player) {
  const dirs={side:['left','right'],jump:['left','up','right'],all:['up','left','down','right'],vertical:['up','down']}[game.move] || [];
  return (game.button ? [...dirs,'action'] : dirs).map(name=>({
    name,code:arcadeKeys[player][name],
    label:name==='action'?game.button:game.move==='jump' && name==='up'?'Jump':name
  }));
}
if(typeof module!=='undefined') module.exports={prefersArcadeTouch,arcadeButtons};

// The arcade runs in its own dialog. Missions and the points balance stay independent.
function createArcade(icon) {
  const games=Arena.games;
  const arena=document.createElement('dialog');
  arena.id='arcade';
  arena.setAttribute('aria-labelledby','match-title');
  document.body.append(arena);
  const find=selector=>arena.querySelector(selector);
  const mobile=matchMedia('(any-pointer: coarse), (max-width: 760px), (max-height: 540px) and (max-width: 980px)');
  const codes=arcadeKeys.flatMap(map=>Object.values(map));
  const pressed=new Set(), taps=new Set(), pointers=new Map();
  let filter='All games', mode, state, draw, frame, last, remainder, countdown, phase;
  let touch, manualControls, muted=false, context;
  let scoreboards, copyView;

  function render() {
    const library=Object.entries(games).filter(([key])=>key!=='race');
    const items=library.filter(([,g])=>filter==='All games' || (g.sport?'Sports':'Arcade')===filter);
    document.querySelector('main').innerHTML=`
      <div class="page-heading library-heading">
        <h1>Two-Player Games</h1>
        <div class="switch">${['All games','Arcade','Sports'].map(label=>
          `<button data-filter="${label}" aria-pressed="${label===filter}">${label}</button>`).join('')}</div>
      </div>
      <div class="grid library">
        ${items.map(([key,g])=>`<button class="panel game-card" data-game="${key}">
          <div class="box-art"><img src="assets/games/${key}.webp" alt="" width="820" height="404">
          ${key==='ship'?'<span class="tag">2 modes</span>':''}</div>
          <div class="game-copy"><div><h3>${g.title}</h3><p>${g.summary}</p></div>
          <span>${icon('play',17)}</span></div>
        </button>`).join('')}
      </div>`;
  }
  document.querySelector('main').addEventListener('click',event=>{
    const filterButton=event.target.closest('[data-filter]');
    if(filterButton) {
      filter=filterButton.dataset.filter;
      render();
      document.querySelector('[data-filter][aria-pressed="true"]').focus({preventScroll:true});
    }
    const card=event.target.closest('[data-game]');
    if(card) {
      manualControls=false;
      touch=prefersArcadeTouch(navigator,mobile.matches,event.pointerType);
      open(card.dataset.game);
    }
  });

  // Recheck when a browser attaches a touchscreen or resizes a running game.
  mobile.addEventListener?.('change',()=>{
    if(arena.open && !manualControls && !touch && mobile.matches) {
      clearInput();
      touch=true;
      controllers();
    }
  });

  function audio() {
    if(muted || !window.AudioContext) return;
    try {
      context ||= new AudioContext();
      if(context.state==='suspended') context.resume().catch(()=>{});
    } catch {muted=true;}
  }
  function beep(kind) {
    if(muted || !context || !kind) return;
    const sound={
      jump:[240,640,.12],hit:[208,85,.085],fart:[143,41,.27],
      go:[630,820,.12],score:[440,860,.19],win:[470,1300,.54]
    }[kind];
    if(!sound)return;
    const [from,to,duration]=sound;
    const osc=context.createOscillator(), gain=context.createGain(), t=context.currentTime;
    osc.type=kind==='fart'?'sawtooth':'triangle';
    osc.frequency.setValueAtTime(from,t);
    if(kind==='fart') {
      for(let i=1;i<8;i++)osc.frequency.linearRampToValueAtTime((i%2?69:133)-i*3,t+i*.03);
    }
    osc.frequency.exponentialRampToValueAtTime(to,t+duration);
    gain.gain.setValueAtTime(.001,t);
    gain.gain.exponentialRampToValueAtTime(kind==='fart' ? .06 : .13,t+.012);
    gain.gain.exponentialRampToValueAtTime(.001,t+duration);
    osc.connect(gain).connect(context.destination);
    osc.start(t);osc.stop(t+duration);
  }

  function tool(name,label,image) {
    return `<button data-tool="${name}" title="${label}" aria-label="${label}">${icon(image,19)}</button>`;
  }
  function tools() {
    find('.game-tools').innerHTML=`
      ${phase==='playing' ? tool('pause','Pause game','pause'):''}
      ${tool('sound',muted?'Unmute effects':'Mute effects',muted?'volume-x':'volume-2')}
      ${touch && phase==='playing' ? '' : `<button data-tool="controls" aria-pressed="${touch}"
        aria-label="Switch to ${touch?'keyboard':'touch'} controls">Touch</button>`}
      ${tool('exit','Close game','x')}`;
  }
  const names={left:'←',right:'→',up:'↑',down:'↓'};
  function controller(i) {
    const g=games[mode];
    const controls=arcadeButtons(g,i).map(({name,code,label})=>{
      if (touch) {
        return `<button tabindex="-1" data-input="${code}" class="pad-${name}" aria-label="P${i+1} ${label}">${names[label] || label}</button>`;
      }
      const key=code.replace('Key','').replace('ArrowLeft','←').replace('ArrowRight','→').replace('ArrowDown','↓').replace('ArrowUp','↑');
      return `<kbd>${key}</kbd>${name==='action'?`<span>${g.button}</span>`:''}`;
    }).join('');
    return `<div class="controller team${i} layout-${g.move || 'solo'}">
      <b>P${i+1}</b>${controls}</div>`;
  }
  function controllers() {
    arena.classList.toggle('touch',touch);
    find('.game-controls').innerHTML=controller(0)+controller(1);
    if(touch) copyView();
    tools();
  }

  function open(key) {
    cancelAnimationFrame(frame);
    clearInput();
    mode=key;
    state=Arena.create(key);
    const g=games[mode];
    arena.innerHTML=`
      <canvas class="second-view" aria-label="Player 2 view of ${g.title}"></canvas>
      <div class="match-bar">
        <h2 id="match-title">${g.title}</h2>
        <div class="match-score">
          <strong class="team0">P1 <span></span></strong>
          <b></b>
          <strong class="team1"><span></span> P2</strong>
        </div>
        <div class="game-tools"></div>
      </div>
      <div class="stage">
        <canvas aria-label="${g.title} playing field"></canvas>
        <div class="game-overlay"></div>
      </div>
      <div class="game-controls"></div>`;
    const field=find('.stage canvas'), opposite=find('.second-view');
    draw=makeArenaView(field,key);
    // Copy the finished frame, including countdowns and effects. Only one
    // simulation, animation loop and audio track run for the two screens.
    let copy;
    copyView=()=>{
      if(!copy) {
        opposite.width=field.width;
        opposite.height=field.height;
        copy=opposite.getContext('2d');
      }
      copy.drawImage(field,0,0);
    };
    const score=find('.match-score'), otherScore=score.cloneNode(true);
    otherScore.classList.add('second-score');
    otherScore.setAttribute('aria-hidden','true');
    score.before(otherScore);
    scoreboards=[score,otherScore].map(bar=>({marks:bar.querySelectorAll('span'),middle:bar.querySelector('b')}));
    draw(state);
    controllers();
    scores();
    if(!arena.open)arena.showModal();
    menu('ready');
  }
  function scores() {
    const g=games[mode];
    const label=g.seconds ? Math.max(0,Math.ceil(g.seconds-state.time))+'s' : g.target?'First to '+g.target:'6000 m';
    const values=state.score.map(value=>mode==='race'?value+'%':mode==='tag'?value.toFixed(1)+'s':String(value));
    for(const {marks,middle} of scoreboards) {
      values.forEach((value,i)=>{
        if(marks[i].textContent!==value)marks[i].textContent=value;
      });
      if(middle.textContent!==label)middle.textContent=label;
    }
  }

  function menu(next) {
    cancelAnimationFrame(frame);
    clearInput();
    phase=next;
    arena.classList.remove('playing');
    const g=games[mode];
    const over=phase==='over', paused=phase==='paused';
    const modes=mode==='ship'||mode==='race';
    const title=over ? (state.winner===-1?'Draw!':`Player ${state.winner+1} wins!`) : paused?'Paused':g.title;
    const layer=find('.game-overlay');
    layer.hidden=false;
    layer.innerHTML=`<div class="instructions">
      <h3 aria-live="polite">${title}</h3>
      ${modes && !paused ? `<div class="switch">
        <button data-tool="ship" aria-pressed="${mode==='ship'}">Stink Battle</button>
        <button data-tool="race" aria-pressed="${mode==='race'}">Boost Race</button></div>` : ''}
      <p>${over ? 'Same two players. One more round?' : g.rules}</p>
      ${over?'':`<small>${g.tip}</small>`}
      <div class="game-actions">
        ${paused?'<button class="secondary" data-tool="restart">Restart</button>':''}
        ${over?'<button class="secondary" data-tool="exit">Games</button>':''}
        <button class="primary" data-tool="play">${icon('play',16)}${paused?'Resume':over?'Rematch':'Start Game'}</button>
      </div></div>`;
    tools();
    find('[data-tool=play]').focus({preventScroll:true});
  }
  function play(restart=false) {
    if(phase==='over'||restart)state=Arena.create(mode);
    audio();
    countdown=mode==='reflex'?0:phase==='paused'&&!restart?1:2;
    phase='playing';
    arena.classList.add('playing');
    clearInput();
    find('.game-overlay').hidden=true;
    tools();
    find('[data-tool=pause]').focus({preventScroll:true});
    scores();
    last=performance.now();remainder=0;
    frame=requestAnimationFrame(loop);
  }

  function read(map) {
    const down=key=>Number(pressed.has(key)||taps.has(key));
    return {x:down(map.right)-down(map.left),y:down(map.down)-down(map.up),a:Boolean(down(map.action))};
  }
  function loop(now) {
    if(phase!=='playing'||!arena.open) return;
    remainder+=Math.min(.08,Math.max(0,(now-last)/1000));
    last=now;
    while(remainder>=Arena.dt) {
      remainder-=Arena.dt;
      if(countdown>0) {
        countdown-=Arena.dt;
        if(countdown<=0)beep('go');
      } else {
        Arena.step(state,arcadeKeys.map(read));
        beep(state.sound);
        if(state.winner!==null)break;
      }
      taps.clear();
    }
    draw(state,countdown);
    if(touch) copyView();
    scores();
    if(state.winner!==null)menu('over');
    else frame=requestAnimationFrame(loop);
  }

  function clearInput(){
    pressed.clear();taps.clear();pointers.clear();
    arena.querySelectorAll('.held').forEach(b=>b.classList.remove('held'));
  }
  function press(key){
    if(!pressed.has(key))taps.add(key);
    pressed.add(key);
    find(`[data-input="${key}"]`)?.classList.add('held');
  }
  function release(key){
    pressed.delete(key);
    find(`[data-input="${key}"]`)?.classList.remove('held');
  }
  function keyEvent(e){
    if(!arena.open || e.altKey || e.metaKey || e.ctrlKey) return;
    if (phase!=='playing') {
      // Holding the action key through a win must not start a rematch.
      if (e.repeat && (e.code==='Enter'||e.code==='Space'||e.code==='NumpadEnter')) e.preventDefault();
      return;
    }
    if(e.code==='Space'||e.code==='KeyP') {
      e.preventDefault();
      if(e.type==='keydown'&&!e.repeat)menu('paused');
      return;
    }
    const key=e.code==='Slash'||e.code==='NumpadEnter'?'Enter':e.code;
    if(!codes.includes(key))return;
    e.preventDefault();
    if(e.type==='keydown' && !e.repeat)press(key);
    if(e.type==='keyup')release(key);
  }
  function pointer(e) {
    const btn=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-input]');
    const key=btn?.dataset.input, old=pointers.get(e.pointerId);
    if(old===key)return;
    if(old) {
      pointers.delete(e.pointerId);
      if(!Array.from(pointers.values()).includes(old))release(old);
    }
    if(key){press(key);pointers.set(e.pointerId,key);}
  }
  arena.addEventListener('pointerdown',e=>{
    if(phase!=='playing'||!e.target.closest('[data-input]'))return;
    e.preventDefault();
    arena.setPointerCapture(e.pointerId);
    pointer(e);
  });
  arena.addEventListener('pointermove',e=>{
    if(arena.hasPointerCapture(e.pointerId) && phase==='playing')pointer(e);
  });
  function lift(e){
    const key=pointers.get(e.pointerId);
    pointers.delete(e.pointerId);
    if(key && !Array.from(pointers.values()).includes(key))release(key);
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])arena.addEventListener(event,lift);
  arena.addEventListener('contextmenu',e=>e.preventDefault());
  arena.addEventListener('click',e=>{
    const action=e.target.closest('[data-tool]')?.dataset.tool;
    switch(action) {
      case 'play':play();break;
      case 'restart':play(true);break;
      case 'pause':menu('paused');break;
      case 'exit':arena.close();break;
      case 'sound':muted=!muted;if(!muted)audio();tools();break;
      case 'controls':clearInput();manualControls=true;touch=!touch;controllers();break;
      case 'ship':case 'race':open(action);break;
    }
  });
  function autoPause() {if(arena.open && phase==='playing')menu('paused');}
  document.addEventListener('keydown',keyEvent);
  document.addEventListener('keyup',keyEvent);
  window.addEventListener('blur',autoPause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause();});
  arena.addEventListener('cancel',e=>{
    if(phase==='playing'){e.preventDefault();menu('paused');}
  });
  arena.addEventListener('close',()=>{
    if (arena.open) return;
    cancelAnimationFrame(frame);clearInput();phase=null;
    state=draw=copyView=scoreboards=null;
    arena.replaceChildren();
  });
  window.addEventListener('hashchange',()=>arena.close());
  return {render};
}
