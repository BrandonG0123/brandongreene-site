// The ball's sound: a soft felt-on-paper roll that follows its speed, and a dull
// knock when it bounces. Synthesised, quiet, and off until the reader turns it on.
// The choice is remembered; a browser only lets audio start after a click or key,
// so a remembered "on" starts at the reader's first one. Nothing is created before
// that, so a page that never asks for sound never opens an audio context.

const KEY = 'direction-c-sound';

const stored = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // storage blocked: just don't remember
  }
};
const store = (v) => {
  try {
    localStorage.setItem(KEY, v);
  } catch {}
};

export function createSound() {
  let ctx = null;
  let master, rollGain, rollFilter;
  let on = stored() === 'on';

  function start() {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);

    // Rolling: looped noise through a band-pass, louder and brighter with speed.
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      last = last * 0.96 + (Math.random() * 2 - 1) * 0.04; // brown-ish: felt, not hiss
      data[i] = last * 6;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    rollFilter = ctx.createBiquadFilter();
    rollFilter.type = 'bandpass';
    rollFilter.Q.value = 0.8;
    rollFilter.frequency.value = 300;
    rollGain = ctx.createGain();
    rollGain.gain.value = 0;
    noise.connect(rollFilter).connect(rollGain).connect(master);
    noise.start();
  }

  return {
    get on() {
      return on;
    },
    /** Called from a click, so the browser allows audio to start. */
    set(value) {
      on = value;
      store(on ? 'on' : 'off');
      if (on && !ctx) start();
      if (ctx) (on ? ctx.resume() : ctx.suspend()).catch(() => {});
    },
    /** Call from the reader's clicks, taps and keys: starts a remembered "on".
     *  A phone may create the context suspended on a touch that doesn't count as
     *  a gesture, so keep resuming until it actually runs. */
    unlock() {
      if (!on) return;
      if (!ctx) start();
      if (ctx.state !== 'running') ctx.resume().catch(() => {}); // refused: the next gesture tries again
    },
    get running() {
      return !!ctx && ctx.state === 'running';
    },
    roll(speed) {
      if (!on || !ctx) return;
      const k = Math.min(speed / 1000, 1);
      rollGain.gain.setTargetAtTime(k * 0.09, ctx.currentTime, 0.05);
      rollFilter.frequency.setTargetAtTime(220 + k * 700, ctx.currentTime, 0.05);
    },
    bounce(impact) {
      if (!on || !ctx) return;
      const k = Math.min(impact / 1200, 1);
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.12);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05 + k * 0.2, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(g).connect(master);
      osc.start(t);
      osc.stop(t + 0.2);
    },
  };
}
