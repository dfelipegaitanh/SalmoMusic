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
import { ATMOSPHERE_OPTIONS, VOICE_PROFILES } from '../data/inspirations';
import type {
  AtmosphereStyle,
  LyricSection,
  SongProject,
  VoiceOption,
} from '../types/song';

interface LyricsSheetProps {
  project: SongProject;
  activeSectionIndex: number;
  selectedVoice: VoiceOption;
  selectedAtmosphere: AtmosphereStyle;
  selectedBpm: number;
  isGeneratingLyrics: boolean;
  isComposingSong: boolean;
  hasAudioReady: boolean;
  audioOutOfSync: boolean;
  onUpdateTitle: (title: string) => void;
  onUpdateSections: (sections: LyricSection[]) => void;
  onSelectVoice: (voice: VoiceOption) => void;
  onSelectAtmosphere: (atmosphere: AtmosphereStyle) => void;
  onSelectBpm: (bpm: number) => void;
  onRegenerateLyrics: () => void;
  onComposeSong: () => void;
}

export function LyricsSheet({
  project,
  activeSectionIndex,
  selectedVoice,
  selectedAtmosphere,
  selectedBpm,
  isGeneratingLyrics,
  isComposingSong,
  hasAudioReady,
  audioOutOfSync,
  onUpdateTitle,
  onUpdateSections,
  onSelectVoice,
  onSelectAtmosphere,
  onSelectBpm,
  onRegenerateLyrics,
  onComposeSong,
}: LyricsSheetProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [copied, setCopied] = useState(false);

  const chordSequence = project.arrangement.chords
    .map((c) => c.symbol)
    .join(' · ');

  const formatPlainLyrics = () => {
    const body = project.sections
      .map((s) => `[${s.label}]\n${s.lines.join('\n')}`)
      .join('\n\n');
    return `${project.title}\n${project.subtitle}\nTonalidad: ${project.arrangement.keyName} · ${selectedBpm} BPM\n\n${body}`;
  };

  const handleCopyLyrics = async () => {
    try {
      await navigator.clipboard.writeText(formatPlainLyrics());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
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
          {project.sections.map((section, idx) => {
            const isActive = activeSectionIndex === idx;
            return (
              <div
                key={section.id}
                className={`transition-opacity duration-300 rounded-xl ${
                  isActive
                    ? 'bg-[#EDF2F5]/60 p-4 -mx-4'
                    : ''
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

        <div className="mt-8 pt-6 border-t border-[#E6E3DC] flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-[#78716C]">
            <span>Progresión armónica: </span>
            <span className="font-mono text-[#57534E]">{chordSequence}</span>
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

      {/* Right 5 columns: Calm Song Creation Studio Panel */}
      <div className="lg:col-span-5 bg-white border border-[#E6E3DC] rounded-2xl p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#78716C]">
            Paso 3 · Crear canción tranquila
          </p>
          <h3 className="font-editorial text-2xl font-semibold text-[#18181B]">
            Arreglo musical y voz
          </h3>
          <p className="text-sm text-[#57534E] leading-relaxed">
            Elige el timbre de voz y la textura instrumental. El ritmo se
            mantiene siempre pausado y sereno.
          </p>
        </div>

        {/* Voice Selector */}
        <div className="space-y-2.5">
          <span className="text-xs font-medium text-[#18181B] block">
            Interpretación vocal
          </span>
          <div className="grid grid-cols-1 gap-2">
            {VOICE_PROFILES.map((voice) => {
              const selected = selectedVoice === voice.id;
              return (
                <button
                  key={voice.id}
                  type="button"
                  onClick={() => onSelectVoice(voice.id)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition-colors duration-150 flex items-center justify-between gap-3 cursor-pointer min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A4C]/40 ${
                    selected
                      ? 'bg-[#EDF2F5] border-[#1E3A4C]/45 text-[#18181B]'
                      : 'bg-[#FAF9F6]/60 border-[#E6E3DC] text-[#57534E] hover:border-[#CFCAC0]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#18181B]">
                      {voice.name}
                    </div>
                    <div className="text-xs text-[#78716C] truncate">
                      {voice.role}
                    </div>
                  </div>
                  {selected && (
                    <Check className="w-4 h-4 text-[#1E3A4C] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Atmosphere selector */}
        <div className="space-y-2.5">
          <span className="text-xs font-medium text-[#18181B] block">
            Instrumentación serena
          </span>
          <div className="grid grid-cols-2 gap-2">
            {ATMOSPHERE_OPTIONS.map((opt) => {
              const selected = selectedAtmosphere === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectAtmosphere(opt.id)}
                  className={`px-3 py-2.5 rounded-xl border text-xs font-medium text-left transition-colors duration-150 cursor-pointer min-h-[42px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A4C]/40 ${
                    selected
                      ? 'bg-[#EDF2F5] border-[#1E3A4C]/45 text-[#1E3A4C]'
                      : 'bg-[#FAF9F6]/60 border-[#E6E3DC] text-[#57534E] hover:text-[#18181B]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Calm Tempo Slider (strictly tranquil range 56-76 BPM) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#18181B]">
              Cadencia del ritmo
            </span>
            <span className="font-mono tabular-nums text-[#1E3A4C] font-medium">
              {selectedBpm} BPM ·{' '}
              {selectedBpm <= 62
                ? 'Muy pausado'
                : selectedBpm <= 69
                  ? 'Tranquilo'
                  : 'Suave'}
            </span>
          </div>
          <input
            type="range"
            aria-label="Tempo tranquilo en pulsaciones por minuto"
            min={56}
            max={76}
            step={2}
            value={selectedBpm}
            onChange={(e) => onSelectBpm(Number(e.target.value))}
            className="studio-slider w-full"
          />
          <div className="flex justify-between text-[11px] text-[#78716C] font-mono tabular-nums">
            <span>56 BPM</span>
            <span>66 BPM</span>
            <span>76 BPM</span>
          </div>
        </div>

        {/* Compose Song CTA */}
        <div className="pt-2 space-y-2.5">
          <button
            type="button"
            onClick={onComposeSong}
            disabled={isComposingSong || isGeneratingLyrics}
            className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 text-sm font-medium text-[#FAF9F6] bg-[#1E3A4C] hover:bg-[#162C3A] disabled:opacity-60 rounded-xl transition-colors duration-150 min-h-[48px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A4C] focus-visible:ring-offset-2"
          >
            {isComposingSong ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Componiendo canción tranquila…
              </>
            ) : (
              <>
                <Music className="w-4 h-4" />
                {hasAudioReady && !audioOutOfSync
                  ? 'Volver a generar canción'
                  : hasAudioReady && audioOutOfSync
                    ? 'Actualizar canción con cambios'
                    : 'Crear canción tranquila'}
              </>
            )}
          </button>

          {audioOutOfSync && hasAudioReady && (
            <p className="text-xs text-[#57534E] text-center">
              Editaste la letra o el arreglo. Pulsa el botón para actualizar la
              canción.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
