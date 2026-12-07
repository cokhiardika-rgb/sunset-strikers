// Tiny synthesized sounds (WebAudio, no audio files): a kick thump, a goal cheer
// chord and the full-time whistle. Everything is guarded: audio starts only after a
// user gesture, and a browser without WebAudio just plays silent.
export function createAudio() {
  let ctx = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  function tone(freq, at, dur, gain, type = 'sine') {
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0, ac.currentTime + at);
      g.gain.linearRampToValueAtTime(gain, ac.currentTime + at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(ac.currentTime + at);
      osc.stop(ac.currentTime + at + dur + 0.05);
    } catch {
      // Sound is garnish: a failed note never breaks the game.
    }
  }

  return {
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    },
    kick() {
      tone(160, 0, 0.12, 0.14, 'triangle');
    },
    goal() {
      tone(523, 0, 0.3, 0.1);
      tone(659, 0.1, 0.3, 0.1);
      tone(784, 0.2, 0.5, 0.12);
    },
    whistle() {
      tone(2200, 0, 0.25, 0.07, 'square');
      tone(2200, 0.3, 0.4, 0.07, 'square');
    },
  };
}
