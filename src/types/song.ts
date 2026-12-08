export type RhythmStyle =
  | 'balada-acustica'
  | 'vals-sereno'
  | 'bossa-suave'
  | 'lofi-contemplativo'
  | 'folk-adoracion'
  | 'piano-clasico';

export type TimeSignature = '4/4' | '3/4' | '6/8';

export type VoiceOption =
  | 'Kore'
  | 'Zephyr'
  | 'Charon'
  | 'Fenrir'
  | 'instrumental';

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
  rhythm: RhythmStyle;
  timeSignature: TimeSignature;
  customMusicStyle?: string;
  introBars: number;
  outroBars: number;
  verseChords: ChordStep[];
  chorusChords: ChordStep[];
}

export interface SectionVocalClip {
  sectionId: string;
  audioDataUrl: string;
  durationSec: number;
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
  sectionVocals?: SectionVocalClip[];
  totalDurationSec?: number;
}

export interface MixerSettings {
  vocalVolume: number;
  rhythmVolume: number;
  harmonyVolume: number;
  melodyVolume: number;
  reverbAmount: number;
}

export interface GenerateLyricsRequest {
  sourceText: string;
  rhythm: RhythmStyle;
  targetBpm: number;
  customMusicStyle?: string;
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
  rhythm: RhythmStyle;
  targetBpm: number;
  customMusicStyle?: string;
  voice: VoiceOption;
  arrangement: MusicalArrangement;
}

export interface ComposeSongResponse {
  sectionVocals: SectionVocalClip[];
  arrangement: MusicalArrangement;
}
