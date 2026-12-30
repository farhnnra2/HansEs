import { useEffect, useState } from 'react';
import { ArrowLeftRight, Check, Copy, Trash2 } from 'lucide-react';
import { FUNNY_LOADING_MESSAGES } from '../data/curriculum';
import { AudioButtons } from './AudioButtons';
import type { TranslateHistoryItem, TranslateResult, VoiceVariant } from '../types';

const MAX_LEN = 320;

const SAMPLE_PHRASES: Record<'id-es' | 'es-id', string[]> = {
  'id-es': [
    'Halo, boleh minta satu kopi panas?',
    'Di mana stasiun kereta terdekat?',
    'Saya baru mulai belajar bahasa Spanyol.',
  ],
  'es-id': [
    '¿Cuánto cuesta esto, por favor?',
    'Me gustaría practicar español contigo.',
    'La cuenta, por favor. Muchas gracias.',
  ],
};

interface TranslateViewProps {
  history: TranslateHistoryItem[];
  voice: VoiceVariant;
  onAddHistory: (item: TranslateHistoryItem) => void;
  onDeleteHistory: (id: string) => void;
  onClearHistory: () => void;
  onAudioPlayed: () => void;
}

export function TranslateView({
  history,
  voice,
  onAddHistory,
  onDeleteHistory,
  onClearHistory,
  onAudioPlayed,
}: TranslateViewProps) {
  const [direction, setDirection] = useState<'id-es' | 'es-id'>('id-es');
  const [register, setRegister] = useState<'tu' | 'usted'>('tu');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TranslateResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!loading) return;
    const interval = window.setInterval(() => {
      setLoadingMsgIdx((prev) => (prev + 1) % FUNNY_LOADING_MESSAGES.length);
    }, 2200);
    return () => window.clearInterval(interval);
  }, [loading]);

  const handleSwap = () => {
    const nextDir = direction === 'id-es' ? 'es-id' : 'id-es';
    setDirection(nextDir);
    if (result?.translation) {
      setInput(result.translation.slice(0, MAX_LEN));
    }
    setResult(null);
    setError(null);
  };

  const handleTranslate = async (overrideText?: string) => {
    const textToSend = (overrideText ?? input).trim();
    if (!textToSend) {
      setError('Tulis dulu kata atau kalimat yang mau diterjemahkan.');
      return;
    }
    if (textToSend.length > MAX_LEN) {
      setError(`Teks maksimal ${MAX_LEN} karakter.`);
      return;
    }

    setLoading(true);
    setLoadingMsgIdx(Math.floor(Math.random() * FUNNY_LOADING_MESSAGES.length));
    setError(null);
    setResult(null);

    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textToSend,
          direction,
          register,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data || data.error) {
        setError(data?.error || 'Gagal menerjemahkan. Coba lagi sebentar ya.');
        return;
      }

      setResult(data as TranslateResult);
      onAddHistory({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        sourceText: textToSend,
        direction,
        register,
        result: data as TranslateResult,
        createdAt: Date.now(),
      });
    } catch {
      setError('Tidak bisa terhubung ke server. Cek koneksi internet kamu ya.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.translation) return;
    try {
      await navigator.clipboard.writeText(result.translation);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const spanishAudioTarget =
    result && (result.detectedDirection === 'id-es' ? result.translation : input.trim());

  return (
    <div className="space-y-6 animate-hanses-in">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold text-[#ea580c]">
          Penerjemah pemula · Lengkap rincian kata & catatan grammar
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#0F172A]">
          Terjemah ID ⇄ ES
        </h1>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          Pilih gaya bahasa kasual (<strong className="text-[#0F172A]">tú</strong>) atau
          sopan (<strong className="text-[#0F172A]">usted</strong>) agar terjemahan pas
          dipakai di situasi nyata.
        </p>
      </div>

      {/* Kotak input terjemahan */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Arah bahasa */}
          <div className="inline-flex items-center gap-2">
            <span className="text-sm font-semibold text-[#0F172A]">
              {direction === 'id-es' ? 'Indonesia' : 'Spanyol'}
            </span>
            <button
              type="button"
              onClick={handleSwap}
              title="Tukar arah bahasa"
              aria-label="Tukar arah bahasa"
              className="p-2 rounded-lg border border-slate-200 bg-[#F6F9FC] hover:border-[#0284c7] hover:text-[#0369a1] text-slate-600 transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
            </button>
            <span className="text-sm font-semibold text-[#0F172A]">
              {direction === 'id-es' ? 'Spanyol' : 'Indonesia'}
            </span>
          </div>

          {/* Pilihan gaya bahasa */}
          <div className="flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg">
            <button
              type="button"
              onClick={() => setRegister('tu')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                register === 'tu'
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              Kasual (tú)
            </button>
            <button
              type="button"
              onClick={() => setRegister('usted')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                register === 'usted'
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              Sopan (usted)
            </button>
          </div>
        </div>

        <div className="relative">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value.slice(0, MAX_LEN))}
            rows={3}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                handleTranslate();
              }
            }}
            placeholder={
              direction === 'id-es'
                ? 'Contoh: Halo, saya mau pesan air dingin.'
                : 'Ejemplo: Hola, ¿cómo estás hoy?'
            }
            className="w-full resize-none rounded-xl border border-slate-200 bg-[#F6F9FC] p-4 text-[15px] text-[#0F172A] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#0284c7] transition-colors"
          />
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-slate-400">Contoh cepat:</span>
              {SAMPLE_PHRASES[direction].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setInput(sample);
                    setError(null);
                  }}
                  className="text-[#0369a1] hover:underline cursor-pointer text-left"
                >
                  {sample}
                </button>
              ))}
            </div>
            <span className="tabular-nums shrink-0">
              {input.length}/{MAX_LEN}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="text-xs text-slate-400">
            Tips: tekan Ctrl + Enter untuk menerjemahkan
          </span>
          <button
            type="button"
            onClick={() => handleTranslate()}
            disabled={loading || !input.trim()}
            className="inline-flex items-center justify-center rounded-lg bg-[#0284c7] hover:bg-[#0369a1] disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold px-5 py-2.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            {loading ? 'Menerjemahkan...' : 'Terjemahkan'}
          </button>
        </div>
      </section>

      {/* Animasi Loading Lucu */}
      {loading && (
        <section className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-4">
          <div className="flex items-center justify-center gap-2" aria-hidden="true">
            <span
              className="w-2.5 h-2.5 rounded-full bg-[#ea580c] animate-hanses-bounce"
              style={{ animationDelay: '0ms' }}
            />
            <span
              className="w-2.5 h-2.5 rounded-full bg-[#0284c7] animate-hanses-bounce"
              style={{ animationDelay: '160ms' }}
            />
            <span
              className="w-2.5 h-2.5 rounded-full bg-[#ea580c] animate-hanses-bounce"
              style={{ animationDelay: '320ms' }}
            />
          </div>
          <p className="font-display text-lg font-semibold text-[#0F172A]">
            {FUNNY_LOADING_MESSAGES[loadingMsgIdx]}
          </p>
          <p className="text-xs text-slate-500">
            Lagi menyusun rincian arti per kata dan catatan grammar singkat buat kamu.
          </p>
        </section>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="rounded-xl bg-orange-50 border border-orange-200 px-4 py-3 text-sm text-[#9a3412]">
          {error}
        </div>
      )}

      {/* Hasil Terjemahan */}
      {result && !loading && (
        <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5 animate-hanses-in">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="text-xs text-slate-500">
                Hasil ({result.detectedDirection === 'id-es' ? 'Spanyol' : 'Indonesia'}) ·{' '}
                {result.register === 'usted' ? 'gaya sopan (usted)' : 'gaya kasual (tú)'}
              </div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] leading-snug">
                {result.translation}
              </p>
              {result.pronunciationTip && (
                <p className="text-sm text-[#0369a1] font-medium">
                  Cara baca: /{result.pronunciationTip}/
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {spanishAudioTarget && (
                <AudioButtons
                  text={spanishAudioTarget}
                  lang={voice}
                  onPlayed={onAudioPlayed}
                />
              )}
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:border-[#0284c7]/40 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F172A] min-h-[34px] cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Salin
                  </>
                )}
              </button>
            </div>
          </div>

          {result.grammarNote && (
            <div className="rounded-xl bg-[#F6F9FC] border border-slate-200/70 p-4">
              <div className="text-xs font-semibold text-[#0F172A]">
                Catatan Grammar Singkat
              </div>
              <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                {result.grammarNote}
              </p>
            </div>
          )}

          {result.breakdown && result.breakdown.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-500">
                Rincian arti per kata
              </div>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
                {result.breakdown.map((row, idx) => (
                  <div
                    key={`${row.word}-${idx}`}
                    className="px-4 py-2.5 flex items-baseline justify-between gap-4 text-sm bg-white"
                  >
                    <div className="flex items-baseline gap-2.5 min-w-0">
                      <span className="font-display font-bold text-[#0F172A]">
                        {row.word}
                      </span>
                      <span className="text-xs text-slate-400">{row.role}</span>
                    </div>
                    <span className="text-slate-600 text-right shrink-0">
                      {row.meaning}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Riwayat di localStorage */}
      {history.length > 0 && (
        <section className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Riwayat Terjemahan
            </h2>
            <button
              type="button"
              onClick={onClearHistory}
              className="text-xs text-slate-500 hover:text-[#c2410c] cursor-pointer"
            >
              Hapus semua
            </button>
          </div>

          <div className="divide-y divide-slate-100 rounded-2xl bg-white border border-slate-200 overflow-hidden">
            {history.map((item) => (
              <div
                key={item.id}
                className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => {
                    setDirection(item.direction);
                    setRegister(item.register);
                    setInput(item.sourceText);
                    setResult(item.result);
                    setError(null);
                  }}
                  className="text-left min-w-0 flex-1 cursor-pointer"
                >
                  <div className="text-xs text-slate-500">
                    {item.direction === 'id-es' ? 'ID → ES' : 'ES → ID'} ·{' '}
                    {item.register === 'usted' ? 'usted' : 'tú'}
                  </div>
                  <div className="mt-0.5 text-sm font-medium text-[#0F172A] truncate">
                    {item.sourceText}
                  </div>
                  <div className="text-sm text-[#0369a1] truncate">
                    {item.result.translation}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteHistory(item.id)}
                  aria-label="Hapus riwayat ini"
                  className="p-2 rounded-lg text-slate-400 hover:text-[#c2410c] hover:bg-orange-50 transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
