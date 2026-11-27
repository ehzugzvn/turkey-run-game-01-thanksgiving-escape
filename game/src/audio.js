// audio.js — every sound is synthesized with the Web Audio API: oscillators
// and a noise buffer, no audio files and no network. The context is created
// lazily on the first user gesture (browsers block audio before that) and
// the M key (or the HUD button) mutes everything.
export function createAudio() {
  let context = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  // A tiny autumn music box: a slow plucked melody that loops while playing.
  const MELODY = [392, 330, 262, 330, 392, 494, 440, 392, 330, 262, 294, 330];

  function ensureContext() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(freq, duration, type, volume, when = 0, slideTo = null) {
    if (muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  function noiseBurst(duration, volume, lowpass = 1200) {
    if (muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
  }

  return {
    get muted() {
      return muted;
    },
    // Call from any key/click handler so the browser unlocks audio.
    unlock() {
      ensureContext();
    },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopMusic();
      return muted;
    },
    gobble() {
      // The turkey's nervous gobble: three quick descending clucks.
      tone(520, 0.09, 'square', 0.12, 0, 380);
      tone(470, 0.09, 'square', 0.12, 0.11, 340);
      tone(420, 0.12, 'square', 0.12, 0.22, 300);
    },
    corn() {
      tone(880, 0.08, 'sine', 0.14, 0, 1320);
      tone(1320, 0.1, 'sine', 0.1, 0.07);
    },
    dash() {
      noiseBurst(0.16, 0.18, 2400);
    },
    spotted() {
      // Rising alarm as the farmer notices the turkey.
      tone(330, 0.22, 'sawtooth', 0.1, 0, 660);
    },
    hurt() {
      tone(220, 0.25, 'sawtooth', 0.16, 0, 90);
      noiseBurst(0.2, 0.14, 900);
    },
    caught() {
      // A sad slide whistle down: the farmer has the turkey.
      tone(600, 0.7, 'triangle', 0.18, 0, 140);
      tone(300, 0.5, 'sawtooth', 0.08, 0.1, 90);
    },
    escaped() {
      // A little harvest fanfare.
      const notes = [262, 330, 392, 523, 659, 784];
      notes.forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.16, i * 0.11));
    },
    startMusic() {
      if (muted || musicTimer !== null) return;
      ensureContext();
      musicTimer = window.setInterval(() => {
        if (muted) return;
        const freq = MELODY[musicStep % MELODY.length];
        tone(freq, 0.5, 'triangle', 0.045);
        musicStep++;
      }, 460);
    },
    stopMusic() {
      if (musicTimer !== null) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    },
  };
}
