import { useMemo, useState } from 'react';
import { Check, Lightbulb, RotateCcw, ArrowRight } from 'lucide-react';
import { CONJUGATION_VERBS, SENTENCE_EXERCISES } from '../data/curriculum';
import { AudioButtons } from './AudioButtons';
import type { VoiceVariant } from '../types';

interface SentencesViewProps {
  solvedIds: string[];
  voice: VoiceVariant;
  onSolveSentence: (exerciseId: string) => void;
  onAudioPlayed: () => void;
}

function deterministicShuffle<T>(arr: T[], seed: number): T[] {
  const copy = [...arr];
  let s = seed + 1;
  for (let i = copy.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function SentencesView({
  solvedIds,
  voice,
  onSolveSentence,
  onAudioPlayed,
}: SentencesViewProps) {
  const [selectedVerbInf, setSelectedVerbInf] = useState(CONJUGATION_VERBS[0].infinitive);
  const [exerciseIdx, setExerciseIdx] = useState(0);
  const [pickedIndices, setPickedIndices] = useState<number[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const activeVerb =
    CONJUGATION_VERBS.find((v) => v.infinitive === selectedVerbInf) ||
    CONJUGATION_VERBS[0];

  const exercise = SENTENCE_EXERCISES[exerciseIdx];

  const bank = useMemo(() => {
    const indexed = exercise.tokens.map((word, idx) => ({ word, idx }));
    return deterministicShuffle(indexed, exerciseIdx * 17 + 5);
  }, [exercise, exerciseIdx]);

  const builtSentence = pickedIndices.map((idx) => exercise.tokens[idx]).join(' ');

  const handleToggleToken = (idx: number) => {
    if (status === 'correct') return;
    setStatus('idle');
    setPickedIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const handleCheck = () => {
    const normalizedBuilt = builtSentence.trim().toLowerCase();
    const normalizedTarget = exercise.targetEs.trim().toLowerCase();
    if (normalizedBuilt === normalizedTarget) {
      setStatus('correct');
      onSolveSentence(exercise.id);
    } else {
      setStatus('wrong');
    }
  };

  const handleReset = () => {
    setPickedIndices([]);
    setStatus('idle');
  };

  const handleNext = () => {
    setExerciseIdx((i) => (i + 1) % SENTENCE_EXERCISES.length);
    setPickedIndices([]);
    setShowHint(false);
    setStatus('idle');
  };

  const goToExercise = (idx: number) => {
    setExerciseIdx(idx);
    setPickedIndices([]);
    setShowHint(false);
    setStatus('idle');
  };

  return (
    <div className="space-y-8 animate-hanses-in">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold text-[#ea580c]">
          Grammar ringan · Tanpa istilah rumit
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#0F172A]">
          Pola Kalimat Dasar
        </h1>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          Tiga aturan ini sudah cukup untuk merangkai ratusan kalimat sederhana bahasa
          Spanyol: artikel gender, beda <span className="font-semibold text-[#0F172A]">ser</span>{' '}
          vs <span className="font-semibold text-[#0F172A]">estar</span>, dan akhir kata kerja.
        </p>
      </div>

      {/* Ringkasan Grammar: el/la & ser vs estar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              1. Artikel gender: el / la
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Hampir semua kata benda Spanyol punya gender tata bahasa. Cara cepatnya:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div className="space-y-1.5">
              <div className="font-display text-base font-bold text-[#0369a1]">
                el / un (maskulin)
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Umumnya berakhiran <strong className="text-[#0F172A]">-o</strong>.
                Jamak: <strong className="text-[#0F172A]">los</strong>.
              </p>
              <p className="text-xs text-slate-500">
                Contoh: el libro (buku), el café (kopi), un amigo (teman).
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="font-display text-base font-bold text-[#c2410c]">
                la / una (feminin)
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Umumnya berakhiran <strong className="text-[#0F172A]">-a</strong>,{' '}
                <strong className="text-[#0F172A]">-ción</strong>,{' '}
                <strong className="text-[#0F172A]">-dad</strong>. Jamak:{' '}
                <strong className="text-[#0F172A]">las</strong>.
              </p>
              <p className="text-xs text-slate-500">
                Contoh: la casa (rumah), la mesa (meja), una ciudad (kota).
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
            Ada sedikit pengecualian yang terkenal: <span className="font-medium text-[#0369a1]">el día</span>{' '}
            (hari) dan <span className="font-medium text-[#0369a1]">el mapa</span> (peta).
          </p>
        </section>

        <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              2. ser vs estar
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Keduanya berarti "adalah / berada", tapi penggunaannya berbeda:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div className="space-y-1.5">
              <div className="font-display text-base font-bold text-[#0369a1]">
                ser — sifat tetap
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Identitas, asal negara, profesi, jam, dan karakter permanen.
              </p>
              <p className="text-xs text-slate-500">
                Soy de Indonesia. (Saya dari Indonesia.)
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="font-display text-base font-bold text-[#c2410c]">
                estar — sementara & lokasi
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Posisi/tempat, suasana hati, suhu makanan, dan kondisi sesaat.
              </p>
              <p className="text-xs text-slate-500">
                Estoy en casa. (Saya sedang di rumah.)
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
            Ingat gampang: <strong className="text-[#0F172A]">asal & identitas = ser</strong>,{' '}
            <strong className="text-[#0F172A]">tempat & rasa sekarang = estar</strong>.
          </p>
        </section>
      </div>

      {/* Tabel Konjugasi Waktu Sekarang Interaktif */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              3. Konjugasi waktu sekarang (-ar / -er / -ir)
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Pilih kata kerja untuk melihat bagaimana akhirannya berubah sesuai subjek.
            </p>
          </div>
          <span className="text-xs text-slate-500">
            Grup: <strong className="text-[#0F172A]">{activeVerb.group}</strong> · {activeVerb.meaning}
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {CONJUGATION_VERBS.map((verb) => {
            const active = verb.infinitive === activeVerb.infinitive;
            return (
              <button
                key={verb.infinitive}
                type="button"
                onClick={() => setSelectedVerbInf(verb.infinitive)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0284c7] text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-[#0F172A] hover:bg-slate-200/70'
                }`}
              >
                {verb.infinitive} ({verb.group})
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {(
            [
              { label: 'yo (saya)', value: activeVerb.forms.yo },
              { label: 'tú (kamu)', value: activeVerb.forms.tu },
              { label: 'él / ella / usted', value: activeVerb.forms.el },
              { label: 'nosotros (kami)', value: activeVerb.forms.nosotros },
              { label: 'vosotros (kalian)', value: activeVerb.forms.vosotros },
              { label: 'ellos / ustedes', value: activeVerb.forms.ellos },
            ] as const
          ).map((cell) => (
            <div
              key={cell.label}
              className="rounded-xl bg-[#F6F9FC] border border-slate-200/70 p-3"
            >
              <div className="text-[11px] text-slate-500 leading-tight">{cell.label}</div>
              <div className="mt-1 font-display text-lg font-bold text-[#0F172A]">
                {cell.value}
              </div>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-[#0F172A]">{activeVerb.exampleEs}</p>
            <p className="text-xs text-slate-500">{activeVerb.exampleId}</p>
          </div>
          <AudioButtons
            text={activeVerb.exampleEs}
            lang={voice}
            onPlayed={onAudioPlayed}
          />
        </div>
      </section>

      {/* Latihan Susun Kalimat Interaktif */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#ea580c] tabular-nums">
              Soal {exerciseIdx + 1} dari {SENTENCE_EXERCISES.length} · {solvedIds.length} selesai
            </p>
            <h2 className="mt-0.5 font-display text-xl font-bold text-[#0F172A]">
              Susun Kalimat
            </h2>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {SENTENCE_EXERCISES.map((ex, idx) => {
              const solved = solvedIds.includes(ex.id);
              const active = idx === exerciseIdx;
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => goToExercise(idx)}
                  aria-label={`Pilih soal ${idx + 1}`}
                  className={`w-7 h-7 rounded-md text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0284c7] text-white'
                      : solved
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl bg-[#F6F9FC] border border-slate-200/80 p-4">
          <div className="text-xs text-slate-500">Terjemahkan ke bahasa Spanyol:</div>
          <p className="mt-1 font-display text-xl font-bold text-[#0F172A]">
            “{exercise.promptId}”
          </p>
          {showHint && (
            <p className="mt-2 text-xs text-[#0369a1]">
              Petunjuk: {exercise.hint}
            </p>
          )}
        </div>

        {/* Area jawaban */}
        <div
          className={`min-h-[60px] rounded-xl border-2 border-dashed p-3 flex flex-wrap items-center gap-2 transition-colors ${
            status === 'correct'
              ? 'border-emerald-400 bg-emerald-50/40'
              : status === 'wrong'
              ? 'border-[#ea580c]/60 bg-orange-50/40'
              : 'border-slate-200 bg-white'
          }`}
        >
          {pickedIndices.length === 0 ? (
            <span className="text-sm text-slate-400">
              Ketuk potongan kata di bawah untuk menyusun kalimat...
            </span>
          ) : (
            pickedIndices.map((tokenIdx) => (
              <button
                key={tokenIdx}
                type="button"
                onClick={() => handleToggleToken(tokenIdx)}
                className="px-3.5 py-2 rounded-lg bg-[#0284c7] text-white text-sm font-semibold hover:bg-[#0369a1] transition-colors cursor-pointer"
              >
                {exercise.tokens[tokenIdx]}
              </button>
            ))
          )}
        </div>

        {/* Bank kata */}
        <div className="flex flex-wrap items-center gap-2">
          {bank.map(({ word, idx }) => {
            const used = pickedIndices.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                disabled={used || status === 'correct'}
                onClick={() => handleToggleToken(idx)}
                className={`px-3.5 py-2 rounded-lg border text-sm font-medium transition-colors ${
                  used
                    ? 'border-slate-200 bg-slate-100 text-slate-300 cursor-default'
                    : 'border-slate-200 bg-white text-[#0F172A] hover:border-[#0284c7] hover:text-[#0369a1] cursor-pointer'
                }`}
              >
                {word}
              </button>
            );
          })}
        </div>

        {/* Feedback */}
        {status === 'correct' && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
                <Check className="w-4 h-4" />
                Tepat sekali! “{exercise.targetEs}”
              </div>
              <p className="text-xs text-emerald-900/80 leading-relaxed">
                {exercise.explanation}
              </p>
            </div>
            <AudioButtons
              text={exercise.targetEs}
              lang={voice}
              onPlayed={onAudioPlayed}
            />
          </div>
        )}

        {status === 'wrong' && (
          <div className="rounded-xl bg-orange-50 border border-orange-200 p-4 text-sm text-[#9a3412]">
            Belum pas nih. Coba periksa urutan kata atau gunakan tombol petunjuk di bawah.
          </div>
        )}

        {/* Aksi */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:border-[#0284c7]/40 px-3 py-2 text-xs font-medium text-slate-600 hover:text-[#0F172A] transition-colors cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5 text-[#ea580c]" />
              {showHint ? 'Sembunyikan petunjuk' : 'Lihat petunjuk'}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:text-[#0F172A] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Ulang
            </button>
          </div>

          {status === 'correct' ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white text-sm font-semibold px-4 py-2 transition-colors cursor-pointer"
            >
              Soal Berikutnya
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCheck}
              disabled={pickedIndices.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold px-4 py-2 transition-colors cursor-pointer"
            >
              Periksa Jawaban
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
