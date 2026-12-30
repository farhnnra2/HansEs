import { useState } from 'react';
import { Check } from 'lucide-react';
import { PRONUNCIATION_ITEMS } from '../data/curriculum';
import { AudioButtons } from './AudioButtons';
import type { VoiceVariant } from '../types';

interface PronunciationViewProps {
  heardIds: string[];
  voice: VoiceVariant;
  onChangeVoice: (voice: VoiceVariant) => void;
  onHeardRule: (ruleId: string) => void;
}

export function PronunciationView({
  heardIds,
  voice,
  onChangeVoice,
  onHeardRule,
}: PronunciationViewProps) {
  const [filter, setFilter] = useState<'semua' | 'konsonan' | 'aksen'>('semua');

  const items = PRONUNCIATION_ITEMS.filter(
    (item) => filter === 'semua' || item.category === filter
  );

  return (
    <div className="space-y-6 animate-hanses-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#ea580c]">
            Fondasi bunyi · Dibaca hampir selalu sesuai tulisan
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#0F172A]">
            Pelafalan Bahasa Spanyol
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Vokal <strong className="font-semibold text-[#0F172A]">a, i, u, e, o</strong>{' '}
            di Spanyol mirip dengan bahasa Indonesia. Cukup fokus menguasai beberapa bunyi
            khas di bawah ini plus aturan tanda aksen.
          </p>
        </div>

        {/* Pilihan aksen suara */}
        <div className="flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg self-start shrink-0">
          <button
            type="button"
            onClick={() => onChangeVoice('es-ES')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              voice === 'es-ES'
                ? 'bg-white text-[#0F172A] shadow-sm'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            Spanyol (es-ES)
          </button>
          <button
            type="button"
            onClick={() => onChangeVoice('es-MX')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              voice === 'es-MX'
                ? 'bg-white text-[#0F172A] shadow-sm'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            Meksiko (es-MX)
          </button>
        </div>
      </div>

      {/* Filter kategori */}
      <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg">
          {(
            [
              { id: 'semua', label: 'Semua aturan' },
              { id: 'konsonan', label: 'Konsonan khas' },
              { id: 'aksen', label: 'Tanda aksen' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                filter === opt.id
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
          {heardIds.length}/{PRONUNCIATION_ITEMS.length} didengar
        </div>
      </div>

      {/* Kartu Panduan Pelafalan */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item) => {
          const isHeard = heardIds.includes(item.id);
          return (
            <article
              key={item.id}
              className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col gap-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="min-w-[3.25rem] h-13 px-2.5 rounded-xl bg-[#F6F9FC] border border-slate-200/80 flex items-center justify-center font-display text-xl font-bold text-[#0369a1] shrink-0 whitespace-nowrap">
                    {item.symbol}
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-bold text-[#0F172A] leading-snug">
                      {item.title}
                    </h2>
                    <p className="text-xs font-medium text-[#c2410c] mt-0.5">
                      {item.analogy}
                    </p>
                  </div>
                </div>
                {isHeard && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 shrink-0">
                    <Check className="w-3.5 h-3.5" />
                    OK
                  </span>
                )}
              </div>

              <div className="space-y-1.5 text-sm leading-relaxed text-slate-600">
                <p>{item.description}</p>
                <p className="text-xs text-slate-500">
                  <strong className="font-semibold text-slate-700">Tips:</strong> {item.tip}
                </p>
              </div>

              <div className="mt-auto pt-3 border-t border-slate-100 divide-y divide-slate-100">
                {item.examples.map((ex) => (
                  <div
                    key={ex.word}
                    className="py-2.5 first:pt-1 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="font-display text-[15px] font-bold text-[#0F172A]">
                          {ex.word}
                        </span>
                        <span className="text-xs text-[#0369a1] font-medium">
                          /{ex.read}/
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">{ex.meaning}</div>
                    </div>

                    <AudioButtons
                      text={ex.word}
                      lang={voice}
                      compact
                      onPlayed={() => onHeardRule(item.id)}
                    />
                  </div>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
