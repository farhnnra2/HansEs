import type { ProgressState, SRSCardState, TranslateHistoryItem } from '../types';
import { VOCAB_ITEMS } from '../data/curriculum';

const PROGRESS_KEY = 'hanses_progress_v1';
const HISTORY_KEY = 'hanses_translate_history_v1';
const WELCOME_DISMISSED_LOCAL_KEY = 'hanses_hide_welcome';
const WELCOME_DISMISSED_SESSION_KEY = 'hanses_welcome_seen_session';

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayKey(): string {
  const now = new Date();
  now.setDate(now.getDate() - 1);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const DEFAULT_OFFLINE_IDS = VOCAB_ITEMS.filter((v) => v.frequent).map((v) => v.id);

export function createInitialProgress(): ProgressState {
  const today = getTodayKey();
  return {
    xp: 0,
    streak: 0,
    lastActiveDate: '',
    masteredIds: [],
    heardPronunciationIds: [],
    solvedSentenceIds: [],
    totalQuizAnswered: 0,
    totalQuizCorrect: 0,
    bestCombo: 0,
    offlineVocabIds: DEFAULT_OFFLINE_IDS,
    srs: {},
    daily: {
      date: today,
      audioPlayed: 0,
      vocabMastered: 0,
      quizCorrect: 0,
      sentencesSolved: 0,
      flashcardsReviewed: 0,
      translationsDone: 0,
      claimedMissions: [],
    },
  };
}

export function ensureCurrentDaily(state: ProgressState): ProgressState {
  const today = getTodayKey();
  if (state.daily.date === today) return state;
  return {
    ...state,
    daily: {
      date: today,
      audioPlayed: 0,
      vocabMastered: 0,
      quizCorrect: 0,
      sentencesSolved: 0,
      flashcardsReviewed: 0,
      translationsDone: 0,
      claimedMissions: [],
    },
  };
}

export function touchStreak(state: ProgressState): ProgressState {
  const today = getTodayKey();
  if (state.lastActiveDate === today) return state;
  const yesterday = getYesterdayKey();
  const nextStreak = state.lastActiveDate === yesterday ? state.streak + 1 : 1;
  return {
    ...state,
    streak: nextStreak,
    lastActiveDate: today,
  };
}

export function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    const base = createInitialProgress();
    const merged: ProgressState = {
      ...base,
      ...parsed,
      masteredIds: Array.isArray(parsed.masteredIds) ? parsed.masteredIds : [],
      heardPronunciationIds: Array.isArray(parsed.heardPronunciationIds)
        ? parsed.heardPronunciationIds
        : [],
      solvedSentenceIds: Array.isArray(parsed.solvedSentenceIds)
        ? parsed.solvedSentenceIds
        : [],
      offlineVocabIds: Array.isArray(parsed.offlineVocabIds)
        ? parsed.offlineVocabIds
        : DEFAULT_OFFLINE_IDS,
      srs: parsed.srs && typeof parsed.srs === 'object' ? parsed.srs : {},
      daily: {
        ...base.daily,
        ...(parsed.daily || {}),
        claimedMissions: Array.isArray(parsed.daily?.claimedMissions)
          ? parsed.daily!.claimedMissions
          : [],
      },
    };
    return ensureCurrentDaily(merged);
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(state: ProgressState): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function computeNextSRS(
  prev: SRSCardState | undefined,
  rating: 'ulangi' | 'lumayan' | 'hafal'
): SRSCardState {
  const now = Date.now();
  const baseEase = prev?.ease ?? 2.5;
  const baseInterval = prev?.interval ?? 0;
  const baseReps = prev?.reps ?? 0;

  if (rating === 'ulangi') {
    return {
      interval: 0,
      reps: 0,
      ease: Math.max(1.3, Number((baseEase - 0.2).toFixed(2))),
      dueAt: now + 5 * 60 * 1000, // 5 menit lagi
      lastRating: rating,
    };
  }

  if (rating === 'lumayan') {
    const nextInterval = baseReps === 0 ? 1 : Math.max(2, Math.round(baseInterval * 1.4));
    return {
      interval: nextInterval,
      reps: baseReps + 1,
      ease: Math.max(1.3, Number((baseEase - 0.05).toFixed(2))),
      dueAt: now + nextInterval * 24 * 60 * 60 * 1000,
      lastRating: rating,
    };
  }

  // hafal
  const nextInterval =
    baseReps === 0
      ? 3
      : baseReps === 1
      ? 6
      : Math.max(7, Math.round(baseInterval * baseEase));
  return {
    interval: nextInterval,
    reps: baseReps + 1,
    ease: Math.min(3.0, Number((baseEase + 0.1).toFixed(2))),
    dueAt: now + nextInterval * 24 * 60 * 60 * 1000,
    lastRating: rating,
  };
}

export function getDueCardIds(srs: Record<string, SRSCardState>): string[] {
  const now = Date.now();
  return VOCAB_ITEMS.filter((item) => {
    const card = srs[item.id];
    if (!card) return true;
    return card.dueAt <= now;
  }).map((item) => item.id);
}

export function loadTranslateHistory(): TranslateHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
  } catch {
    return [];
  }
}

export function saveTranslateHistory(items: TranslateHistoryItem[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 20)));
  } catch {
    // ignore storage errors
  }
}

export function shouldShowWelcomeOnLoad(): boolean {
  try {
    if (localStorage.getItem(WELCOME_DISMISSED_LOCAL_KEY) === '1') return false;
    if (sessionStorage.getItem(WELCOME_DISMISSED_SESSION_KEY) === '1') return false;
    return true;
  } catch {
    return false;
  }
}

export function markWelcomeSeen(dontShowAgain: boolean): void {
  try {
    sessionStorage.setItem(WELCOME_DISMISSED_SESSION_KEY, '1');
    if (dontShowAgain) {
      localStorage.setItem(WELCOME_DISMISSED_LOCAL_KEY, '1');
    }
  } catch {
    // ignore
  }
}

export interface DailyMissionDef {
  id: string;
  title: string;
  target: number;
  current: number;
  xpReward: number;
}

export function getDailyMissions(state: ProgressState): DailyMissionDef[] {
  return [
    {
      id: 'mission-audio',
      title: 'Dengarkan 5 audio pelafalan',
      target: 5,
      current: state.daily.audioPlayed,
      xpReward: 20,
    },
    {
      id: 'mission-vocab',
      title: 'Tandai 3 kosakata dikuasai',
      target: 3,
      current: state.daily.vocabMastered,
      xpReward: 25,
    },
    {
      id: 'mission-practice',
      title: 'Review 5 kartu flashcard',
      target: 5,
      current: state.daily.flashcardsReviewed,
      xpReward: 30,
    },
    {
      id: 'mission-quiz',
      title: 'Jawab benar 4 soal kuis',
      target: 4,
      current: state.daily.quizCorrect,
      xpReward: 35,
    },
  ];
}

export interface BadgeDef {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
}

export function getBadges(state: ProgressState): BadgeDef[] {
  return [
    {
      id: 'badge-bunyi',
      title: 'Telinga Spanyol',
      description: 'Dengarkan 5 aturan pelafalan dasar',
      unlocked: state.heardPronunciationIds.length >= 5,
    },
    {
      id: 'badge-vocab-10',
      title: '10 Kata Pertama',
      description: 'Kuasai minimal 10 kosakata harian',
      unlocked: state.masteredIds.length >= 10,
    },
    {
      id: 'badge-vocab-25',
      title: 'Kolektor Kosakata',
      description: 'Kuasai 25 kosakata atau lebih',
      unlocked: state.masteredIds.length >= 25,
    },
    {
      id: 'badge-kalimat',
      title: 'Perangkai Kalimat',
      description: 'Selesaikan 4 latihan susun kalimat',
      unlocked: state.solvedSentenceIds.length >= 4,
    },
    {
      id: 'badge-combo',
      title: 'Ritme Stabil',
      description: 'Capai combo 5 jawaban kuis beruntun',
      unlocked: state.bestCombo >= 5,
    },
    {
      id: 'badge-xp',
      title: 'Semangat ¡Olé!',
      description: 'Kumpulkan total 200 XP belajar',
      unlocked: state.xp >= 200,
    },
  ];
}
