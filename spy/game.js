// All game rules are local. The point balance is derived from completed missions and purchases.
const Game = (() => {
  const jobs = ['Distractor', 'Attack', 'Spy'];
  // Each assignment gives the three players different parts of the same stunt.
  // The last three fields belong to Distractor, Attack and Spy, in that order.
  const hq = [
    ['Operation Couch Raid', 'Sneak a cushion from the couch to HQ. If the lookout turns around, freeze!',
      'Do your best robot dance to distract the lookout.',
      'Move the cushion while the lookout faces away. Put it back after the raid.',
      'Play lookout. Turn around three times and call out anyone still moving.'],
    ['The Sock Switch', 'Swap two pairs of your own socks between rooms. Get both pairs home without dropping one.',
      'Carry an empty laundry basket as a decoy.',
      'Deliver one pair to each room, then switch them back.',
      'Check the colors at both stops and catch any mismatched pairs.'],
    ['Operation Penguin', 'Waddle across the living room with a rolled sock between your knees. Every agent gets a turn.',
      'Start the relay and try to keep a straight face.',
      'Take the sock for the middle stretch without using your hands to steady it.',
      'Waddle the last stretch and report how many times the sock fell.'],
    ['The Plush Rescue', 'Rescue a stuffed animal from the far end of the couch. Transport it on a pillow like royalty.',
      'Give a royal announcement to open the rescue route.',
      'Lift the stuffed animal onto the pillow and carry it to HQ.',
      'Walk alongside the rescue and call a stop if the passenger starts to slip.'],
    ['Laser Lockdown', 'Cross the room through an invisible laser maze. Freeze the instant you hear “zap.”',
      'Make laser sounds and throw in a few fake countdowns.',
      'Tiptoe to the far wall, touch it and get back to HQ.',
      'Call “zap” three times. Check that Attack freezes each time.'],
    ['The Hat Job', 'Sneak your own hat into another room. Switch who wears it twice before you get back.',
      'Pretend to be a fashion reporter and announce the first switch.',
      'Wear the hat into the next room and pass it to Spy.',
      'Wear it halfway back, then hand it to Distractor for the finish.'],
    ['Secret Delivery', 'Get a rolled sock across the room on a spoon. If it drops, restart at the last handoff.',
      'Carry the spoon to the first stop while humming a spy tune.',
      'Take the spoon to the second stop without touching the sock.',
      'Bring it home and report which handoff was trickiest.'],
    ['Operation Copycat', 'Sneak across the room in single file. Copy the leader’s every move before they turn around.',
      'Lead the line and mix funny poses into your walk.',
      'Copy the poses and pass them down the line.',
      'Match the last pose and call out any move the team missed.'],
    ['The Book Swap', 'Swap two of your books on a low shelf. Give the detective one chance to spot the switch.',
      'Keep the detective busy with a ten-second joke.',
      'Swap the books, then restore them after the guess.',
      'Study the shelf, look away and identify both books when you turn back.'],
    ['Silent Cargo', 'Move three empty plastic cups from the table to HQ without letting them clink together.',
      'Mime a noisy marching band while the team moves.',
      'Carry the cups one at a time and stack them at HQ.',
      'Listen for clinks and send any noisy cup back for another try.'],
    ['Operation Door Dash', 'Touch the inside of the front door, then the back door. Get back to HQ without saying a word.',
      'Signal which way to go using only your elbows.',
      'Lead the walk and tap both closed doors.',
      'Follow the team and report one thing you saw at each stop.'],
    ['The Double Drop', 'Deliver two toy packages to different rooms, then collect them in the opposite order.',
      'Mime the two destinations without naming them.',
      'Deliver the toys and retrieve the second one first.',
      'Check both deliveries and return the toys to their usual spots.']
  ];

  const sides = {
    key: [
      ['Board Game Heist', 'Pick a board game you can borrow, sneak it to HQ, then put it back.',
        'Act out a different board game as a decoy.',
        'Carry the closed box to HQ and return it to its spot.',
        'Pick a game within easy reach and check that the box lands back in the same place.'],
      ['The Sneaker Job', 'Grab one of your sneakers. Smuggle it to HQ in a pillowcase, then reunite the pair.',
        'Put on a fake shoe sale to cover the pickup.',
        'Carry the sneaker in a spare pillowcase and bring it back.',
        'Check whether it was the left or right shoe before the reveal.'],
      ['Toy Vault', 'Get three toys out of a toy bin and into HQ. Only one toy can travel at a time.',
        'Mime the next toy to collect.',
        'Retrieve the three toys one by one.',
        'Check every delivery against the clues and put the toys away.'],
      ['The Blanket Job', 'Take a folded blanket from the couch to HQ without letting a corner touch the floor.',
        'Lead a fake parade ahead of the cargo.',
        'Carry the folded blanket to HQ, then take it back.',
        'Watch the corners and call a stop if one slips.'],
      ['Operation Red', 'Collect three small red things from your toys and get them all back to their hiding spots.',
        'Show off a toy of a different color to throw the team off.',
        'Find three red toys and bring them to HQ.',
        'Remember where each toy came from and guide the return trip.'],
      ['The Card Caper', 'Sneak a single playing card from a deck your team can use. Get it to HQ without revealing its face.',
        'Perform a fake magic trick.',
        'Carry the top card face down to HQ, then return it.',
        'Peek at the card before pickup and name it just before the reveal.']
    ],
    signal: [
      ['Parent Boss Battle', 'Invite one parent to play the boss. You have 30 seconds to make them laugh without touching them.',
        'Open with your most ridiculous dance.',
        'Launch a silly-face attack from across the room.',
        'Count down from 30 and catch the first laugh.'],
      ['Statue Patrol', 'Ask a parent or teammate to guard the couch. Reach the couch and freeze every time the guard looks.',
        'Stand off to the side and make funny bird calls.',
        'Walk toward the couch when the guard turns away. Touch a cushion to win.',
        'Be the guard or help the parent spot anyone who moves.'],
      ['Dance Ambush', 'Challenge a willing parent or teammate to copy a ridiculous three-move dance.',
        'Start with the strangest move you can invent.',
        'Add two moves, then perform all three together.',
        'Watch the challenger and judge the replay.'],
      ['Sock Shootout', 'Challenge a parent who wants to play to a sock toss. Aim only at an empty laundry basket.',
        'Give the players funny nicknames and announce each turn.',
        'Take three throws from the same spot as the parent.',
        'Count baskets for each side and declare the winner.'],
      ['The Staring Duel', 'Face a willing challenger across the room. First player to smile loses the round. Best of three!',
        'Make goofy moves where both players can see you.',
        'Take on the challenger. Blinking is allowed.',
        'Watch for smiles and keep score.'],
      ['Mirror Match', 'Recruit a parent or teammate to be your mirror. See if you can trick them into moving the wrong way.',
        'Do a different move beside the leader as a decoy.',
        'Lead five slow moves, including a fake turn.',
        'Count how many moves the mirror gets right.']
    ],
    gate: [
      ['House Lap', 'Do one lap around the inside of the house as a team. Walk from HQ to the front door, past the couch and back.',
        'Lead the first stretch with a secret agent walk.',
        'Take the lead at the closed front door and guide everyone past the couch.',
        'Bring the team back to HQ and confirm all three agents made the lap.'],
      ['Back Door Relay', 'Pass a rolled sock from HQ to the inside of the back door and back. Every agent carries it.',
        'Start with a fake pass, then take the sock halfway.',
        'Carry it to the closed back door and hand it to Spy.',
        'Return the sock to HQ and name both agents who carried it.'],
      ['The Great Escape', 'Stage a pretend escape from the living room. Your finish line is the inside of the closed front door.',
        'Give a fake countdown, then signal the real start.',
        'Guide the crew to the finish line without speaking.',
        'Check that the whole team arrives and the door stays shut.'],
      ['Garage Checkpoint', 'Patrol the hallway on the house side of the garage door. Turn back at the closed door and regroup at HQ.',
        'Choose a funny password for the checkpoint.',
        'Lead the team to the door and give the password.',
        'Guard the indoor checkpoint and guide the return trip.'],
      ['Room Roulette', 'Visit three rooms in the order your teammate calls. Walk back through them in reverse.',
        'Choose three rooms on the same floor and call them out.',
        'Lead everyone through the three rooms in order.',
        'Remember the route and lead the crew back in reverse.'],
      ['The Midnight Loop', 'Walk a silent loop past the couch, a table and the front door. Keep the lights on and the door shut.',
        'Signal a fake turn followed by the real direction.',
        'Lead the silent loop and pause at each checkpoint.',
        'Listen for squeaky footsteps and report the quietest stretch.']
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
    const templates = sides[kind] || hq;
    // Older missions still count toward difficulty, but won't skip new assignments.
    const cycle = state.history.filter(m => m.kind === kind && templates.some(([name]) => name === m.title)).length;
    const index = kind === 'hq' ? cycle + state.remix : cycle;
    const [title, objective, distract, attack, spy] = templates[index % templates.length];
    const extra = {hq:0, key:0, signal:1, gate:2, custom:0}[kind];
    const level = (state.history[0]?.level || 0) + 1 + extra;
    const tier = Math.min(3, Math.floor((level - 1) / 2));
    const difficulty = ['Easy', 'Medium', 'Hard', 'Expert'][tier];
    const tasks = custom
      ? ['Start a diversion for the other agents.', 'Lead the main action and get the team back to HQ.', 'Check the objective and report the result.']
      : [distract, attack, spy];

    // Keep the first mission simple. Alternate recall and signal challenges after that.
    if (level >= 2) {
      tasks[2] += ` Recall ${Math.floor(level / 2) + 1} details at HQ.`;
    }
    if (level >= 3) {
      tasks[0] += ` Finish with ${Math.ceil(level / 2)} hand signs.`;
      tasks[1] += ` Copy the signs${level >= 7 ? ' in reverse' : ' in order'}.`;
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
