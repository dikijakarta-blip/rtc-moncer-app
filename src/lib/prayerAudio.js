let ctx = null;

export const unlockAudio = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    ctx = ctx || new AudioCtx();
    if (ctx.state === 'suspended') ctx.resume();
  } catch {
    ctx = null;
  }
};

const tone = (freq, start, duration, volume = 0.3) => {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  const at = ctx.currentTime + start;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(at);
  osc.stop(at + duration + 0.05);
};

export const playChime = () => {
  unlockAudio();
  if (!ctx) return;
  tone(880, 0, 0.35, 0.3);
  tone(1170, 0.18, 0.35, 0.25);
};

export const playAlarm = () => {
  unlockAudio();
  if (!ctx) return;
  [0, 0.6, 1.2].forEach((start) => {
    tone(880, start, 0.4, 0.4);
    tone(1175, start + 0.2, 0.35, 0.3);
  });
};

export const playAdhanChime = () => {
  unlockAudio();
  if (!ctx) return;
  [0, 0.55, 1.1, 1.65, 2.2].forEach((start) => tone(660, start, 0.5, 0.28));
};

export const playAudioUrl = (url) => {
  if (!url) return false;
  try {
    const audio = new Audio(url);
    audio.play().catch(() => {});
    return true;
  } catch {
    return false;
  }
};