import { useState } from 'react';
import { X } from 'lucide-react';

interface WelcomeModalProps {
  open: boolean;
  initialDontShow: boolean;
  onClose: (dontShowAgain: boolean) => void;
}

export function WelcomeModal({ open, initialDontShow, onClose }: WelcomeModalProps) {
  const [dontShow, setDontShow] = useState(initialDontShow);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-title"
      onClick={() => onClose(dontShow)}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-xl animate-hanses-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#ea580c]">
              ¡Hola! Selamat datang
            </p>
            <h2
              id="welcome-title"
              className="mt-1 font-display text-2xl font-bold tracking-tight text-[#0F172A]"
            >
              HansEs untuk Pemula
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onClose(dontShow)}
            aria-label="Tutup jendela sambutan"
            className="p-1.5 rounded-lg text-slate-500 hover:text-[#0F172A] hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Ini adalah web demo belajar bahasa Spanyol dari nol berbahasa Indonesia,
          proyek solo developer karya <strong className="font-semibold text-[#0F172A]">Hans</strong>{' '}
          (satu ekosistem dengan{' '}
          <a
            href="https://hans-go.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[#0369a1] hover:underline"
          >
            HansGo
          </a>{' '}
          untuk Bahasa Jepang).
        </p>

        <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-[13px] text-slate-600">
          <p>
            • Semua progres XP, streak, dan riwayat terjemahan disimpan langsung di{' '}
            <strong className="font-medium text-[#0F172A]">browser kamu</strong>.
          </p>
          <p>
            • Audio memakai suara browser dan otomatis beralih ke suara server bila
            perangkat belum punya paket bahasa Spanyol.
          </p>
          <p>
            • Daftar kosakata utama juga bisa dibuka saat koneksi sedang offline.
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between gap-4 pt-4 border-t border-slate-100">
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={dontShow}
              onChange={(e) => setDontShow(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 accent-[#0284c7] cursor-pointer"
            />
            <span>Jangan tampilkan lagi</span>
          </label>

          <button
            type="button"
            onClick={() => onClose(dontShow)}
            className="rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white text-sm font-semibold px-4 py-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            Mulai Belajar
          </button>
        </div>
      </div>
    </div>
  );
}
