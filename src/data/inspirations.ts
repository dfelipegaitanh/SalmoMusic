import type { AtmosphereStyle, VoiceOption } from '../types/song';

export interface InspirationExample {
  id: string;
  title: string;
  sourceLabel: string;
  atmosphere: AtmosphereStyle;
  bpm: number;
  text: string;
}

export const INSPIRATION_EXAMPLES: InspirationExample[] = [
  {
    id: 'salmo-23',
    title: 'Aguas de reposo',
    sourceLabel: 'Salmo 23',
    atmosphere: 'piano-cuerdas',
    bpm: 64,
    text: 'El Señor es mi pastor, nada me faltará. En lugares de delicados pastos me hará descansar; junto a aguas de reposo me pastoreará. Confortará mi alma y me guiará por sendas de justicia. Aunque ande en valle de sombra, no temeré mal alguno, porque tu presencia me acompaña.',
  },
  {
    id: 'salmo-121',
    title: 'Alzaré mis ojos',
    sourceLabel: 'Salmo 121',
    atmosphere: 'guitarra-acustica',
    bpm: 68,
    text: 'Alzaré mis ojos a los montes; ¿de dónde vendrá mi socorro? Mi socorro viene de quien hizo los cielos y la tierra. No permitirá que resbale tu pie ni se dormirá el que te guarda. El sol no te fatigará de día, ni la luna de noche; guardará tu salida y tu entrada desde ahora y para siempre.',
  },
  {
    id: 'calma-interior',
    title: 'Quietud al anochecer',
    sourceLabel: 'Pensamiento',
    atmosphere: 'arpa-atmosfera',
    bpm: 60,
    text: 'Cuando el ruido del día por fin se apaga, descubro que no necesito correr para encontrar sentido. En el silencio lento de la noche, cada preocupación suelta su peso, la respiración vuelve a su cauce y la paz florece suave como una luz encendida en casa.',
  },
  {
    id: 'gratitud-alba',
    title: 'Luz de la mañana',
    sourceLabel: 'Reflexión',
    atmosphere: 'coro-sereno',
    bpm: 66,
    text: 'Gracias por esta mañana nueva que llega sin prisa, por el aire limpio que entra por la ventana y por el regalo sencillo de comenzar otra vez. Que mis pasos hoy sean mansos, mis palabras sean refugio y mi corazón permanezca agradecido.',
  },
];

export interface AtmosphereOption {
  id: AtmosphereStyle;
  label: string;
  detail: string;
}

export const ATMOSPHERE_OPTIONS: AtmosphereOption[] = [
  {
    id: 'piano-cuerdas',
    label: 'Piano y Cuerdas',
    detail: 'Piano íntimo de fieltro con cuerdas cálidas',
  },
  {
    id: 'guitarra-acustica',
    label: 'Guitarra Acústica',
    detail: 'Arpegios suaves de cuerdas de nailon y madera',
  },
  {
    id: 'arpa-atmosfera',
    label: 'Arpa y Atmósfera',
    detail: 'Arpa delicada y acordes suspendidos etéreos',
  },
  {
    id: 'coro-sereno',
    label: 'Coro Sereno',
    detail: 'Voces ambientales suaves con piano pausado',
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
    role: 'Voz femenina cálida y serena',
  },
  {
    id: 'Zephyr',
    name: 'Clara',
    role: 'Voz femenina suave y luminosa',
  },
  {
    id: 'Charon',
    name: 'Mateo',
    role: 'Voz masculina profunda y apacible',
  },
  {
    id: 'Fenrir',
    name: 'Daniel',
    role: 'Voz masculina contemplativa',
  },
  {
    id: 'instrumental',
    name: 'Solo instrumental',
    role: 'Música tranquila sin voz recitada',
  },
];
