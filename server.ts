import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  AtmosphereStyle,
  ChordStep,
  ComposeSongRequest,
  GenerateLyricsRequest,
  LyricSection,
  MusicalArrangement,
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

const VALID_ATMOSPHERES: AtmosphereStyle[] = [
  'piano-cuerdas',
  'guitarra-acustica',
  'arpa-atmosfera',
  'coro-sereno',
];

const VALID_VOICES: VoiceOption[] = [
  'Kore',
  'Zephyr',
  'Charon',
  'Fenrir',
  'instrumental',
];

const FALLBACK_PROGRESSIONS: Record<
  AtmosphereStyle,
  { keyName: string; chords: ChordStep[] }
> = {
  'piano-cuerdas': {
    keyName: 'Re Mayor (D)',
    chords: [
      {
        symbol: 'Dmaj7',
        bassMidi: 38,
        padMidi: [50, 57, 61, 66],
        arpeggioMidi: [62, 66, 69, 73, 69, 66],
        melodyMidi: [74, 73, 69],
        bars: 1,
      },
      {
        symbol: 'Bm9',
        bassMidi: 47,
        padMidi: [47, 54, 57, 61],
        arpeggioMidi: [59, 62, 66, 69, 66, 62],
        melodyMidi: [73, 71, 69],
        bars: 1,
      },
      {
        symbol: 'Gmaj7',
        bassMidi: 43,
        padMidi: [55, 59, 62, 66],
        arpeggioMidi: [67, 71, 74, 78, 74, 71],
        melodyMidi: [71, 74, 73],
        bars: 1,
      },
      {
        symbol: 'A6sus4',
        bassMidi: 45,
        padMidi: [52, 57, 62, 66],
        arpeggioMidi: [64, 69, 73, 76, 73, 69],
        melodyMidi: [73, 69, 66],
        bars: 1,
      },
    ],
  },
  'guitarra-acustica': {
    keyName: 'Sol Mayor (G)',
    chords: [
      {
        symbol: 'Gadd9',
        bassMidi: 43,
        padMidi: [55, 59, 62, 69],
        arpeggioMidi: [55, 62, 67, 69, 71, 67],
        melodyMidi: [71, 74, 71],
        bars: 1,
      },
      {
        symbol: 'Em9',
        bassMidi: 40,
        padMidi: [52, 55, 59, 66],
        arpeggioMidi: [52, 59, 64, 66, 67, 64],
        melodyMidi: [67, 71, 69],
        bars: 1,
      },
      {
        symbol: 'Cmaj7',
        bassMidi: 48,
        padMidi: [52, 55, 59, 64],
        arpeggioMidi: [60, 64, 67, 71, 67, 64],
        melodyMidi: [71, 69, 67],
        bars: 1,
      },
      {
        symbol: 'Dsus2',
        bassMidi: 38,
        padMidi: [50, 57, 62, 64],
        arpeggioMidi: [62, 66, 69, 74, 69, 66],
        melodyMidi: [69, 67, 66],
        bars: 1,
      },
    ],
  },
  'arpa-atmosfera': {
    keyName: 'Fa Mayor (F)',
    chords: [
      {
        symbol: 'Fmaj7',
        bassMidi: 41,
        padMidi: [53, 57, 60, 64],
        arpeggioMidi: [65, 69, 72, 76, 72, 69],
        melodyMidi: [72, 76, 74],
        bars: 1,
      },
      {
        symbol: 'Dm9',
        bassMidi: 38,
        padMidi: [50, 53, 57, 64],
        arpeggioMidi: [62, 65, 69, 72, 69, 65],
        melodyMidi: [72, 69, 67],
        bars: 1,
      },
      {
        symbol: 'Bbmaj7',
        bassMidi: 46,
        padMidi: [53, 58, 62, 65],
        arpeggioMidi: [58, 62, 65, 69, 65, 62],
        melodyMidi: [69, 70, 69],
        bars: 1,
      },
      {
        symbol: 'Cadd9',
        bassMidi: 48,
        padMidi: [52, 55, 60, 62],
        arpeggioMidi: [60, 64, 67, 74, 67, 64],
        melodyMidi: [67, 65, 64],
        bars: 1,
      },
    ],
  },
  'coro-sereno': {
    keyName: 'Do Mayor (C)',
    chords: [
      {
        symbol: 'Cmaj9',
        bassMidi: 48,
        padMidi: [52, 55, 59, 62],
        arpeggioMidi: [60, 64, 67, 71, 74, 71],
        melodyMidi: [72, 71, 67],
        bars: 1,
      },
      {
        symbol: 'Am9',
        bassMidi: 45,
        padMidi: [52, 55, 59, 60],
        arpeggioMidi: [57, 60, 64, 67, 71, 67],
        melodyMidi: [69, 67, 64],
        bars: 1,
      },
      {
        symbol: 'Fmaj7',
        bassMidi: 41,
        padMidi: [53, 57, 60, 64],
        arpeggioMidi: [65, 69, 72, 76, 72, 69],
        melodyMidi: [72, 74, 72],
        bars: 1,
      },
      {
        symbol: 'G6sus4',
        bassMidi: 43,
        padMidi: [50, 55, 60, 64],
        arpeggioMidi: [62, 67, 71, 74, 71, 67],
        melodyMidi: [71, 69, 67],
        bars: 1,
      },
    ],
  },
};

const ATMOSPHERE_DESCRIPTIONS: Record<AtmosphereStyle, string> = {
  'piano-cuerdas': 'piano íntimo con fieltro suave y cuerdas cálidas y pausadas',
  'guitarra-acustica': 'guitarra acústica arpegiada con calidez orgánica y madera serena',
  'arpa-atmosfera': 'arpa delicada con pads etéreos y destellos contemplativos',
  'coro-sereno': 'armonías vocales suaves, órgano ambiental y resonancia de paz',
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

function sanitizeArrangement(
  raw: Partial<MusicalArrangement> | undefined,
  atmosphere: AtmosphereStyle,
  targetBpm: number
): MusicalArrangement {
  const safeBpm = clamp(
    typeof raw?.bpm === 'number' ? raw.bpm : targetBpm,
    56,
    76
  );
  const fallback = FALLBACK_PROGRESSIONS[atmosphere];

  const validChords: ChordStep[] = [];
  if (Array.isArray(raw?.chords) && raw.chords.length >= 4) {
    for (const c of raw.chords.slice(0, 8)) {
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
          .map((n) => clamp(Number(n) || 64, 55, 81));
        const melodyMidi =
          Array.isArray(c.melodyMidi) && c.melodyMidi.length >= 2
            ? c.melodyMidi
                .slice(0, 4)
                .map((n) => clamp(Number(n) || 69, 60, 84))
            : arpeggioMidi.slice(1, 4);

        validChords.push({
          symbol: c.symbol.trim().slice(0, 12) || 'Cmaj7',
          bassMidi,
          padMidi,
          arpeggioMidi,
          melodyMidi,
          bars: clamp(typeof c.bars === 'number' ? c.bars : 1, 1, 2),
        });
      }
    }
  }

  return {
    keyName:
      typeof raw?.keyName === 'string' && raw.keyName.trim().length > 0
        ? raw.keyName.trim().slice(0, 32)
        : fallback.keyName,
    bpm: safeBpm,
    atmosphere,
    introBars: 2,
    outroBars: 2,
    chords: validChords.length >= 4 ? validChords : fallback.chords,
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
  // Fallback for 24kHz mono 16-bit PCM (48,000 bytes/sec)
  return Math.max(1, (wavBuffer.length - 44) / 48000);
}

function buildVocalPerformanceScript(sections: LyricSection[]): string {
  const parts: string[] = [];
  for (const section of sections) {
    const cleanLines = section.lines
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
    if (cleanLines.length === 0) continue;
    // Join lines with gentle cadence punctuation and breathing space between stanzas
    const stanzaText = cleanLines
      .map((line) => (/[.,;!?…]$/.test(line) ? line : `${line},`))
      .join(' ... ');
    parts.push(stanzaText);
  }
  return parts.join(' <breath> ... ');
}

function getVoiceStyleDirection(
  voice: VoiceOption,
  atmosphere: AtmosphereStyle,
  bpm: number
): string {
  const paceDesc =
    bpm <= 62
      ? 'very slow, meditative, unhurried cadence'
      : bpm <= 70
        ? 'calm, gentle, unhurried lyrical cadence'
        : 'soft, flowing, peaceful poetic cadence';

  const voiceTone: Record<Exclude<VoiceOption, 'instrumental'>, string> = {
    Kore: 'Warm, tender female contemplative voice with soft breathy resonance',
    Zephyr: 'Luminous, serene, delicate female voice with peaceful intimacy',
    Charon: 'Deep, warm, comforting male voice with gentle acoustic presence',
    Fenrir: 'Calm, reflective, steady male baritone with tender sincerity',
  };

  const timbre =
    voice === 'instrumental' ? '' : voiceTone[voice];

  return `${timbre}. Deliver these Spanish song lyrics in a ${paceDesc}, softly melodic and deeply soothing, like an intimate acoustic psalm accompanied by ${ATMOSPHERE_DESCRIPTIONS[atmosphere]}. Pause gently between phrases and let every image breathe with stillness and warmth.`;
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
  maxAttempts = 3,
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
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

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

      const atmosphere: AtmosphereStyle = VALID_ATMOSPHERES.includes(
        body.atmosphere as AtmosphereStyle
      )
        ? (body.atmosphere as AtmosphereStyle)
        : 'piano-cuerdas';

      const targetBpm = clamp(
        typeof body.targetBpm === 'number' ? body.targetBpm : 66,
        56,
        76
      );

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error:
            'No se encontró la clave GEMINI_API_KEY en el servidor. Configúrala en Settings > Secrets.',
        });
        return;
      }

      const prompt = `Transforma el siguiente salmo o pensamiento en una letra de canción poética en español, pensada para un ritmo tranquilo (${targetBpm} BPM) con atmósfera de ${ATMOSPHERE_DESCRIPTIONS[atmosphere]}.

Texto de inspiración:
"""
${sourceText}
"""

Requisitos para la letra y el arreglo musical:
1. Escribe exclusivamente en español natural, poético, sereno y cantable, conservando fielmente el alma, las imágenes y el consuelo del texto original.
2. Estructura la canción en exactamente 4 o 5 secciones claras: "Estrofa 1", "Estribillo", "Estrofa 2", "Puente" (opcional) y "Final".
3. Cada sección debe tener entre 3 y 4 versos cortos y respirables (6 a 11 sílabas por verso), para que fluyan con calma y belleza en un tempo lento.
4. Diseña una progresión armónica tranquila de 4 acordes consonantes y cálidos (usando acordes maj7, add9, sus2, m9 en una sola tonalidad coherente como Do Mayor, Re Mayor, Fa Mayor o Sol Mayor).
5. En cada acorde proporciona notas MIDI válidas y armónicamente consonantes dentro de la tonalidad elegida:
   - bassMidi: 1 nota grave (36 a 50)
   - padMidi: 4 notas cálidas del acorde (48 a 70)
   - arpeggioMidi: 6 notas para arpegio suave ascendente y descendente (57 a 79)
   - melodyMidi: 3 notas suaves de melodía diatónica (64 a 81)
   - bars: 1 compás por acorde.`;

      const lyricsResponseSchema = {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description:
              'Título poético y sobrio de la canción en español (2 a 6 palabras).',
          },
          subtitle: {
            type: Type.STRING,
            description:
              'Breve subtítulo o referencia espiritual/poética (máx. 10 palabras).',
          },
          mood: {
            type: Type.STRING,
            description:
              'Descripción breve del carácter emocional (ej. Paz serena y refugio).',
          },
          sections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: {
                  type: Type.STRING,
                  description:
                    'Nombre de la sección: Estrofa 1, Estribillo, Estrofa 2, Puente o Final.',
                },
                dynamic: {
                  type: Type.STRING,
                  description: 'Intensidad musical: suave, calido o elevado.',
                },
                lines: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Versos poéticos cortos y cantables.',
                },
              },
              required: ['label', 'dynamic', 'lines'],
            },
          },
          arrangement: {
            type: Type.OBJECT,
            properties: {
              keyName: {
                type: Type.STRING,
                description: 'Tonalidad musical en español, ej. Re Mayor (D).',
              },
              bpm: {
                type: Type.INTEGER,
                description: 'Tempo tranquilo entre 56 y 76 BPM.',
              },
              chords: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    symbol: { type: Type.STRING },
                    bassMidi: { type: Type.INTEGER },
                    padMidi: {
                      type: Type.ARRAY,
                      items: { type: Type.INTEGER },
                    },
                    arpeggioMidi: {
                      type: Type.ARRAY,
                      items: { type: Type.INTEGER },
                    },
                    melodyMidi: {
                      type: Type.ARRAY,
                      items: { type: Type.INTEGER },
                    },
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
                },
              },
            },
            required: ['keyName', 'bpm', 'chords'],
          },
        },
        required: ['title', 'subtitle', 'mood', 'sections', 'arrangement'],
      };

      const systemInstruction =
        'Eres un compositor lírico y arreglista de música acústica contemplativa en español. Creas letras sobrias, profundas, cantables y llenas de paz, junto con progresiones armónicas diatónicas suaves y exactas en notas MIDI.';

      const withTimeout = <T,>(promise: Promise<T>, ms: number): Promise<T> =>
        new Promise<T>((resolve, reject) => {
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
        atmosphere,
        targetBpm
      );

      res.json({
        title: (parsed.title || 'Canto de Quietud').trim(),
        subtitle: (parsed.subtitle || 'Inspirado en tu reflexión').trim(),
        mood: (parsed.mood || 'Sereno y contemplativo').trim(),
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
      const sections = Array.isArray(body.sections) ? body.sections : [];

      if (sections.length === 0) {
        res.status(400).json({
          error: 'Primero genera o escribe la letra antes de crear la canción.',
        });
        return;
      }

      const atmosphere: AtmosphereStyle = VALID_ATMOSPHERES.includes(
        body.atmosphere as AtmosphereStyle
      )
        ? (body.atmosphere as AtmosphereStyle)
        : 'piano-cuerdas';

      const targetBpm = clamp(
        typeof body.targetBpm === 'number' ? body.targetBpm : 66,
        56,
        76
      );

      const voice: VoiceOption = VALID_VOICES.includes(
        body.voice as VoiceOption
      )
        ? (body.voice as VoiceOption)
        : 'Kore';

      const arrangement = sanitizeArrangement(
        body.arrangement,
        atmosphere,
        targetBpm
      );

      if (voice === 'instrumental') {
        // Pure calm instrumental song duration (~68-85 seconds depending on BPM)
        const beatSec = 60 / arrangement.bpm;
        const totalBars =
          arrangement.introBars +
          arrangement.chords.reduce((sum, c) => sum + c.bars, 0) * 4 +
          arrangement.outroBars;
        const instrumentalDuration = Math.round(totalBars * 4 * beatSec);
        res.json({
          vocalAudioDataUrl: null,
          vocalDurationSec: instrumentalDuration,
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

      const script = buildVocalPerformanceScript(sections);
      if (!script) {
        res.status(400).json({
          error: 'La letra no contiene versos para interpretar.',
        });
        return;
      }

      const styleInstruction = getVoiceStyleDirection(
        voice,
        atmosphere,
        arrangement.bpm
      );

      let base64Audio: string | undefined;

      try {
        const ttsResponse = await withRetry(
          () =>
            ttsAi.models.generateContent({
              model: 'gemini-3.8-flash-tts',
              contents: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: script,
                      speechMetadata: {
                        style: styleInstruction,
                      },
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
          ttsResponse.candidates?.[0]?.content?.parts?.find(
            (p) => p.inlineData?.data
          )?.inlineData?.data;
      } catch (primaryTtsErr) {
        console.warn(
          'Fallback a gemini-3.8-flash-lite-tts tras error en flash-tts:',
          primaryTtsErr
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
                      text: script.replaceAll('<breath>', '...'),
                      speechMetadata: {
                        style: styleInstruction,
                      },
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
        throw new Error('No se recibió audio de voz desde el modelo.');
      }

      const wavBuffer = Buffer.from(base64Audio, 'base64');
      const vocalDurationSec = estimateWavDurationSeconds(wavBuffer);
      const vocalAudioDataUrl = `data:audio/wav;base64,${base64Audio}`;

      res.json({
        vocalAudioDataUrl,
        vocalDurationSec,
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
