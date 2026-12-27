/* ADAPT 9.0 — Offline Synthesized Ambient Focus Sound Mixer (zero external audio files) */
(function () {
  let ctx = null;
  let nodes = null;
  const levels = { drone: 0, rain: 0, pulse: 0 };

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function ensureNodes() {
    const c = ensureCtx();
    if (!c) return null;
    if (nodes) return nodes;

    // 1. Warm Drone (low filtered triangle)
    const droneOsc = c.createOscillator();
    const droneFilter = c.createBiquadFilter();
    const droneGain = c.createGain();
    droneOsc.type = 'triangle';
    droneOsc.frequency.value = 110;
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 260;
    droneGain.gain.value = 0;
    droneOsc.connect(droneFilter).connect(droneGain).connect(c.destination);
    droneOsc.start();

    // 2. Soft Rain (looped filtered white noise buffer)
    const bufSize = c.sampleRate * 2;
    const buf = c.createBuffer(1, bufSize, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i += 1) data[i] = (Math.random() * 2 - 1) * 0.6;
    const rainSrc = c.createBufferSource();
    rainSrc.buffer = buf;
    rainSrc.loop = true;
    const rainFilter = c.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 950;
    rainFilter.Q.value = 0.6;
    const rainGain = c.createGain();
    rainGain.gain.value = 0;
    rainSrc.connect(rainFilter).connect(rainGain).connect(c.destination);
    rainSrc.start();

    // 3. Subtle Pulse (soft binaural-style hum)
    const pulseOsc = c.createOscillator();
    const pulseLfo = c.createOscillator();
    const pulseLfoGain = c.createGain();
    const pulseGain = c.createGain();
    pulseOsc.type = 'sine';
    pulseOsc.frequency.value = 174;
    pulseLfo.frequency.value = 0.35;
    pulseLfoGain.gain.value = 0.012;
    pulseGain.gain.value = 0;
    pulseLfo.connect(pulseLfoGain).connect(pulseGain.gain);
    pulseOsc.connect(pulseGain).connect(c.destination);
    pulseOsc.start();
    pulseLfo.start();

    nodes = { droneGain, rainGain, pulseGain };
    return nodes;
  }

  function setChannel(name, value) {
    const v = Math.max(0, Math.min(1, Number(value) || 0));
    levels[name] = v;
    if (v === 0 && !nodes) return;
    const n = ensureNodes();
    if (!n || !ctx) return;
    const peak = name === 'rain' ? 0.08 : name === 'drone' ? 0.055 : 0.032;
    const target = v * peak;
    if (name === 'drone') n.droneGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
    if (name === 'rain') n.rainGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
    if (name === 'pulse') n.pulseGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
  }

  function getLevels() {
    return { ...levels };
  }

  function stopAll() {
    setChannel('drone', 0);
    setChannel('rain', 0);
    setChannel('pulse', 0);
  }

  window.ADAPT_V9_MIXER = { setChannel, getLevels, stopAll };
})();
