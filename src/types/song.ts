export type AtmosphereStyle =
  | 'piano-cuerdas'
  | 'guitarra-acustica'
  | 'arpa-atmosfera'
  | 'coro-sereno';

export type VoiceOption =
  | 'Kore'
  | 'Zephyr'
  | 'Charon'
  | 'Fenrir'
  | 'instrumental';

export type TempoPreset = 'sereno' | 'tranquilo' | 'flujo';

export interface LyricSection {
  id: string;
  label: string;
  lines: string[];
  dynamic: 'suave' | 'calido' | 'elevado';
}

export interface ChordStep {
  symbol: string;
  bassMidi: number;
  padMidi: number[];
  arpeggioMidi: number[];
  melodyMidi: number[];
  bars: number;
}

export interface MusicalArrangement {
  keyName: string;
  bpm: number;
  atmosphere: AtmosphereStyle;
  introBars: number;
  outroBars: number;
  chords: ChordStep[];
}

export interface SongProject {
  id: string;
  sourceText: string;
  title: string;
  subtitle: string;
  mood: string;
  sections: LyricSection[];
  arrangement: MusicalArrangement;
  voice: VoiceOption;
  createdAt: number;
  vocalAudioDataUrl?: string;
  vocalDurationSec?: number;
}

export interface MixerSettings {
  vocalVolume: number;
  instrumentVolume: number;
  padVolume: number;
  reverbAmount: number;
}

export interface GenerateLyricsRequest {
  sourceText: string;
  atmosphere: AtmosphereStyle;
  targetBpm: number;
}

export interface GenerateLyricsResponse {
  title: string;
  subtitle: string;
  mood: string;
  sections: LyricSection[];
  arrangement: MusicalArrangement;
}

export interface ComposeSongRequest {
  title: string;
  sections: LyricSection[];
  atmosphere: AtmosphereStyle;
  targetBpm: number;
  voice: VoiceOption;
  arrangement: MusicalArrangement;
}

export interface ComposeSongResponse {
  vocalAudioDataUrl: string | null;
  vocalDurationSec: number;
  arrangement: MusicalArrangement;
}
