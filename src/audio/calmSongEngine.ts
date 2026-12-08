import type {
  ChordStep,
  LyricSection,
  MixerSettings,
  MusicalArrangement,
  RhythmStyle,
  SectionVocalClip,
} from '../types/song';

export interface ChordTimelineEntry {
  symbol: string;
  startSec: number;
  endSec: number;
  sectionLabel: string;
  sectionId: string | null;
  energy: 'intro' | 'verse' | 'chorus' | 'interlude' | 'outro';
  chord: ChordStep;
  barIndexInSection: number;
}

export interface SectionTimelineEntry {
  sectionId: string | null;
  label: string;
  energy: 'intro' | 'verse' | 'chorus' | 'interlude' | 'outro';
  startSec: number;
  endSec: number;
}

export interface ComputedSongPlan {
  totalDurationSec: number;
  barDurationSec: number;
  beatSec: number;
  beatsPerBar: number;
  chordTimeline: ChordTimelineEntry[];
  sectionTimeline: SectionTimelineEntry[];
  vocalPlacements: Array<{
    sectionId: string;
    startSec: number;
    durationSec: number;
  }>;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function getBeatsPerBar(arrangement: MusicalArrangement): number {
  if (arrangement.timeSignature === '3/4') return 3;
  if (arrangement.timeSignature === '6/8') return 3; // 6 eighth notes = 3 quarter beats (2 dotted-quarter pulses)
  return 4;
}

/**
 * Shared noise buffer for crisp soft brushes, rimshots, and shakers.
 */
function createNoiseBuffer(ctx: BaseAudioContext, seconds = 1.5): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 424242;
  for (let i = 0; i < length; i++) {
    seed = (seed * 16807) % 2147483647;
    data[i] = (seed / 2147483647) * 2 - 1;
  }
  return buffer;
}

/**
 * Warm stereo acoustic hall reverb impulse response.
 */
function createWarmReverbBuffer(
  ctx: BaseAudioContext,
  durationSec = 2.4,
  decay = 2.7
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const impulse = ctx.createBuffer(2, length, sampleRate);

  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    let lpState = 0;
    let seed = channel === 0 ? 1337 : 7919;

    for (let i = 0; i < length; i++) {
      seed = (seed * 16807) % 2147483647;
      const white = (seed / 2147483647) * 2 - 1;
      lpState = lpState * 0.76 + white * 0.24;
      const env = Math.pow(1 - i / length, decay);
      const preFade = Math.min(1, i / (sampleRate * 0.02));
      data[i] = lpState * env * preFade * 0.52;
    }
  }
  return impulse;
}

/* ==================== ACOUSTIC PERCUSSION ==================== */

function triggerSoftKick(
  ctx: BaseAudioContext,
  dest: AudioNode,
  startTime: number,
  velocity = 0.8
) {
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(118, startTime);
  osc.frequency.exponentialRampToValueAtTime(46, startTime + 0.095);

  const gain = ctx.createGain();
  const peak = 0.42 * velocity;
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peak, startTime + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.28);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 180;

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  osc.start(startTime);
  osc.stop(startTime + 0.32);
}

function triggerBrushSnare(
  ctx: BaseAudioContext,
  noiseBuffer: AudioBuffer,
  dest: AudioNode,
  startTime: number,
  velocity = 0.65
) {
  // Soft brush noise sweep
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;

  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 1850;
  band.Q.value = 0.9;

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.0001, startTime);
  noiseGain.gain.linearRampToValueAtTime(0.16 * velocity, startTime + 0.014);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.19);

  noise.connect(band);
  band.connect(noiseGain);
  noiseGain.connect(dest);
  noise.start(startTime, (startTime * 13) % 0.6, 0.22);

  // Subtle warm shell body
  const body = ctx.createOscillator();
  body.type = 'triangle';
  body.frequency.setValueAtTime(185, startTime);
  body.frequency.exponentialRampToValueAtTime(125, startTime + 0.07);

  const bodyGain = ctx.createGain();
  bodyGain.gain.setValueAtTime(0.0001, startTime);
  bodyGain.gain.linearRampToValueAtTime(0.09 * velocity, startTime + 0.006);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.09);

  body.connect(bodyGain);
  bodyGain.connect(dest);
  body.start(startTime);
  body.stop(startTime + 0.11);
}

function triggerRimClick(
  ctx: BaseAudioContext,
  noiseBuffer: AudioBuffer,
  dest: AudioNode,
  startTime: number,
  velocity = 0.7
) {
  // Woody Bossa / acoustic cross-stick
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1280, startTime);
  osc.frequency.exponentialRampToValueAtTime(640, startTime + 0.025);

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1150;
  bp.Q.value = 2.4;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(0.18 * velocity, startTime + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.055);

  osc.connect(bp);
  bp.connect(gain);
  gain.connect(dest);
  osc.start(startTime);
  osc.stop(startTime + 0.07);

  // Tiny stick transient
  const click = ctx.createBufferSource();
  click.buffer = noiseBuffer;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 2200;
  const cGain = ctx.createGain();
  cGain.gain.setValueAtTime(0.08 * velocity, startTime);
  cGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.022);
  click.connect(hp);
  hp.connect(cGain);
  cGain.connect(dest);
  click.start(startTime, 0.1, 0.03);
}

function triggerShaker(
  ctx: BaseAudioContext,
  noiseBuffer: AudioBuffer,
  dest: AudioNode,
  startTime: number,
  velocity = 0.45
) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;

  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 5400;

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 10500;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(0.075 * velocity, startTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.065);

  src.connect(hp);
  hp.connect(lp);
  lp.connect(gain);
  gain.connect(dest);

  src.start(startTime, (startTime * 7) % 0.7, 0.08);
}

/* ==================== MELODIC & HARMONIC INSTRUMENTS ==================== */

function triggerGrooveBass(
  ctx: BaseAudioContext,
  dest: AudioNode,
  midi: number,
  startTime: number,
  duration: number,
  velocity = 0.8
) {
  const freq = midiToFreq(midi);
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, startTime);

  const warm = ctx.createOscillator();
  warm.type = 'triangle';
  warm.frequency.setValueAtTime(freq, startTime);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(340, startTime);
  filter.frequency.exponentialRampToValueAtTime(175, startTime + Math.min(0.45, duration));

  const warmGain = ctx.createGain();
  warmGain.gain.value = 0.35;

  const gain = ctx.createGain();
  const peak = 0.24 * velocity;
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peak, startTime + 0.025);
  gain.gain.exponentialRampToValueAtTime(peak * 0.65, startTime + Math.min(0.35, duration * 0.6));
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration + 0.08);

  osc.connect(filter);
  warm.connect(warmGain);
  warmGain.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  osc.start(startTime);
  warm.start(startTime);
  const stopAt = startTime + duration + 0.12;
  osc.stop(stopAt);
  warm.stop(stopAt);
}

function triggerFeltPianoNote(
  ctx: BaseAudioContext,
  dest: AudioNode,
  midi: number,
  startTime: number,
  duration: number,
  velocity = 0.75
) {
  const freq = midiToFreq(midi);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(
    Math.min(2800, freq * (2.9 + velocity * 1.4)),
    startTime
  );
  filter.frequency.exponentialRampToValueAtTime(
    Math.max(260, freq * 1.3),
    startTime + Math.min(duration, 1.8)
  );

  const osc1 = ctx.createOscillator();
  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(freq, startTime);

  const osc2 = ctx.createOscillator();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(freq * 2, startTime);

  const osc2Gain = ctx.createGain();
  osc2Gain.gain.value = 0.15;

  const sub = ctx.createOscillator();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(freq, startTime);

  const subGain = ctx.createGain();
  subGain.gain.value = 0.6;

  const gain = ctx.createGain();
  const peak = 0.155 * velocity;
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peak, startTime + 0.016);
  gain.gain.exponentialRampToValueAtTime(peak * 0.42, startTime + 0.32);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc1.connect(filter);
  osc2.connect(osc2Gain);
  osc2Gain.connect(filter);
  sub.connect(subGain);
  subGain.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  osc1.start(startTime);
  osc2.start(startTime);
  sub.start(startTime);
  const stopAt = startTime + duration + 0.06;
  osc1.stop(stopAt);
  osc2.stop(stopAt);
  sub.stop(stopAt);
}

/**
 * Warm Rhodes electric piano (Lo-Fi & Bossa signature warmth).
 */
function triggerRhodesChord(
  ctx: BaseAudioContext,
  dest: AudioNode,
  midiNotes: number[],
  startTime: number,
  duration: number,
  velocity = 0.72
) {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1650, startTime);
  filter.frequency.exponentialRampToValueAtTime(620, startTime + Math.min(1.6, duration));

  const chordGain = ctx.createGain();
  const peak = (0.14 * velocity) / Math.sqrt(Math.max(1, midiNotes.length));
  chordGain.gain.setValueAtTime(0.0001, startTime);
  chordGain.gain.linearRampToValueAtTime(peak, startTime + 0.015);
  chordGain.gain.exponentialRampToValueAtTime(peak * 0.55, startTime + 0.35);
  chordGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration + 0.12);

  filter.connect(chordGain);
  chordGain.connect(dest);

  for (const midi of midiNotes) {
    const freq = midiToFreq(midi);
    const fund = ctx.createOscillator();
    fund.type = 'sine';
    fund.frequency.setValueAtTime(freq, startTime);

    // Classic Rhodes bell tine transient
    const tine = ctx.createOscillator();
    tine.type = 'sine';
    tine.frequency.setValueAtTime(freq * 4, startTime);
    const tineGain = ctx.createGain();
    tineGain.gain.setValueAtTime(0.14, startTime);
    tineGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.14);

    fund.connect(filter);
    tine.connect(tineGain);
    tineGain.connect(filter);

    fund.start(startTime);
    tine.start(startTime);
    fund.stop(startTime + duration + 0.16);
    tine.stop(startTime + 0.18);
  }
}

/**
 * Acoustic guitar single pluck or staggered chord strum.
 */
function triggerGuitarString(
  ctx: BaseAudioContext,
  dest: AudioNode,
  midi: number,
  startTime: number,
  duration: number,
  velocity = 0.7
) {
  const freq = midiToFreq(midi);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(3100, freq * 5.6), startTime);
  filter.frequency.exponentialRampToValueAtTime(
    Math.max(290, freq * 1.45),
    startTime + 0.42
  );
  filter.Q.value = 1.1;

  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq * 1.003, startTime);
  osc.frequency.exponentialRampToValueAtTime(freq, startTime + 0.028);

  const over = ctx.createOscillator();
  over.type = 'sine';
  over.frequency.setValueAtTime(freq * 2, startTime);
  const overGain = ctx.createGain();
  overGain.gain.setValueAtTime(0.24, startTime);
  overGain.gain.exponentialRampToValueAtTime(0.008, startTime + 0.3);

  const gain = ctx.createGain();
  const peak = 0.135 * velocity;
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peak, startTime + 0.009);
  gain.gain.exponentialRampToValueAtTime(peak * 0.35, startTime + 0.25);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(filter);
  over.connect(overGain);
  overGain.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  osc.start(startTime);
  over.start(startTime);
  const stopAt = startTime + duration + 0.05;
  osc.stop(stopAt);
  over.stop(stopAt);
}

function triggerGuitarStrum(
  ctx: BaseAudioContext,
  dest: AudioNode,
  midiNotes: number[],
  startTime: number,
  duration: number,
  velocity = 0.7,
  direction: 'down' | 'up' = 'down'
) {
  const ordered = direction === 'down' ? midiNotes : [...midiNotes].reverse();
  const spread = direction === 'down' ? 0.017 : 0.012;
  ordered.forEach((midi, idx) => {
    triggerGuitarString(
      ctx,
      dest,
      midi,
      startTime + idx * spread,
      duration,
      velocity * (direction === 'down' ? 0.92 - idx * 0.05 : 0.72)
    );
  });
}

/**
 * Warm string / choir harmonic pad for chorus lift and depth.
 */
function triggerWarmPadChord(
  ctx: BaseAudioContext,
  dest: AudioNode,
  midiNotes: number[],
  startTime: number,
  duration: number,
  intensity = 0.8
) {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(580, startTime);
  filter.Q.value = 0.85;

  const gain = ctx.createGain();
  const attack = Math.min(1.0, duration * 0.32);
  const release = Math.min(1.2, duration * 0.35);
  const peak = 0.055 * intensity * (4 / Math.max(3, midiNotes.length));

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peak, startTime + attack);
  gain.gain.setValueAtTime(
    peak,
    Math.max(startTime + attack, startTime + duration - release)
  );
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration + 0.25);

  filter.connect(gain);
  gain.connect(dest);

  for (const midi of midiNotes) {
    const freq = midiToFreq(midi);
    for (const detune of [-4, 4]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, startTime);
      osc.detune.setValueAtTime(detune, startTime);
      osc.connect(filter);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.32);
    }
  }
}

/**
 * Expressive singing lead melody voice (warm flute/acoustic lead with gentle vibrato).
 */
function triggerLeadMelodyNote(
  ctx: BaseAudioContext,
  dest: AudioNode,
  midi: number,
  startTime: number,
  duration: number,
  velocity = 0.7
) {
  const freq = midiToFreq(midi);

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, startTime);

  const color = ctx.createOscillator();
  color.type = 'triangle';
  color.frequency.setValueAtTime(freq, startTime);

  // Subtle lyrical vibrato entering gently
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 5.2;
  const lfoGain = ctx.createGain();
  lfoGain.gain.setValueAtTime(0, startTime);
  lfoGain.gain.linearRampToValueAtTime(freq * 0.0055, startTime + 0.22);
  lfo.connect(lfoGain);
  lfoGain.connect(osc.frequency);
  lfoGain.connect(color.frequency);

  const colorGain = ctx.createGain();
  colorGain.gain.value = 0.24;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1850;

  const gain = ctx.createGain();
  const peak = 0.13 * velocity;
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peak, startTime + 0.055);
  gain.gain.setValueAtTime(peak * 0.82, startTime + Math.max(0.08, duration * 0.7));
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration + 0.08);

  osc.connect(filter);
  color.connect(colorGain);
  colorGain.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  osc.start(startTime);
  color.start(startTime);
  lfo.start(startTime);
  const stopAt = startTime + duration + 0.14;
  osc.stop(stopAt);
  color.stop(stopAt);
  lfo.stop(stopAt);
}

/* ==================== RHYTHM BAR SCHEDULER ==================== */

function scheduleRhythmBar(
  ctx: BaseAudioContext,
  noiseBuffer: AudioBuffer,
  rhythmDest: AudioNode,
  harmonyDest: AudioNode,
  melodyDest: AudioNode,
  rhythm: RhythmStyle,
  entry: ChordTimelineEntry,
  beatSec: number,
  beatsPerBar: number,
  offsetSec: number,
  baseStartTime: number,
  hasVocalPlaying: boolean
) {
  const chord = entry.chord;
  const barStart = entry.startSec;
  const barLen = entry.endSec - entry.startSec;
  const isChorus = entry.energy === 'chorus';
  const isIntro = entry.energy === 'intro';
  const isInterlude = entry.energy === 'interlude';
  const isOutro = entry.energy === 'outro';
  const isFinalBar = isOutro && entry.barIndexInSection >= 1;

  const toCtxTime = (songSec: number) =>
    songSec >= offsetSec - 0.015 ? baseStartTime + Math.max(0, songSec - offsetSec) : null;

  const dyn = isChorus ? 1.05 : isInterlude ? 0.95 : isOutro ? 0.7 : 0.86;
  const rootMidi = chord.bassMidi;
  const fifthMidi = rootMidi + 7 <= 54 ? rootMidi + 7 : rootMidi - 5;

  // Sustained harmonic pad bed (stronger on chorus & interludes)
  const padStart = toCtxTime(barStart);
  if (padStart !== null) {
    const padLevel = isChorus ? 1.0 : isInterlude ? 0.85 : isIntro ? 0.65 : 0.55;
    triggerWarmPadChord(
      ctx,
      harmonyDest,
      chord.padMidi,
      padStart,
      barLen + (isFinalBar ? 1.2 : 0.25),
      padLevel * dyn
    );
  }

  /* ---- 1. BALADA ACÚSTICA (4/4) ---- */
  if (rhythm === 'balada-acustica') {
    // Groove: Kick + Brush/Rim + Shaker
    if (!isFinalBar) {
      const kickBeats = isChorus ? [0, 1.5, 2.5] : isIntro ? [0] : [0, 2.5];
      for (const b of kickBeats) {
        const t = toCtxTime(barStart + b * beatSec);
        if (t !== null) triggerSoftKick(ctx, rhythmDest, t, 0.78 * dyn);
      }
      if (!isIntro) {
        for (const b of [1, 3]) {
          const t = toCtxTime(barStart + b * beatSec);
          if (t !== null) {
            if (isChorus) triggerBrushSnare(ctx, noiseBuffer, rhythmDest, t, 0.72 * dyn);
            else triggerRimClick(ctx, noiseBuffer, rhythmDest, t, 0.62 * dyn);
          }
        }
      }
      for (let e = 0; e < 8; e++) {
        if (isIntro && e % 2 === 1) continue;
        const t = toCtxTime(barStart + e * (beatSec / 2));
        if (t !== null) {
          triggerShaker(ctx, noiseBuffer, rhythmDest, t, (e % 2 === 0 ? 0.5 : 0.3) * dyn);
        }
      }
    }

    // Bass groove locked to kick
    const bassPattern: Array<[number, number, number]> = isChorus
      ? [
          [0, rootMidi, beatSec * 1.4],
          [1.5, fifthMidi, beatSec * 0.9],
          [2.5, rootMidi, beatSec * 1.4],
        ]
      : [
          [0, rootMidi, beatSec * 2.3],
          [2.5, fifthMidi, beatSec * 1.3],
        ];
    for (const [b, m, dur] of bassPattern) {
      const t = toCtxTime(barStart + b * beatSec);
      if (t !== null) triggerGrooveBass(ctx, rhythmDest, m, t, dur, 0.85 * dyn);
    }

    // Acoustic guitar strumming (classic ballad D - - D U - U D U)
    const strumNotes = [chord.bassMidi + 12, ...chord.padMidi];
    const strums: Array<[number, 'down' | 'up', number]> = isFinalBar
      ? [[0, 'down', 0.85]]
      : isChorus
        ? [
            [0, 'down', 0.95],
            [1.5, 'down', 0.68],
            [2, 'up', 0.58],
            [2.5, 'down', 0.78],
            [3, 'up', 0.6],
            [3.5, 'down', 0.72],
          ]
        : [
            [0, 'down', 0.85],
            [1.5, 'up', 0.52],
            [2.5, 'down', 0.7],
            [3.5, 'up', 0.52],
          ];
    for (const [b, dir, vel] of strums) {
      const t = toCtxTime(barStart + b * beatSec);
      if (t !== null) {
        triggerGuitarStrum(ctx, harmonyDest, strumNotes, t, beatSec * 1.3, vel * dyn, dir);
      }
    }
  }

  /* ---- 2. VALS SERENO (3/4) ---- */
  else if (rhythm === 'vals-sereno') {
    if (!isFinalBar) {
      const t1 = toCtxTime(barStart);
      if (t1 !== null) triggerSoftKick(ctx, rhythmDest, t1, 0.72 * dyn);
      if (!isIntro) {
        for (const b of [1, 2]) {
          const t = toCtxTime(barStart + b * beatSec);
          if (t !== null) {
            triggerBrushSnare(ctx, noiseBuffer, rhythmDest, t, (b === 1 ? 0.58 : 0.44) * dyn);
          }
        }
      }
      for (let e = 0; e < 6; e++) {
        const t = toCtxTime(barStart + e * (beatSec / 2));
        if (t !== null) triggerShaker(ctx, noiseBuffer, rhythmDest, t, (e === 0 ? 0.45 : 0.25) * dyn);
      }
    }

    // Waltz bass on beat 1
    const tBass = toCtxTime(barStart);
    if (tBass !== null) {
      triggerGrooveBass(ctx, rhythmDest, rootMidi, tBass, beatSec * 2.6, 0.88 * dyn);
    }

    // Classic 3/4 Piano (Beat 1: root octave, Beats 2 & 3: warm chord voicings)
    const tP1 = toCtxTime(barStart);
    if (tP1 !== null) {
      triggerFeltPianoNote(ctx, harmonyDest, rootMidi + 12, tP1, beatSec * 2.4, 0.85 * dyn);
    }
    if (!isFinalBar) {
      for (const b of [1, 2]) {
        const t = toCtxTime(barStart + b * beatSec);
        if (t !== null) {
          chord.padMidi.slice(0, 3).forEach((m, idx) => {
            triggerFeltPianoNote(
              ctx,
              harmonyDest,
              m + (isChorus ? 12 : 0),
              t + idx * 0.012,
              beatSec * 0.95,
              (b === 1 ? 0.72 : 0.56) * dyn
            );
          });
        }
      }
    } else if (tP1 !== null) {
      chord.padMidi.forEach((m, idx) =>
        triggerFeltPianoNote(ctx, harmonyDest, m, tP1 + idx * 0.03, beatSec * 2.8, 0.7)
      );
    }
  }

  /* ---- 3. BOSSA SUAVE (4/4) ---- */
  else if (rhythm === 'bossa-suave') {
    const isEvenBar = entry.barIndexInSection % 2 === 0;
    if (!isFinalBar) {
      // Classic Brazilian heartbeat kick: 1, 1.75, 3, 3.75
      for (const b of [0, 0.75, 2, 2.75]) {
        const t = toCtxTime(barStart + b * beatSec);
        if (t !== null) {
          triggerSoftKick(ctx, rhythmDest, t, (b % 2 === 0 ? 0.72 : 0.45) * dyn);
        }
      }
      // Classic 2-bar Bossa Nova cross-stick clave
      const claveBeats = isEvenBar ? [0, 1.5, 3] : [1, 2.5];
      for (const b of claveBeats) {
        const t = toCtxTime(barStart + b * beatSec);
        if (t !== null) triggerRimClick(ctx, noiseBuffer, rhythmDest, t, 0.74 * dyn);
      }
      // Crisp eighth-note shaker groove
      for (let e = 0; e < 8; e++) {
        const t = toCtxTime(barStart + e * (beatSec / 2));
        if (t !== null) {
          triggerShaker(ctx, noiseBuffer, rhythmDest, t, (e % 2 === 0 ? 0.55 : 0.34) * dyn);
        }
      }
    }

    // Authentic Bossa bass (Root on 1, Fifth on 3)
    const tB1 = toCtxTime(barStart);
    if (tB1 !== null) triggerGrooveBass(ctx, rhythmDest, rootMidi, tB1, beatSec * 1.7, 0.88 * dyn);
    if (!isFinalBar) {
      const tB2 = toCtxTime(barStart + 2 * beatSec);
      if (tB2 !== null) triggerGrooveBass(ctx, rhythmDest, fifthMidi, tB2, beatSec * 1.7, 0.78 * dyn);
    }

    // Syncopated Nylon Guitar + Rhodes Bossa Comping
    const compBeats = isFinalBar ? [0] : isEvenBar ? [0, 1.5, 2.5, 3.5] : [0.5, 2, 3];
    for (const b of compBeats) {
      const t = toCtxTime(barStart + b * beatSec);
      if (t !== null) {
        triggerGuitarStrum(
          ctx,
          harmonyDest,
          chord.padMidi,
          t,
          beatSec * 0.95,
          0.74 * dyn,
          'down'
        );
      }
    }
    const tRhodes = toCtxTime(barStart);
    if (tRhodes !== null) {
      triggerRhodesChord(ctx, harmonyDest, chord.padMidi, tRhodes, barLen * 0.85, 0.62 * dyn);
    }
  }

  /* ---- 4. LO-FI CONTEMPLATIVO (4/4) ---- */
  else if (rhythm === 'lofi-contemplativo') {
    if (!isFinalBar) {
      // Laid-back chill beat: kick on 1 & 2.75 (with gentle swing), mellow snare on 2 & 4
      for (const b of isChorus ? [0, 1.75, 2.75] : [0, 2.75]) {
        const t = toCtxTime(barStart + b * beatSec);
        if (t !== null) triggerSoftKick(ctx, rhythmDest, t, 0.88 * dyn);
      }
      if (!isIntro) {
        for (const b of [1, 3]) {
          const t = toCtxTime(barStart + b * beatSec);
          if (t !== null) triggerBrushSnare(ctx, noiseBuffer, rhythmDest, t, 0.76 * dyn);
        }
      }
      for (let e = 0; e < 8; e++) {
        // Subtle lo-fi swing on off-beats
        const swing = e % 2 === 1 ? 0.035 : 0;
        const t = toCtxTime(barStart + e * (beatSec / 2) + swing);
        if (t !== null) {
          triggerShaker(ctx, noiseBuffer, rhythmDest, t, (e % 2 === 0 ? 0.42 : 0.26) * dyn);
        }
      }
    }

    // Deep warm sub-bass groove
    const tSub1 = toCtxTime(barStart);
    if (tSub1 !== null) triggerGrooveBass(ctx, rhythmDest, rootMidi, tSub1, beatSec * 2.4, 0.92 * dyn);
    if (!isFinalBar) {
      const tSub2 = toCtxTime(barStart + 2.75 * beatSec);
      if (tSub2 !== null) triggerGrooveBass(ctx, rhythmDest, fifthMidi, tSub2, beatSec * 1.1, 0.76 * dyn);
    }

    // Lush Rhodes electric piano chords + mellow guitar plucks
    const tRh1 = toCtxTime(barStart);
    if (tRh1 !== null) {
      triggerRhodesChord(ctx, harmonyDest, chord.padMidi, tRh1, beatSec * 2.4, 0.9 * dyn);
    }
    if (!isFinalBar) {
      const tRh2 = toCtxTime(barStart + 2.5 * beatSec);
      if (tRh2 !== null) {
        triggerRhodesChord(ctx, harmonyDest, chord.padMidi, tRh2, beatSec * 1.4, 0.65 * dyn);
      }
      chord.arpeggioMidi.slice(0, 4).forEach((m, idx) => {
        const t = toCtxTime(barStart + (idx * 0.75 + 0.5) * beatSec);
        if (t !== null) triggerGuitarString(ctx, harmonyDest, m, t, beatSec * 1.1, 0.48 * dyn);
      });
    }
  }

  /* ---- 5. FOLK DE PAZ (6/8) ---- */
  else if (rhythm === 'folk-adoracion') {
    const eighth = beatSec / 2; // 6 eighths per bar
    if (!isFinalBar) {
      // Swaying 6/8 heartbeat: Kick on 1 (and 3 on chorus), soft snare/rim on 4
      const tK1 = toCtxTime(barStart);
      if (tK1 !== null) triggerSoftKick(ctx, rhythmDest, tK1, 0.82 * dyn);
      if (isChorus) {
        const tK3 = toCtxTime(barStart + 2 * eighth);
        if (tK3 !== null) triggerSoftKick(ctx, rhythmDest, tK3, 0.45 * dyn);
      }
      if (!isIntro) {
        const tS4 = toCtxTime(barStart + 3 * eighth);
        if (tS4 !== null) {
          if (isChorus) triggerBrushSnare(ctx, noiseBuffer, rhythmDest, tS4, 0.74 * dyn);
          else triggerRimClick(ctx, noiseBuffer, rhythmDest, tS4, 0.64 * dyn);
        }
      }
      for (let e = 0; e < 6; e++) {
        const t = toCtxTime(barStart + e * eighth);
        if (t !== null) {
          const accent = e === 0 || e === 3 ? 0.52 : 0.28;
          triggerShaker(ctx, noiseBuffer, rhythmDest, t, accent * dyn);
        }
      }
    }

    // Bass on pulse 1 & pulse 4
    const tB1 = toCtxTime(barStart);
    if (tB1 !== null) triggerGrooveBass(ctx, rhythmDest, rootMidi, tB1, eighth * 3, 0.88 * dyn);
    if (!isFinalBar) {
      const tB4 = toCtxTime(barStart + 3 * eighth);
      if (tB4 !== null) triggerGrooveBass(ctx, rhythmDest, fifthMidi, tB4, eighth * 2.8, 0.72 * dyn);
    }

    // Rolling 6/8 acoustic guitar picking + chorus strums
    if (isChorus && !isFinalBar) {
      const strumNotes = [rootMidi + 12, ...chord.padMidi];
      for (const [e, dir, vel] of [
        [0, 'down', 0.92],
        [2, 'up', 0.55],
        [3, 'down', 0.84],
        [5, 'up', 0.58],
      ] as Array<[number, 'down' | 'up', number]>) {
        const t = toCtxTime(barStart + e * eighth);
        if (t !== null) {
          triggerGuitarStrum(ctx, harmonyDest, strumNotes, t, eighth * 2.5, vel * dyn, dir);
        }
      }
    } else {
      for (let e = 0; e < (isFinalBar ? 3 : 6); e++) {
        const t = toCtxTime(barStart + e * eighth);
        if (t !== null) {
          const m = chord.arpeggioMidi[e % chord.arpeggioMidi.length];
          triggerGuitarString(ctx, harmonyDest, m, t, eighth * 3.2, (e % 3 === 0 ? 0.84 : 0.62) * dyn);
        }
      }
    }
  }

  /* ---- 6. PIANO Y CUERDAS CLÁSICO (4/4) ---- */
  else {
    if (!isFinalBar) {
      const tK1 = toCtxTime(barStart);
      if (tK1 !== null) triggerSoftKick(ctx, rhythmDest, tK1, 0.58 * dyn);
      if (isChorus) {
        const tS3 = toCtxTime(barStart + 2 * beatSec);
        if (tS3 !== null) triggerBrushSnare(ctx, noiseBuffer, rhythmDest, tS3, 0.52 * dyn);
      }
    }

    const tCello = toCtxTime(barStart);
    if (tCello !== null) {
      triggerGrooveBass(ctx, rhythmDest, rootMidi, tCello, barLen * 0.92, 0.84 * dyn);
    }

    // Expressive rolling piano accompaniment (8 eighth-note pattern)
    const steps = isFinalBar ? 4 : 8;
    for (let s = 0; s < steps; s++) {
      const t = toCtxTime(barStart + s * (beatSec / 2));
      if (t !== null) {
        const m = chord.arpeggioMidi[s % chord.arpeggioMidi.length];
        const vel = s === 0 ? 0.92 : s === 4 ? 0.8 : 0.62;
        triggerFeltPianoNote(ctx, harmonyDest, m, t, beatSec * 1.9, vel * dyn);
      }
    }
  }

  /* ---- EXPRESSIVE LEAD MELODY HOOK ---- */
  // Prominent on Intro, Interlude, Outro, and Instrumental mode; warm gentle counter-melody behind vocals
  const melodyStrength = !hasVocalPlaying
    ? 0.95
    : isIntro || isInterlude || isOutro
      ? 0.92
      : isChorus
        ? 0.52
        : 0.34;

  const melNotes = chord.melodyMidi.slice(0, beatsPerBar === 3 ? 3 : 4);
  const beatSlots =
    beatsPerBar === 3 ? [0, 1.5, 2.25] : [0, 1, 2, 3];

  melNotes.forEach((melMidi, mIdx) => {
    if (isFinalBar && mIdx > 0) return;
    const slot = beatSlots[mIdx] ?? mIdx;
    const t = toCtxTime(barStart + slot * beatSec);
    if (t === null) return;
    const noteDur = isFinalBar
      ? beatSec * (beatsPerBar - 0.3)
      : beatSec * (mIdx === melNotes.length - 1 ? 1.25 : 0.95);
    triggerLeadMelodyNote(
      ctx,
      melodyDest,
      melMidi,
      t,
      noteDur,
      melodyStrength * dyn
    );
  });
}

/* ==================== SONG STRUCTURE PLANNER ==================== */

export function buildSongPlan(
  arrangement: MusicalArrangement,
  sections: LyricSection[],
  vocalClips: SectionVocalClip[]
): ComputedSongPlan {
  const safeBpm = Math.max(58, Math.min(88, arrangement.bpm));
  const beatSec = 60 / safeBpm;
  const beatsPerBar = getBeatsPerBar(arrangement);
  const barDurationSec = beatSec * beatsPerBar;

  const clipMap = new Map<string, SectionVocalClip>();
  for (const clip of vocalClips) {
    clipMap.set(clip.sectionId, clip);
  }

  const chordTimeline: ChordTimelineEntry[] = [];
  const sectionTimeline: SectionTimelineEntry[] = [];
  const vocalPlacements: Array<{
    sectionId: string;
    startSec: number;
    durationSec: number;
  }> = [];

  let cursorSec = 0;

  const appendMusicalBlock = (
    label: string,
    sectionId: string | null,
    energy: 'intro' | 'verse' | 'chorus' | 'interlude' | 'outro',
    bars: number,
    chords: ChordStep[]
  ) => {
    const startSec = cursorSec;
    for (let i = 0; i < bars; i++) {
      const chord = chords[i % chords.length];
      chordTimeline.push({
        symbol: chord.symbol,
        startSec: cursorSec,
        endSec: cursorSec + barDurationSec,
        sectionLabel: label,
        sectionId,
        energy,
        chord,
        barIndexInSection: i,
      });
      cursorSec += barDurationSec;
    }
    sectionTimeline.push({
      sectionId,
      label,
      energy,
      startSec,
      endSec: cursorSec,
    });
    return startSec;
  };

  // 1. Intro (2 bars establishing rhythm & melody)
  appendMusicalBlock('Intro', null, 'intro', 2, arrangement.verseChords);

  // 2. Lyric sections aligned strictly to bar boundaries
  let insertedInterlude = false;
  sections.forEach((section, idx) => {
    const isChorus =
      section.label.toLowerCase().includes('estribillo') ||
      section.dynamic === 'elevado';
    const clip = clipMap.get(section.id);

    // Determine musical bar count (always multiples of 2 bars so chord cycles resolve cleanly)
    let barsNeeded = 4;
    if (clip) {
      const rawBars = Math.ceil((clip.durationSec + 0.65) / barDurationSec);
      barsNeeded = Math.max(4, rawBars % 2 === 0 ? rawBars : rawBars + 1);
    } else {
      barsNeeded = isChorus ? 4 : 4;
    }

    const sectionStart = appendMusicalBlock(
      section.label,
      section.id,
      isChorus ? 'chorus' : 'verse',
      barsNeeded,
      isChorus ? arrangement.chorusChords : arrangement.verseChords
    );

    if (clip) {
      vocalPlacements.push({
        sectionId: section.id,
        startSec: sectionStart + 0.08,
        durationSec: clip.durationSec,
      });
    }

    // Add a melodic 2-bar instrumental interlude after the first chorus if more sections follow
    if (isChorus && !insertedInterlude && idx < sections.length - 1) {
      insertedInterlude = true;
      appendMusicalBlock(
        'Interludio musical',
        null,
        'interlude',
        2,
        arrangement.chorusChords
      );
    }
  });

  // 3. Peaceful resolving Outro (2 bars)
  appendMusicalBlock('Final instrumental', null, 'outro', 2, arrangement.verseChords);

  return {
    totalDurationSec: cursorSec,
    barDurationSec,
    beatSec,
    beatsPerBar,
    chordTimeline,
    sectionTimeline,
    vocalPlacements,
  };
}

/* ==================== AUDIO GRAPH & STUDIO VOCAL CHAIN ==================== */

interface ScheduledBuses {
  vocalGain: GainNode;
  rhythmGain: GainNode;
  harmonyGain: GainNode;
  melodyGain: GainNode;
  reverbSend: GainNode;
  masterGain: GainNode;
  analyser?: AnalyserNode;
}

function scheduleFullSongGraph(
  ctx: BaseAudioContext,
  arrangement: MusicalArrangement,
  decodedVocals: Map<string, AudioBuffer>,
  plan: ComputedSongPlan,
  mixer: MixerSettings,
  offsetSec: number,
  baseStartTime: number,
  includeAnalyser: boolean
): ScheduledBuses {
  const noiseBuffer = createNoiseBuffer(ctx, 1.5);

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -13;
  compressor.knee.value = 16;
  compressor.ratio.value = 3.2;
  compressor.attack.value = 0.012;
  compressor.release.value = 0.22;

  const masterGain = ctx.createGain();
  masterGain.gain.value = 0.94;

  const rhythmGain = ctx.createGain();
  rhythmGain.gain.value = mixer.rhythmVolume;

  const harmonyGain = ctx.createGain();
  harmonyGain.gain.value = mixer.harmonyVolume;

  const melodyGain = ctx.createGain();
  melodyGain.gain.value = mixer.melodyVolume;

  const vocalGain = ctx.createGain();
  vocalGain.gain.value = mixer.vocalVolume;

  // Shared acoustic hall reverb
  const reverb = ctx.createConvolver();
  reverb.buffer = createWarmReverbBuffer(ctx, 2.4, 2.7);

  const reverbSend = ctx.createGain();
  reverbSend.gain.value = mixer.reverbAmount * 0.52;

  const rhythmReverbSend = ctx.createGain();
  rhythmReverbSend.gain.value = 0.16;

  // Studio Vocal Chain: EQ + subtle tempo-synced echo + warm reverb glue
  const vocalHP = ctx.createBiquadFilter();
  vocalHP.type = 'highpass';
  vocalHP.frequency.value = 100;

  const vocalBody = ctx.createBiquadFilter();
  vocalBody.type = 'peaking';
  vocalBody.frequency.value = 250;
  vocalBody.Q.value = 1.0;
  vocalBody.gain.value = 1.8;

  const vocalPresence = ctx.createBiquadFilter();
  vocalPresence.type = 'peaking';
  vocalPresence.frequency.value = 3100;
  vocalPresence.Q.value = 1.2;
  vocalPresence.gain.value = 2.6;

  const vocalAir = ctx.createBiquadFilter();
  vocalAir.type = 'lowpass';
  vocalAir.frequency.value = 8800;

  // Subtle tempo-synced dotted-eighth echo for musical integration
  const vocalDelay = ctx.createDelay(2.0);
  vocalDelay.delayTime.value = Math.min(1.2, plan.beatSec * 0.75);
  const vocalDelayFilter = ctx.createBiquadFilter();
  vocalDelayFilter.type = 'lowpass';
  vocalDelayFilter.frequency.value = 2200;
  const vocalDelayWet = ctx.createGain();
  vocalDelayWet.gain.value = 0.16;
  const vocalDelayFeedback = ctx.createGain();
  vocalDelayFeedback.gain.value = 0.22;

  const vocalReverbSend = ctx.createGain();
  vocalReverbSend.gain.value = 0.32;

  // Connect buses
  rhythmGain.connect(compressor);
  rhythmGain.connect(rhythmReverbSend);
  rhythmReverbSend.connect(reverbSend);

  harmonyGain.connect(compressor);
  harmonyGain.connect(reverbSend);

  melodyGain.connect(compressor);
  melodyGain.connect(reverbSend);

  vocalHP.connect(vocalBody);
  vocalBody.connect(vocalPresence);
  vocalPresence.connect(vocalAir);
  vocalAir.connect(vocalGain);

  vocalGain.connect(compressor);
  vocalGain.connect(vocalReverbSend);
  vocalReverbSend.connect(reverbSend);

  vocalGain.connect(vocalDelay);
  vocalDelay.connect(vocalDelayFilter);
  vocalDelayFilter.connect(vocalDelayWet);
  vocalDelayWet.connect(compressor);
  vocalDelayFilter.connect(vocalDelayFeedback);
  vocalDelayFeedback.connect(vocalDelay);

  reverbSend.connect(reverb);
  reverb.connect(compressor);

  let analyser: AnalyserNode | undefined;
  if (includeAnalyser) {
    analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.84;
    compressor.connect(masterGain);
    masterGain.connect(analyser);
    analyser.connect(ctx.destination);
  } else {
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);
  }

  // Schedule each bar-aligned vocal clip
  for (const placement of plan.vocalPlacements) {
    const buf = decodedVocals.get(placement.sectionId);
    if (!buf) continue;
    const clipEnd = placement.startSec + buf.duration;
    if (offsetSec >= clipEnd) continue;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(vocalHP);

    if (offsetSec <= placement.startSec) {
      src.start(baseStartTime + (placement.startSec - offsetSec), 0);
    } else {
      src.start(baseStartTime, offsetSec - placement.startSec);
    }
  }

  // Schedule every musical bar according to the chosen rhythm
  for (const entry of plan.chordTimeline) {
    if (entry.endSec <= offsetSec) continue;
    const hasVocalHere =
      entry.sectionId !== null && decodedVocals.has(entry.sectionId);

    scheduleRhythmBar(
      ctx,
      noiseBuffer,
      rhythmGain,
      harmonyGain,
      melodyGain,
      arrangement.rhythm,
      entry,
      plan.beatSec,
      plan.beatsPerBar,
      offsetSec,
      baseStartTime,
      hasVocalHere
    );
  }

  // Smooth master fade-out at end of outro
  const remainingSec = Math.max(0.5, plan.totalDurationSec - offsetSec);
  const fadeStart = baseStartTime + Math.max(0, remainingSec - 2.2);
  masterGain.gain.setValueAtTime(0.94, fadeStart);
  masterGain.gain.linearRampToValueAtTime(0.0001, baseStartTime + remainingSec + 0.12);

  return {
    vocalGain,
    rhythmGain,
    harmonyGain,
    melodyGain,
    reverbSend,
    masterGain,
    analyser,
  };
}

function encodeAudioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const bitsPerSample = 16;
  const numFrames = buffer.length;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const byteRate = sampleRate * blockAlign;
  const dataSize = numFrames * blockAlign;

  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let ch = 0; ch < numChannels; ch++) {
    channels.push(buffer.getChannelData(ch));
  }

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i]));
      view.setInt16(
        offset,
        sample < 0 ? sample * 0x8000 : sample * 0x7fff,
        true
      );
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

async function decodeVocalClips(
  ctx: BaseAudioContext,
  clips: SectionVocalClip[]
): Promise<Map<string, AudioBuffer>> {
  const map = new Map<string, AudioBuffer>();
  await Promise.all(
    clips.map(async (clip) => {
      const res = await fetch(clip.audioDataUrl);
      const buf = await res.arrayBuffer();
      const decoded = await ctx.decodeAudioData(buf);
      map.set(clip.sectionId, decoded);
    })
  );
  return map;
}

export class CalmSongEngine {
  private ctx: AudioContext | null = null;
  private decodedVocals: Map<string, AudioBuffer> = new Map();
  private arrangement: MusicalArrangement | null = null;
  private plan: ComputedSongPlan | null = null;
  private buses: ScheduledBuses | null = null;
  private mixer: MixerSettings = {
    vocalVolume: 0.92,
    rhythmVolume: 0.84,
    harmonyVolume: 0.78,
    melodyVolume: 0.72,
    reverbAmount: 0.42,
  };

  private isPlayingState = false;
  private startedAtCtxTime = 0;
  private offsetSec = 0;
  private endTimer: number | null = null;
  private onEndedCallback: (() => void) | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  async loadSong(
    arrangement: MusicalArrangement,
    sections: LyricSection[],
    vocalClips: SectionVocalClip[]
  ): Promise<ComputedSongPlan> {
    this.stop();
    const ctx = this.ensureContext();
    this.arrangement = arrangement;
    this.decodedVocals = await decodeVocalClips(ctx, vocalClips);

    // Update clips with exact decoded buffer durations for frame-accurate bar alignment
    const exactClips: SectionVocalClip[] = vocalClips.map((c) => ({
      ...c,
      durationSec: this.decodedVocals.get(c.sectionId)?.duration ?? c.durationSec,
    }));

    this.plan = buildSongPlan(arrangement, sections, exactClips);
    this.offsetSec = 0;
    return this.plan;
  }

  setOnEnded(cb: (() => void) | null) {
    this.onEndedCallback = cb;
  }

  async play(fromSec?: number): Promise<void> {
    if (!this.arrangement || !this.plan) return;
    if (typeof fromSec === 'number') {
      this.offsetSec = Math.max(
        0,
        Math.min(this.plan.totalDurationSec - 0.1, fromSec)
      );
    }
    if (this.offsetSec >= this.plan.totalDurationSec - 0.15) {
      this.offsetSec = 0;
    }

    await this.teardownLiveGraph();

    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    const startTime = ctx.currentTime + 0.04;
    this.buses = scheduleFullSongGraph(
      ctx,
      this.arrangement,
      this.decodedVocals,
      this.plan,
      this.mixer,
      this.offsetSec,
      startTime,
      true
    );

    this.startedAtCtxTime = startTime;
    this.isPlayingState = true;

    const remainingMs = Math.max(
      100,
      (this.plan.totalDurationSec - this.offsetSec) * 1000
    );
    this.endTimer = window.setTimeout(() => {
      this.isPlayingState = false;
      this.offsetSec = 0;
      void this.teardownLiveGraph();
      this.onEndedCallback?.();
    }, remainingMs + 120);
  }

  async pause(): Promise<void> {
    if (!this.isPlayingState) return;
    this.offsetSec = this.getCurrentTime();
    this.isPlayingState = false;
    await this.teardownLiveGraph();
  }

  async seek(targetSec: number): Promise<void> {
    if (!this.plan) return;
    const clamped = Math.max(0, Math.min(this.plan.totalDurationSec, targetSec));
    this.offsetSec = clamped;
    if (this.isPlayingState) {
      await this.play(clamped);
    }
  }

  stop(): void {
    this.isPlayingState = false;
    this.offsetSec = 0;
    void this.teardownLiveGraph();
  }

  private async teardownLiveGraph(): Promise<void> {
    if (this.endTimer !== null) {
      window.clearTimeout(this.endTimer);
      this.endTimer = null;
    }
    if (this.ctx && this.ctx.state !== 'closed' && this.buses) {
      try {
        this.buses.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.buses.masterGain.gain.setTargetAtTime(
          0.0001,
          this.ctx.currentTime,
          0.02
        );
      } catch {
        // Ignore ramp error
      }
      const oldCtx = this.ctx;
      this.ctx = null;
      this.buses = null;
      try {
        await oldCtx.close();
      } catch {
        // Ignore close error
      }
    }
  }

  setMixer(next: MixerSettings): void {
    this.mixer = { ...next };
    if (!this.buses || !this.ctx || this.ctx.state === 'closed') return;
    const now = this.ctx.currentTime;
    this.buses.vocalGain.gain.setTargetAtTime(next.vocalVolume, now, 0.04);
    this.buses.rhythmGain.gain.setTargetAtTime(next.rhythmVolume, now, 0.04);
    this.buses.harmonyGain.gain.setTargetAtTime(next.harmonyVolume, now, 0.04);
    this.buses.melodyGain.gain.setTargetAtTime(next.melodyVolume, now, 0.04);
    this.buses.reverbSend.gain.setTargetAtTime(
      next.reverbAmount * 0.52,
      now,
      0.05
    );
  }

  getCurrentTime(): number {
    if (!this.plan) return 0;
    if (!this.isPlayingState || !this.ctx) {
      return Math.min(this.offsetSec, this.plan.totalDurationSec);
    }
    const elapsed = Math.max(0, this.ctx.currentTime - this.startedAtCtxTime);
    return Math.min(this.offsetSec + elapsed, this.plan.totalDurationSec);
  }

  getDuration(): number {
    return this.plan?.totalDurationSec ?? 0;
  }

  getPlan(): ComputedSongPlan | null {
    return this.plan;
  }

  getPlaybackSnapshot(sec: number): {
    chord: string;
    sectionLabel: string;
    sectionId: string | null;
  } {
    if (!this.plan || this.plan.chordTimeline.length === 0) {
      return { chord: '—', sectionLabel: 'Intro', sectionId: null };
    }
    const match =
      this.plan.chordTimeline.find((c) => sec >= c.startSec && sec < c.endSec) ??
      this.plan.chordTimeline[this.plan.chordTimeline.length - 1];
    return {
      chord: match.symbol,
      sectionLabel: match.sectionLabel,
      sectionId: match.sectionId,
    };
  }

  getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.buses?.analyser || !this.isPlayingState) return false;
    this.buses.analyser.getByteFrequencyData(target);
    return true;
  }

  async exportWavBlob(
    arrangement: MusicalArrangement,
    sections: LyricSection[],
    vocalClips: SectionVocalClip[],
    mixer: MixerSettings
  ): Promise<Blob> {
    const sampleRate = 44100;
    let decoded = new Map<string, AudioBuffer>();
    if (vocalClips.length > 0) {
      const tempCtx = new AudioContext();
      try {
        decoded = await decodeVocalClips(tempCtx, vocalClips);
      } finally {
        await tempCtx.close();
      }
    }

    const exactClips: SectionVocalClip[] = vocalClips.map((c) => ({
      ...c,
      durationSec: decoded.get(c.sectionId)?.duration ?? c.durationSec,
    }));

    const plan = buildSongPlan(arrangement, sections, exactClips);
    const totalSamples = Math.ceil((plan.totalDurationSec + 0.6) * sampleRate);
    const offlineCtx = new OfflineAudioContext(2, totalSamples, sampleRate);

    scheduleFullSongGraph(
      offlineCtx,
      arrangement,
      decoded,
      plan,
      mixer,
      0,
      0.05,
      false
    );

    const rendered = await offlineCtx.startRendering();
    return encodeAudioBufferToWavBlob(rendered);
  }
}
