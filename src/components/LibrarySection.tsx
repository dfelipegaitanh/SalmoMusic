import { Trash2 } from 'lucide-react';
import { RHYTHM_OPTIONS } from '../data/inspirations';
import type { SongProject } from '../types/song';

interface LibrarySectionProps {
  items: SongProject[];
  activeProjectId: string | null;
  onSelect: (project: SongProject) => void;
  onDelete: (id: string) => void;
}

function formatDateEs(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat('es-ES', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(timestamp));
  } catch {
    return '';
  }
}

export function LibrarySection({
  items,
  activeProjectId,
  onSelect,
  onDelete,
}: LibrarySectionProps) {
  return (
    <section id="biblioteca" className="py-16 border-t border-[#E6E3DC]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#78716C]">Archivo personal</p>
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#18181B]">
            Tu biblioteca de canciones
          </h2>
        </div>
        <p className="text-sm text-[#78716C]">
          {items.length === 0
            ? 'Aún no has guardado creaciones'
            : `${items.length} ${items.length === 1 ? 'creación guardada' : 'creaciones guardadas'} en este navegador`}
        </p>
      </div>

      {items.length === 0 ? (
        <div className="bg-white border border-[#E6E3DC] rounded-2xl p-10 text-center">
          <p className="font-editorial text-2xl text-[#18181B]">
            Tus letras y arreglos aparecerán aquí
          </p>
          <p className="mt-2 text-sm text-[#78716C] max-w-md mx-auto">
            Cuando guardes una canción desde el estudio, podrás volver a abrir
            su letra y escucharla en cualquiera de los seis ritmos tranquilos.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => {
            const isCurrent = item.id === activeProjectId;
            const rhythmLabel =
              item.arrangement.customMusicStyle ||
              RHYTHM_OPTIONS.find((r) => r.id === item.arrangement.rhythm)
                ?.label ||
              'Balada Acústica';
            const firstLine =
              item.sections[0]?.lines[0] ?? item.sourceText.slice(0, 80);

            return (
              <article
                key={item.id}
                className={`bg-white border rounded-2xl p-6 flex flex-col justify-between gap-5 transition-colors ${
                  isCurrent ? 'border-[#1E3A4C]/50' : 'border-[#E6E3DC]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelect(item)}
                      className="text-left group cursor-pointer focus-visible:outline-none"
                    >
                      <h3 className="font-editorial text-2xl font-semibold text-[#18181B] group-hover:text-[#1E3A4C] transition-colors">
                        {item.title}
                      </h3>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label={`Eliminar ${item.title}`}
                      className="text-[#A8A29E] hover:text-[#991B1B] p-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="font-editorial italic text-lg text-[#57534E] line-clamp-2">
                    “{firstLine}”
                  </p>
                </div>

                <div className="pt-4 border-t border-[#F0EDE6] flex items-center justify-between gap-3">
                  <div className="text-xs text-[#78716C] truncate">
                    <span>{rhythmLabel}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono tabular-nums">
                      {item.arrangement.bpm} BPM
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{formatDateEs(item.createdAt)}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelect(item)}
                    className="text-xs font-medium text-[#1E3A4C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Abrir
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
