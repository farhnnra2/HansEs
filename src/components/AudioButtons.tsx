import { useState } from 'react';
import { Loader2, Volume2 } from 'lucide-react';
import { speakSpanish } from '../lib/audio';
import type { VoiceVariant } from '../types';

interface AudioButtonsProps {
  text: string;
  lang?: VoiceVariant;
  compact?: boolean;
  onPlayed?: () => void;
  showLabel?: boolean;
}

export function AudioButtons({
  text,
  lang = 'es-ES',
  compact = false,
  onPlayed,
  showLabel = false,
}: AudioButtonsProps) {
  const [busyMode, setBusyMode] = useState<'normal' | 'slow' | null>(null);
  const [err, setErr] = useState(false);

  const handlePlay = async (slow: boolean) => {
    const mode = slow ? 'slow' : 'normal';
    setBusyMode(mode);
    setErr(false);
    const result = await speakSpanish({ text, lang, slow });
    setBusyMode(null);
    if (result === 'error') {
      setErr(true);
    } else {
      onPlayed?.();
    }
  };

  return (
    <div className="inline-flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handlePlay(false);
        }}
        disabled={busyMode !== null}
        title={`Putar normal: ${text}`}
        aria-label={`Putar audio normal untuk ${text}`}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-[#0284c7]/40 hover:text-[#0369a1] hover:bg-[#0284c7]/[0.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284c7] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 ${
          compact ? 'px-2 py-1 text-xs min-h-[30px]' : 'px-2.5 py-1.5 text-xs font-medium min-h-[34px]'
        }`}
      >
        {busyMode === 'normal' ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0284c7]" />
        ) : (
          <Volume2 className="w-3.5 h-3.5 text-[#0284c7]" />
        )}
        {showLabel ? 'Normal' : compact ? null : 'Dengar'}
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handlePlay(true);
        }}
        disabled={busyMode !== null}
        title={`Putar lambat 0.6×: ${text}`}
        aria-label={`Putar audio lambat untuk ${text}`}
        className={`inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-[#0284c7]/40 hover:text-[#0369a1] hover:bg-[#0284c7]/[0.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284c7] transition-colors cursor-pointer whitespace-nowrap tabular-nums disabled:opacity-60 ${
          compact ? 'px-2 py-1 text-xs min-h-[30px]' : 'px-2.5 py-1.5 text-xs font-medium min-h-[34px]'
        }`}
      >
        {busyMode === 'slow' ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0284c7]" />
        ) : (
          '0.6×'
        )}
      </button>

      {err && (
        <span className="text-[11px] text-[#c2410c] ml-1 whitespace-nowrap">
          Audio gagal
        </span>
      )}
    </div>
  );
}
