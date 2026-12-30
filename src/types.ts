export type TabId =
  | 'peta'
  | 'pelafalan'
  | 'kosakata'
  | 'kalimat'
  | 'terjemah'
  | 'latihan';

export type VocabCategory =
  | 'sapaan'
  | 'makanan'
  | 'waktu'
  | 'benda'
  | 'perjalanan'
  | 'dasar';

export type Gender = 'el' | 'la' | null;

export interface PronunciationExample {
  word: string;
  read: string;
  meaning: string;
}

export interface PronunciationItem {
  id: string;
  symbol: string;
  title: string;
  analogy: string;
  description: string;
  tip: string;
  examples: PronunciationExample[];
  category: 'konsonan' | 'aksen';
}

export interface VocabItem {
  id: string;
  spanish: string;
  gender: Gender;
  meaning: string;
  read: string;
  category: VocabCategory;
  exampleEs: string;
  exampleId: string;
  note?: string;
  frequent?: boolean;
}

export interface LearningStage {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  targetTab: TabId;
  actionLabel: string;
  goalType: 'pronunciation' | 'vocab' | 'sentence' | 'quiz';
  goalTarget: number;
}

export interface VerbConjugation {
  infinitive: string;
  meaning: string;
  group: '-ar' | '-er' | '-ir' | 'khusus';
  forms: {
    yo: string;
    tu: string;
    el: string;
    nosotros: string;
    vosotros: string;
    ellos: string;
  };
  exampleEs: string;
  exampleId: string;
}

export interface SentenceExercise {
  id: string;
  promptId: string;
  hint: string;
  targetEs: string;
  tokens: string[];
  explanation: string;
}

export interface SRSCardState {
  interval: number; // in days
  ease: number;
  reps: number;
  dueAt: number; // unix ms
  lastRating?: 'ulangi' | 'lumayan' | 'hafal';
}

export interface DailyActivity {
  date: string; // YYYY-MM-DD
  audioPlayed: number;
  vocabMastered: number;
  quizCorrect: number;
  sentencesSolved: number;
  flashcardsReviewed: number;
  translationsDone: number;
  claimedMissions: string[];
}

export interface ProgressState {
  xp: number;
  streak: number;
  lastActiveDate: string;
  masteredIds: string[];
  heardPronunciationIds: string[];
  solvedSentenceIds: string[];
  totalQuizAnswered: number;
  totalQuizCorrect: number;
  bestCombo: number;
  offlineVocabIds: string[];
  srs: Record<string, SRSCardState>;
  daily: DailyActivity;
}

export interface TranslateWordBreakdown {
  word: string;
  meaning: string;
  role: string;
}

export interface TranslateResult {
  translation: string;
  detectedDirection: 'id-es' | 'es-id';
  register: 'tu' | 'usted';
  pronunciationTip: string;
  grammarNote: string;
  breakdown: TranslateWordBreakdown[];
}

export interface TranslateHistoryItem {
  id: string;
  sourceText: string;
  direction: 'id-es' | 'es-id';
  register: 'tu' | 'usted';
  result: TranslateResult;
  createdAt: number;
}

export type VoiceVariant = 'es-ES' | 'es-MX';
