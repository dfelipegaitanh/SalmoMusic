import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Feather, Loader2 } from 'lucide-react';
import { CalmSongEngine } from './audio/calmSongEngine';
import { Header } from './components/Header';
import { LibrarySection } from './components/LibrarySection';
import { LyricsSheet } from './components/LyricsSheet';
import { SongPlayerPanel } from './components/SongPlayerPanel';
import {
  INSPIRATION_EXAMPLES,
  RHYTHM_OPTIONS,
  type InspirationExample,
} from './data/inspirations';
import type {
  ComposeSongResponse,
  GenerateLyricsResponse,
  LyricSection,
  MixerSettings,
  MusicalArrangement,
  RhythmStyle,
  SongProject,
  VoiceOption,
} from './types/song';

const HERO_IMAGE_URL =
  '/src/assets/images/studio_morning_piano_1796692748202.jpg';
const STORAGE_KEY = 'salmo_cadencia_library_v2';

const DEFAULT_MIXER: MixerSettings = {
  vocalVolume: 0.92,
  rhythmVolume: 0.84,
  harmonyVolume: 0.78,
  melodyVolume: 0.72,
  reverbAmount: 0.42,
};

function loadLibrary(): SongProject[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter(
          (item) =>
            item &&
            item.arrangement &&
            Array.isArray(item.arrangement.verseChords)
        )
      : [];
  } catch {
    return [];
  }
}

function saveLibrary(items: SongProject[]) {
  try {
    const compact = items.slice(0, 24).map((item) => ({
      ...item,
      sectionVocals: undefined,
    }));
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
  } catch {
    // Ignore storage quota errors
  }
}

export default function App() {
  const engineRef = useRef<CalmSongEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new CalmSongEngine();
  }
  const engine = engineRef.current;

  const lyricsSectionRef = useRef<HTMLDivElement | null>(null);
  const playerSectionRef = useRef<HTMLDivElement | null>(null);

  const [heroImgError, setHeroImgError] = useState(false);

  // Step 1: Source Psalm / Thought input & 6 calm rhythms
  const [sourceText, setSourceText] = useState('');
  const [rhythm, setRhythm] = useState<RhythmStyle>('balada-acustica');
  const [customMusicStyle, setCustomMusicStyle] = useState('');
  const [targetBpm, setTargetBpm] = useState<number>(72);

  // Step 2 & 3: Active generated project
  const [project, setProject] = useState<SongProject | null>(null);
  const [voice, setVoice] = useState<VoiceOption>('Kore');
  const [audioOutOfSync, setAudioOutOfSync] = useState(false);

  // Loading & error states
  const [isGeneratingLyrics, setIsGeneratingLyrics] = useState(false);
  const [isComposingSong, setIsComposingSong] = useState(false);
  const [isExportingWav, setIsExportingWav] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Playback states
  const [hasAudioReady, setHasAudioReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentChord, setCurrentChord] = useState('—');
  const [currentSectionLabel, setCurrentSectionLabel] = useState('Intro');
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [mixer, setMixer] = useState<MixerSettings>(DEFAULT_MIXER);

  // Saved library
  const [library, setLibrary] = useState<SongProject[]>(() => loadLibrary());

  useEffect(() => {
    engine.setOnEnded(() => {
      setIsPlaying(false);
      setCurrentTime(0);
      setActiveSectionId(null);
      setCurrentSectionLabel('Intro');
    });
    return () => {
      engine.stop();
    };
  }, [engine]);

  // Frame-accurate playback clock syncing chord, section label, and active lyric stanza
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;

    const tick = () => {
      const now = engine.getCurrentTime();
      const snap = engine.getPlaybackSnapshot(now);
      setCurrentTime(now);
      setCurrentChord(snap.chord);
      setCurrentSectionLabel(snap.sectionLabel);
      setActiveSectionId(snap.sectionId);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [engine, isPlaying]);

  const isSavedInLibrary = useMemo(() => {
    if (!project) return false;
    return library.some((item) => item.id === project.id);
  }, [library, project]);

  const handleSelectRhythmWithDefaultBpm = (nextRhythm: RhythmStyle) => {
    const opt = RHYTHM_OPTIONS.find((r) => r.id === nextRhythm);
    setRhythm(nextRhythm);
    if (opt) setTargetBpm(opt.defaultBpm);
    if (hasAudioReady) setAudioOutOfSync(true);
  };

  const handleSwitchRhythmLive = async (nextRhythm: RhythmStyle) => {
    if (!project || !hasAudioReady) return;
    const opt = RHYTHM_OPTIONS.find((r) => r.id === nextRhythm);
    if (!opt) return;

    const nextArrangement: MusicalArrangement = {
      ...project.arrangement,
      rhythm: nextRhythm,
      timeSignature: opt.timeSignature,
      bpm: opt.defaultBpm,
    };

    const wasPlaying = isPlaying;
    setRhythm(nextRhythm);
    setTargetBpm(opt.defaultBpm);

    const plan = await engine.loadSong(
      nextArrangement,
      project.sections,
      project.sectionVocals ?? []
    );
    engine.setMixer(mixer);

    setProject({
      ...project,
      arrangement: nextArrangement,
      totalDurationSec: plan.totalDurationSec,
    });
    setDuration(plan.totalDurationSec);
    setCurrentTime(0);
    setCurrentChord(plan.chordTimeline[0]?.symbol ?? '—');
    setCurrentSectionLabel(plan.chordTimeline[0]?.sectionLabel ?? 'Intro');
    setActiveSectionId(null);
    setAudioOutOfSync(false);

    if (wasPlaying) {
      await engine.play(0);
      setIsPlaying(true);
    }
  };

  const handleResetStudio = () => {
    engine.stop();
    setIsPlaying(false);
    setHasAudioReady(false);
    setCurrentTime(0);
    setDuration(0);
    setCurrentChord('—');
    setCurrentSectionLabel('Intro');
    setActiveSectionId(null);
    setProject(null);
    setSourceText('');
    setCustomMusicStyle('');
    setErrorMessage(null);
    setAudioOutOfSync(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUseInspiration = (example: InspirationExample) => {
    setSourceText(example.text);
    setRhythm(example.rhythm);
    setTargetBpm(example.bpm);
    setErrorMessage(null);
    document
      .getElementById('estudio')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleGenerateLyrics = async () => {
    const trimmed = sourceText.trim();
    if (trimmed.length < 8) {
      setErrorMessage(
        'Introduce al menos una frase o un párrafo de un salmo o pensamiento para generar la letra.'
      );
      return;
    }

    setErrorMessage(null);
    setIsGeneratingLyrics(true);
    engine.stop();
    setIsPlaying(false);
    setHasAudioReady(false);
    setCurrentTime(0);
    setActiveSectionId(null);

    try {
      const response = await fetch('/api/lyrics/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceText: trimmed,
          rhythm,
          targetBpm,
          customMusicStyle: customMusicStyle.trim() || undefined,
        }),
      });

      const data = (await response.json()) as GenerateLyricsResponse & {
        error?: string;
      };

      if (!response.ok || data.error) {
        throw new Error(
          data.error || 'No se pudo generar la letra en este momento.'
        );
      }

      const nextProject: SongProject = {
        id: `song-${Date.now()}`,
        sourceText: trimmed,
        title: data.title,
        subtitle: data.subtitle,
        mood: data.mood,
        sections: data.sections,
        arrangement: data.arrangement,
        voice,
        createdAt: Date.now(),
      };

      setProject(nextProject);
      setTargetBpm(data.arrangement.bpm);
      setRhythm(data.arrangement.rhythm);
      setAudioOutOfSync(false);

      window.setTimeout(() => {
        lyricsSectionRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 100);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al generar la letra.'
      );
    } finally {
      setIsGeneratingLyrics(false);
    }
  };

  const handleComposeSong = async () => {
    if (!project) return;
    setErrorMessage(null);
    setIsComposingSong(true);
    engine.stop();
    setIsPlaying(false);

    try {
      const cleanSections = project.sections
        .map((sec) => ({
          ...sec,
          lines: sec.lines.map((l) => l.trim()).filter((l) => l.length > 0),
        }))
        .filter((sec) => sec.lines.length > 0);

      if (cleanSections.length === 0) {
        throw new Error(
          'Añade al menos un verso en la letra antes de crear la canción.'
        );
      }

      const opt = RHYTHM_OPTIONS.find((r) => r.id === rhythm);
      const response = await fetch('/api/song/compose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: project.title,
          sections: cleanSections,
          rhythm,
          targetBpm,
          customMusicStyle: customMusicStyle.trim() || undefined,
          voice,
          arrangement: {
            ...project.arrangement,
            rhythm,
            timeSignature: opt?.timeSignature ?? '4/4',
            bpm: targetBpm,
            customMusicStyle: customMusicStyle.trim() || undefined,
          },
        }),
      });

      const data = (await response.json()) as ComposeSongResponse & {
        error?: string;
      };

      if (!response.ok || data.error) {
        throw new Error(
          data.error || 'No se pudo componer la canción en este momento.'
        );
      }

      const plan = await engine.loadSong(
        data.arrangement,
        cleanSections,
        data.sectionVocals
      );
      engine.setMixer(mixer);

      const updatedProject: SongProject = {
        ...project,
        sections: cleanSections,
        arrangement: data.arrangement,
        voice,
        sectionVocals: data.sectionVocals,
        totalDurationSec: plan.totalDurationSec,
      };

      setProject(updatedProject);
      setDuration(plan.totalDurationSec);
      setCurrentTime(0);
      setCurrentChord(plan.chordTimeline[0]?.symbol ?? '—');
      setCurrentSectionLabel(plan.chordTimeline[0]?.sectionLabel ?? 'Intro');
      setActiveSectionId(null);
      setHasAudioReady(true);
      setAudioOutOfSync(false);

      window.setTimeout(() => {
        playerSectionRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 120);

      await engine.play(0);
      setIsPlaying(true);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al crear la canción.'
      );
    } finally {
      setIsComposingSong(false);
    }
  };

  const handleTogglePlay = async () => {
    if (!hasAudioReady) return;
    if (isPlaying) {
      await engine.pause();
      setIsPlaying(false);
    } else {
      await engine.play();
      setIsPlaying(true);
    }
  };

  const handleRestart = async () => {
    if (!hasAudioReady) return;
    setCurrentTime(0);
    await engine.play(0);
    setIsPlaying(true);
  };

  const handleSeek = async (sec: number) => {
    if (!hasAudioReady) return;
    const snap = engine.getPlaybackSnapshot(sec);
    setCurrentTime(sec);
    setCurrentChord(snap.chord);
    setCurrentSectionLabel(snap.sectionLabel);
    setActiveSectionId(snap.sectionId);
    await engine.seek(sec);
  };

  const handleMixerChange = (next: MixerSettings) => {
    setMixer(next);
    engine.setMixer(next);
  };

  const handleDownloadWav = async () => {
    if (!project || !hasAudioReady) return;
    setIsExportingWav(true);
    setErrorMessage(null);
    try {
      const wavBlob = await engine.exportWavBlob(
        project.arrangement,
        project.sections,
        project.sectionVocals ?? [],
        mixer
      );
      const url = URL.createObjectURL(wavBlob);
      const link = document.createElement('a');
      link.href = url;
      const slug = project.title
        .toLowerCase()
        .replace(/[^a-z0-9áéíóúñ]+/gi, '-')
        .replace(/^-|-$/g, '');
      link.download = `${slug || 'salmo-cadencia'}.wav`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setErrorMessage(
        'No se pudo renderizar el archivo de audio para descarga.'
      );
    } finally {
      setIsExportingWav(false);
    }
  };

  const handleSaveToLibrary = () => {
    if (!project) return;
    const next = [
      project,
      ...library.filter((item) => item.id !== project.id),
    ];
    setLibrary(next);
    saveLibrary(next);
  };

  const handleSelectFromLibrary = (item: SongProject) => {
    engine.stop();
    setIsPlaying(false);
    setHasAudioReady(false);
    setCurrentTime(0);
    setDuration(0);
    setActiveSectionId(null);
    setSourceText(item.sourceText);
    setRhythm(item.arrangement.rhythm);
    setCustomMusicStyle(item.arrangement.customMusicStyle ?? '');
    setTargetBpm(item.arrangement.bpm);
    setVoice(item.voice);
    setProject(item);
    setAudioOutOfSync(false);
    setErrorMessage(null);

    window.setTimeout(() => {
      lyricsSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 80);
  };

  const handleDeleteFromLibrary = (id: string) => {
    const next = library.filter((item) => item.id !== id);
    setLibrary(next);
    saveLibrary(next);
  };

  const handleUpdateTitle = (title: string) => {
    if (!project) return;
    setProject({ ...project, title });
  };

  const handleUpdateSections = (sections: LyricSection[]) => {
    if (!project) return;
    setProject({ ...project, sections });
    if (hasAudioReady) setAudioOutOfSync(true);
  };

  const activeRhythmOption = RHYTHM_OPTIONS.find((r) => r.id === rhythm);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#18181B]">
      <Header onNewCreation={handleResetStudio} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 lg:px-10">
        {/* Editorial Hero Split */}
        <section className="py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <p className="text-xs font-medium text-[#78716C]">
              Estudio poético y musical · 6 ritmos tranquilos
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold tracking-tight text-[#18181B] leading-[1.08] [text-wrap:balance]">
              De un salmo o pensamiento a una canción serena.
            </h1>
            <p className="text-base text-[#57534E] leading-relaxed max-w-xl">
              Escribe un párrafo que quieras meditar, genera una letra cantable
              con estrofas y estribillo y prodúcela en balada acústica, vals
              3/4, bossa suave, lo-fi sereno, folk 6/8 o piano clásico.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#78716C]">
              <span>01. Salmo o pensamiento</span>
              <span aria-hidden="true">·</span>
              <span>02. Letra con estribillo editable</span>
              <span aria-hidden="true">·</span>
              <span>03. Canción completa con ritmo y WAV</span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="w-full h-64 sm:h-72 lg:h-full min-h-[260px] rounded-2xl overflow-hidden border border-[#E6E3DC] bg-[#EAE6DD]">
              {!heroImgError ? (
                <img
                  src={HERO_IMAGE_URL}
                  alt="Cuaderno abierto con luz de mañana junto a un piano acústico"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#EFECE4] to-[#E0DBD0]">
                  <span className="font-editorial italic text-2xl text-[#1E3A4C]">
                    Palabra, ritmo y armonía
                  </span>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Global Error Banner */}
        {errorMessage && (
          <div
            role="alert"
            className="mb-8 flex items-start gap-3 px-5 py-4 rounded-xl bg-[#FDF2F2] border border-[#E5C1C1] text-sm text-[#8C2B2B]"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <div className="flex-1">{errorMessage}</div>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-xs font-medium underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* Step 1: Source Psalm / Thought Studio Input */}
        <section id="estudio" className="pb-12 scroll-mt-24">
          <div className="bg-white border border-[#E6E3DC] rounded-2xl p-6 sm:p-8 lg:p-10 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#78716C]">
                  Paso 1 · Inspiración y ritmo
                </p>
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#18181B]">
                  Introduce un párrafo de un salmo o un pensamiento
                </h2>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#78716C]">
                {sourceText.length} / 2500
              </span>
            </div>

            <textarea
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value.slice(0, 2500))}
              rows={5}
              placeholder="Ej. «El Señor es mi pastor, nada me faltará. Junto a aguas de reposo me pastoreará…» o escribe una reflexión personal sobre la calma y el hogar."
              className="w-full rounded-xl bg-[#FAF9F6] border border-[#E6E3DC] px-5 py-4 font-editorial text-xl sm:text-[1.35rem] leading-relaxed text-[#18181B] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#1E3A4C]/50 focus:ring-2 focus:ring-[#1E3A4C]/15 transition-colors resize-y"
            />

            {/* 6 Musical Rhythms Selector */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-[#57534E]">
                  Ritmo tranquilo de la canción
                </span>
                {activeRhythmOption && (
                  <span className="text-xs text-[#78716C]">
                    {activeRhythmOption.detail}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {RHYTHM_OPTIONS.map((opt) => {
                  const active = rhythm === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectRhythmWithDefaultBpm(opt.id)}
                      className={`px-3 py-2.5 rounded-xl border text-left transition-colors duration-150 cursor-pointer min-h-[46px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A4C]/40 ${
                        active
                          ? 'bg-[#EDF2F5] border-[#1E3A4C]/45 text-[#1E3A4C]'
                          : 'bg-[#FAF9F6] border-[#E6E3DC] text-[#57534E] hover:text-[#18181B] hover:border-[#CFCAC0]'
                      }`}
                    >
                      <div className="text-xs font-medium truncate">
                        {opt.label}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums opacity-75 mt-0.5">
                        {opt.timeSignature} · {opt.defaultBpm} BPM
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Manual custom music style input + Tempo & Generate Lyrics Row */}
            <div className="pt-1 grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
              <div className="lg:col-span-5 space-y-2">
                <label
                  htmlFor="custom-music-style"
                  className="text-xs font-medium text-[#57534E] block"
                >
                  Tipo de música manual (opcional)
                </label>
                <input
                  id="custom-music-style"
                  type="text"
                  value={customMusicStyle}
                  onChange={(e) => {
                    setCustomMusicStyle(e.target.value.slice(0, 140));
                    if (hasAudioReady) setAudioOutOfSync(true);
                  }}
                  placeholder="Ej. Bolero suave, jazz acústico, trova, gospel sereno…"
                  className="w-full h-[46px] rounded-xl bg-[#FAF9F6] border border-[#E6E3DC] px-4 text-sm text-[#18181B] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#1E3A4C]/50 focus:ring-2 focus:ring-[#1E3A4C]/15 transition-colors"
                />
              </div>

              <div className="lg:col-span-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#57534E]">
                    Pulso del ritmo
                  </span>
                  <span className="font-mono tabular-nums text-[#1E3A4C] font-medium">
                    {targetBpm} BPM
                  </span>
                </div>
                <div className="h-[46px] flex items-center px-4 bg-[#F3F1EC] rounded-xl gap-3">
                  <span className="text-[11px] font-mono text-[#78716C] shrink-0">
                    58
                  </span>
                  <input
                    type="range"
                    aria-label="Velocidad tranquila en BPM"
                    min={58}
                    max={88}
                    step={2}
                    value={targetBpm}
                    onChange={(e) => {
                      setTargetBpm(Number(e.target.value));
                      if (hasAudioReady) setAudioOutOfSync(true);
                    }}
                    className="studio-slider flex-1"
                  />
                  <span className="text-[11px] font-mono text-[#78716C] shrink-0">
                    88
                  </span>
                </div>
              </div>

              <div className="lg:col-span-3">
                <button
                  type="button"
                  onClick={handleGenerateLyrics}
                  disabled={isGeneratingLyrics || sourceText.trim().length < 8}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-[#FAF9F6] bg-[#1E3A4C] hover:bg-[#162C3A] disabled:opacity-50 rounded-xl transition-colors duration-150 whitespace-nowrap min-h-[46px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A4C] focus-visible:ring-offset-2"
                >
                  {isGeneratingLyrics ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Escribiendo letra…
                    </>
                  ) : (
                    <>
                      <Feather className="w-4 h-4" />
                      Generar letra
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Step 3 Player */}
        {project && hasAudioReady && (
          <div ref={playerSectionRef} className="pb-10 scroll-mt-24">
            <SongPlayerPanel
              project={project}
              engine={engine}
              isPlaying={isPlaying}
              currentTime={currentTime}
              duration={duration}
              currentChord={currentChord}
              currentSectionLabel={currentSectionLabel}
              mixer={mixer}
              isExportingWav={isExportingWav}
              isSaved={isSavedInLibrary}
              onTogglePlay={handleTogglePlay}
              onRestart={handleRestart}
              onSeek={handleSeek}
              onMixerChange={handleMixerChange}
              onSwitchRhythmLive={handleSwitchRhythmLive}
              onDownloadWav={handleDownloadWav}
              onSaveToLibrary={handleSaveToLibrary}
            />
          </div>
        )}

        {/* Step 2: Generated Lyrics Sheet & Step 3 Song Composition Controls */}
        {project && (
          <section ref={lyricsSectionRef} className="pb-16 scroll-mt-24">
            <LyricsSheet
              project={project}
              activeSectionId={activeSectionId}
              selectedVoice={voice}
              selectedRhythm={rhythm}
              selectedBpm={targetBpm}
              customMusicStyle={customMusicStyle}
              isGeneratingLyrics={isGeneratingLyrics}
              isComposingSong={isComposingSong}
              hasAudioReady={hasAudioReady}
              audioOutOfSync={audioOutOfSync}
              onUpdateTitle={handleUpdateTitle}
              onUpdateSections={handleUpdateSections}
              onSelectVoice={(v) => {
                setVoice(v);
                if (hasAudioReady) setAudioOutOfSync(true);
              }}
              onSelectRhythm={handleSelectRhythmWithDefaultBpm}
              onSelectBpm={(bpm) => {
                setTargetBpm(bpm);
                if (hasAudioReady) setAudioOutOfSync(true);
              }}
              onChangeCustomMusicStyle={(val) => {
                setCustomMusicStyle(val);
                if (hasAudioReady) setAudioOutOfSync(true);
              }}
              onRegenerateLyrics={handleGenerateLyrics}
              onComposeSong={handleComposeSong}
            />
          </section>
        )}

        {/* Curated Inspirations Section */}
        <section
          id="inspiracion"
          className="py-14 border-t border-[#E6E3DC] scroll-mt-20"
        >
          <div className="space-y-1.5 mb-8">
            <p className="text-xs font-medium text-[#78716C]">
              Puntos de partida
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#18181B]">
              Salmos y pensamientos para empezar
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {INSPIRATION_EXAMPLES.map((example) => {
              const rOpt = RHYTHM_OPTIONS.find((r) => r.id === example.rhythm);
              return (
                <button
                  key={example.id}
                  type="button"
                  onClick={() => handleUseInspiration(example)}
                  className="text-left bg-white border border-[#E6E3DC] hover:border-[#1E3A4C]/40 rounded-2xl p-6 transition-colors duration-150 flex flex-col justify-between gap-4 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A4C]/40"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#78716C]">
                      <span>
                        {example.sourceLabel} · {rOpt?.label}
                      </span>
                      <span className="font-mono tabular-nums">
                        {example.bpm} BPM
                      </span>
                    </div>
                    <h3 className="font-editorial text-2xl font-semibold text-[#18181B] group-hover:text-[#1E3A4C] transition-colors">
                      {example.title}
                    </h3>
                    <p className="text-sm text-[#57534E] leading-relaxed line-clamp-3">
                      {example.text}
                    </p>
                  </div>

                  <span className="text-xs font-medium text-[#1E3A4C]">
                    Usar este texto en el estudio →
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Personal Library */}
        <LibrarySection
          items={library}
          activeProjectId={project?.id ?? null}
          onSelect={handleSelectFromLibrary}
          onDelete={handleDeleteFromLibrary}
        />

        {/* Quiet 3-step Editorial Process */}
        <section
          id="proceso"
          className="py-16 border-t border-[#E6E3DC] scroll-mt-20"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            <div className="space-y-2">
              <h3 className="font-editorial text-2xl font-semibold text-[#18181B]">
                01. Letra con métrica
              </h3>
              <p className="text-sm text-[#57534E] leading-relaxed">
                Cada párrafo se convierte en estrofas y estribillo con versos
                equilibrados, rima suave y progresiones distintas para verso y
                coro.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="font-editorial text-2xl font-semibold text-[#18181B]">
                02. Seis ritmos tranquilos
              </h3>
              <p className="text-sm text-[#57534E] leading-relaxed">
                Balada acústica, vals 3/4, bossa suave, lo-fi sereno, folk 6/8 y
                piano clásico: cada uno con su percusión, bajo, armonía y
                melodía guía.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="font-editorial text-2xl font-semibold text-[#18181B]">
                03. Secciones sincronizadas
              </h3>
              <p className="text-sm text-[#57534E] leading-relaxed">
                Cada estrofa entra exactamente al inicio del compás, con
                estribillo más amplio, interludio instrumental y descarga en
                WAV.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E6E3DC] py-8">
        <div className="max-w-6xl mx-auto px-6 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#78716C]">
          <span className="font-editorial text-base font-medium text-[#18181B]">
            Salmo &amp; Cadencia
          </span>
          <span>Estudio de escritura poética y composición serena</span>
        </div>
      </footer>
    </div>
  );
}
