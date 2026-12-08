interface HeaderProps {
  onNewCreation: () => void;
}

export function Header({ onNewCreation }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#FAF9F6]/92 backdrop-blur-md border-b border-[#E6E3DC]">
      <div className="max-w-6xl mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
        <a
          href="#estudio"
          className="font-editorial text-2xl font-semibold tracking-tight text-[#18181B] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A4C]/40 rounded"
        >
          Salmo &amp; Cadencia
        </a>

        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]"
        >
          <a
            href="#estudio"
            className="hover:text-[#18181B] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#1E3A4C]/40"
          >
            Estudio
          </a>
          <a
            href="#inspiracion"
            className="hover:text-[#18181B] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#1E3A4C]/40"
          >
            Inspiración
          </a>
          <a
            href="#biblioteca"
            className="hover:text-[#18181B] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#1E3A4C]/40"
          >
            Biblioteca
          </a>
          <a
            href="#proceso"
            className="hover:text-[#18181B] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#1E3A4C]/40"
          >
            Proceso
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNewCreation}
            className="px-4 py-2 text-sm font-medium text-[#FAF9F6] bg-[#1E3A4C] hover:bg-[#162C3A] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A4C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF9F6]"
          >
            Nueva creación
          </button>
        </div>
      </div>
    </header>
  );
}
