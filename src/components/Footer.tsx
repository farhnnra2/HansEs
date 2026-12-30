interface FooterProps {
  onOpenAbout: () => void;
  onQuickQuiz: () => void;
  onResetProgress: () => void;
}

export function Footer({ onOpenAbout, onQuickQuiz, onResetProgress }: FooterProps) {
  return (
    <footer className="bg-white border-t border-slate-200/80 mt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-slate-600">
        <div className="space-y-1">
          <div className="flex items-baseline gap-1.5">
            <span className="font-display font-bold text-[#0F172A]">HansEs</span>
            <span className="text-xs text-slate-500">·</span>
            <span className="text-xs text-slate-500">
              Progres tersimpan lokal di browser kamu
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Dibuat sebagai web demo belajar bahasa Spanyol dari nol oleh Hans.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] font-medium">
          <button
            type="button"
            onClick={onQuickQuiz}
            className="text-slate-700 hover:text-[#0369a1] transition-colors cursor-pointer whitespace-nowrap"
          >
            Latihan Kuis Cepat
          </button>
          <button
            type="button"
            onClick={onOpenAbout}
            className="text-slate-700 hover:text-[#0369a1] transition-colors cursor-pointer whitespace-nowrap"
          >
            Tentang
          </button>
          <button
            type="button"
            onClick={onResetProgress}
            className="text-slate-500 hover:text-[#c2410c] transition-colors cursor-pointer whitespace-nowrap"
          >
            Reset Progres
          </button>
          <a
            href="https://hans-go.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F6F9FC] hover:border-[#0284c7]/50 hover:bg-[#0284c7]/[0.05] px-3 py-1.5 text-[#0369a1] hover:text-[#0284c7] transition-colors whitespace-nowrap"
          >
            ← Belajar Jepang di HansGo
          </a>
        </div>
      </div>
    </footer>
  );
}
