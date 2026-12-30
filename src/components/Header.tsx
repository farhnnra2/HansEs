import type { TabId } from '../types';

export const NAV_ITEMS: { id: TabId; label: string }[] = [
  { id: 'peta', label: 'Peta Belajar' },
  { id: 'pelafalan', label: 'Pelafalan' },
  { id: 'kosakata', label: 'Kosakata' },
  { id: 'kalimat', label: 'Kalimat' },
  { id: 'terjemah', label: 'Terjemah' },
  { id: 'latihan', label: 'Latihan' },
];

interface HeaderProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onStartQuiz: () => void;
}

export function Header({ activeTab, onSelectTab, onStartQuiz }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 md:gap-8">
        {/* Kiri: wordmark satu baris HansEs + teks kecil ¡Hola! */}
        <button
          type="button"
          onClick={() => onSelectTab('peta')}
          className="inline-flex items-baseline gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0284c7] rounded-sm"
        >
          <span className="font-display text-xl font-bold tracking-tight text-[#0F172A]">
            HansEs
          </span>
          <span className="text-xs font-semibold text-[#ea580c]">¡Hola!</span>
        </button>

        {/* Tengah: navigasi teks satu baris dengan garis bawah aktif */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-6 h-full"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative h-full inline-flex items-center text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#0284c7] ${
                  isActive
                    ? 'text-[#0F172A]'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0284c7] rounded-t-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Kanan: 1 tombol utama Mulai Kuis */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onStartQuiz}
            className="inline-flex items-center justify-center rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white text-sm font-semibold px-4 py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284c7]"
          >
            Mulai Kuis
          </button>
        </div>
      </div>

      {/* Navigasi geser horizontal untuk mobile */}
      <nav
        aria-label="Navigasi mobile"
        className="md:hidden border-t border-slate-200/70 bg-white/95 overflow-x-auto no-scrollbar"
      >
        <div className="flex items-center gap-5 px-4 h-11 min-w-max">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative h-full inline-flex items-center text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#0369a1]'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0284c7] rounded-t-full"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
