// Tiny WebAudio synth: no audio files, just oscillator bleeps shaped per event — a cast whoosh,
// a plip when the lure lands, a rising nibble tick, the strike sting, reel clicks whose pitch
// tracks line tension, and a coin arpeggio when a catch is banked. M toggles mute.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx || muted) return ctx;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, { type = 'sine', gain = 0.12, slideTo = null, delay = 0 } = {}) {
    const ac = ensure();
    if (!ac || muted) return;
    if (ac.state === 'suspended') ac.resume();
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, { gain = 0.08, freq = 900, delay = 0 } = {}) {
    const ac = ensure();
    if (!ac || muted) return;
    if (ac.state === 'suspended') ac.resume();
    const t0 = ac.currentTime + delay;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const amp = ac.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(amp).connect(ac.destination);
    src.start(t0);
  }

  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    unlock() { ensure(); },
    cast() { noise(0.35, { gain: 0.05, freq: 1400 }); },
    splash(big = false) { noise(big ? 0.4 : 0.22, { gain: big ? 0.14 : 0.08, freq: big ? 500 : 750 }); tone(320, 0.18, { slideTo: 140, gain: 0.05 }); },
    nibble() { tone(880, 0.07, { type: 'triangle', gain: 0.07 }); },
    bite() { tone(660, 0.12, { type: 'square', gain: 0.06 }); tone(990, 0.16, { type: 'square', gain: 0.06, delay: 0.09 }); },
    strike(perfect) {
      tone(perfect ? 1180 : 740, 0.14, { type: 'triangle', gain: 0.12 });
      if (perfect) tone(1560, 0.2, { type: 'triangle', gain: 0.1, delay: 0.08 });
      noise(0.15, { gain: 0.06, freq: 1100 });
    },
    reelClick(tension01) { tone(500 + tension01 * 700, 0.03, { type: 'square', gain: 0.025 }); },
    surge() { tone(196, 0.3, { type: 'sawtooth', gain: 0.05, slideTo: 147 }); },
    snap() { noise(0.12, { gain: 0.16, freq: 2600 }); tone(1400, 0.25, { slideTo: 220, gain: 0.08 }); },
    escape() { tone(520, 0.35, { slideTo: 240, gain: 0.07, type: 'triangle' }); },
    caught() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, { type: 'triangle', gain: 0.1, delay: i * 0.09 })); },
    coin() { tone(1318, 0.1, { type: 'square', gain: 0.05 }); tone(1760, 0.18, { type: 'square', gain: 0.05, delay: 0.07 }); },
    buy() { tone(784, 0.12, { type: 'triangle', gain: 0.1 }); tone(1174, 0.2, { type: 'triangle', gain: 0.1, delay: 0.08 }); },
    denied() { tone(220, 0.16, { type: 'square', gain: 0.06 }); },
    dayEnd() { [392, 330, 262].forEach((f, i) => tone(f, 0.4, { type: 'triangle', gain: 0.09, delay: i * 0.22 })); },
  };
}
