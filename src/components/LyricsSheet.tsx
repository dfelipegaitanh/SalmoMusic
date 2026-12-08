import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Loader2,
  Music,
  Pencil,
  RefreshCw,
} from 'lucide-react';
import { RHYTHM_OPTIONS, VOICE_PROFILES } from '../data/inspirations';
import type {
  LyricSection,
  RhythmStyle,
  SongProject,
  VoiceOption,
} from '../types/song';

interface LyricsSheetProps {
  project: SongProject;
  activeSectionId: string | null;
  selectedVoice: VoiceOption;
  selectedRhythm: RhythmStyle;
  selectedBpm: number;
  customMusicStyle: string;
  isGeneratingLyrics: boolean;
  isComposingSong: boolean;
  hasAudioReady: boolean;
  audioOutOfSync: boolean;
  onUpdateTitle: (title: string) => void;
  onUpdateSections: (sections: LyricSection[]) => void;
  onSelectVoice: (voice: VoiceOption) => void;
  onSelectRhythm: (rhythm: RhythmStyle) => void;
  onSelectBpm: (bpm: number) => void;
  onChangeCustomMusicStyle: (value: string) => void;
  onRegenerateLyrics: () => void;
  onComposeSong: () => void;
}

export function LyricsSheet({
  project,
  activeSectionId,
  selectedVoice,
  selectedRhythm,
  selectedBpm,
  customMusicStyle,
  isGeneratingLyrics,
  isComposingSong,
  hasAudioReady,
  audioOutOfSync,
  onUpdateTitle,
  onUpdateSections,
  onSelectVoice,
  onSelectRhythm,
  onSelectBpm,
  onChangeCustomMusicStyle,
  onRegenerateLyrics,
  onComposeSong,
}: LyricsSheetProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [copied, setCopied] = useState(false);

  const verseChords = project.arrangement.verseChords
    .map((c) => c.symbol)
    .join(' · ');
  const chorusChords = project.arrangement.chorusChords
    .map((c) => c.symbol)
    .join(' · ');

  const rhythmOption = RHYTHM_OPTIONS.find((r) => r.id === selectedRhythm);

  const formatPlainLyrics = () => {
    const body = project.sections
      .map((s) => `[${s.label}]\n${s.lines.join('\n')}`)
      .join('\n\n');
    return `${project.title}\n${project.subtitle}\nTonalidad: ${project.arrangement.keyName} · ${rhythmOption?.label ?? ''} (${project.arrangement.timeSignature}) · ${selectedBpm} BPM\n\n${body}`;
  };

  const handleCopyLyrics = async () => {
    try {
      await navigator.clipboard.writeText(formatPlainLyrics());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore if clipboard unavailable
    }
  };

  const handleDownloadLyrics = () => {
    const blob = new Blob([formatPlainLyrics()], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.title.toLowerCase().replace(/[^a-z0-9áéíóúñ]+/gi, '-')}-letra.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleSectionLinesChange = (sectionId: string, rawText: string) => {
    const lines = rawText.split('\n');
    onUpdateSections(
      project.sections.map((sec) =>
        sec.id === sectionId ? { ...sec, lines } : sec
      )
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left 7 columns: Editorial Lyric Sheet */}
      <div className="lg:col-span-7 bg-white border border-[#E6E3DC] rounded-2xl p-6 sm:p-8 lg:p-10">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-6 border-b border-[#E6E3DC]">
          <div className="space-y-1.5 flex-1 min-w-0">
            <p className="text-xs font-medium text-[#78716C]">
              Paso 2 · Letra generada
            </p>
            {isEditing ? (
              <input
                type="text"
                value={project.title}
                onChange={(e) => onUpdateTitle(e.target.value)}
                aria-label="Título de la canción"
                className="font-editorial text-3xl font-semibold text-[#18181B] w-full bg-[#FAF9F6] border border-[#D6D2C8] rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#1E3A4C]/30"
              />
            ) : (
              <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#18181B] leading-tight">
                {project.title}
              </h2>
            )}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#78716C] pt-0.5">
              <span>{project.mood}</span>
              <span aria-hidden="true">·</span>
              <span>{project.arrangement.keyName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {rhythmOption?.timeSignature ?? '4/4'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{selectedBpm} BPM</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 min-h-[38px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A4C]/40 ${
                isEditing
                  ? 'bg-[#1E3A4C] text-[#FAF9F6] border-[#1E3A4C]'
                  : 'bg-white text-[#18181B] border-[#E6E3DC] hover:bg-[#FAF9F6]'
              }`}
            >
              {isEditing ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Listo
                </>
              ) : (
                <>
                  <Pencil className="w-3.5 h-3.5" />
                  Editar letra
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyLyrics}
              aria-label="Copiar letra"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E6E3DC] text-[#57534E] hover:text-[#18181B] hover:bg-[#FAF9F6] transition-colors cursor-pointer"
              title="Copiar letra"
            >
              {copied ? (
                <Check className="w-4 h-4 text-[#1E3A4C]" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadLyrics}
              aria-label="Descargar letra en texto"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E6E3DC] text-[#57534E] hover:text-[#18181B] hover:bg-[#FAF9F6] transition-colors cursor-pointer"
              title="Descargar letra (.txt)"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Stanzas */}
        <div className="pt-7 space-y-7">
          {project.sections.map((section) => {
            const isActive = activeSectionId === section.id;
            return (
              <div
                key={section.id}
                className={`transition-colors duration-300 rounded-xl ${
                  isActive ? 'bg-[#EDF2F5]/70 p-4 -mx-4' : ''
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`text-xs font-medium tracking-wide ${
                      isActive ? 'text-[#1E3A4C]' : 'text-[#78716C]'
                    }`}
                  >
                    {section.label}
                  </span>
                </div>

                {isEditing ? (
                  <textarea
                    rows={Math.max(3, section.lines.length)}
                    value={section.lines.join('\n')}
                    onChange={(e) =>
                      handleSectionLinesChange(section.id, e.target.value)
                    }
                    className="w-full font-editorial text-xl leading-relaxed text-[#18181B] bg-[#FAF9F6] border border-[#D6D2C8] rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-[#1E3A4C]/30 resize-y"
                  />
                ) : (
                  <div className="space-y-1.5">
                    {section.lines.map((line, lineIdx) => (
                      <p
                        key={`${section.id}-${lineIdx}`}
                        className={`font-editorial text-xl sm:text-[1.4rem] leading-relaxed ${
                          section.label.toLowerCase().includes('estribillo')
                            ? 'italic text-[#1E3A4C]'
                            : 'text-[#18181B]'
                        }`}
                      >
                        {line}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-8 pt-6 border-t border-[#E6E3DC] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#78716C]">
            <div>
              <span>Estrofas: </span>
              <span className="font-mono text-[#57534E]">{verseChords}</span>
              <span aria-hidden="true"> · </span>
              <span>Estribillo: </span>
              <span className="font-mono text-[#57534E]">{chorusChords}</span>
            </div>

            <button
              type="button"
              onClick={onRegenerateLyrics}
              disabled={isGeneratingLyrics || isComposingSong}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] hover:text-[#18181B] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isGeneratingLyrics ? 'animate-spin' : ''}`}
              />
              Regenerar otra versión
            </button>
          </div>
        </div>
      </div>

      {/* Right 5 columns: Calm Song Creation Studio Panel */}
      <div className="lg:col-span-5 bg-white border border-[#E6E3DC] rounded-2xl p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#78716C]">
            Paso 3 · Crear canción tranquila
          </p>
          <h3 className="font-editorial text-2xl font-semibold text-[#18181B]">
            Ritmo, base musical y voz
          </h3>
          <p className="text-sm text-[#57534E] leading-relaxed">
            Cada ritmo genera su propia base de percusión suave, bajo, armonía,
            melodía guía e interludio sincronizados por compás.
          </p>
        </div>

        {/* 6 Musical Rhythms Selector */}
        <div className="space-y-2.5">
          <span className="text-xs font-medium text-[#18181B] block">
            Ritmo musical
          </span>
          <div className="grid grid-cols-2 gap-2">
            {RHYTHM_OPTIONS.map((opt) => {
              const selected = selectedRhythm === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectRhythm(opt.id)}
                  className={`px-3 py-2.5 rounded-xl border text-left transition-colors duration-150 cursor-pointer min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A4C]/40 ${
                    selected
                      ? 'bg-[#EDF2F5] border-[#1E3A4C]/45 text-[#1E3A4C]'
                      : 'bg-[#FAF9F6]/60 border-[#E6E3DC] text-[#57534E] hover:text-[#18181B]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-medium truncate">
                      {opt.label}
                    </span>
                    <span className="text-[11px] font-mono tabular-nums opacity-75 shrink-0">
                      {opt.timeSignature}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
          {rhythmOption && (
            <p className="text-xs text-[#78716C]">{rhythmOption.detail}</p>
          )}
        </div>

        {/* Manual custom music style input */}
        <div className="space-y-2">
          <label
            htmlFor="step3-custom-style"
            className="text-xs font-medium text-[#18181B] block"
          >
            Tipo de música manual (opcional)
          </label>
          <input
            id="step3-custom-style"
            type="text"
            value={customMusicStyle}
            onChange={(e) => onChangeCustomMusicStyle(e.target.value.slice(0, 140))}
            placeholder="Ej. Bolero suave, jazz nocturno, trova, gospel tranquilo…"
            className="w-full rounded-xl bg-[#FAF9F6] border border-[#E6E3DC] px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#1E3A4C]/50 focus:ring-2 focus:ring-[#1E3A4C]/15 transition-colors"
          />
        </div>

        {/* Voice Selector */}
        <div className="space-y-2.5">
          <span className="text-xs font-medium text-[#18181B] block">
            Voz de la canción
          </span>
          <div className="grid grid-cols-1 gap-1.5">
            {VOICE_PROFILES.map((voice) => {
              const selected = selectedVoice === voice.id;
              return (
                <button
                  key={voice.id}
                  type="button"
                  onClick={() => onSelectVoice(voice.id)}
                  className={`w-full text-left px-3.5 py-2 rounded-xl border transition-colors duration-150 flex items-center justify-between gap-3 cursor-pointer min-h-[42px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A4C]/40 ${
                    selected
                      ? 'bg-[#EDF2F5] border-[#1E3A4C]/45 text-[#18181B]'
                      : 'bg-[#FAF9F6]/60 border-[#E6E3DC] text-[#57534E] hover:border-[#CFCAC0]'
                  }`}
                >
                  <div className="min-w-0">
                    <span className="text-sm font-medium text-[#18181B]">
                      {voice.name}
                    </span>
                    <span className="text-xs text-[#78716C] ml-2">
                      {voice.role}
                    </span>
                  </div>
                  {selected && (
                    <Check className="w-4 h-4 text-[#1E3A4C] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Calm Tempo Slider (58-88 BPM tranquil range) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#18181B]">
              Velocidad tranquila
            </span>
            <span className="font-mono tabular-nums text-[#1E3A4C] font-medium">
              {selectedBpm} BPM ·{' '}
              {selectedBpm <= 66
                ? 'Muy pausado'
                : selectedBpm <= 76
                  ? 'Tranquilo'
                  : 'Fluido suave'}
            </span>
          </div>
          <input
            type="range"
            aria-label="Tempo tranquilo en pulsaciones por minuto"
            min={58}
            max={88}
            step={2}
            value={selectedBpm}
            onChange={(e) => onSelectBpm(Number(e.target.value))}
            className="studio-slider w-full"
          />
          <div className="flex justify-between text-[11px] text-[#78716C] font-mono tabular-nums">
            <span>58 BPM</span>
            <span>72 BPM</span>
            <span>88 BPM</span>
          </div>
        </div>

        {/* Compose Song CTA */}
        <div className="pt-1 space-y-2.5">
          <button
            type="button"
            onClick={onComposeSong}
            disabled={isComposingSong || isGeneratingLyrics}
            className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 text-sm font-medium text-[#FAF9F6] bg-[#1E3A4C] hover:bg-[#162C3A] disabled:opacity-60 rounded-xl transition-colors duration-150 min-h-[48px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A4C] focus-visible:ring-offset-2"
          >
            {isComposingSong ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Produciendo canción…
              </>
            ) : (
              <>
                <Music className="w-4 h-4" />
                {hasAudioReady && !audioOutOfSync
                  ? 'Volver a producir canción'
                  : hasAudioReady && audioOutOfSync
                    ? 'Actualizar canción con cambios'
                    : 'Crear canción tranquila'}
              </>
            )}
          </button>

          {audioOutOfSync && hasAudioReady && (
            <p className="text-xs text-[#57534E] text-center">
              Editaste la letra, la voz o el tempo. Pulsa el botón para
              actualizar la canción.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
