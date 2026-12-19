// All game rules are local. The point balance is derived from completed missions and purchases.
const Game = (() => {
  const jobs = ['Distractor', 'Attack', 'Spy'];
  const hq = [
    ['Operation Nightfall', 'Recover a small game token from the living room and return it to base without making a sound.',
      'Give the all-clear with a silent hand signal.', 'Bring your team’s token back to base.'],
    ['Operation Echo', 'Turn the front door into a listening post. Recreate a secret rhythm from inside the house.',
      'Tap a short rhythm on your own notebook.', 'Repeat the rhythm with a pencil at base.'],
    ['Operation Firefly', 'Mark a trail from base to the back door with paper stars, then recover the constellation in reverse.',
      'Make a trail of stars on tables or chairs.', 'Collect the stars in reverse order.'],
    ['Operation Switch', 'Set up a pretend vault near the inside garage door. Swap two paper tokens and return to base.',
      'Draw a vault on paper and set it on a table.', 'Swap the tokens at the vault. Stay indoors.'],
    ['Operation Bluebird', 'Hide a blue paper bird in a shared room and lead the squad there using gestures alone.',
      'Set the bird among your toys and mime its location.', 'Find the bird and fly it back to HQ.'],
    ['Operation Eclipse', 'Create a miniature museum of toys. Have one agent rearrange the exhibit and uncover the changes.',
      'Rearrange the toys while the others look away.', 'Restore the original exhibit from memory.'],
    ['Operation Compass', 'Draw a map of an imaginary island in the living room. Use it to guide a teammate to the treasure.',
      'Mark a paper treasure’s location on your map.', 'Follow the map and retrieve the treasure.'],
    ['Operation Stardust', 'Invent a secret constellation using stickers on paper. Send its pattern to base without showing the page.',
      'Draw the pattern and describe it without pointing.', 'Rebuild the constellation from the clues.']
  ];
  const sides = {
    key: [
      ['The Golden Key', 'Draw a golden key on paper. Hide it among your own toys and retrieve it using just one clue.',
        'Place the paper key and give a single clue.', 'Recover the paper key and return it to HQ.'],
      ['Double Agent', 'Make two paper keys with one tiny difference. Work out which key fits the lock on a drawing.',
        'Draw the lock and both keys.', 'Choose the matching key and explain why.'],
      ['The Lost Vault', 'Build a vault from a shoebox and locate it using a three-line riddle.',
        'Write a riddle about the vault’s location.', 'Solve the riddle and deliver the paper key.']
    ],
    signal: [
      ['Radio Silence', 'Get a secret message across the room using only hand signals. No voices or written words.',
        'Mime a secret message using only your hands.', 'Act out the decoded message at base.'],
      ['Echo Chamber', 'Pass a rhythm from Distractor to Attack to Spy. Have Spy tap it back to the group.',
        'Make a rhythm for Attack to copy.', 'Repeat the rhythm for Spy.'],
      ['Signal Jam', 'Use a made-up word to send a message between rooms. Have Spy guess what it means.',
        'Invent the word and give one clue.', 'Deliver the coded message to Spy.']
    ],
    gate: [
      ['Perimeter Patrol', 'Look for secret symbols in the yard from the back door. With a grown-up, you can scout the yard together.',
        'Pick a shape to look for and mime it.', 'Find the shape and sketch its location.'],
      ['Front Door Drop', 'Deliver a paper message to a teammate at the front door checkpoint. Bring back their reply.',
        'Write a reply using only symbols.', 'Carry both messages between base and the checkpoint.'],
      ['Garage Outpost', 'Build a checkpoint on the house side of the garage door. Make a flag and get it back to HQ.',
        'Design a small paper flag.', 'Pick up the flag. Stay inside the house.']
    ]
  };
  const rewards = [
    {id:'music', title:'Spy Music', cost:1},
    {id:'signals', title:'Silent Signals', icon:'radio', cost:2, tier:'Rookie',
      text:'Agree on three signals before a mission. Try a flat palm for “freeze”, two fingers for “look”, and a thumbs-up for “all clear”. Have the other agents mirror a signal to confirm it.'},
    {id:'scan', title:'The Snapshot', icon:'eye', cost:4, tier:'Rookie',
      text:'Study a tray of game props for ten seconds. Turn away and call out the objects in order. Have a teammate remove one, then turn back and name the missing piece.'},
    {id:'relay', title:'The Echo Test', icon:'audio-lines', cost:7, tier:'Field agent',
      text:'For a perfect relay, send a short phrase in two parts. The receiver repeats each part back before you continue. Try adding a decoy word that everyone agrees to ignore.'},
    {id:'trail', title:'Invisible Map', icon:'footprints', cost:10, tier:'Field agent',
      text:'Pick a landmark at every turn of your pretend treasure route. Tell a story that connects the landmarks. To find your way back, tell the story in reverse.'},
    {id:'recall', title:'Memory Palace', icon:'lightbulb', cost:15, tier:'Elite',
      text:'Turn each clue into a ridiculous picture and place it on an imaginary walk through HQ. A red key might be a giant key eating a tomato on the sofa. Replay the walk to recall the clues in order.'},
    {id:'decoy', title:'The Double Bluff', icon:'binoculars', cost:20, tier:'Elite',
      text:'Design two trails of paper clues. Mark the real trail with a tiny repeated symbol. Give your team a riddle hinting at that symbol. See if they can explain why the other trail was a decoy.'}
  ];

  function initial() {
    return {
      agents:['Shadow', 'Echo', 'Viper'], history:[], custom:[], notes:[],
      active:null, remix:0, owned:[], volume:0.5
    };
  }

  function balance(state) {
    const earned = state.history.reduce((sum, mission) => sum + mission.points, 0);
    return earned - rewards.reduce((sum, item) => sum + (state.owned.includes(item.id) ? item.cost : 0), 0);
  }

  function unlock(state, id) {
    const item = rewards.find(item => item.id === id);
    if (!item || state.owned.includes(id) || item.cost > balance(state)) return false;
    state.owned.push(id);
    return true;
  }

  // Prefer a full rotation. For shared jobs, choose the fewest repeat assignments.
  function nextTeam(previous) {
    if (!previous) return [[0], [1], [2]];
    const orders = [[0,1,2], [1,2,0], [2,0,1], [0,2,1], [2,1,0], [1,0,2]];
    const preferred = previous.map((_, j) => previous[(j + 1) % 3][0]);
    const cost = order => order.reduce((total, agent, j) =>
      total + (previous[j].includes(agent) ? 4 : 0) + (agent === preferred[j] ? 0 : 1), 0);
    const best = orders.reduce((a, b) => cost(a) <= cost(b) ? a : b);
    return best.map(agent => [agent]);
  }

  function assignment(state, kind, custom) {
    const number = state.history.length + 1;
    const cycle = state.history.filter(m => m.kind === kind).length;
    const templates = sides[kind] || hq;
    const index = kind === 'hq' ? cycle + state.remix : cycle;
    const [title, objective, distract, attack] = templates[index % templates.length];
    const extra = {hq:0, key:0, signal:1, gate:2, custom:0}[kind];
    const level = (state.history[0]?.level || 0) + 1 + extra;
    const tier = Math.min(3, Math.floor((level - 1) / 2));
    const difficulty = ['Easy', 'Medium', 'Hard', 'Expert'][tier];
    // Alternate a longer recall task with a longer team signal.
    const details = Math.floor(level / 2) + 1;
    const signs = Math.ceil(level / 2);
    const tasks = [
      custom ? 'Create a diversion with a gesture or rhythm.' : distract,
      custom ? 'Carry out the main objective with the game props.' : attack,
      `Back at base, recall ${details === 1 ? 'one detail' : details + ' details'} about the scene without looking.`
    ];
    if (level >= 3) {
      tasks[0] += ` Finish with ${signs} hand signs.`;
      tasks[1] += ` Copy the hand signs${level >= 7 ? ' in reverse' : ' in order'}.`;
    }
    const team = nextTeam(state.history[0]?.team);
    return {
      kind, title:custom?.title ?? title, objective:custom?.objective ?? objective,
      art:custom?.art ?? (kind === 'hq' ? 'nightfall' : kind), customId:custom?.id,
      number, level, difficulty, tier, tasks, team, done:[false,false,false],
      minutes:5 + 2 * (level - 1), points:5 + level - 1
    };
  }

  function complete(state, id, now) {
    const mission = state.active;
    if (!mission || !mission.done.every(Boolean)) return false;
    const report = mission.report?.trim();
    if (report) {
      state.notes.unshift({id, title:mission.title, category:'Report', body:report, date:now});
    }
    // The vault owns the only copy so editing or deleting a report is effective.
    delete mission.report;
    state.history.unshift({...mission, agents:[...state.agents], date:now, id});
    if (mission.kind === 'custom') state.custom = state.custom.filter(m => m.id !== mission.customId);
    state.active = null;
    return true;
  }

  return {jobs, rewards, initial, balance, unlock, nextTeam, assignment, complete, variants:hq.length};
})();
if (typeof module !== 'undefined') module.exports = Game;
