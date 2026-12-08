import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  ChordStep,
  ComposeSongRequest,
  GenerateLyricsRequest,
  LyricSection,
  MusicalArrangement,
  RhythmStyle,
  SectionVocalClip,
  TimeSignature,
  VoiceOption,
} from './src/types/song.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const VALID_RHYTHMS: RhythmStyle[] = [
  'balada-acustica',
  'vals-sereno',
  'bossa-suave',
  'lofi-contemplativo',
  'folk-adoracion',
  'piano-clasico',
];

const VALID_VOICES: VoiceOption[] = [
  'Kore',
  'Zephyr',
  'Charon',
  'Fenrir',
  'instrumental',
];

const RHYTHM_META: Record<
  RhythmStyle,
  { timeSignature: TimeSignature; description: string; defaultBpm: number }
> = {
  'balada-acustica': {
    timeSignature: '4/4',
    description: 'balada acústica cálida con guitarra rasgueada, bajo y percusión suave en 4/4',
    defaultBpm: 72,
  },
  'vals-sereno': {
    timeSignature: '3/4',
    description: 'vals tranquilo en compás 3/4 con piano envolvente, cuerdas y escobillas',
    defaultBpm: 76,
  },
  'bossa-suave': {
    timeSignature: '4/4',
    description: 'bossa nova suave y contemplativa con guitarra de nailon, piano eléctrico y clave ligera',
    defaultBpm: 80,
  },
  'lofi-contemplativo': {
    timeSignature: '4/4',
    description: 'canción lo-fi serena con acordes de piano Rhodes, batería suave y bajo profundo',
    defaultBpm: 74,
  },
  'folk-adoracion': {
    timeSignature: '6/8',
    description: 'balada folk contemplativa en 6/8 con guitarra acústica fluida, tambor cálido y coros suaves',
    defaultBpm: 74,
  },
  'piano-clasico': {
    timeSignature: '4/4',
    description: 'canción íntima de piano de fieltro expresivo, chelo y melodía de cuerdas en 4/4',
    defaultBpm: 66,
  },
};

const FALLBACK_PROGRESSIONS: Record<
  RhythmStyle,
  { keyName: string; verseChords: ChordStep[]; chorusChords: ChordStep[] }
> = {
  'balada-acustica': {
    keyName: 'Sol Mayor (G)',
    verseChords: [
      { symbol: 'Gadd9', bassMidi: 43, padMidi: [55, 59, 62, 69], arpeggioMidi: [55, 62, 67, 69, 71, 67], melodyMidi: [71, 74, 71, 69], bars: 1 },
      { symbol: 'Em7', bassMidi: 40, padMidi: [52, 55, 59, 62], arpeggioMidi: [52, 59, 64, 67, 71, 67], melodyMidi: [67, 69, 71, 67], bars: 1 },
      { symbol: 'Cmaj7', bassMidi: 48, padMidi: [52, 55, 59, 64], arpeggioMidi: [60, 64, 67, 71, 67, 64], melodyMidi: [71, 69, 67, 64], bars: 1 },
      { symbol: 'Dsus4', bassMidi: 38, padMidi: [50, 55, 57, 62], arpeggioMidi: [62, 67, 69, 74, 69, 66], melodyMidi: [69, 67, 66, 62], bars: 1 },
    ],
    chorusChords: [
      { symbol: 'Cmaj7', bassMidi: 48, padMidi: [55, 60, 64, 71], arpeggioMidi: [60, 64, 67, 71, 76, 71], melodyMidi: [76, 74, 71, 72], bars: 1 },
      { symbol: 'G/B', bassMidi: 47, padMidi: [55, 59, 62, 67], arpeggioMidi: [59, 62, 67, 71, 74, 71], melodyMidi: [74, 71, 69, 67], bars: 1 },
      { symbol: 'Am9', bassMidi: 45, padMidi: [52, 57, 60, 67], arpeggioMidi: [57, 60, 64, 67, 71, 67], melodyMidi: [72, 71, 69, 67], bars: 1 },
      { symbol: 'D6', bassMidi: 38, padMidi: [54, 57, 62, 66], arpeggioMidi: [62, 66, 69, 74, 71, 69], melodyMidi: [74, 73, 71, 69], bars: 1 },
    ],
  },
  'vals-sereno': {
    keyName: 'Re Mayor (D)',
    verseChords: [
      { symbol: 'Dmaj7', bassMidi: 38, padMidi: [50, 57, 61, 66], arpeggioMidi: [62, 66, 69, 73, 69, 66], melodyMidi: [74, 73, 69], bars: 1 },
      { symbol: 'Bm7', bassMidi: 47, padMidi: [50, 54, 57, 62], arpeggioMidi: [59, 62, 66, 69, 66, 62], melodyMidi: [71, 69, 66], bars: 1 },
      { symbol: 'Gmaj7', bassMidi: 43, padMidi: [55, 59, 62, 66], arpeggioMidi: [67, 71, 74, 78, 74, 71], melodyMidi: [71, 74, 73], bars: 1 },
      { symbol: 'A7sus4', bassMidi: 45, padMidi: [52, 55, 62, 64], arpeggioMidi: [64, 69, 73, 76, 73, 69], melodyMidi: [73, 69, 66], bars: 1 },
    ],
    chorusChords: [
      { symbol: 'Gmaj7', bassMidi: 43, padMidi: [55, 59, 62, 66], arpeggioMidi: [62, 67, 71, 74, 78, 74], melodyMidi: [78, 76, 74], bars: 1 },
      { symbol: 'Aadd9', bassMidi: 45, padMidi: [52, 57, 61, 64], arpeggioMidi: [61, 64, 69, 73, 76, 73], melodyMidi: [76, 74, 73], bars: 1 },
      { symbol: 'F#m7', bassMidi: 42, padMidi: [54, 57, 61, 64], arpeggioMidi: [61, 66, 69, 73, 69, 66], melodyMidi: [73, 71, 69], bars: 1 },
      { symbol: 'Bm9', bassMidi: 47, padMidi: [50, 54, 57, 61], arpeggioMidi: [59, 62, 66, 69, 73, 69], melodyMidi: [74, 73, 71], bars: 1 },
    ],
  },
  'bossa-suave': {
    keyName: 'Fa Mayor (F)',
    verseChords: [
      { symbol: 'Fmaj7', bassMidi: 41, padMidi: [53, 57, 60, 64], arpeggioMidi: [65, 69, 72, 76, 72, 69], melodyMidi: [72, 76, 74, 72], bars: 1 },
      { symbol: 'Dm9', bassMidi: 38, padMidi: [53, 57, 60, 64], arpeggioMidi: [62, 65, 69, 72, 76, 72], melodyMidi: [74, 72, 69, 67], bars: 1 },
      { symbol: 'Gm9', bassMidi: 43, padMidi: [53, 58, 62, 65], arpeggioMidi: [58, 62, 65, 69, 65, 62], melodyMidi: [69, 70, 69, 65], bars: 1 },
      { symbol: 'C13', bassMidi: 48, padMidi: [52, 58, 62, 69], arpeggioMidi: [60, 64, 67, 70, 74, 70], melodyMidi: [72, 70, 69, 67], bars: 1 },
    ],
    chorusChords: [
      { symbol: 'Bbmaj7', bassMidi: 46, padMidi: [53, 58, 62, 65], arpeggioMidi: [58, 62, 65, 69, 74, 69], melodyMidi: [74, 72, 70, 69], bars: 1 },
      { symbol: 'Am7', bassMidi: 45, padMidi: [52, 55, 60, 64], arpeggioMidi: [60, 64, 67, 72, 67, 64], melodyMidi: [72, 70, 69, 67], bars: 1 },
      { symbol: 'Gm7', bassMidi: 43, padMidi: [53, 55, 58, 62], arpeggioMidi: [58, 62, 65, 67, 70, 67], melodyMidi: [70, 69, 67, 65], bars: 1 },
      { symbol: 'C9', bassMidi: 48, padMidi: [52, 58, 62, 67], arpeggioMidi: [60, 64, 67, 70, 74, 70], melodyMidi: [72, 69, 67, 65], bars: 1 },
    ],
  },
  'lofi-contemplativo': {
    keyName: 'Do Mayor (C)',
    verseChords: [
      { symbol: 'Cmaj9', bassMidi: 48, padMidi: [52, 55, 59, 62], arpeggioMidi: [60, 64, 67, 71, 74, 71], melodyMidi: [74, 72, 71, 67], bars: 1 },
      { symbol: 'Am9', bassMidi: 45, padMidi: [52, 55, 59, 64], arpeggioMidi: [57, 60, 64, 67, 71, 67], melodyMidi: [71, 69, 67, 64], bars: 1 },
      { symbol: 'Fmaj9', bassMidi: 41, padMidi: [53, 57, 60, 64], arpeggioMidi: [65, 69, 72, 76, 72, 69], melodyMidi: [72, 74, 72, 69], bars: 1 },
      { symbol: 'G13', bassMidi: 43, padMidi: [53, 59, 64, 67], arpeggioMidi: [62, 67, 71, 74, 71, 67], melodyMidi: [71, 69, 67, 64], bars: 1 },
    ],
    chorusChords: [
      { symbol: 'Fmaj7', bassMidi: 41, padMidi: [53, 57, 60, 64], arpeggioMidi: [60, 65, 69, 72, 76, 72], melodyMidi: [76, 74, 72, 69], bars: 1 },
      { symbol: 'Em7', bassMidi: 40, padMidi: [52, 55, 59, 62], arpeggioMidi: [59, 64, 67, 71, 74, 71], melodyMidi: [74, 72, 71, 67], bars: 1 },
      { symbol: 'Dm9', bassMidi: 38, padMidi: [53, 57, 60, 64], arpeggioMidi: [62, 65, 69, 72, 76, 72], melodyMidi: [72, 71, 69, 67], bars: 1 },
      { symbol: 'G9sus4', bassMidi: 43, padMidi: [53, 57, 60, 67], arpeggioMidi: [62, 67, 72, 74, 71, 67], melodyMidi: [74, 72, 71, 72], bars: 1 },
    ],
  },
  'folk-adoracion': {
    keyName: 'La Mayor (A)',
    verseChords: [
      { symbol: 'Aadd9', bassMidi: 45, padMidi: [52, 57, 59, 64], arpeggioMidi: [57, 61, 64, 69, 71, 64], melodyMidi: [73, 71, 69, 64], bars: 1 },
      { symbol: 'F#m7', bassMidi: 42, padMidi: [54, 57, 61, 64], arpeggioMidi: [54, 61, 64, 69, 64, 61], melodyMidi: [69, 71, 73, 69], bars: 1 },
      { symbol: 'Dmaj7', bassMidi: 38, padMidi: [54, 57, 61, 62], arpeggioMidi: [62, 66, 69, 73, 69, 66], melodyMidi: [73, 71, 69, 66], bars: 1 },
      { symbol: 'Esus4', bassMidi: 40, padMidi: [52, 57, 59, 64], arpeggioMidi: [64, 68, 71, 76, 71, 68], melodyMidi: [71, 69, 68, 64], bars: 1 },
    ],
    chorusChords: [
      { symbol: 'Dadd9', bassMidi: 38, padMidi: [54, 57, 62, 64], arpeggioMidi: [62, 66, 69, 74, 76, 74], melodyMidi: [76, 74, 73, 71], bars: 1 },
      { symbol: 'A/C#', bassMidi: 49, padMidi: [52, 57, 61, 64], arpeggioMidi: [61, 64, 69, 73, 76, 73], melodyMidi: [73, 71, 69, 68], bars: 1 },
      { symbol: 'Bm7', bassMidi: 47, padMidi: [50, 54, 57, 62], arpeggioMidi: [59, 62, 66, 69, 74, 69], melodyMidi: [74, 73, 71, 69], bars: 1 },
      { symbol: 'E6', bassMidi: 40, padMidi: [52, 56, 59, 61], arpeggioMidi: [64, 68, 71, 73, 76, 71], melodyMidi: [76, 73, 71, 69], bars: 1 },
    ],
  },
  'piano-clasico': {
    keyName: 'Re Mayor (D)',
    verseChords: [
      { symbol: 'Dmaj7', bassMidi: 38, padMidi: [50, 57, 61, 66], arpeggioMidi: [62, 66, 69, 73, 69, 66], melodyMidi: [74, 73, 69, 66], bars: 1 },
      { symbol: 'Bm9', bassMidi: 47, padMidi: [50, 54, 57, 61], arpeggioMidi: [59, 62, 66, 69, 66, 62], melodyMidi: [73, 71, 69, 66], bars: 1 },
      { symbol: 'Gmaj7', bassMidi: 43, padMidi: [55, 59, 62, 66], arpeggioMidi: [67, 71, 74, 78, 74, 71], melodyMidi: [71, 74, 73, 71], bars: 1 },
      { symbol: 'A6sus4', bassMidi: 45, padMidi: [52, 57, 62, 66], arpeggioMidi: [64, 69, 73, 76, 73, 69], melodyMidi: [73, 69, 66, 64], bars: 1 },
    ],
    chorusChords: [
      { symbol: 'Gmaj7', bassMidi: 43, padMidi: [55, 59, 62, 66], arpeggioMidi: [62, 67, 71, 74, 78, 74], melodyMidi: [78, 76, 74, 73], bars: 1 },
      { symbol: 'D/F#', bassMidi: 42, padMidi: [54, 57, 62, 66], arpeggioMidi: [62, 66, 69, 74, 78, 74], melodyMidi: [74, 73, 71, 69], bars: 1 },
      { symbol: 'Em9', bassMidi: 40, padMidi: [52, 55, 59, 66], arpeggioMidi: [59, 64, 67, 71, 74, 71], melodyMidi: [74, 73, 71, 67], bars: 1 },
      { symbol: 'Aadd9', bassMidi: 45, padMidi: [52, 57, 61, 64], arpeggioMidi: [61, 64, 69, 73, 76, 73], melodyMidi: [76, 74, 73, 74], bars: 1 },
    ],
  },
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

function sanitizeChordList(
  rawList: ChordStep[] | undefined,
  fallback: ChordStep[]
): ChordStep[] {
  if (!Array.isArray(rawList) || rawList.length < 4) return fallback;
  const valid: ChordStep[] = [];
  for (const c of rawList.slice(0, 6)) {
    if (
      c &&
      typeof c.symbol === 'string' &&
      typeof c.bassMidi === 'number' &&
      Array.isArray(c.padMidi) &&
      c.padMidi.length >= 3 &&
      Array.isArray(c.arpeggioMidi) &&
      c.arpeggioMidi.length >= 4
    ) {
      const bassMidi = clamp(c.bassMidi, 36, 52);
      const padMidi = c.padMidi
        .slice(0, 4)
        .map((n) => clamp(Number(n) || 60, 48, 72));
      const arpeggioMidi = c.arpeggioMidi
        .slice(0, 6)
        .map((n) => clamp(Number(n) || 64, 54, 81));
      const melodyMidi =
        Array.isArray(c.melodyMidi) && c.melodyMidi.length >= 3
          ? c.melodyMidi
              .slice(0, 4)
              .map((n) => clamp(Number(n) || 71, 62, 84))
          : arpeggioMidi.slice(1, 5);

      valid.push({
        symbol: c.symbol.trim().slice(0, 12) || 'Cmaj7',
        bassMidi,
        padMidi,
        arpeggioMidi,
        melodyMidi,
        bars: 1,
      });
    }
  }
  return valid.length >= 4 ? valid : fallback;
}

function sanitizeArrangement(
  raw: Partial<MusicalArrangement> | undefined,
  rhythm: RhythmStyle,
  targetBpm: number,
  customMusicStyle?: string
): MusicalArrangement {
  const safeBpm = clamp(
    typeof raw?.bpm === 'number' ? raw.bpm : targetBpm,
    58,
    88
  );
  const fallback = FALLBACK_PROGRESSIONS[rhythm];
  const meta = RHYTHM_META[rhythm];
  const cleanCustom =
    typeof customMusicStyle === 'string' && customMusicStyle.trim().length > 0
      ? customMusicStyle.trim().slice(0, 140)
      : undefined;

  return {
    keyName:
      typeof raw?.keyName === 'string' && raw.keyName.trim().length > 0
        ? raw.keyName.trim().slice(0, 32)
        : fallback.keyName,
    bpm: safeBpm,
    rhythm,
    timeSignature: meta.timeSignature,
    customMusicStyle: cleanCustom,
    introBars: 2,
    outroBars: 2,
    verseChords: sanitizeChordList(raw?.verseChords, fallback.verseChords),
    chorusChords: sanitizeChordList(raw?.chorusChords, fallback.chorusChords),
  };
}

function estimateWavDurationSeconds(wavBuffer: Buffer): number {
  if (wavBuffer.length > 44 && wavBuffer.toString('ascii', 0, 4) === 'RIFF') {
    const byteRate = wavBuffer.readUInt32LE(28);
    if (byteRate > 0) {
      const dataBytes = wavBuffer.length - 44;
      return Math.max(1, dataBytes / byteRate);
    }
  }
  return Math.max(1, (wavBuffer.length - 44) / 48000);
}

function buildSectionScript(section: LyricSection): string {
  const cleanLines = section.lines
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  return cleanLines
    .map((line, i) => {
      const end = /[.,;!?…]$/.test(line) ? line : `${line},`;
      return i === cleanLines.length - 1 ? end.replace(/,$/, '.') : end;
    })
    .join(' ... ');
}

function getSectionVoiceDirection(
  voice: VoiceOption,
  rhythm: RhythmStyle,
  bpm: number,
  section: LyricSection,
  customMusicStyle?: string
): string {
  const isChorus =
    section.label.toLowerCase().includes('estribillo') ||
    section.dynamic === 'elevado';

  const voiceTone: Record<Exclude<VoiceOption, 'instrumental'>, string> = {
    Kore: 'Warm, melodic Spanish indie-folk female singer voice with gentle vibrato and lyrical phrasing',
    Zephyr: 'Soft, airy, crystalline Spanish acoustic female vocalist with tender musical phrasing',
    Charon: 'Deep, warm, soulful Spanish acoustic male singer voice with smooth lyrical sustain',
    Fenrir: 'Intimate, heartfelt Spanish baritone singer voice with relaxed rhythmic phrasing',
  };

  const timbre = voice === 'instrumental' ? '' : voiceTone[voice];
  const grooveFeel = customMusicStyle
    ? `${customMusicStyle} (with a calm ${RHYTHM_META[rhythm].description})`
    : RHYTHM_META[rhythm].description;
  const energy = isChorus
    ? 'Lift your tone slightly with warm emotional fullness and flowing melodic cadence for the chorus.'
    : 'Keep the delivery intimate, rhythmic, and gently melodic for the verse, sustaining vowels musically.';

  return `${timbre}. Perform these Spanish song lyrics with musical, rhythmic, gently sung-lyrical cadence at ${bpm} BPM fitting a ${grooveFeel}. Do NOT read dryly like prose or news—stretch final vowels softly, keep a steady musical pulse, and let each line flow like a serene song. ${energy}`;
}

function isTransientError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    raw.includes('503') ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('high demand') ||
    raw.includes('overloaded') ||
    raw.includes('500') ||
    raw.includes('INTERNAL') ||
    raw.includes('ECONNRESET') ||
    raw.includes('ETIMEDOUT')
  );
}

async function withRetry<T>(
  fn: () => Promise<T>,
  maxAttempts = 2,
  baseDelayMs = 600
): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt < maxAttempts && isTransientError(err)) {
        const delay = baseDelayMs * Math.pow(2, attempt - 1);
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('503 UNAVAILABLE timeout')),
      ms
    );
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

function parseJsonResponse(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(candidate) as Record<string, unknown>;
}

function extractGeminiErrorMessage(err: unknown): {
  status: number;
  message: string;
} {
  const raw = err instanceof Error ? err.message : String(err);
  if (
    raw.includes('API_KEY_INVALID') ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('403')
  ) {
    return {
      status: 403,
      message:
        'La clave de API no es válida o no tiene permisos. Verifica la configuración en Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'Se alcanzó temporalmente el límite de solicitudes. Espera unos segundos e inténtalo nuevamente.',
    };
  }
  if (raw.includes('503') || raw.includes('UNAVAILABLE')) {
    return {
      status: 503,
      message:
        'El servicio está recibiendo alta demanda temporal. Inténtalo de nuevo en unos segundos.',
    };
  }
  return {
    status: 500,
    message:
      'No fue posible completar la generación en este momento. Inténtalo de nuevo en unos instantes.',
  };
}

async function synthesizeSectionVocal(
  section: LyricSection,
  voice: Exclude<VoiceOption, 'instrumental'>,
  rhythm: RhythmStyle,
  bpm: number,
  customMusicStyle?: string
): Promise<SectionVocalClip> {
  const script = buildSectionScript(section);
  const styleInstruction = getSectionVoiceDirection(
    voice,
    rhythm,
    bpm,
    section,
    customMusicStyle
  );

  let base64Audio: string | undefined;

  try {
    const ttsResponse = await withTimeout(
      ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: script,
                speechMetadata: { style: styleInstruction },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voice },
            },
          },
        },
      }),
      18000
    );

    base64Audio =
      ttsResponse.candidates?.[0]?.content?.parts?.find(
        (p) => p.inlineData?.data
      )?.inlineData?.data;
  } catch (primaryErr) {
    console.warn(
      `Fallback TTS para ${section.label} con gemini-3.8-flash-lite-tts:`,
      primaryErr
    );
    const fallbackResponse = await withRetry(
      () =>
        ttsAi.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: script,
                  speechMetadata: { style: styleInstruction },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: voice },
              },
            },
          },
        }),
      2,
      600
    );

    base64Audio =
      fallbackResponse.candidates?.[0]?.content?.parts?.find(
        (p) => p.inlineData?.data
      )?.inlineData?.data;
  }

  if (!base64Audio) {
    throw new Error(`No se recibió audio para ${section.label}.`);
  }

  const wavBuffer = Buffer.from(base64Audio, 'base64');
  const durationSec = estimateWavDurationSeconds(wavBuffer);

  return {
    sectionId: section.id,
    audioDataUrl: `data:audio/wav;base64,${base64Audio}`,
    durationSec,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/lyrics/generate', async (req, res) => {
    try {
      const body = req.body as Partial<GenerateLyricsRequest>;
      const sourceText =
        typeof body.sourceText === 'string' ? body.sourceText.trim() : '';

      if (sourceText.length < 8) {
        res.status(400).json({
          error:
            'Escribe al menos una frase o un párrafo de un salmo o pensamiento para crear la letra.',
        });
        return;
      }

      if (sourceText.length > 2500) {
        res.status(400).json({
          error:
            'El texto es demasiado extenso. Usa un párrafo o pensamiento de hasta 2500 caracteres.',
        });
        return;
      }

      const rhythm: RhythmStyle = VALID_RHYTHMS.includes(
        body.rhythm as RhythmStyle
      )
        ? (body.rhythm as RhythmStyle)
        : 'balada-acustica';

      const meta = RHYTHM_META[rhythm];
      const targetBpm = clamp(
        typeof body.targetBpm === 'number' ? body.targetBpm : meta.defaultBpm,
        58,
        88
      );
      const customMusicStyle =
        typeof body.customMusicStyle === 'string'
          ? body.customMusicStyle.trim().slice(0, 140)
          : '';

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error:
            'No se encontró la clave GEMINI_API_KEY en el servidor. Configúrala en Settings > Secrets.',
        });
        return;
      }

      const stylePromptLine = customMusicStyle
        ? `Estilo musical elegido manualmente por el autor: "${customMusicStyle}", manteniendo un ritmo tranquilo sobre base de ${meta.description} (${targetBpm} BPM, compás ${meta.timeSignature}). Adapta tanto el estilo poético de la letra como la riqueza armónica de los acordes (verseChords y chorusChords) y la melodía a ese género musical.`
        : `Estilo musical: ritmo tranquilo de tipo ${meta.description} (${targetBpm} BPM, compás ${meta.timeSignature}).`;

      const prompt = `Transforma el siguiente salmo o pensamiento en una verdadera letra de canción en español con métrica musical, ritmo cantable y rima natural.
${stylePromptLine}

Texto de inspiración:
"""
${sourceText}
"""

Requisitos musicales y poéticos:
1. Escribe exclusivamente en español natural, cálido y cantable, conservando el alma y mensaje del texto original.
2. Estructura la canción en exactamente 4 secciones: "Estrofa 1" (suave), "Estribillo" (elevado, memorable y pegadizo), "Estrofa 2" (calido) y "Final" (suave, resolutivo).
3. Cada sección debe tener 4 versos con métrica equilibrada (7 a 10 sílabas por verso) y rima asonante o consonante suave para que se sienta como una canción real y no como prosa.
4. Compón DOS progresiones armónicas complementarias en la misma tonalidad (4 acordes para las estrofas en verseChords y 4 acordes con mayor apertura emocional para el estribillo en chorusChords), usando acordes cálidos (maj7, add9, m7, sus4).
5. En cada acorde incluye notas MIDI consonantes y melódicas:
   - bassMidi: 1 nota grave (36 a 50)
   - padMidi: 4 notas del acorde (48 a 70)
   - arpeggioMidi: 6 notas para acompañamiento (54 a 78)
   - melodyMidi: 4 notas de una melodía cantable y memorable (64 a 81)
   - bars: 1.`;

      const chordSchema = {
        type: Type.OBJECT,
        properties: {
          symbol: { type: Type.STRING },
          bassMidi: { type: Type.INTEGER },
          padMidi: { type: Type.ARRAY, items: { type: Type.INTEGER } },
          arpeggioMidi: { type: Type.ARRAY, items: { type: Type.INTEGER } },
          melodyMidi: { type: Type.ARRAY, items: { type: Type.INTEGER } },
          bars: { type: Type.INTEGER },
        },
        required: [
          'symbol',
          'bassMidi',
          'padMidi',
          'arpeggioMidi',
          'melodyMidi',
          'bars',
        ],
      };

      const lyricsResponseSchema = {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: 'Título poético y musical de la canción (2 a 6 palabras).',
          },
          subtitle: {
            type: Type.STRING,
            description: 'Breve subtítulo de inspiración (máx. 10 palabras).',
          },
          mood: {
            type: Type.STRING,
            description: 'Carácter emocional (ej. Serenidad y consuelo).',
          },
          sections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                dynamic: { type: Type.STRING },
                lines: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['label', 'dynamic', 'lines'],
            },
          },
          arrangement: {
            type: Type.OBJECT,
            properties: {
              keyName: { type: Type.STRING },
              bpm: { type: Type.INTEGER },
              verseChords: { type: Type.ARRAY, items: chordSchema },
              chorusChords: { type: Type.ARRAY, items: chordSchema },
            },
            required: ['keyName', 'bpm', 'verseChords', 'chorusChords'],
          },
        },
        required: ['title', 'subtitle', 'mood', 'sections', 'arrangement'],
      };

      const systemInstruction =
        'Eres un cantautor y arreglista de canciones acústicas tranquilas en español. Escribes letras con ritmo, musicalidad y estribillos memorables, junto con arreglos armónicos diatónicos en MIDI diferenciando estrofas y estribillo.';

      let response;
      try {
        response = await withTimeout(
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: prompt,
            config: {
              systemInstruction,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: lyricsResponseSchema,
            },
          }),
          12000
        );
      } catch (primaryErr) {
        if (!isTransientError(primaryErr)) {
          throw primaryErr;
        }
        console.warn(
          'Fallback a gemini-3.1-flash-lite por alta demanda en gemini-4-hydrogen'
        );
        response = await withRetry(
          () =>
            ai.models.generateContent({
              model: 'gemini-3.1-flash-lite',
              contents: prompt,
              config: {
                systemInstruction,
                responseMimeType: 'application/json',
                responseSchema: lyricsResponseSchema,
              },
            }),
          2,
          600
        );
      }

      const rawJson = (response.text ?? '').trim();
      if (!rawJson) {
        throw new Error('Respuesta vacía del modelo al generar la letra.');
      }

      const parsed = parseJsonResponse(rawJson) as {
        title?: string;
        subtitle?: string;
        mood?: string;
        sections?: Array<{
          label?: string;
          dynamic?: string;
          lines?: string[];
        }>;
        arrangement?: Partial<MusicalArrangement>;
      };

      const sections: LyricSection[] = (parsed.sections ?? [])
        .filter((s) => Array.isArray(s.lines) && s.lines.length > 0)
        .slice(0, 5)
        .map((s, idx) => ({
          id: `sec-${idx + 1}`,
          label: (s.label || `Estrofa ${idx + 1}`).trim(),
          dynamic:
            s.dynamic === 'elevado'
              ? 'elevado'
              : s.dynamic === 'calido'
                ? 'calido'
                : 'suave',
          lines: (s.lines ?? [])
            .map((line) => String(line).trim())
            .filter((line) => line.length > 0),
        }));

      if (sections.length === 0) {
        throw new Error('No se generaron estrofas válidas.');
      }

      const arrangement = sanitizeArrangement(
        parsed.arrangement,
        rhythm,
        targetBpm,
        customMusicStyle
      );

      res.json({
        title: (parsed.title || 'Canto de Quietud').trim(),
        subtitle: (parsed.subtitle || 'Inspirado en tu reflexión').trim(),
        mood: (parsed.mood || 'Sereno y melódico').trim(),
        sections,
        arrangement,
      });
    } catch (err) {
      console.error('Error en /api/lyrics/generate:', err);
      const { status, message } = extractGeminiErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/song/compose', async (req, res) => {
    try {
      const body = req.body as Partial<ComposeSongRequest>;
      const sections = Array.isArray(body.sections)
        ? body.sections.filter(
            (s) => Array.isArray(s.lines) && s.lines.some((l) => l.trim().length > 0)
          )
        : [];

      if (sections.length === 0) {
        res.status(400).json({
          error: 'Primero genera o escribe la letra antes de crear la canción.',
        });
        return;
      }

      const rhythm: RhythmStyle = VALID_RHYTHMS.includes(
        body.rhythm as RhythmStyle
      )
        ? (body.rhythm as RhythmStyle)
        : 'balada-acustica';

      const meta = RHYTHM_META[rhythm];
      const targetBpm = clamp(
        typeof body.targetBpm === 'number' ? body.targetBpm : meta.defaultBpm,
        58,
        88
      );

      const voice: VoiceOption = VALID_VOICES.includes(
        body.voice as VoiceOption
      )
        ? (body.voice as VoiceOption)
        : 'Kore';

      const customMusicStyle =
        typeof body.customMusicStyle === 'string'
          ? body.customMusicStyle.trim().slice(0, 140)
          : body.arrangement?.customMusicStyle;

      const arrangement = sanitizeArrangement(
        body.arrangement,
        rhythm,
        targetBpm,
        customMusicStyle
      );

      if (voice === 'instrumental') {
        res.json({
          sectionVocals: [],
          arrangement,
        });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error:
            'No se encontró la clave GEMINI_API_KEY en el servidor. Configúrala en Settings > Secrets.',
        });
        return;
      }

      // Generate per-section vocal clips in parallel so each stanza aligns to musical bar boundaries
      const sectionVocals = await Promise.all(
        sections.map((section) =>
          synthesizeSectionVocal(
            section,
            voice,
            rhythm,
            arrangement.bpm,
            customMusicStyle
          )
        )
      );

      res.json({
        sectionVocals,
        arrangement,
      });
    } catch (err) {
      console.error('Error en /api/song/compose:', err);
      const { status, message } = extractGeminiErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Salmo & Cadencia escuchando en http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Error al iniciar el servidor:', err);
  process.exit(1);
});
