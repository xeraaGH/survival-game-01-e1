// Ember Tide — sound: tiny synthesised blips, no audio files, no network.
// One file, one job: every sound the game makes, from one oscillator.

let ctx = null;

function audio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  gain.gain.setValueAtTime(vol, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export const sfx = {
  pickup() { tone(660, 0.09, 'sine', 0.12, 990); },
  gather() { tone(220, 0.12, 'triangle', 0.14, 160); },
  craft() { tone(392, 0.16, 'triangle', 0.14, 523); tone(523, 0.2, 'sine', 0.1, 784); },
  hit() { tone(140, 0.1, 'square', 0.12, 70); },
  hurt() { tone(180, 0.25, 'sawtooth', 0.14, 60); },
  fire() { tone(90, 0.5, 'sine', 0.05, 120); },
  night() { tone(110, 1.2, 'sine', 0.06, 55); tone(165, 1.2, 'sine', 0.04, 82); },
  click() { tone(520, 0.05, 'sine', 0.08); },
};
