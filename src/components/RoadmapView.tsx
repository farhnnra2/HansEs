import { ArrowRight, Award, Check, Flame, Layers, Sparkles } from 'lucide-react';
import { LEARNING_STAGES, VOCAB_ITEMS } from '../data/curriculum';
import { getBadges, getDailyMissions, getDueCardIds } from '../lib/progress';
import type { ProgressState, TabId } from '../types';

interface RoadmapViewProps {
  progress: ProgressState;
  onNavigate: (tab: TabId, practiceMode?: 'flashcard' | 'quiz') => void;
  onClaimMission: (missionId: string, xpReward: number) => void;
}

export function RoadmapView({
  progress,
  onNavigate,
  onClaimMission,
}: RoadmapViewProps) {
  const dueIds = getDueCardIds(progress.srs);
  const missions = getDailyMissions(progress);
  const badges = getBadges(progress);
  const totalVocab = VOCAB_ITEMS.length;
  const masteredCount = progress.masteredIds.length;
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  const getStageCurrent = (goalType: (typeof LEARNING_STAGES)[number]['goalType']) => {
    switch (goalType) {
      case 'pronunciation':
        return progress.heardPronunciationIds.length;
      case 'vocab':
        return progress.masteredIds.length;
      case 'sentence':
        return progress.solvedSentenceIds.length;
      case 'quiz':
        return progress.totalQuizCorrect;
    }
  };

  return (
    <div className="space-y-8 animate-hanses-in">
      {/* Intro & Ringkasan Progres */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#ea580c]">
            Jalur belajar bertahap · Pemula (A0 → A1)
          </p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] leading-tight [text-wrap:balance]">
            Belajar bahasa Spanyol dari nol, pelan tapi konsisten.
          </h1>
          <p className="mt-2.5 text-[15px] leading-relaxed text-slate-600">
            Mulai dari bunyi khas seperti <span className="font-semibold text-[#0F172A]">ñ</span> dan{' '}
            <span className="font-semibold text-[#0F172A]">ll</span>, lanjut ke kosakata bergender{' '}
            <span className="font-semibold text-[#0369a1]">el</span> /{' '}
            <span className="font-semibold text-[#c2410c]">la</span>, lalu rakit kalimat dan latih lewat SRS.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('latihan', 'flashcard')}
          className="inline-flex items-center justify-between gap-4 rounded-xl bg-white border border-slate-200 hover:border-[#0284c7]/40 px-4 py-3 text-left transition-colors cursor-pointer shrink-0"
        >
          <div className="flex items-center gap-3">
            <Layers className="w-5 h-5 text-[#0284c7] shrink-0" />
            <div>
              <div className="text-xs text-slate-500">Kartu SRS jatuh tempo</div>
              <div className="font-display text-lg font-bold text-[#0F172A] tabular-nums leading-tight">
                {dueIds.length} kartu siap diulang
              </div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400" />
        </button>
      </section>

      {/* Ringkasan Statistik 4 Kolom */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl bg-white border border-slate-200 p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Total XP</div>
          <div className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
            {progress.xp}
          </div>
          <div className="mt-1 text-xs text-slate-500">Dari misi, kuis & latihan</div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Flame className="w-3.5 h-3.5 text-[#ea580c]" />
            <span>Streak harian</span>
          </div>
          <div className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
            {progress.streak} <span className="text-base font-medium text-slate-500">hari</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {progress.streak > 0 ? 'Pertahankan ritmenya' : 'Mulai satu latihan hari ini'}
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Kosakata dikuasai</div>
          <div className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
            {masteredCount}
            <span className="text-base font-medium text-slate-400"> / {totalVocab}</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {Math.round((masteredCount / Math.max(1, totalVocab)) * 100)}% dari paket dasar
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Award className="w-3.5 h-3.5 text-[#0284c7]" />
            <span>Lencana terbuka</span>
          </div>
          <div className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
            {unlockedCount}
            <span className="text-base font-medium text-slate-400"> / {badges.length}</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">Pencapaian otomatis</div>
        </div>
      </section>

      {/* Peta Tahap + Misi Harian */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Peta Tahap Belajar */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              Tahap Belajar
            </h2>
            <span className="text-xs text-slate-500">4 langkah terarah</span>
          </div>

          <div className="divide-y divide-slate-200 rounded-2xl bg-white border border-slate-200 overflow-hidden">
            {LEARNING_STAGES.map((stage) => {
              const current = getStageCurrent(stage.goalType);
              const pct = Math.min(100, Math.round((current / stage.goalTarget) * 100));
              const done = current >= stage.goalTarget;
              return (
                <div
                  key={stage.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-display text-sm font-bold text-[#0284c7] tabular-nums">
                        {stage.number}
                      </span>
                      <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                        {stage.title}
                      </h3>
                      {done && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                          <Check className="w-3.5 h-3.5" />
                          Selesai
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {stage.subtitle}
                    </p>
                    <div className="flex items-center gap-3 pt-1">
                      <div className="h-1.5 flex-1 max-w-[200px] rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            done ? 'bg-emerald-600' : 'bg-[#0284c7]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs text-slate-500 tabular-nums">
                        {Math.min(current, stage.goalTarget)}/{stage.goalTarget}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate(stage.targetTab)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:border-[#0284c7]/50 hover:text-[#0369a1] px-3.5 py-2 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    {stage.actionLabel}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Misi Harian & Lencana */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                Misi Harian
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {progress.daily.claimedMissions.length}/{missions.length} diklaim
              </span>
            </div>

            <div className="divide-y divide-slate-100 rounded-2xl bg-white border border-slate-200">
              {missions.map((mission) => {
                const completed = mission.current >= mission.target;
                const claimed = progress.daily.claimedMissions.includes(mission.id);
                const pct = Math.min(100, Math.round((mission.current / mission.target) * 100));

                return (
                  <div
                    key={mission.id}
                    className="p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="text-sm font-medium text-[#0F172A]">
                        {mission.title}
                      </div>
                      <div className="flex items-center gap-2.5 text-xs text-slate-500 tabular-nums">
                        <div className="h-1.5 w-24 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              claimed
                                ? 'bg-emerald-600'
                                : completed
                                ? 'bg-[#ea580c]'
                                : 'bg-[#0284c7]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span>
                          {Math.min(mission.current, mission.target)}/{mission.target}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-slate-600">
                          +{mission.xpReward} XP
                        </span>
                      </div>
                    </div>

                    {claimed ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 shrink-0">
                        <Check className="w-3.5 h-3.5" />
                        Diklaim
                      </span>
                    ) : completed ? (
                      <button
                        type="button"
                        onClick={() => onClaimMission(mission.id, mission.xpReward)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-semibold px-3 py-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <Sparkles className="w-3 h-3" />
                        Klaim
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400 shrink-0 whitespace-nowrap">
                        Berjalan
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Lencana */}
          <div className="space-y-3">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              Lencana
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              {badges.map((badge) => (
                <div
                  key={badge.id}
                  className={`rounded-xl border p-3.5 transition-colors ${
                    badge.unlocked
                      ? 'bg-white border-[#0284c7]/35'
                      : 'bg-slate-50/70 border-slate-200/80 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold ${
                        badge.unlocked ? 'text-[#0369a1]' : 'text-slate-500'
                      }`}
                    >
                      {badge.unlocked ? 'Terbuka' : 'Terkunci'}
                    </span>
                    <Award
                      className={`w-4 h-4 ${
                        badge.unlocked ? 'text-[#ea580c]' : 'text-slate-300'
                      }`}
                    />
                  </div>
                  <div className="mt-1.5 font-display text-sm font-bold text-[#0F172A]">
                    {badge.title}
                  </div>
                  <p className="mt-0.5 text-xs leading-snug text-slate-500">
                    {badge.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
