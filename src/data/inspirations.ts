import type { RhythmStyle, TimeSignature, VoiceOption } from '../types/song';

export interface InspirationExample {
  id: string;
  title: string;
  sourceLabel: string;
  rhythm: RhythmStyle;
  bpm: number;
  text: string;
}

export const INSPIRATION_EXAMPLES: InspirationExample[] = [
  {
    id: 'salmo-23',
    title: 'Aguas de reposo',
    sourceLabel: 'Salmo 23',
    rhythm: 'balada-acustica',
    bpm: 72,
    text: 'El Señor es mi pastor, nada me faltará. En lugares de delicados pastos me hará descansar; junto a aguas de reposo me pastoreará. Confortará mi alma y me guiará por sendas de justicia. Aunque ande en valle de sombra, no temeré mal alguno, porque tu presencia me acompaña.',
  },
  {
    id: 'salmo-121',
    title: 'Alzaré mis ojos',
    sourceLabel: 'Salmo 121',
    rhythm: 'folk-adoracion',
    bpm: 74,
    text: 'Alzaré mis ojos a los montes; ¿de dónde vendrá mi socorro? Mi socorro viene de quien hizo los cielos y la tierra. No permitirá que resbale tu pie ni se dormirá el que te guarda. El sol no te fatigará de día, ni la luna de noche; guardará tu salida y tu entrada desde ahora y para siempre.',
  },
  {
    id: 'calma-interior',
    title: 'Quietud al anochecer',
    sourceLabel: 'Pensamiento',
    rhythm: 'bossa-suave',
    bpm: 80,
    text: 'Cuando el ruido del día por fin se apaga, descubro que no necesito correr para encontrar sentido. En el silencio lento de la noche, cada preocupación suelta su peso, la respiración vuelve a su cauce y la paz florece suave como una luz encendida en casa.',
  },
  {
    id: 'gratitud-alba',
    title: 'Luz de la mañana',
    sourceLabel: 'Reflexión',
    rhythm: 'vals-sereno',
    bpm: 76,
    text: 'Gracias por esta mañana nueva que llega sin prisa, por el aire limpio que entra por la ventana y por el regalo sencillo de comenzar otra vez. Que mis pasos hoy sean mansos, mis palabras sean refugio y mi corazón permanezca agradecido.',
  },
];

export interface RhythmOption {
  id: RhythmStyle;
  label: string;
  timeSignature: TimeSignature;
  defaultBpm: number;
  detail: string;
}

export const RHYTHM_OPTIONS: RhythmOption[] = [
  {
    id: 'balada-acustica',
    label: 'Balada Acústica',
    timeSignature: '4/4',
    defaultBpm: 72,
    detail: 'Guitarra rasgueada suave, bajo cálido y pulso sereno',
  },
  {
    id: 'vals-sereno',
    label: 'Vals Sereno',
    timeSignature: '3/4',
    defaultBpm: 76,
    detail: 'Compás ternario envolvente con piano, cuerdas y escobillas',
  },
  {
    id: 'bossa-suave',
    label: 'Bossa Suave',
    timeSignature: '4/4',
    defaultBpm: 80,
    detail: 'Cadencia sincopada de guitarra de nailon, clave y piano eléctrico',
  },
  {
    id: 'lofi-contemplativo',
    label: 'Lo-Fi Sereno',
    timeSignature: '4/4',
    defaultBpm: 74,
    detail: 'Piano Rhodes cálido, batería suave y bajo profundo relajado',
  },
  {
    id: 'folk-adoracion',
    label: 'Folk de Paz',
    timeSignature: '6/8',
    defaultBpm: 74,
    detail: 'Balanceo acústico en 6/8 con pulso de tambor y coros suaves',
  },
  {
    id: 'piano-clasico',
    label: 'Piano y Cuerdas',
    timeSignature: '4/4',
    defaultBpm: 66,
    detail: 'Piano expresivo de fieltro, chelo y melodía lírica',
  },
];

export interface VoiceProfile {
  id: VoiceOption;
  name: string;
  role: string;
}

export const VOICE_PROFILES: VoiceProfile[] = [
  {
    id: 'Kore',
    name: 'Elena',
    role: 'Voz femenina cálida y lírica',
  },
  {
    id: 'Zephyr',
    name: 'Clara',
    role: 'Voz femenina suave y luminosa',
  },
  {
    id: 'Charon',
    name: 'Mateo',
    role: 'Voz masculina cálida y profunda',
  },
  {
    id: 'Fenrir',
    name: 'Daniel',
    role: 'Voz masculina íntima y serena',
  },
  {
    id: 'instrumental',
    name: 'Solo instrumental',
    role: 'Canción completa con melodía líder sin voz',
  },
];
