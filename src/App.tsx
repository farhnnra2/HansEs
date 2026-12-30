import { useCallback, useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { PracticeView } from './components/PracticeView';
import { PronunciationView } from './components/PronunciationView';
import { RoadmapView } from './components/RoadmapView';
import { SentencesView } from './components/SentencesView';
import { TranslateView } from './components/TranslateView';
import { VocabView } from './components/VocabView';
import { WelcomeModal } from './components/WelcomeModal';
import {
  computeNextSRS,
  createInitialProgress,
  ensureCurrentDaily,
  loadProgress,
  loadTranslateHistory,
  markWelcomeSeen,
  saveProgress,
  saveTranslateHistory,
  shouldShowWelcomeOnLoad,
  touchStreak,
} from './lib/progress';
import type {
  ProgressState,
  TabId,
  TranslateHistoryItem,
  VoiceVariant,
} from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('peta');
  const [practiceMode, setPracticeMode] = useState<'flashcard' | 'quiz'>('flashcard');
  const [quizStartSeed, setQuizStartSeed] = useState(0);
  const [voice, setVoice] = useState<VoiceVariant>('es-ES');

  const [progress, setProgress] = useState<ProgressState>(() => loadProgress());
  const [history, setHistory] = useState<TranslateHistoryItem[]>(() =>
    loadTranslateHistory()
  );

  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Show welcome modal once per session unless user checked "Jangan tampilkan lagi"
  useEffect(() => {
    if (shouldShowWelcomeOnLoad()) {
      setWelcomeOpen(true);
    }
  }, []);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    saveTranslateHistory(history);
  }, [history]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const updateProgress = useCallback(
    (updater: (prev: ProgressState) => ProgressState) => {
      setProgress((prev) => updater(ensureCurrentDaily(prev)));
    },
    []
  );

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartQuiz = () => {
    setActiveTab('latihan');
    setPracticeMode('quiz');
    setQuizStartSeed((s) => s + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateFromRoadmap = (
    tab: TabId,
    nextPracticeMode?: 'flashcard' | 'quiz'
  ) => {
    if (tab === 'latihan' && nextPracticeMode) {
      setPracticeMode(nextPracticeMode);
    }
    handleSelectTab(tab);
  };

  const handleAudioPlayed = useCallback(() => {
    updateProgress((prev) => {
      const next = touchStreak(prev);
      return {
        ...next,
        daily: {
          ...next.daily,
          audioPlayed: next.daily.audioPlayed + 1,
        },
      };
    });
  }, [updateProgress]);

  const handleHeardRule = useCallback(
    (ruleId: string) => {
      updateProgress((prev) => {
        const next = touchStreak(prev);
        const already = next.heardPronunciationIds.includes(ruleId);
        return {
          ...next,
          xp: already ? next.xp : next.xp + 5,
          heardPronunciationIds: already
            ? next.heardPronunciationIds
            : [...next.heardPronunciationIds, ruleId],
          daily: {
            ...next.daily,
            audioPlayed: next.daily.audioPlayed + 1,
          },
        };
      });
    },
    [updateProgress]
  );

  const handleToggleMastered = useCallback(
    (vocabId: string) => {
      updateProgress((prev) => {
        const next = touchStreak(prev);
        const exists = next.masteredIds.includes(vocabId);
        if (exists) {
          return {
            ...next,
            masteredIds: next.masteredIds.filter((id) => id !== vocabId),
          };
        }
        return {
          ...next,
          xp: next.xp + 10,
          masteredIds: [...next.masteredIds, vocabId],
          daily: {
            ...next.daily,
            vocabMastered: next.daily.vocabMastered + 1,
          },
        };
      });
    },
    [updateProgress]
  );

  const handleToggleOffline = useCallback(
    (vocabId: string) => {
      updateProgress((prev) => {
        const exists = prev.offlineVocabIds.includes(vocabId);
        return {
          ...prev,
          offlineVocabIds: exists
            ? prev.offlineVocabIds.filter((id) => id !== vocabId)
            : [...prev.offlineVocabIds, vocabId],
        };
      });
    },
    [updateProgress]
  );

  const handleSolveSentence = useCallback(
    (exerciseId: string) => {
      updateProgress((prev) => {
        const next = touchStreak(prev);
        const already = next.solvedSentenceIds.includes(exerciseId);
        if (!already) showToast('Mantap! +15 XP dari susun kalimat.');
        return {
          ...next,
          xp: already ? next.xp : next.xp + 15,
          solvedSentenceIds: already
            ? next.solvedSentenceIds
            : [...next.solvedSentenceIds, exerciseId],
          daily: {
            ...next.daily,
            sentencesSolved: next.daily.sentencesSolved + (already ? 0 : 1),
          },
        };
      });
    },
    [updateProgress, showToast]
  );

  const handleRateCard = useCallback(
    (vocabId: string, rating: 'ulangi' | 'lumayan' | 'hafal') => {
      updateProgress((prev) => {
        const next = touchStreak(prev);
        const nextCard = computeNextSRS(next.srs[vocabId], rating);
        const xpAdd = rating === 'hafal' ? 8 : rating === 'lumayan' ? 5 : 2;
        const shouldMarkMastered =
          rating === 'hafal' && !next.masteredIds.includes(vocabId);
        return {
          ...next,
          xp: next.xp + xpAdd,
          masteredIds: shouldMarkMastered
            ? [...next.masteredIds, vocabId]
            : next.masteredIds,
          srs: {
            ...next.srs,
            [vocabId]: nextCard,
          },
          daily: {
            ...next.daily,
            flashcardsReviewed: next.daily.flashcardsReviewed + 1,
            vocabMastered: next.daily.vocabMastered + (shouldMarkMastered ? 1 : 0),
          },
        };
      });
    },
    [updateProgress]
  );

  const handleQuizAnswer = useCallback(
    (isCorrect: boolean, currentCombo: number) => {
      updateProgress((prev) => {
        const next = touchStreak(prev);
        const earnedXp = isCorrect ? 10 + Math.min(currentCombo - 1, 5) * 2 : 2;
        return {
          ...next,
          xp: next.xp + earnedXp,
          totalQuizAnswered: next.totalQuizAnswered + 1,
          totalQuizCorrect: next.totalQuizCorrect + (isCorrect ? 1 : 0),
          bestCombo: Math.max(next.bestCombo, currentCombo),
          daily: {
            ...next.daily,
            quizCorrect: next.daily.quizCorrect + (isCorrect ? 1 : 0),
          },
        };
      });
    },
    [updateProgress]
  );

  const handleClaimMission = useCallback(
    (missionId: string, xpReward: number) => {
      updateProgress((prev) => {
        if (prev.daily.claimedMissions.includes(missionId)) return prev;
        showToast(`Misi selesai! +${xpReward} XP`);
        return {
          ...prev,
          xp: prev.xp + xpReward,
          daily: {
            ...prev.daily,
            claimedMissions: [...prev.daily.claimedMissions, missionId],
          },
        };
      });
    },
    [updateProgress, showToast]
  );

  const handleAddHistory = useCallback(
    (item: TranslateHistoryItem) => {
      setHistory((prev) => [item, ...prev].slice(0, 20));
      updateProgress((prev) => {
        const next = touchStreak(prev);
        return {
          ...next,
          xp: next.xp + 3,
          daily: {
            ...next.daily,
            translationsDone: next.daily.translationsDone + 1,
          },
        };
      });
    },
    [updateProgress]
  );

  const handleDeleteHistory = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearHistory = () => {
    setHistory([]);
    showToast('Riwayat terjemahan dibersihkan.');
  };

  const handleCloseWelcome = (dontShowAgain: boolean) => {
    markWelcomeSeen(dontShowAgain);
    setWelcomeOpen(false);
  };

  const handleConfirmReset = () => {
    setProgress(createInitialProgress());
    setHistory([]);
    setResetConfirmOpen(false);
    showToast('Progres belajar berhasil direset.');
  };

  const hideWelcomeSaved = (() => {
    try {
      return localStorage.getItem('hanses_hide_welcome') === '1';
    } catch {
      return false;
    }
  })();

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F9FC] text-[#0F172A]">
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onStartQuiz={handleStartQuiz}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-8 pb-4">
        {activeTab === 'peta' && (
          <RoadmapView
            progress={progress}
            onNavigate={handleNavigateFromRoadmap}
            onClaimMission={handleClaimMission}
          />
        )}

        {activeTab === 'pelafalan' && (
          <PronunciationView
            heardIds={progress.heardPronunciationIds}
            voice={voice}
            onChangeVoice={setVoice}
            onHeardRule={handleHeardRule}
          />
        )}

        {activeTab === 'kosakata' && (
          <VocabView
            masteredIds={progress.masteredIds}
            offlineIds={progress.offlineVocabIds}
            voice={voice}
            onToggleMastered={handleToggleMastered}
            onToggleOffline={handleToggleOffline}
            onAudioPlayed={handleAudioPlayed}
          />
        )}

        {activeTab === 'kalimat' && (
          <SentencesView
            solvedIds={progress.solvedSentenceIds}
            voice={voice}
            onSolveSentence={handleSolveSentence}
            onAudioPlayed={handleAudioPlayed}
          />
        )}

        {activeTab === 'terjemah' && (
          <TranslateView
            history={history}
            voice={voice}
            onAddHistory={handleAddHistory}
            onDeleteHistory={handleDeleteHistory}
            onClearHistory={handleClearHistory}
            onAudioPlayed={handleAudioPlayed}
          />
        )}

        {activeTab === 'latihan' && (
          <PracticeView
            mode={practiceMode}
            onChangeMode={setPracticeMode}
            srs={progress.srs}
            voice={voice}
            bestCombo={progress.bestCombo}
            quizStartSeed={quizStartSeed}
            onRateCard={handleRateCard}
            onQuizAnswer={handleQuizAnswer}
            onAudioPlayed={handleAudioPlayed}
          />
        )}
      </main>

      <Footer
        onOpenAbout={() => setWelcomeOpen(true)}
        onQuickQuiz={handleStartQuiz}
        onResetProgress={() => setResetConfirmOpen(true)}
      />

      <WelcomeModal
        open={welcomeOpen}
        initialDontShow={hideWelcomeSaved}
        onClose={handleCloseWelcome}
      />

      {/* Konfirmasi Reset Progres (tanpa window.confirm) */}
      {resetConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setResetConfirmOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 p-6 shadow-xl space-y-4 animate-hanses-in"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              Reset semua progres?
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              XP, streak, status kosakata dikuasai, jadwal flashcard, dan riwayat
              terjemahan di browser ini akan dikembalikan ke awal.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="rounded-lg bg-[#c2410c] hover:bg-[#9a3412] text-white px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Ya, Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast notifikasi ringan */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#0F172A] text-white text-xs font-medium px-4 py-2.5 shadow-lg animate-hanses-in"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
