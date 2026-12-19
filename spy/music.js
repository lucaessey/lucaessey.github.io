// Original 16-bar loop. Synthesize once on demand so it works offline, even from index.html.
const Soundtrack = (() => {
  let context, output, source, buffer;
  let paused = true;
  function compose(rate) {
    const step = 60 / 122 / 4;
    const track = new Float32Array(Math.round(rate * step * 256));
    const tau = Math.PI * 2;
    const sin = Math.sin;
    const exp = Math.exp;

    function note(at, length, midi, voice, gain) {
      const start = Math.round(at * step * rate);
      const duration = step * length;
      const omega = tau * 440 * 2 ** ((midi - 69) / 12);
      let previous = 0;
      for (let i = 0; i < rate * duration; i++) {
        const t = i / rate;
        const p = t * omega;
        let sound;
        switch (voice) {
          case 'bass':
            sound = exp(-4.5*t) * (sin(p) + 0.55*sin(2*p) + 0.24*sin(3*p) + 0.23*sin(5*p)*exp(-23*t));
            break;
          case 'guitar':
            sound = exp(-6*t) * (sin(p + 1.7 * exp(-10*t)*sin(2*p)) + 0.55*sin(2.005*p) + 0.24*sin(4*p));
            break;
          case 'brass':
            sound = (1-exp(-80*t)) * exp(-2.6*t) * (sin(p + 1.25*sin(p)) + 0.46*sin(1.007*p) + 0.32*sin(3*p));
            break;
          case 'kick':
            sound = sin(tau * (48*t + 2.8*(1-exp(-47*t)))) * exp(-17*t);
            break;
          default: {
            const noise = Math.random()*2-1;
            sound = voice === 'hat' ? (noise-previous)*exp(-53*t)
              : (noise + previous + 0.5*sin(p))*exp(-24*t);
            previous = noise;
          }
        }
        const envelope = Math.min(1, t*550, (duration-t)*55);
        track[(start + i) % track.length] += sound * gain * envelope;
      }
    }

    const bass = [[0,0,2.5],[3,0,0.8],[4,12,1.6],[6,0,1.35],[8,3,1.8],[10,0,1.5],[12,7,1.2],[14,6,0.8],[15,5,0.9]];
    const hook = [
      [[2,76,1.4],[5,79,1.8],[8,78,3.5],[14,71,1.5]],
      [[0,74,3],[6,73,1.5],[10,70,1],[12,71,3]],
      [[0,72,3.6],[5,76,0.9],[7,79,1.6],[10,78,3]],
      [[2,75,1.5],[4,71,1.4],[7,66,1.4],[10,69,2.5]]
    ];
    for (let bar=0; bar<16; bar++) {
      const b = bar * 16;
      const root = [40,40,36,35][bar%4];
      for (const [off, pitch, len] of bass) note(b+off, len, root+pitch, 'bass', 0.25);
      for (const off of [0,6,10]) note(b+off, 2, 0, 'kick', off ? 0.2 : 0.36);
      for (let i=0; i<16; i+=2) note(b+i, 0.9, 0, 'hat', i%4 ? 0.074 : 0.034);
      for (const off of [4,12]) note(b+off, 1.5, 53, 'snare', 0.12);
      if (bar%4 === 3) {
        for (const off of [13,14,15]) note(b+off, 1, 52, 'snare', 0.065);
      }
      if (bar >= 2) {
        for (const off of [3,11]) {
          for (const pitch of [12,19,bar%4 === 3 ? 22 : 23,bar%4 === 0 ? 27 : 28]) {
            note(b+off, 1.5, root+pitch, 'guitar', 0.056);
          }
        }
      }
      if (bar >= 4 && bar < 8 || bar >= 12) {
        for (const [off, pitch, len] of hook[bar%4]) {
          note(b+off, len, pitch, bar < 8 ? 'guitar' : 'brass', 0.135);
          note(b+off+3, len, pitch, 'guitar', 0.036);
        }
      } else if (bar >= 8 || bar === 3) {
        for (const off of [0,7,10]) {
          for (const pitch of [19,24,27]) note(b+off, off === 10 ? 4 : 1.6, root+pitch, 'brass', 0.066);
        }
      }
    }
    return track.map(value => Math.tanh(value*1.35));
  }

  function setVolume(level) {
    if (output) output.gain.setTargetAtTime(level, context.currentTime, 0.018);
  }

  async function toggle(level) {
    if (!paused) {
      await context.suspend();
      paused = true;
      return;
    }
    if (!context) {
      context = new AudioContext();
      output = context.createGain();
      output.connect(context.destination);
      output.gain.value = level;
    }
    await context.resume();
    paused = false;
    if (source) return;
    if (!buffer) {
      const samples = compose(32000);
      buffer = context.createBuffer(1, samples.length, 32000);
      buffer.copyToChannel(samples, 0);
    }
    source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(output);
    source.start();
  }
  return {toggle, setVolume, get playing() { return !paused; }};
})();
