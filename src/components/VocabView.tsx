import { useEffect, useMemo, useState } from 'react';
import { Bookmark, Check, Search, WifiOff } from 'lucide-react';
import { VOCAB_CATEGORIES, VOCAB_ITEMS } from '../data/curriculum';
import { AudioButtons } from './AudioButtons';
import type { VocabCategory, VoiceVariant } from '../types';

interface VocabViewProps {
  masteredIds: string[];
  offlineIds: string[];
  voice: VoiceVariant;
  onToggleMastered: (id: string) => void;
  onToggleOffline: (id: string) => void;
  onAudioPlayed: () => void;
}

export function VocabView({
  masteredIds,
  offlineIds,
  voice,
  onToggleMastered,
  onToggleOffline,
  onAudioPlayed,
}: VocabViewProps) {
  const [category, setCategory] = useState<VocabCategory | 'semua'>('semua');
  const [query, setQuery] = useState('');
  const [offlineOnly, setOfflineOnly] = useState(false);
  const [hideMastered, setHideMastered] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => {
      setIsOnline(false);
      setOfflineOnly(true);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VOCAB_ITEMS.filter((item) => {
      if (category !== 'semua' && item.category !== category) return false;
      if (offlineOnly && !offlineIds.includes(item.id)) return false;
      if (hideMastered && masteredIds.includes(item.id)) return false;
      if (q) {
        return (
          item.spanish.toLowerCase().includes(q) ||
          item.meaning.toLowerCase().includes(q) ||
          item.exampleEs.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [category, query, offlineOnly, hideMastered, offlineIds, masteredIds]);

  return (
    <div className="space-y-6 animate-hanses-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#ea580c]">
            Kosakata bertema · Gender kata benda ditandai el / la
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#0F172A]">
            Kosakata Harian
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Biru <span className="font-semibold text-[#0369a1]">el</span> untuk kata benda maskulin,
            terracotta <span className="font-semibold text-[#c2410c]">la</span> untuk feminin.
            Simpan kata yang sering dipakai agar tetap bisa dibuka saat offline.
          </p>
        </div>

        <div className="text-xs text-slate-500 tabular-nums shrink-0">
          {masteredIds.length}/{VOCAB_ITEMS.length} dikuasai
          <span className="mx-2" aria-hidden="true">·</span>
          {offlineIds.length} tersimpan offline
        </div>
      </div>

      {!isOnline && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900 flex items-center gap-2.5">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>
            Kamu sedang offline. Menampilkan daftar kosakata yang sudah tersimpan di perangkat.
          </span>
        </div>
      )}

      {/* Toolbar pencarian & filter */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <label className="relative flex-1 block">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari kata Spanyol, arti Indonesia, atau contoh..."
              className="w-full rounded-lg border border-slate-200 bg-[#F6F9FC] pl-9 pr-3 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#0284c7] transition-colors"
            />
          </label>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setOfflineOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                offlineOnly
                  ? 'border-[#0284c7] bg-[#0284c7]/10 text-[#0369a1]'
                  : 'border-slate-200 bg-white text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              Mode Offline ({offlineIds.length})
            </button>

            <button
              type="button"
              onClick={() => setHideMastered((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                hideMastered
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              Belum Hafal
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
          {VOCAB_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-[#0F172A] hover:bg-slate-200/70'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Daftar Kosakata */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center">
          <p className="font-display text-lg font-semibold text-[#0F172A]">
            Tidak ada kata yang cocok
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Coba ganti kata kunci atau matikan filter aktif.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('semua');
              setOfflineOnly(false);
              setHideMastered(false);
            }}
            className="mt-4 rounded-lg border border-slate-200 bg-white hover:border-[#0284c7] px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const isMastered = masteredIds.includes(item.id);
            const isSavedOffline = offlineIds.includes(item.id);
            const spokenWord = item.gender ? `${item.gender} ${item.spanish}` : item.spanish;

            return (
              <article
                key={item.id}
                className={`rounded-2xl bg-white border p-5 flex flex-col gap-3 transition-colors ${
                  isMastered ? 'border-emerald-200 bg-emerald-50/[0.15]' : 'border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2">
                      {item.gender && (
                        <span
                          className={`font-display text-lg font-semibold ${
                            item.gender === 'el' ? 'text-[#0369a1]' : 'text-[#c2410c]'
                          }`}
                        >
                          {item.gender}
                        </span>
                      )}
                      <h2 className="font-display text-xl font-bold text-[#0F172A] tracking-tight">
                        {item.spanish}
                      </h2>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                      <span className="font-medium text-slate-700 text-sm">
                        {item.meaning}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>/{item.read}/</span>
                      {item.gender && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              item.gender === 'el' ? 'text-[#0369a1]' : 'text-[#c2410c]'
                            }
                          >
                            {item.gender === 'el' ? 'maskulin' : 'feminin'}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleOffline(item.id)}
                      title={
                        isSavedOffline
                          ? 'Hapus dari daftar offline'
                          : 'Simpan ke daftar offline'
                      }
                      aria-label={
                        isSavedOffline
                          ? `Hapus ${item.spanish} dari offline`
                          : `Simpan ${item.spanish} untuk offline`
                      }
                      className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                        isSavedOffline
                          ? 'border-[#0284c7]/40 text-[#0284c7] bg-[#0284c7]/[0.06]'
                          : 'border-slate-200 text-slate-400 hover:text-slate-700'
                      }`}
                    >
                      <Bookmark
                        className="w-3.5 h-3.5"
                        fill={isSavedOffline ? 'currentColor' : 'none'}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleMastered(item.id)}
                      aria-label={
                        isMastered
                          ? `Batalkan tanda dikuasai untuk ${item.spanish}`
                          : `Tandai ${item.spanish} sudah dikuasai`
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        isMastered
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-600/50 hover:text-emerald-700'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      {isMastered ? 'Dikuasai' : 'Tandai'}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <AudioButtons
                    text={spokenWord}
                    lang={voice}
                    onPlayed={onAudioPlayed}
                  />
                  {item.note && (
                    <span className="text-[11px] text-slate-500 text-right leading-snug max-w-[60%]">
                      {item.note}
                    </span>
                  )}
                </div>

                <div className="mt-auto pt-3 border-t border-slate-100 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#0F172A]">
                      {item.exampleEs}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">{item.exampleId}</p>
                  </div>
                  <AudioButtons
                    text={item.exampleEs}
                    lang={voice}
                    compact
                    onPlayed={onAudioPlayed}
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
