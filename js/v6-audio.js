/* ADAPT 6.0 — Synthesized Web Audio Tactile Sound Pack (zero external audio files) */
(function () {
  const MUTE_KEY = 'adapt_v6_muted';
  let ctx = null;
  let droneOsc = null;
  let droneGain = null;

  function isMuted() {
    try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; }
  }

  function setMuted(val) {
    try { localStorage.setItem(MUTE_KEY, val ? '1' : '0'); } catch {}
    if (val) stopAmbient();
  }

  function getCtx() {
    if (isMuted()) return null;
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    } catch {
      return null;
    }
  }

  function tone(freq, duration, type = 'sine', gainPeak = 0.08, delay = 0) {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gainPeak, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function click() {
    tone(520, 0.07, 'triangle', 0.035);
  }

  function snap() {
    tone(360, 0.14, 'triangle', 0.06, 0);
    tone(720, 0.22, 'sine', 0.07, 0.045);
    tone(1080, 0.34, 'sine', 0.045, 0.09);
  }

  function chargeTick(pct) {
    const f = 220 + pct * 4.2;
    tone(f, 0.06, 'sine', 0.022);
  }

  function levelUp() {
    tone(261.63, 0.4, 'sine', 0.06, 0);
    tone(329.63, 0.45, 'sine', 0.06, 0.08);
    tone(392.0, 0.55, 'sine', 0.07, 0.16);
    tone(523.25, 0.75, 'triangle', 0.06, 0.26);
  }

  function toggleAmbient() {
    if (droneOsc) {
      stopAmbient();
      return false;
    }
    const c = getCtx();
    if (!c) return false;
    droneOsc = c.createOscillator();
    droneGain = c.createGain();
    const filter = c.createBiquadFilter();
    droneOsc.type = 'triangle';
    droneOsc.frequency.setValueAtTime(110, c.currentTime);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, c.currentTime);
    droneGain.gain.setValueAtTime(0.0001, c.currentTime);
    droneGain.gain.exponentialRampToValueAtTime(0.03, c.currentTime + 1.2);
    droneOsc.connect(filter);
    filter.connect(droneGain);
    droneGain.connect(c.destination);
    droneOsc.start();
    return true;
  }

  function stopAmbient() {
    if (droneOsc) {
      try {
        if (droneGain && ctx) {
          droneGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
        }
        droneOsc.stop(ctx ? ctx.currentTime + 0.35 : 0);
      } catch {}
      droneOsc = null;
      droneGain = null;
    }
  }

  window.ADAPT_V6_AUDIO = { isMuted, setMuted, click, snap, chargeTick, levelUp, toggleAmbient, stopAmbient };
})();
