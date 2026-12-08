import { useState } from 'react';
import {
  Bookmark,
  Check,
  Download,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import type { CalmSongEngine } from '../audio/calmSongEngine';
import { RHYTHM_OPTIONS, VOICE_PROFILES } from '../data/inspirations';
import type { MixerSettings, RhythmStyle, SongProject } from '../types/song';
import { CalmWaveform } from './CalmWaveform';

const COVER_IMAGE_URL = '/src/assets/images/serene_dawn_water_1796692739582.jpg';

interface SongPlayerPanelProps {
  project: SongProject;
  engine: CalmSongEngine;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  currentChord: string;
  currentSectionLabel: string;
  mixer: MixerSettings;
  isExportingWav: boolean;
  isSaved: boolean;
  onTogglePlay: () => void;
  onRestart: () => void;
  onSeek: (sec: number) => void;
  onMixerChange: (next: MixerSettings) => void;
  onSwitchRhythmLive: (rhythm: RhythmStyle) => void;
  onDownloadWav: () => void;
  onSaveToLibrary: () => void;
}

function formatTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function SongPlayerPanel({
  project,
  engine,
  isPlaying,
  currentTime,
  duration,
  currentChord,
  currentSectionLabel,
  mixer,
  isExportingWav,
  isSaved,
  onTogglePlay,
  onRestart,
  onSeek,
  onMixerChange,
  onSwitchRhythmLive,
  onDownloadWav,
  onSaveToLibrary,
}: SongPlayerPanelProps) {
  const [imgError, setImgError] = useState(false);
  const [showMixer, setShowMixer] = useState(false);

  const rhythmOption = RHYTHM_OPTIONS.find(
    (r) => r.id === project.arrangement.rhythm
  );
  const rhythmLabel = rhythmOption?.label ?? 'Balada Acústica';
  const voiceLabel =
    VOICE_PROFILES.find((v) => v.id === project.voice)?.name ?? 'Elena';

  const hasVocal =
    project.voice !== 'instrumental' &&
    Boolean(project.sectionVocals && project.sectionVocals.length > 0);

  return (
    <section
      aria-label="Reproductor de canción"
      className="bg-white border border-[#E6E3DC] rounded-2xl p-6 lg:p-8"
    >
      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start lg:items-center">
        {/* Square serene cover art */}
        <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-xl overflow-hidden shrink-0 border border-[#E6E3DC] bg-[#E8ECEF] relative">
          {!imgError ? (
            <img
              src={COVER_IMAGE_URL}
              alt={`Portada serena para ${project.title}`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#DDE5EA] to-[#BCCBD4] p-3 text-center">
              <span className="font-editorial text-sm font-medium text-[#1E3A4C]">
                {project.title}
              </span>
            </div>
          )}
        </div>

        {/* Track info + transport + progress */}
        <div className="flex-1 min-w-0 w-full space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#18181B] truncate">
                {project.title}
              </h3>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#78716C]">
                <span>{project.arrangement.keyName}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {project.arrangement.bpm} BPM
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {project.arrangement.timeSignature}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {project.arrangement.customMusicStyle
                    ? `${project.arrangement.customMusicStyle} (${rhythmLabel})`
                    : rhythmLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>{hasVocal ? `Voz: ${voiceLabel}` : 'Solo instrumental'}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#57534E] shrink-0">
              <span>{currentSectionLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums font-medium text-[#1E3A4C]">
                {currentChord}
              </span>
            </div>
          </div>

          <CalmWaveform engine={engine} isPlaying={isPlaying} />

          {/* Seekbar & transport */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono tabular-nums text-[#57534E] w-10 shrink-0">
                {formatTime(currentTime)}
              </span>
              <input
                type="range"
                aria-label="Posición de la canción"
                min={0}
                max={Math.max(1, duration)}
                step={0.1}
                value={Math.min(currentTime, duration)}
                onChange={(e) => onSeek(Number(e.target.value))}
                className="studio-slider flex-1"
              />
              <span className="text-xs font-mono tabular-nums text-[#78716C] w-10 text-right shrink-0">
                {formatTime(duration)}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onTogglePlay}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#FAF9F6] bg-[#1E3A4C] hover:bg-[#162C3A] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A4C] focus-visible:ring-offset-2"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-4 h-4" />
                      Pausar
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      Escuchar canción
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onRestart}
                  aria-label="Reiniciar desde el principio"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#E6E3DC] text-[#57534E] hover:text-[#18181B] hover:border-[#CFCAC0] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A4C]/40"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowMixer((v) => !v)}
                  aria-expanded={showMixer}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A4C]/40 ${
                    showMixer
                      ? 'bg-[#EDF2F5] border-[#1E3A4C]/30 text-[#1E3A4C]'
                      : 'bg-white border-[#E6E3DC] text-[#57534E] hover:text-[#18181B]'
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  Mezcla
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onSaveToLibrary}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border border-[#E6E3DC] text-[#18181B] hover:bg-[#FAF9F6] transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A4C]/40"
                >
                  {isSaved ? (
                    <>
                      <Check className="w-4 h-4 text-[#1E3A4C]" />
                      Guardada
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-4 h-4" />
                      Guardar
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onDownloadWav}
                  disabled={isExportingWav}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-[#1E3A4C]/30 text-[#1E3A4C] bg-[#EDF2F5]/60 hover:bg-[#EDF2F5] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A4C]/40"
                >
                  {isExportingWav ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Renderizando audio…
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      Descargar WAV
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Instant Live Rhythm Switcher */}
      <div className="mt-6 pt-5 border-t border-[#E6E3DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <span className="text-xs font-medium text-[#57534E] shrink-0">
          Probar otro ritmo al instante
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {RHYTHM_OPTIONS.map((opt) => {
            const active = project.arrangement.rhythm === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSwitchRhythmLive(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 min-h-[34px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A4C]/40 ${
                  active
                    ? 'bg-[#1E3A4C] text-[#FAF9F6] border-[#1E3A4C]'
                    : 'bg-[#FAF9F6] text-[#57534E] border-[#E6E3DC] hover:text-[#18181B] hover:border-[#CFCAC0]'
                }`}
              >
                {opt.label} · {opt.timeSignature}
              </button>
            );
          })}
        </div>
      </div>

      {/* Expandable Calm Mix Controls */}
      {showMixer && (
        <div className="mt-5 pt-5 border-t border-[#E6E3DC] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {hasVocal && (
            <label className="space-y-2 block">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#18181B]">Voz</span>
                <span className="font-mono tabular-nums text-[#78716C]">
                  {Math.round(mixer.vocalVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1.2}
                step={0.02}
                value={mixer.vocalVolume}
                onChange={(e) =>
                  onMixerChange({
                    ...mixer,
                    vocalVolume: Number(e.target.value),
                  })
                }
                className="studio-slider w-full"
              />
            </label>
          )}

          <label className="space-y-2 block">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#18181B]">Ritmo y bajo</span>
              <span className="font-mono tabular-nums text-[#78716C]">
                {Math.round(mixer.rhythmVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1.2}
              step={0.02}
              value={mixer.rhythmVolume}
              onChange={(e) =>
                onMixerChange({
                  ...mixer,
                  rhythmVolume: Number(e.target.value),
                })
              }
              className="studio-slider w-full"
            />
          </label>

          <label className="space-y-2 block">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#18181B]">Armonía</span>
              <span className="font-mono tabular-nums text-[#78716C]">
                {Math.round(mixer.harmonyVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1.1}
              step={0.02}
              value={mixer.harmonyVolume}
              onChange={(e) =>
                onMixerChange({
                  ...mixer,
                  harmonyVolume: Number(e.target.value),
                })
              }
              className="studio-slider w-full"
            />
          </label>

          <label className="space-y-2 block">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#18181B]">Melodía guía</span>
              <span className="font-mono tabular-nums text-[#78716C]">
                {Math.round(mixer.melodyVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1.2}
              step={0.02}
              value={mixer.melodyVolume}
              onChange={(e) =>
                onMixerChange({
                  ...mixer,
                  melodyVolume: Number(e.target.value),
                })
              }
              className="studio-slider w-full"
            />
          </label>

          <label className="space-y-2 block">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#18181B]">Reverberación</span>
              <span className="font-mono tabular-nums text-[#78716C]">
                {Math.round(mixer.reverbAmount * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={mixer.reverbAmount}
              onChange={(e) =>
                onMixerChange({
                  ...mixer,
                  reverbAmount: Number(e.target.value),
                })
              }
              className="studio-slider w-full"
            />
          </label>
        </div>
      )}
    </section>
  );
}
