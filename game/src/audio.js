// Emberfall Hollow — all sound is synthesized with WebAudio, no audio files.
// One clear job: every chop, howl, crackle and chirp the game makes.
export function createAudio() {
  const audio = {
    context: null,
    master: null,
    crackleTimer: 0,
    birdTimer: 4,
    enabled: true,
  };

  audio.unlock = function unlock() {
    if (audio.context) {
      if (audio.context.state === 'suspended') audio.context.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      audio.context = new Ctor();
      audio.master = audio.context.createGain();
      audio.master.gain.value = 0.35;
      audio.master.connect(audio.context.destination);
    } catch (err) {
      audio.context = null;
    }
  };

  function tone(freq, dur, type, vol, slideTo) {
    if (!audio.context || !audio.master) return;
    const now = audio.context.currentTime;
    const osc = audio.context.createOscillator();
    const gain = audio.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noiseBurst(dur, vol, filterFreq) {
    if (!audio.context || !audio.master) return;
    const now = audio.context.currentTime;
    const len = Math.max(1, Math.floor(audio.context.sampleRate * dur));
    const buffer = audio.context.createBuffer(1, len, audio.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const source = audio.context.createBufferSource();
    source.buffer = buffer;
    const filter = audio.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = audio.context.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.master);
    source.start(now);
  }

  audio.chop = function chop() {
    noiseBurst(0.09, 0.5, 900);
    tone(140, 0.08, 'triangle', 0.25, 70);
  };

  audio.pickup = function pickup() {
    tone(660, 0.09, 'sine', 0.22, 990);
  };

  audio.craft = function craft() {
    tone(330, 0.1, 'triangle', 0.25, 330);
    setTimeout(() => tone(495, 0.12, 'triangle', 0.25, 495), 90);
    setTimeout(() => tone(660, 0.16, 'triangle', 0.22, 660), 190);
  };

  audio.eat = function eat() {
    tone(420, 0.07, 'sine', 0.2, 300);
    setTimeout(() => tone(380, 0.08, 'sine', 0.18, 280), 110);
  };

  audio.hurt = function hurt() {
    tone(220, 0.18, 'sawtooth', 0.22, 90);
    noiseBurst(0.12, 0.3, 500);
  };

  audio.wolfDie = function wolfDie() {
    tone(300, 0.35, 'sawtooth', 0.18, 60);
  };

  audio.howl = function howl() {
    tone(520, 0.9, 'sine', 0.12, 780);
    setTimeout(() => tone(780, 0.7, 'sine', 0.09, 560), 850);
  };

  audio.fireLit = function fireLit() {
    noiseBurst(0.4, 0.35, 1400);
    tone(180, 0.3, 'triangle', 0.2, 320);
  };

  audio.cook = function cook() {
    noiseBurst(0.25, 0.3, 2400);
    tone(880, 0.12, 'sine', 0.12, 880);
  };

  audio.nightfall = function nightfall() {
    tone(196, 0.6, 'triangle', 0.16, 147);
    setTimeout(() => tone(147, 0.8, 'triangle', 0.14, 110), 500);
  };

  audio.dawn = function dawn() {
    tone(262, 0.4, 'triangle', 0.16, 262);
    setTimeout(() => tone(392, 0.5, 'triangle', 0.16, 392), 350);
  };

  audio.gameOver = function gameOver() {
    tone(330, 0.5, 'triangle', 0.2, 220);
    setTimeout(() => tone(220, 0.9, 'triangle', 0.18, 110), 450);
  };

  // Ambient bed: fire crackle pops near a lit fire, bird chirps by day.
  audio.updateAmbient = function updateAmbient(dt, isNight, nearFire, raining) {
    if (!audio.context) return;
    audio.crackleTimer -= dt;
    if (nearFire && audio.crackleTimer <= 0) {
      audio.crackleTimer = 0.12 + Math.random() * 0.5;
      noiseBurst(0.05, 0.1 + Math.random() * 0.12, 3000);
    }
    audio.birdTimer -= dt;
    if (!isNight && !raining && audio.birdTimer <= 0) {
      audio.birdTimer = 3 + Math.random() * 7;
      const base = 1800 + Math.random() * 1200;
      tone(base, 0.08, 'sine', 0.05, base * 1.3);
      setTimeout(() => tone(base * 1.15, 0.07, 'sine', 0.04, base), 120);
    }
  };

  return audio;
}
