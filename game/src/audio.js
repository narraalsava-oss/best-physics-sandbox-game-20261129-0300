// TUMBLEWORKS sounds: tiny synthesised effects on WebAudio, no audio files.
// Everything is an oscillator or a burst of filtered noise, so the game
// stays silent until the player first clicks (browsers demand a gesture).
export function createAudio() {
  return { ctx: null, muted: false };
}

function ensure(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audio.ctx = new Ctx();
  } catch {
    audio.ctx = null;
  }
  return audio.ctx;
}

function tone(audio, freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
  if (audio.muted) return;
  const ctx = ensure(audio);
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

function noise(audio, dur, vol = 0.2, low = 400) {
  if (audio.muted) return;
  const ctx = ensure(audio);
  if (!ctx) return;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = low;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
}

export const sfx = {
  click(audio) {
    tone(audio, 660, 0.06, 'square', 0.05);
  },
  place(audio) {
    tone(audio, 180, 0.09, 'sine', 0.16, 90);
    noise(audio, 0.05, 0.08, 900);
  },
  denied(audio) {
    tone(audio, 140, 0.12, 'square', 0.07, 90);
  },
  snap(audio) {
    noise(audio, 0.14, 0.22, 2400);
    tone(audio, 320, 0.08, 'triangle', 0.1, 140);
  },
  boom(audio) {
    tone(audio, 90, 0.5, 'sine', 0.3, 30);
    noise(audio, 0.45, 0.3, 500);
  },
  bounce(audio) {
    tone(audio, 220, 0.07, 'sine', 0.06, 160);
  },
  win(audio) {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => {
      setTimeout(() => tone(audio, f, 0.22, 'triangle', 0.12), i * 110);
    });
  },
};
