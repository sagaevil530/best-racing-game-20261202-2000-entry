// Amberline GP — sound: a small WebAudio synth for the engine, the skid
// and the race signals. One job: everything the player hears, made from
// oscillators and filtered noise, so the game ships no audio files.

export function makeAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineOsc2 = null;
  let engineGain = null;
  let skidSrc = null;
  let skidGain = null;
  let skidFilter = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc2 = ctx.createOscillator();
      engineOsc2.type = 'square';
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      const engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 900;
      engineOsc.connect(engineFilter);
      engineOsc2.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start();
      engineOsc2.start();
      // Skid: a loop of white noise through a band-pass, silent until a drift.
      const len = ctx.sampleRate;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      skidSrc = ctx.createBufferSource();
      skidSrc.buffer = buf;
      skidSrc.loop = true;
      skidFilter = ctx.createBiquadFilter();
      skidFilter.type = 'bandpass';
      skidFilter.frequency.value = 1100;
      skidFilter.Q.value = 0.8;
      skidGain = ctx.createGain();
      skidGain.gain.value = 0;
      skidSrc.connect(skidFilter);
      skidFilter.connect(skidGain);
      skidGain.connect(ctx.destination);
      skidSrc.start();
      return true;
    } catch {
      return false;
    }
  }

  /** Call from a user gesture (key press, click) so the browser allows sound. */
  function unlock() {
    if (ensure() && ctx.state === 'suspended') ctx.resume();
  }

  /** Engine pitch follows speed; called every frame while racing. */
  function engine(speedRatio, drifting, offTrack) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const rpm = 55 + speedRatio * 165 + (drifting ? 18 : 0);
    engineOsc.frequency.setTargetAtTime(rpm, t, 0.05);
    engineOsc2.frequency.setTargetAtTime(rpm * 0.5 + 3, t, 0.05);
    engineGain.gain.setTargetAtTime(offTrack ? 0.028 : 0.05, t, 0.08);
    skidGain.gain.setTargetAtTime(drifting ? 0.055 : 0, t, 0.06);
  }

  function silence() {
    if (!ctx) return;
    const t = ctx.currentTime;
    engineGain.gain.setTargetAtTime(0, t, 0.05);
    skidGain.gain.setTargetAtTime(0, t, 0.05);
  }

  function beep(freq, when, dur, vol) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, ctx.currentTime + when);
    gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + when + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + when + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + when);
    osc.stop(ctx.currentTime + when + dur + 0.05);
  }

  /** The countdown: three low beeps, then a high GO. */
  function countdownBeeps() {
    beep(440, 0, 0.16, 0.12);
    beep(440, 1, 0.16, 0.12);
    beep(440, 2, 0.16, 0.12);
    beep(880, 3, 0.4, 0.16);
  }

  /** A short fanfare arpeggio when the player finishes. */
  function fanfare() {
    [523, 659, 784, 1046].forEach((f, i) => beep(f, i * 0.13, 0.3, 0.14));
  }

  function toggleMute() {
    muted = !muted;
    if (muted) silence();
    return muted;
  }

  return { unlock, engine, silence, countdownBeeps, fanfare, toggleMute, isMuted: () => muted };
}
