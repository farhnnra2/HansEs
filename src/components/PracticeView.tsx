import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Flame, RotateCw, X } from 'lucide-react';
import { VOCAB_CATEGORIES, VOCAB_ITEMS } from '../data/curriculum';
import { getDueCardIds } from '../lib/progress';
import { AudioButtons } from './AudioButtons';
import type { SRSCardState, VocabCategory, VocabItem, VoiceVariant } from '../types';

interface PracticeViewProps {
  mode: 'flashcard' | 'quiz';
  onChangeMode: (mode: 'flashcard' | 'quiz') => void;
  srs: Record<string, SRSCardState>;
  voice: VoiceVariant;
  bestCombo: number;
  quizStartSeed: number;
  onRateCard: (vocabId: string, rating: 'ulangi' | 'lumayan' | 'hafal') => void;
  onQuizAnswer: (isCorrect: boolean, currentCombo: number) => void;
  onAudioPlayed: () => void;
}

interface QuizQuestion {
  target: VocabItem;
  options: VocabItem[];
  promptType: 'es-id' | 'id-es';
}

function buildQuizQuestions(
  theme: VocabCategory | 'semua',
  count: number
): QuizQuestion[] {
  const pool =
    theme === 'semua'
      ? VOCAB_ITEMS
      : VOCAB_ITEMS.filter((item) => item.category === theme);
  const shuffledPool = [...pool].sort(() => Math.random() - 0.5);
  const selected = shuffledPool.slice(0, Math.min(count, shuffledPool.length));

  return selected.map((target, idx) => {
    const distractors = VOCAB_ITEMS.filter((v) => v.id !== target.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    const options = [target, ...distractors].sort(() => Math.random() - 0.5);
    return {
      target,
      options,
      promptType: idx % 2 === 0 ? 'es-id' : 'id-es',
    };
  });
}

function formatIntervalPreview(
  prev: SRSCardState | undefined,
  rating: 'ulangi' | 'lumayan' | 'hafal'
): string {
  if (rating === 'ulangi') return '5 mnt';
  const reps = prev?.reps ?? 0;
  const interval = prev?.interval ?? 0;
  const ease = prev?.ease ?? 2.5;
  if (rating === 'lumayan') {
    const d = reps === 0 ? 1 : Math.max(2, Math.round(interval * 1.4));
    return `${d} hr`;
  }
  const d = reps === 0 ? 3 : reps === 1 ? 6 : Math.max(7, Math.round(interval * ease));
  return `${d} hr`;
}

export function PracticeView({
  mode,
  onChangeMode,
  srs,
  voice,
  bestCombo,
  quizStartSeed,
  onRateCard,
  onQuizAnswer,
  onAudioPlayed,
}: PracticeViewProps) {
  // Flashcard state
  const [deckFilter, setDeckFilter] = useState<'due' | VocabCategory | 'semua'>('due');
  const [flipped, setFlipped] = useState(false);
  const [sessionReviewed, setSessionReviewed] = useState(0);
  const [requeueIds, setRequeueIds] = useState<string[]>([]);

  // Quiz state
  const [quizTheme, setQuizTheme] = useState<VocabCategory | 'semua'>('semua');
  const [quizCount, setQuizCount] = useState<number>(8);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [pickedOptionId, setPickedOptionId] = useState<string | null>(null);
  const [combo, setCombo] = useState(0);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionXp, setSessionXp] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const dueIds = useMemo(() => getDueCardIds(srs), [srs]);

  const deckItems = useMemo(() => {
    let base: VocabItem[] = [];
    if (deckFilter === 'due') {
      base = VOCAB_ITEMS.filter(
        (v) => dueIds.includes(v.id) || requeueIds.includes(v.id)
      );
    } else if (deckFilter === 'semua') {
      base = VOCAB_ITEMS;
    } else {
      base = VOCAB_ITEMS.filter((v) => v.category === deckFilter);
    }
    return base;
  }, [deckFilter, dueIds, requeueIds]);

  const [cardIdx, setCardIdx] = useState(0);
  const currentCard = deckItems[cardIdx % Math.max(1, deckItems.length)];

  const handleRate = useCallback(
    (rating: 'ulangi' | 'lumayan' | 'hafal') => {
      if (!currentCard) return;
      onRateCard(currentCard.id, rating);
      setSessionReviewed((n) => n + 1);
      setFlipped(false);

      if (rating === 'ulangi') {
        setRequeueIds((prev) =>
          prev.includes(currentCard.id) ? prev : [...prev, currentCard.id]
        );
        setCardIdx((i) => i + 1);
      } else {
        setRequeueIds((prev) => prev.filter((id) => id !== currentCard.id));
        if (deckFilter !== 'due') {
          setCardIdx((i) => (i + 1) % Math.max(1, deckItems.length));
        } else {
          setCardIdx(0);
        }
      }
    },
    [currentCard, deckFilter, deckItems.length, onRateCard]
  );

  // Keyboard shortcuts for flashcard
  useEffect(() => {
    if (mode !== 'flashcard' || !currentCard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && e.key === '1') {
        handleRate('ulangi');
      } else if (flipped && e.key === '2') {
        handleRate('lumayan');
      } else if (flipped && e.key === '3') {
        handleRate('hafal');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, currentCard, flipped, handleRate]);

  const startQuiz = useCallback(
    (theme = quizTheme, count = quizCount) => {
      const next = buildQuizQuestions(theme, count);
      setQuestions(next);
      setQIndex(0);
      setPickedOptionId(null);
      setCombo(0);
      setSessionCorrect(0);
      setSessionXp(0);
      setQuizDone(false);
    },
    [quizTheme, quizCount]
  );

  // Auto-start fresh quiz when triggered by header "Mulai Kuis" button
  useEffect(() => {
    if (mode === 'quiz' && (questions.length === 0 || quizStartSeed > 0)) {
      startQuiz(quizTheme, quizCount);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizStartSeed]);

  const activeQuestion = questions[qIndex];

  const handleSelectOption = (optionId: string) => {
    if (!activeQuestion || pickedOptionId !== null) return;
    const isCorrect = optionId === activeQuestion.target.id;
    setPickedOptionId(optionId);

    const nextCombo = isCorrect ? combo + 1 : 0;
    const earnedXp = isCorrect ? 10 + Math.min(nextCombo - 1, 5) * 2 : 2;
    setCombo(nextCombo);
    if (isCorrect) setSessionCorrect((c) => c + 1);
    setSessionXp((x) => x + earnedXp);
    onQuizAnswer(isCorrect, nextCombo);
  };

  const handleNextQuestion = () => {
    if (qIndex + 1 >= questions.length) {
      setQuizDone(true);
    } else {
      setQIndex((i) => i + 1);
      setPickedOptionId(null);
    }
  };

  return (
    <div className="space-y-6 animate-hanses-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#ea580c]">
            Uji ingatan · Jadwal ulang SM-2-lite & combo kuis
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#0F172A]">
            Latihan
          </h1>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg self-start shrink-0">
          <button
            type="button"
            onClick={() => onChangeMode('flashcard')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'flashcard'
                ? 'bg-white text-[#0F172A] shadow-sm'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            Flashcard SRS
          </button>
          <button
            type="button"
            onClick={() => {
              onChangeMode('quiz');
              if (questions.length === 0) startQuiz();
            }}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'quiz'
                ? 'bg-white text-[#0F172A] shadow-sm'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            Kuis Pilihan Ganda
          </button>
        </div>
      </div>

      {/* MODE 1: FLASHCARD 3D SRS */}
      {mode === 'flashcard' && (
        <div className="space-y-5 max-w-2xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => {
                  setDeckFilter('due');
                  setCardIdx(0);
                  setFlipped(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  deckFilter === 'due'
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                Jatuh tempo ({dueIds.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeckFilter('semua');
                  setCardIdx(0);
                  setFlipped(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  deckFilter === 'semua'
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                Semua ({VOCAB_ITEMS.length})
              </button>
            </div>

            <span className="text-xs text-slate-500 tabular-nums">
              Direview sesi ini: {sessionReviewed}
            </span>
          </div>

          {!currentCard ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-3">
              <div className="mx-auto w-11 h-11 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Check className="w-5 h-5" />
              </div>
              <h2 className="font-display text-2xl font-bold text-[#0F172A]">
                Semua kartu jatuh tempo selesai!
              </h2>
              <p className="text-sm text-slate-600">
                Bagus sekali! Kamu bisa lanjut ulang semua kartu atau pindah ke kuis cepat.
              </p>
              <div className="pt-2 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDeckFilter('semua');
                    setCardIdx(0);
                    setFlipped(false);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-[#0284c7] cursor-pointer"
                >
                  Latih Semua Kartu
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChangeMode('quiz');
                    startQuiz();
                  }}
                  className="rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Lanjut Kuis
                </button>
              </div>
            </div>
          ) : (
            <>
              <div
                className="flashcard-scene h-[290px] sm:h-[320px] w-full cursor-pointer"
                onClick={() => setFlipped((f) => !f)}
              >
                <div className={`flashcard-inner ${flipped ? 'is-flipped' : ''}`}>
                  {/* Sisi Depan */}
                  <div className="flashcard-face rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span>Spanyol</span>
                      <span className="inline-flex items-center gap-1">
                        <RotateCw className="w-3.5 h-3.5" />
                        Ketuk untuk balik
                      </span>
                    </div>

                    <div className="text-center space-y-2">
                      <div className="flex items-baseline justify-center gap-2.5">
                        {currentCard.gender && (
                          <span
                            className={`font-display text-3xl sm:text-4xl font-semibold ${
                              currentCard.gender === 'el'
                                ? 'text-[#0369a1]'
                                : 'text-[#c2410c]'
                            }`}
                          >
                            {currentCard.gender}
                          </span>
                        )}
                        <span className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#0F172A]">
                          {currentCard.spanish}
                        </span>
                      </div>
                      <p className="text-sm text-[#0369a1] font-medium">
                        /{currentCard.read}/
                      </p>
                    </div>

                    <div className="flex justify-center">
                      <AudioButtons
                        text={
                          currentCard.gender
                            ? `${currentCard.gender} ${currentCard.spanish}`
                            : currentCard.spanish
                        }
                        lang={voice}
                        onPlayed={onAudioPlayed}
                      />
                    </div>
                  </div>

                  {/* Sisi Belakang */}
                  <div className="flashcard-face flashcard-back rounded-2xl bg-white border border-[#0284c7]/40 p-6 sm:p-8 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Arti Indonesia</span>
                      <span>
                        {currentCard.gender
                          ? currentCard.gender === 'el'
                            ? 'Maskulin (el)'
                            : 'Feminin (la)'
                          : 'Frasa / Kata kerja'}
                      </span>
                    </div>

                    <div className="text-center space-y-3">
                      <div className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A]">
                        {currentCard.meaning}
                      </div>
                      <div className="pt-3 border-t border-slate-100 max-w-md mx-auto">
                        <p className="text-sm font-medium text-[#0F172A]">
                          {currentCard.exampleEs}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {currentCard.exampleId}
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-center">
                      <AudioButtons
                        text={currentCard.exampleEs}
                        lang={voice}
                        onPlayed={onAudioPlayed}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Tombol nilai SM-2-lite */}
              {flipped ? (
                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleRate('ulangi')}
                    className="rounded-xl border border-orange-200 bg-white hover:bg-orange-50 py-3 px-2 text-center transition-colors cursor-pointer"
                  >
                    <div className="text-sm font-bold text-[#c2410c]">Ulangi</div>
                    <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                      {formatIntervalPreview(srs[currentCard.id], 'ulangi')} · tombol 1
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRate('lumayan')}
                    className="rounded-xl border border-[#0284c7]/35 bg-white hover:bg-[#0284c7]/5 py-3 px-2 text-center transition-colors cursor-pointer"
                  >
                    <div className="text-sm font-bold text-[#0369a1]">Lumayan</div>
                    <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                      {formatIntervalPreview(srs[currentCard.id], 'lumayan')} · tombol 2
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRate('hafal')}
                    className="rounded-xl border border-emerald-200 bg-white hover:bg-emerald-50 py-3 px-2 text-center transition-colors cursor-pointer"
                  >
                    <div className="text-sm font-bold text-emerald-700">Hafal</div>
                    <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                      {formatIntervalPreview(srs[currentCard.id], 'hafal')} · tombol 3
                    </div>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setFlipped(true)}
                  className="w-full rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white text-sm font-semibold py-3 transition-colors cursor-pointer"
                >
                  Lihat Jawaban (Spasi)
                </button>
              )}
            </>
          )}
        </div>
      )}

      {/* MODE 2: KUIS PILIHAN GANDA */}
      {mode === 'quiz' && (
        <div className="max-w-2xl mx-auto space-y-5">
          {/* Pilihan tema & jumlah soal */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white border border-slate-200 p-3.5">
            <div className="flex items-center gap-2 flex-wrap">
              <select
                aria-label="Pilih tema kuis"
                value={quizTheme}
                onChange={(e) => {
                  const next = e.target.value as VocabCategory | 'semua';
                  setQuizTheme(next);
                  startQuiz(next, quizCount);
                }}
                className="rounded-lg border border-slate-200 bg-[#F6F9FC] px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#0284c7] cursor-pointer"
              >
                {VOCAB_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    Tema: {c.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Pilih jumlah soal"
                value={quizCount}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setQuizCount(next);
                  startQuiz(quizTheme, next);
                }}
                className="rounded-lg border border-slate-200 bg-[#F6F9FC] px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#0284c7] cursor-pointer"
              >
                <option value={5}>5 soal</option>
                <option value={8}>8 soal</option>
                <option value={12}>12 soal</option>
              </select>
            </div>

            <div className="flex items-center gap-3 text-xs font-semibold tabular-nums">
              <span className="inline-flex items-center gap-1 text-[#ea580c]">
                <Flame className="w-3.5 h-3.5" />
                Combo {combo}×
              </span>
              <span className="text-[#0369a1]">+{sessionXp} XP</span>
            </div>
          </div>

          {quizDone ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-4">
              <p className="text-xs font-semibold text-[#ea580c]">
                ¡Muy bien! Sesi selesai
              </p>
              <h2 className="font-display text-3xl font-bold text-[#0F172A] tabular-nums">
                {sessionCorrect} / {questions.length} benar
              </h2>
              <p className="text-sm text-slate-600 tabular-nums">
                Kamu mendapat <strong className="text-[#0369a1]">+{sessionXp} XP</strong> sesi ini.
                Rekor combo terbaik kamu: <strong className="text-[#0F172A]">{bestCombo}×</strong>.
              </p>
              <div className="pt-2 flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => startQuiz()}
                  className="rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white text-sm font-semibold px-5 py-2.5 cursor-pointer"
                >
                  Main Lagi
                </button>
                <button
                  type="button"
                  onClick={() => onChangeMode('flashcard')}
                  className="rounded-lg border border-slate-200 bg-white hover:border-[#0284c7] text-sm font-semibold text-slate-700 px-5 py-2.5 cursor-pointer"
                >
                  Ke Flashcard
                </button>
              </div>
            </div>
          ) : activeQuestion ? (
            <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-7 space-y-6">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-medium text-slate-500 tabular-nums">
                  Soal {qIndex + 1} dari {questions.length}
                </span>
                <div className="h-1.5 w-32 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-[#0284c7] rounded-full transition-all duration-300"
                    style={{ width: `${((qIndex + 1) / questions.length) * 100}%` }}
                  />
                </div>
              </div>

              <div className="text-center space-y-3 py-2">
                <p className="text-xs text-slate-500">
                  {activeQuestion.promptType === 'es-id'
                    ? 'Apa arti kata Spanyol ini?'
                    : 'Mana bahasa Spanyol dari kata ini?'}
                </p>

                {activeQuestion.promptType === 'es-id' ? (
                  <div className="space-y-3">
                    <div className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A]">
                      {activeQuestion.target.gender ? (
                        <span
                          className={`mr-2 font-semibold ${
                            activeQuestion.target.gender === 'el'
                              ? 'text-[#0369a1]'
                              : 'text-[#c2410c]'
                          }`}
                        >
                          {activeQuestion.target.gender}
                        </span>
                      ) : null}
                      {activeQuestion.target.spanish}
                    </div>
                    <AudioButtons
                      text={
                        activeQuestion.target.gender
                          ? `${activeQuestion.target.gender} ${activeQuestion.target.spanish}`
                          : activeQuestion.target.spanish
                      }
                      lang={voice}
                      onPlayed={onAudioPlayed}
                    />
                  </div>
                ) : (
                  <div className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A]">
                    “{activeQuestion.target.meaning}”
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeQuestion.options.map((opt) => {
                  const isCorrect = opt.id === activeQuestion.target.id;
                  const isPicked = pickedOptionId === opt.id;
                  const answered = pickedOptionId !== null;

                  let btnClass =
                    'border-slate-200 bg-white text-[#0F172A] hover:border-[#0284c7] hover:bg-[#0284c7]/[0.03]';
                  if (answered) {
                    if (isCorrect) {
                      btnClass = 'border-emerald-500 bg-emerald-50 text-emerald-900';
                    } else if (isPicked && !isCorrect) {
                      btnClass = 'border-[#ea580c] bg-orange-50 text-[#9a3412]';
                    } else {
                      btnClass = 'border-slate-200 bg-slate-50 text-slate-400';
                    }
                  }

                  const label =
                    activeQuestion.promptType === 'es-id'
                      ? opt.meaning
                      : opt.gender
                      ? `${opt.gender} ${opt.spanish}`
                      : opt.spanish;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={answered}
                      onClick={() => handleSelectOption(opt.id)}
                      className={`rounded-xl border px-4 py-3.5 text-left text-sm font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:cursor-default ${btnClass}`}
                    >
                      <span>{label}</span>
                      {answered && isCorrect && (
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                      {answered && isPicked && !isCorrect && (
                        <X className="w-4 h-4 text-[#ea580c] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {pickedOptionId !== null && (
                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-slate-600">
                    <strong className="text-[#0F172A]">
                      {activeQuestion.target.gender
                        ? `${activeQuestion.target.gender} ${activeQuestion.target.spanish}`
                        : activeQuestion.target.spanish}
                    </strong>{' '}
                    /{activeQuestion.target.read}/ = {activeQuestion.target.meaning}
                  </div>

                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white text-sm font-semibold px-4 py-2 transition-colors cursor-pointer shrink-0"
                  >
                    {qIndex + 1 >= questions.length ? 'Lihat Hasil' : 'Lanjut'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
