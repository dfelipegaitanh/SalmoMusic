import type {
  AtmosphereStyle,
  ChordStep,
  MixerSettings,
  MusicalArrangement,
} from '../types/song';

export interface ChordTimelineEntry {
  symbol: string;
  startSec: number;
  endSec: number;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Generates a warm, stereo exponential-decay impulse response for acoustic hall reverb.
 */
function createWarmReverbBuffer(
  ctx: BaseAudioContext,
  durationSec = 2.8,
  decay = 2.6
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const impulse = ctx.createBuffer(2, length, sampleRate);

  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    let lpState = 0;
    let seed = channel === 0 ? 1337 : 7919;

    for (let i = 0; i < length; i++) {
      // Deterministic lightweight PRNG so live & offline render sound identical
      seed = (seed * 16807) % 2147483647;
      const white = (seed / 2147483647) * 2 - 1;
      // Soft one-pole lowpass filter to warm the reverb tail
      lpState = lpState * 0.78 + white * 0.22;
      const env = Math.pow(1 - i / length, decay);
      // Slight pre-delay fade-in over first 25ms
      const preFade = Math.min(1, i / (sampleRate * 0.025));
      data[i] = lpState * env * preFade * 0.55;
    }
  }
  return impulse;
}

/**
 * Warm felt upright piano note.
 */
function triggerFeltPianoNote(
  ctx: BaseAudioContext,
  dest: AudioNode,
  midi: number,
  startTime: number,
  duration: number,
  velocity: number
) {
  const freq = midiToFreq(midi);
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(
    Math.min(2600, freq * (2.6 + velocity * 1.4)),
    startTime
  );
  filter.frequency.exponentialRampToValueAtTime(
    Math.max(240, freq * 1.25),
    startTime + Math.min(duration, 2.2)
  );
  filter.Q.value = 0.65;

  const osc1 = ctx.createOscillator();
  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(freq, startTime);

  const osc2 = ctx.createOscillator();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(freq * 2, startTime);

  const osc2Gain = ctx.createGain();
  osc2Gain.gain.value = 0.14;

  const subOsc = ctx.createOscillator();
  subOsc.type = 'sine';
  subOsc.frequency.setValueAtTime(freq, startTime);

  const subGain = ctx.createGain();
  subGain.gain.value = 0.65;

  const peak = 0.16 * velocity;
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peak, startTime + 0.022);
  gain.gain.exponentialRampToValueAtTime(peak * 0.42, startTime + 0.35);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc1.connect(filter);
  osc2.connect(osc2Gain);
  osc2Gain.connect(filter);
  subOsc.connect(subGain);
  subGain.connect(filter);

  filter.connect(gain);
  gain.connect(dest);

  osc1.start(startTime);
  osc2.start(startTime);
  subOsc.start(startTime);

  const stopAt = startTime + duration + 0.08;
  osc1.stop(stopAt);
  osc2.stop(stopAt);
  subOsc.stop(stopAt);
}

/**
 * Warm nylon-string acoustic guitar pluck.
 */
function triggerNylonGuitarNote(
  ctx: BaseAudioContext,
  dest: AudioNode,
  midi: number,
  startTime: number,
  duration: number,
  velocity: number
) {
  const freq = midiToFreq(midi);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(2800, freq * 5.2), startTime);
  filter.frequency.exponentialRampToValueAtTime(
    Math.max(260, freq * 1.4),
    startTime + 0.48
  );
  filter.Q.value = 1.15;

  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  // Slight warm string pitch settle on pluck
  osc.frequency.setValueAtTime(freq * 1.004, startTime);
  osc.frequency.exponentialRampToValueAtTime(freq, startTime + 0.035);

  const overtone = ctx.createOscillator();
  overtone.type = 'sine';
  overtone.frequency.setValueAtTime(freq * 2, startTime);

  const overtoneGain = ctx.createGain();
  overtoneGain.gain.setValueAtTime(0.22, startTime);
  overtoneGain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.35);

  const gain = ctx.createGain();
  const peak = 0.17 * velocity;
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peak, startTime + 0.012);
  gain.gain.exponentialRampToValueAtTime(peak * 0.35, startTime + 0.28);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(filter);
  overtone.connect(overtoneGain);
  overtoneGain.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  osc.start(startTime);
  overtone.start(startTime);
  const stopAt = startTime + duration + 0.06;
  osc.stop(stopAt);
  overtone.stop(stopAt);
}

/**
 * Shimmering concert harp pluck.
 */
function triggerHarpNote(
  ctx: BaseAudioContext,
  dest: AudioNode,
  midi: number,
  startTime: number,
  duration: number,
  velocity: number
) {
  const freq = midiToFreq(midi);
  const osc1 = ctx.createOscillator();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(freq, startTime);

  const osc2 = ctx.createOscillator();
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(freq * 2, startTime);

  const osc2Gain = ctx.createGain();
  osc2Gain.gain.setValueAtTime(0.16, startTime);
  osc2Gain.gain.exponentialRampToValueAtTime(0.005, startTime + 0.55);

  const gain = ctx.createGain();
  const peak = 0.15 * velocity;
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peak, startTime + 0.016);
  gain.gain.exponentialRampToValueAtTime(peak * 0.3, startTime + 0.65);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc1.connect(gain);
  osc2.connect(osc2Gain);
  osc2Gain.connect(gain);
  gain.connect(dest);

  osc1.start(startTime);
  osc2.start(startTime);
  const stopAt = startTime + duration + 0.06;
  osc1.stop(stopAt);
  osc2.stop(stopAt);
}

/**
 * Velvety warm string/choir pad chord with gentle crossfade swell.
 */
function triggerWarmPadChord(
  ctx: BaseAudioContext,
  dest: AudioNode,
  midiNotes: number[],
  startTime: number,
  duration: number,
  atmosphere: AtmosphereStyle,
  intensity = 1
) {
  const padFilter = ctx.createBiquadFilter();
  padFilter.type = 'lowpass';
  padFilter.frequency.setValueAtTime(
    atmosphere === 'coro-sereno' ? 680 : 540,
    startTime
  );
  padFilter.Q.value = atmosphere === 'coro-sereno' ? 1.8 : 0.7;

  const chordGain = ctx.createGain();
  const attack = Math.min(1.4, duration * 0.35);
  const release = Math.min(1.8, duration * 0.4);
  const peak =
    (atmosphere === 'coro-sereno' ? 0.068 : 0.052) *
    intensity *
    (4 / Math.max(3, midiNotes.length));

  chordGain.gain.setValueAtTime(0.0001, startTime);
  chordGain.gain.linearRampToValueAtTime(peak, startTime + attack);
  chordGain.gain.setValueAtTime(peak, Math.max(startTime + attack, startTime + duration - release));
  chordGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration + 0.35);

  padFilter.connect(chordGain);
  chordGain.connect(dest);

  for (const midi of midiNotes) {
    const freq = midiToFreq(midi);
    const detunes = atmosphere === 'coro-sereno' ? [-5, 5] : [-3.5, 3.5];

    for (const detune of detunes) {
      const osc = ctx.createOscillator();
      osc.type = atmosphere === 'arpa-atmosfera' ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, startTime);
      osc.detune.setValueAtTime(detune, startTime);
      osc.connect(padFilter);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.45);
    }
  }
}

/**
 * Deep warm cello/bass pedal note for harmonic grounding.
 */
function triggerWarmBassNote(
  ctx: BaseAudioContext,
  dest: AudioNode,
  midi: number,
  startTime: number,
  duration: number
) {
  const freq = midiToFreq(midi);
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, startTime);

  const harmonic = ctx.createOscillator();
  harmonic.type = 'triangle';
  harmonic.frequency.setValueAtTime(freq * 2, startTime);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 260;

  const harmGain = ctx.createGain();
  harmGain.gain.value = 0.22;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(0.14, startTime + 0.18);
  gain.gain.setValueAtTime(0.11, startTime + duration * 0.65);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration + 0.2);

  osc.connect(gain);
  harmonic.connect(harmGain);
  harmGain.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  osc.start(startTime);
  harmonic.start(startTime);
  osc.stop(startTime + duration + 0.28);
  harmonic.stop(startTime + duration + 0.28);
}

export interface ComputedSongPlan {
  totalDurationSec: number;
  vocalStartSec: number;
  barDurationSec: number;
  chordTimeline: ChordTimelineEntry[];
}

export function buildSongPlan(
  arrangement: MusicalArrangement,
  vocalDurationSec: number,
  hasVocal: boolean
): ComputedSongPlan {
  const beatSec = 60 / Math.max(56, Math.min(76, arrangement.bpm));
  const barDurationSec = beatSec * 4;
  const introSec = arrangement.introBars * barDurationSec;
  const outroSec = arrangement.outroBars * barDurationSec;
  const vocalStartSec = hasVocal ? introSec : 0;

  const coreDuration = hasVocal
    ? Math.max(vocalDurationSec, barDurationSec * 8)
    : Math.max(vocalDurationSec, barDurationSec * 16);

  const rawTotal = hasVocal ? introSec + coreDuration + outroSec : coreDuration;
  const totalBars = Math.max(8, Math.ceil(rawTotal / barDurationSec));
  const totalDurationSec = totalBars * barDurationSec;

  const chordTimeline: ChordTimelineEntry[] = [];
  let cursorSec = 0;
  let chordIndex = 0;

  while (cursorSec < totalDurationSec - 0.05) {
    const chord = arrangement.chords[chordIndex % arrangement.chords.length];
    const chordLen = Math.min(
      chord.bars * barDurationSec,
      totalDurationSec - cursorSec
    );
    chordTimeline.push({
      symbol: chord.symbol,
      startSec: cursorSec,
      endSec: cursorSec + chordLen,
    });
    cursorSec += chordLen;
    chordIndex++;
  }

  return {
    totalDurationSec,
    vocalStartSec,
    barDurationSec,
    chordTimeline,
  };
}

interface ScheduledBuses {
  vocalGain: GainNode;
  instrumentGain: GainNode;
  padGain: GainNode;
  reverbSend: GainNode;
  masterGain: GainNode;
  analyser?: AnalyserNode;
}

function scheduleAudioGraph(
  ctx: BaseAudioContext,
  arrangement: MusicalArrangement,
  vocalBuffer: AudioBuffer | null,
  plan: ComputedSongPlan,
  mixer: MixerSettings,
  offsetSec: number,
  baseStartTime: number,
  includeAnalyser: boolean
): ScheduledBuses {
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -14;
  compressor.knee.value = 18;
  compressor.ratio.value = 3;
  compressor.attack.value = 0.015;
  compressor.release.value = 0.25;

  const masterGain = ctx.createGain();
  masterGain.gain.value = 0.92;

  const instrumentGain = ctx.createGain();
  instrumentGain.gain.value = mixer.instrumentVolume;

  const padGain = ctx.createGain();
  padGain.gain.value = mixer.padVolume;

  const vocalGain = ctx.createGain();
  vocalGain.gain.value = mixer.vocalVolume;

  // Warm studio hall reverb
  const reverb = ctx.createConvolver();
  reverb.buffer = createWarmReverbBuffer(ctx, 2.9, 2.5);

  const reverbSend = ctx.createGain();
  reverbSend.gain.value = mixer.reverbAmount * 0.55;

  const vocalReverbSend = ctx.createGain();
  vocalReverbSend.gain.value = 0.22;

  // Warm vocal EQ chain so the voice sits smoothly inside the music
  const vocalHighPass = ctx.createBiquadFilter();
  vocalHighPass.type = 'highpass';
  vocalHighPass.frequency.value = 95;

  const vocalWarmth = ctx.createBiquadFilter();
  vocalWarmth.type = 'peaking';
  vocalWarmth.frequency.value = 2800;
  vocalWarmth.Q.value = 1.1;
  vocalWarmth.gain.value = 2.2;

  const vocalAir = ctx.createBiquadFilter();
  vocalAir.type = 'lowpass';
  vocalAir.frequency.value = 9200;

  instrumentGain.connect(compressor);
  instrumentGain.connect(reverbSend);

  padGain.connect(compressor);
  padGain.connect(reverbSend);

  vocalHighPass.connect(vocalWarmth);
  vocalWarmth.connect(vocalAir);
  vocalAir.connect(vocalGain);
  vocalGain.connect(compressor);
  vocalGain.connect(vocalReverbSend);
  vocalReverbSend.connect(reverbSend);

  reverbSend.connect(reverb);
  reverb.connect(compressor);

  let analyser: AnalyserNode | undefined;
  if (includeAnalyser) {
    analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.85;
    compressor.connect(masterGain);
    masterGain.connect(analyser);
    analyser.connect(ctx.destination);
  } else {
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);
  }

  // Schedule vocal buffer if present
  if (vocalBuffer) {
    const vocalEndSec = plan.vocalStartSec + vocalBuffer.duration;
    if (offsetSec < vocalEndSec) {
      const source = ctx.createBufferSource();
      source.buffer = vocalBuffer;
      source.connect(vocalHighPass);

      if (offsetSec <= plan.vocalStartSec) {
        const delay = plan.vocalStartSec - offsetSec;
        source.start(baseStartTime + delay, 0);
      } else {
        const bufferOffset = offsetSec - plan.vocalStartSec;
        source.start(baseStartTime, bufferOffset);
      }
    }
  }

  // Schedule calm instruments across chord timeline
  const beatSec = 60 / Math.max(56, Math.min(76, arrangement.bpm));
  const halfBeat = beatSec / 2;
  const atmosphere = arrangement.atmosphere;

  const triggerPrimary =
    atmosphere === 'guitarra-acustica'
      ? triggerNylonGuitarNote
      : atmosphere === 'arpa-atmosfera'
        ? triggerHarpNote
        : triggerFeltPianoNote;

  plan.chordTimeline.forEach((entry, idx) => {
    if (entry.endSec <= offsetSec) return;

    const chord: ChordStep = arrangement.chords[idx % arrangement.chords.length];
    const barLen = entry.endSec - entry.startSec;
    const isIntro = entry.startSec < plan.vocalStartSec;
    const isOutro = entry.endSec >= plan.totalDurationSec - plan.barDurationSec * 1.5;
    const isFinalBar = idx === plan.chordTimeline.length - 1;
    const dynamicScale = isOutro ? 0.72 : isIntro ? 0.88 : 1.0;

    // 1. Sustained warm pad & bass at chord boundary
    if (entry.startSec >= offsetSec - 0.05) {
      const tChord = baseStartTime + Math.max(0, entry.startSec - offsetSec);
      triggerWarmPadChord(
        ctx,
        padGain,
        chord.padMidi,
        tChord,
        barLen + (isFinalBar ? 1.5 : 0.4),
        atmosphere,
        dynamicScale
      );
      triggerWarmBassNote(
        ctx,
        padGain,
        chord.bassMidi,
        tChord,
        barLen + (isFinalBar ? 1.4 : 0.25)
      );
    }

    // 2. Gentle rolling arpeggio across the bar (8 eighth-note gentle pulse)
    const patternSteps = isFinalBar ? 4 : 8;
    for (let step = 0; step < patternSteps; step++) {
      // Subtle humanization so the rhythm feels alive and serene
      const microDrift = ((idx * 7 + step * 3) % 5 - 2) * 0.004;
      const noteSongTime = entry.startSec + step * halfBeat + microDrift;
      if (noteSongTime < offsetSec - 0.01 || noteSongTime >= plan.totalDurationSec - 0.25) {
        continue;
      }

      // Leave breathing space on beat 4.5 for calm phrasing
      if (step === 7 && atmosphere !== 'arpa-atmosfera') continue;

      const arpIndex = step % chord.arpeggioMidi.length;
      const midi = chord.arpeggioMidi[arpIndex];
      const accent = step === 0 ? 0.92 : step === 4 ? 0.78 : 0.62;
      const noteDuration = isFinalBar
        ? beatSec * 3.8
        : atmosphere === 'arpa-atmosfera'
          ? beatSec * 2.8
          : beatSec * 2.1;

      triggerPrimary(
        ctx,
        instrumentGain,
        midi,
        baseStartTime + (noteSongTime - offsetSec),
        noteDuration,
        accent * dynamicScale
      );
    }

    // 3. Delicate sparse melody line (more audible in intro, outro, and instrumental mode)
    const melodyWeight = vocalBuffer
      ? isIntro || isOutro
        ? 0.78
        : 0.34
      : 0.85;

    chord.melodyMidi.forEach((melMidi, mIdx) => {
      const beatOffsets = [0.5, 2.0, 3.0];
      const melTime = entry.startSec + (beatOffsets[mIdx] ?? mIdx) * beatSec;
      if (melTime < offsetSec || melTime >= plan.totalDurationSec - 0.6) return;
      if (isFinalBar && mIdx > 0) return;

      triggerFeltPianoNote(
        ctx,
        instrumentGain,
        melMidi,
        baseStartTime + (melTime - offsetSec),
        beatSec * 2.6,
        melodyWeight * dynamicScale
      );
    });
  });

  // Gentle fade-out on master at the very end of the song
  const remainingSec = Math.max(0.5, plan.totalDurationSec - offsetSec);
  const fadeStart = baseStartTime + Math.max(0, remainingSec - 2.4);
  masterGain.gain.setValueAtTime(0.92, fadeStart);
  masterGain.gain.linearRampToValueAtTime(0.0001, baseStartTime + remainingSec + 0.1);

  return {
    vocalGain,
    instrumentGain,
    padGain,
    reverbSend,
    masterGain,
    analyser,
  };
}

/**
 * Encodes an AudioBuffer (stereo or mono) into a standard 16-bit PCM WAV Blob.
 */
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
  view.setUint16(20, 1, true); // PCM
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

async function decodeDataUrlToAudioBuffer(
  ctx: BaseAudioContext,
  dataUrl: string
): Promise<AudioBuffer> {
  const response = await fetch(dataUrl);
  const arrayBuffer = await response.arrayBuffer();
  return await ctx.decodeAudioData(arrayBuffer);
}

export class CalmSongEngine {
  private ctx: AudioContext | null = null;
  private vocalBuffer: AudioBuffer | null = null;
  private arrangement: MusicalArrangement | null = null;
  private plan: ComputedSongPlan | null = null;
  private buses: ScheduledBuses | null = null;
  private mixer: MixerSettings = {
    vocalVolume: 0.92,
    instrumentVolume: 0.72,
    padVolume: 0.65,
    reverbAmount: 0.45,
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
    vocalAudioDataUrl: string | null,
    vocalDurationSec: number
  ): Promise<ComputedSongPlan> {
    this.stop();
    const ctx = this.ensureContext();
    this.arrangement = arrangement;

    if (vocalAudioDataUrl) {
      this.vocalBuffer = await decodeDataUrlToAudioBuffer(
        ctx,
        vocalAudioDataUrl
      );
      this.plan = buildSongPlan(arrangement, this.vocalBuffer.duration, true);
    } else {
      this.vocalBuffer = null;
      this.plan = buildSongPlan(arrangement, vocalDurationSec, false);
    }

    this.offsetSec = 0;
    return this.plan;
  }

  setOnEnded(cb: (() => void) | null) {
    this.onEndedCallback = cb;
  }

  async play(fromSec?: number): Promise<void> {
    if (!this.arrangement || !this.plan) return;
    if (typeof fromSec === 'number') {
      this.offsetSec = Math.max(0, Math.min(this.plan.totalDurationSec - 0.1, fromSec));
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
    this.buses = scheduleAudioGraph(
      ctx,
      this.arrangement,
      this.vocalBuffer,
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
      this.teardownLiveGraph();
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
        this.buses.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.02);
      } catch {
        // Ignore ramp errors on closing context
      }
      const oldCtx = this.ctx;
      this.ctx = null;
      this.buses = null;
      try {
        await oldCtx.close();
      } catch {
        // Ignore close errors
      }
    }
  }

  setMixer(next: MixerSettings): void {
    this.mixer = { ...next };
    if (!this.buses || !this.ctx || this.ctx.state === 'closed') return;
    const now = this.ctx.currentTime;
    this.buses.vocalGain.gain.setTargetAtTime(next.vocalVolume, now, 0.04);
    this.buses.instrumentGain.gain.setTargetAtTime(
      next.instrumentVolume,
      now,
      0.04
    );
    this.buses.padGain.gain.setTargetAtTime(next.padVolume, now, 0.04);
    this.buses.reverbSend.gain.setTargetAtTime(
      next.reverbAmount * 0.55,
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

  isPlaying(): boolean {
    return this.isPlayingState;
  }

  getChordAt(sec: number): string {
    if (!this.plan || this.plan.chordTimeline.length === 0) return '—';
    const match = this.plan.chordTimeline.find(
      (c) => sec >= c.startSec && sec < c.endSec
    );
    return match?.symbol ?? this.plan.chordTimeline[this.plan.chordTimeline.length - 1].symbol;
  }

  getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.buses?.analyser || !this.isPlayingState) {
      return false;
    }
    this.buses.analyser.getByteFrequencyData(target);
    return true;
  }

  async exportWavBlob(
    arrangement: MusicalArrangement,
    vocalAudioDataUrl: string | null,
    vocalDurationSec: number,
    mixer: MixerSettings
  ): Promise<Blob> {
    const sampleRate = 44100;
    let decodedVocal: AudioBuffer | null = null;
    if (vocalAudioDataUrl) {
      const tempCtx = new AudioContext();
      try {
        decodedVocal = await decodeDataUrlToAudioBuffer(
          tempCtx,
          vocalAudioDataUrl
        );
      } finally {
        await tempCtx.close();
      }
    }

    const plan = buildSongPlan(
      arrangement,
      decodedVocal ? decodedVocal.duration : vocalDurationSec,
      Boolean(decodedVocal)
    );

    const totalSamples = Math.ceil((plan.totalDurationSec + 0.6) * sampleRate);
    const offlineCtx = new OfflineAudioContext(2, totalSamples, sampleRate);

    scheduleAudioGraph(
      offlineCtx,
      arrangement,
      decodedVocal,
      plan,
      mixer,
      0,
      0.05,
      false
    );

    const renderedBuffer = await offlineCtx.startRendering();
    return encodeAudioBufferToWavBlob(renderedBuffer);
  }
}
