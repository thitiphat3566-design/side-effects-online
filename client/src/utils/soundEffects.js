import { REACTIONS_BY_ID } from './reactionsData';

let sharedAudioCtx = null;
let cachedNoiseBuffer = null;
let userHasInteracted = false;
let globalUnlockBound = false;

function resumeContextSilently(ctx) {
  if (!ctx) return;
  if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
    ctx.resume().catch(() => {});
  }
}

function getAudioContext({ fromUserGesture = false } = {}) {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;

  if (fromUserGesture) {
    userHasInteracted = true;
  }

  // ป้องกันเบราว์เซอร์มือถือพ่น Console Warning หากมีเสียงจาก Socket ดังขึ้นก่อนผู้ใช้แตะหน้าจอครั้งแรก
  if (!sharedAudioCtx && !userHasInteracted) {
    return null;
  }

  try {
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    resumeContextSilently(sharedAudioCtx);
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

/**
 * ปลดล็อก Web Audio บนเบราว์เซอร์มือถือ (iOS Safari / Android Chrome) ทันทีเมื่อผู้ใช้แตะหน้าจอครั้งแรก
 * พร้อมเล่นคลื่นเงียบ 1 เฟรมเพื่อปลุกฮาร์ดแวร์เสียงของ iOS WebKit โดยไม่พ่น error ใน console
 */
export function unlockAudioEngine() {
  const ctx = getAudioContext({ fromUserGesture: true });
  if (!ctx) return;
  try {
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // ignore
  }
}

function bindGlobalAudioUnlockListeners() {
  if (typeof window === 'undefined' || globalUnlockBound) return;
  globalUnlockBound = true;

  const gestureEvents = ['pointerdown', 'touchstart', 'click', 'keydown'];

  const handleFirstGesture = () => {
    unlockAudioEngine();
    if (sharedAudioCtx && sharedAudioCtx.state === 'running') {
      gestureEvents.forEach((ev) =>
        window.removeEventListener(ev, handleFirstGesture, true)
      );
    }
  };

  gestureEvents.forEach((ev) =>
    window.addEventListener(ev, handleFirstGesture, { capture: true, passive: true })
  );

  // กู้คืนเสียงอัตโนมัติบน iOS / มือถือ เมื่อสลับแอปกลับมาหน้าเกม
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && sharedAudioCtx && userHasInteracted) {
      resumeContextSilently(sharedAudioCtx);
    }
  });
}

bindGlobalAudioUnlockListeners();

function getNoiseBuffer(ctx) {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const length = ctx.sampleRate * 1.2;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  cachedNoiseBuffer = buffer;
  return buffer;
}

function createBellChime(ctx, freq, startTime, duration, peakGain = 0.22) {
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();

  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(freq, startTime);

  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(freq * 2.01, startTime);

  const overtoneGain = ctx.createGain();
  overtoneGain.gain.setValueAtTime(0.28, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc1.connect(gain);
  osc2.connect(overtoneGain);
  overtoneGain.connect(gain);
  gain.connect(ctx.destination);

  osc1.start(startTime);
  osc2.start(startTime);
  osc1.stop(startTime + duration + 0.02);
  osc2.stop(startTime + duration + 0.02);
}

// ============================================================================
// GAMEPLAY SOUND EFFECTS (Web Audio API 100% — ไม่ใช้ไฟล์เสียงภายนอก)
// ============================================================================

/**
 * 1. เสียงสับ/จั่วการ์ด (Soft Paper Whoosh & Snap)
 */
export function playCardDrawSfx(soundEnabled = true) {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(850, now);
  filter.frequency.exponentialRampToValueAtTime(2700, now + 0.09);
  filter.Q.setValueAtTime(2.4, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.18, now + 0.022);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.12);

  // เสียงดีดขอบกระดาษเบาๆ
  const snapOsc = ctx.createOscillator();
  const snapGain = ctx.createGain();
  snapOsc.type = 'triangle';
  snapOsc.frequency.setValueAtTime(440, now + 0.03);
  snapOsc.frequency.exponentialRampToValueAtTime(170, now + 0.07);
  snapGain.gain.setValueAtTime(0.08, now + 0.03);
  snapGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);
  snapOsc.connect(snapGain);
  snapGain.connect(ctx.destination);
  snapOsc.start(now + 0.03);
  snapOsc.stop(now + 0.08);
}

/**
 * 2. เสียงวาง/ทิ้งการ์ดลงโต๊ะสักหลาด (Felt Card Flick)
 */
export function playCardDiscardSfx(soundEnabled = true) {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1900, now);
  filter.frequency.exponentialRampToValueAtTime(620, now + 0.085);
  filter.Q.setValueAtTime(1.8, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.16, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.095);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.1);
}

/**
 * 3. เสียงกินยาแปะรักษาโรค (Clinical Mint Chime & Stamp)
 */
export function playDrugChimeSfx(soundEnabled = true) {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  // เสียงประทับตราเบาๆ ตอนแปะยา
  const thud = ctx.createOscillator();
  const thudGain = ctx.createGain();
  thud.type = 'sine';
  thud.frequency.setValueAtTime(185, now);
  thud.frequency.exponentialRampToValueAtTime(68, now + 0.09);
  thudGain.gain.setValueAtTime(0.2, now);
  thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
  thud.connect(thudGain);
  thudGain.connect(ctx.destination);
  thud.start(now);
  thud.stop(now + 0.1);

  // เสียง Chime ใสสะอาด 2 โน้ต
  createBellChime(ctx, 659.25, now + 0.02, 0.24, 0.17); // E5
  createBellChime(ctx, 987.77, now + 0.11, 0.36, 0.2);  // B5
}

/**
 * 4. เสียงใช้จิตบำบัดรักษาหายขาด (Golden Healing Sparkle Chord)
 */
export function playTherapySparkleSfx(soundEnabled = true) {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const chord = [523.25, 659.25, 783.99, 987.77, 1318.51, 1567.98]; // Cmaj9 Golden Sparkle
  chord.forEach((freq, idx) => {
    createBellChime(ctx, freq, now + idx * 0.048, 0.46, 0.14);
  });
}

/**
 * 5. เสียงชีพจรหัวใจเต้น + สัญญาณมอนิเตอร์เบาๆ ช่วง Side Effect 10 วินาที
 */
export function playHeartbeatPulseSfx(soundEnabled = true, isUrgent = false) {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // เสียงหัวใจเต้นตุบ-ตุบ (Lub-Dub)
  const beats = isUrgent
    ? [
        { offset: 0, f1: 82, f2: 44, gain: 0.22 },
        { offset: 0.11, f1: 72, f2: 38, gain: 0.17 },
      ]
    : [
        { offset: 0, f1: 72, f2: 40, gain: 0.15 },
        { offset: 0.15, f1: 64, f2: 36, gain: 0.11 },
      ];

  for (const b of beats) {
    const t0 = now + b.offset;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(b.f1, t0);
    osc.frequency.exponentialRampToValueAtTime(b.f2, t0 + 0.11);

    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(b.gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.12);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.13);
  }

  // เสียงชีพจรมอนิเตอร์ห้องฉุกเฉินเบาๆ (ถี่และสูงขึ้นใน 3 วินาทีสุดท้าย)
  const beepOsc = ctx.createOscillator();
  const beepGain = ctx.createGain();
  beepOsc.type = 'sine';
  beepOsc.frequency.setValueAtTime(isUrgent ? 1046.5 : 880, now);
  beepGain.gain.setValueAtTime(0.0005, now);
  beepGain.gain.linearRampToValueAtTime(isUrgent ? 0.065 : 0.032, now + 0.01);
  beepGain.gain.exponentialRampToValueAtTime(0.0005, now + (isUrgent ? 0.075 : 0.06));
  beepOsc.connect(beepGain);
  beepGain.connect(ctx.destination);
  beepOsc.start(now);
  beepOsc.stop(now + 0.085);
}

/**
 * 6. เสียงกระแทกหนักๆ ตอนโดนยัดโรค อาการกำเริบ หรือดื้อยา (Heavy Dramatic Slam)
 */
export function playHeavyImpactSfx(soundEnabled = true) {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Sub-bass impact drop
  const sub = ctx.createOscillator();
  const subGain = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(165, now);
  sub.frequency.exponentialRampToValueAtTime(36, now + 0.24);
  subGain.gain.setValueAtTime(0.36, now);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
  sub.connect(subGain);
  subGain.connect(ctx.destination);
  sub.start(now);
  sub.stop(now + 0.27);

  // Noise crunch transient
  const crunch = ctx.createBufferSource();
  crunch.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1450, now);
  filter.frequency.exponentialRampToValueAtTime(190, now + 0.18);

  const crunchGain = ctx.createGain();
  crunchGain.gain.setValueAtTime(0.28, now);
  crunchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

  crunch.connect(filter);
  filter.connect(crunchGain);
  crunchGain.connect(ctx.destination);
  crunch.start(now);
  crunch.stop(now + 0.2);

  // Dark dissonance stinger chord
  [146.83, 207.65].forEach((freq) => {
    const stinger = ctx.createOscillator();
    const sg = ctx.createGain();
    stinger.type = 'sawtooth';
    stinger.frequency.setValueAtTime(freq, now);
    sg.gain.setValueAtTime(0.09, now);
    sg.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);
    stinger.connect(sg);
    sg.connect(ctx.destination);
    stinger.start(now);
    stinger.stop(now + 0.29);
  });
}

/**
 * 7. เสียงแฟนแฟร์ฉลองชัยชนะ (Victory Fanfare)
 */
export function playVictoryFanfareSfx(soundEnabled = true) {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const melody = [
    { freq: 523.25, start: 0.0, dur: 0.14, gain: 0.2 },   // C5
    { freq: 659.25, start: 0.13, dur: 0.14, gain: 0.2 },  // E5
    { freq: 783.99, start: 0.26, dur: 0.16, gain: 0.22 }, // G5
    { freq: 1046.5, start: 0.42, dur: 0.72, gain: 0.26 }, // C6!
  ];

  for (const n of melody) {
    const t0 = now + n.start;
    createBellChime(ctx, n.freq, t0, n.dur, n.gain);

    // เสียงเครื่องทองเหลืองประสานอุ่นๆ
    const brass = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const bg = ctx.createGain();
    brass.type = 'sawtooth';
    brass.frequency.setValueAtTime(n.freq * 0.5, t0);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1400, t0);

    bg.gain.setValueAtTime(0.001, t0);
    bg.gain.linearRampToValueAtTime(n.gain * 0.55, t0 + 0.02);
    bg.gain.exponentialRampToValueAtTime(0.0008, t0 + n.dur);

    brass.connect(lp);
    lp.connect(bg);
    bg.connect(ctx.destination);
    brass.start(t0);
    brass.stop(t0 + n.dur + 0.02);
  }
}

// ============================================================================
// TAUNT & REACTION SOUND EFFECTS (8 สติกเกอร์แซวเพื่อน)
// ============================================================================

function playHospitalDingDong(ctx) {
  const now = ctx.currentTime;
  createBellChime(ctx, 880, now, 0.22, 0.2);
  createBellChime(ctx, 987.77, now + 0.13, 0.22, 0.22);
  createBellChime(ctx, 659.25, now + 0.28, 0.65, 0.26);
}

function playSadTrombone(ctx) {
  const now = ctx.currentTime;
  const notes = [
    { freq: 293.66, start: 0.0, dur: 0.22 },
    { freq: 277.18, start: 0.24, dur: 0.22 },
    { freq: 261.63, start: 0.48, dur: 0.22 },
    { freq: 246.94, start: 0.72, dur: 0.68, slideTo: 215 },
  ];

  for (const n of notes) {
    const t0 = now + n.start;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(n.freq, t0);
    if (n.slideTo) {
      osc.frequency.linearRampToValueAtTime(n.slideTo, t0 + n.dur);
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(6.5, t0);
      lfoGain.gain.setValueAtTime(6, t0);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start(t0);
      lfo.stop(t0 + n.dur);
    }

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, t0);
    filter.frequency.linearRampToValueAtTime(580, t0 + n.dur);

    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.linearRampToValueAtTime(0.18, t0 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0008, t0 + n.dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t0);
    osc.stop(t0 + n.dur + 0.02);
  }
}

function playTremblingBeg(ctx) {
  const now = ctx.currentTime;
  const phrases = [
    { f1: 660, f2: 490, start: 0, dur: 0.34 },
    { f1: 580, f2: 392, start: 0.37, dur: 0.48 },
  ];

  for (const p of phrases) {
    const t0 = now + p.start;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(p.f1, t0);
    osc.frequency.exponentialRampToValueAtTime(p.f2, t0 + p.dur);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(13, t0);
    lfoGain.gain.setValueAtTime(16, t0);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.linearRampToValueAtTime(0.2, t0 + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0008, t0 + p.dur);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t0);
    lfo.start(t0);
    osc.stop(t0 + p.dur + 0.02);
    lfo.stop(t0 + p.dur + 0.02);
  }
}

function playClownHonk(ctx) {
  const now = ctx.currentTime;
  [0, 0.22].forEach((offset, idx) => {
    const t0 = now + offset;
    const dur = idx === 0 ? 0.16 : 0.24;
    const osc = ctx.createOscillator();
    const bandpass = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(325, t0);
    osc.frequency.linearRampToValueAtTime(265, t0 + dur * 0.55);
    osc.frequency.linearRampToValueAtTime(310, t0 + dur);

    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(920, t0);
    bandpass.Q.setValueAtTime(3.2, t0);

    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.linearRampToValueAtTime(0.32, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

    osc.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  });
}

function playDramaticDarkBell(ctx) {
  const now = ctx.currentTime;
  const partials = [
    { freq: 110, gain: 0.26, dur: 1.25 },
    { freq: 220, gain: 0.16, dur: 1.05 },
    { freq: 261.63, gain: 0.14, dur: 0.9 },
    { freq: 440, gain: 0.08, dur: 0.65 },
  ];

  for (const p of partials) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(p.freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(p.gain, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + p.dur);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + p.dur + 0.02);
  }
}

function playPillBottleRattle(ctx) {
  const now = ctx.currentTime;
  const noiseBuf = getNoiseBuffer(ctx);
  const hits = [0, 0.075, 0.15, 0.24, 0.315, 0.39, 0.48];

  hits.forEach((offset, idx) => {
    const t0 = now + offset;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2100 + (idx % 3) * 380, t0);
    filter.Q.setValueAtTime(6.5, t0);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.linearRampToValueAtTime(0.32, t0 + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.052);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    src.start(t0);
    src.stop(t0 + 0.06);
  });
}

function playFireWhipCrack(ctx) {
  const now = ctx.currentTime;
  const noiseBuf = getNoiseBuffer(ctx);

  const flameSrc = ctx.createBufferSource();
  flameSrc.buffer = noiseBuf;
  const flameFilter = ctx.createBiquadFilter();
  flameFilter.type = 'bandpass';
  flameFilter.frequency.setValueAtTime(160, now);
  flameFilter.frequency.exponentialRampToValueAtTime(780, now + 0.18);
  flameFilter.frequency.exponentialRampToValueAtTime(190, now + 0.45);
  flameFilter.Q.setValueAtTime(1.8, now);

  const flameGain = ctx.createGain();
  flameGain.gain.setValueAtTime(0.001, now);
  flameGain.gain.linearRampToValueAtTime(0.3, now + 0.12);
  flameGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

  flameSrc.connect(flameFilter);
  flameFilter.connect(flameGain);
  flameGain.connect(ctx.destination);
  flameSrc.start(now);
  flameSrc.stop(now + 0.5);

  const crackTime = now + 0.17;
  const crackSrc = ctx.createBufferSource();
  crackSrc.buffer = noiseBuf;
  const crackFilter = ctx.createBiquadFilter();
  crackFilter.type = 'highpass';
  crackFilter.frequency.setValueAtTime(1700, crackTime);

  const crackGain = ctx.createGain();
  crackGain.gain.setValueAtTime(0.001, crackTime);
  crackGain.gain.linearRampToValueAtTime(0.42, crackTime + 0.005);
  crackGain.gain.exponentialRampToValueAtTime(0.001, crackTime + 0.075);

  crackSrc.connect(crackFilter);
  crackFilter.connect(crackGain);
  crackGain.connect(ctx.destination);
  crackSrc.start(crackTime);
  crackSrc.stop(crackTime + 0.09);
}

function playFlexSparkle(ctx) {
  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
  notes.forEach((freq, idx) => {
    createBellChime(ctx, freq, now + idx * 0.055, 0.38, 0.15);
  });
}

function speakThaiReaction(text) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'th-TH';
    utterance.rate = 1.08;
    utterance.pitch = 1.05;
    utterance.volume = 0.95;

    const voices = window.speechSynthesis.getVoices?.() || [];
    const thaiVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('th'));
    if (thaiVoice) {
      utterance.voice = thaiVoice;
    }

    window.speechSynthesis.speak(utterance);
  } catch {
    // ignore speechSynthesis unsupported quirks
  }
}

export function playReactionAudio(reactionId, { soundEnabled = true, ttsEnabled = false } = {}) {
  if (!soundEnabled) return;

  const ctx = getAudioContext();
  if (ctx) {
    switch (reactionId) {
      case 'rx_med':
        playHospitalDingDong(ctx);
        break;
      case 'rx_laugh':
        playSadTrombone(ctx);
        break;
      case 'rx_beg':
        playTremblingBeg(ctx);
        break;
      case 'rx_quack':
        playClownHonk(ctx);
        break;
      case 'rx_rip':
        playDramaticDarkBell(ctx);
        break;
      case 'rx_need':
        playPillBottleRattle(ctx);
        break;
      case 'rx_threat':
        playFireWhipCrack(ctx);
        break;
      case 'rx_flex':
        playFlexSparkle(ctx);
        break;
      default:
        playHospitalDingDong(ctx);
    }
  }

  if (ttsEnabled) {
    const item = REACTIONS_BY_ID[reactionId];
    if (item?.text) {
      setTimeout(() => {
        speakThaiReaction(item.text);
      }, 160);
    }
  }
}
