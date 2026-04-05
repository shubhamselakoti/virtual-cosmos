let audioCtx = null;

function getCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function playTone(freq, type, duration, gainVal, fadeOut = true) {
  try {
    const ctx = getCtx();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(freq, ctx.currentTime);

    gainNode.gain.setValueAtTime(gainVal, ctx.currentTime);
    if (fadeOut) {
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    }

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + duration);
  } catch (e) {
    // Silently fail if audio not supported
  }
}

export function playProximityEnter() {
  // Rising gentle chime
  playTone(440, "sine", 0.3, 0.15);
  setTimeout(() => playTone(660, "sine", 0.4, 0.1), 80);
}

export function playProximityLeave() {
  // Descending soft tone
  playTone(660, "sine", 0.3, 0.1);
  setTimeout(() => playTone(330, "sine", 0.4, 0.08), 80);
}
