'use client';

import * as React from 'react';
import {
  Trophy,
  Sparkles,
  Zap,
  CheckCircle2,
  Lock,
  RefreshCw,
  Crown,
  Medal,
  Flame,
  Award,
} from 'lucide-react';
import {
  achievementsService,
  AchievementItem,
  AchievementSummary,
} from '@/services/achievements.service';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const CATEGORIES = [
  { id: 'ALL', label: 'Tất Cả' },
  { id: 'TIER', label: '5 Cấp Danh Hiệu 🏆' },
  { id: 'EXAM', label: 'Luyện Đề' },
  { id: 'SCORE', label: 'Điểm Số' },
  { id: 'STREAK', label: 'Chuyên Cần' },
  { id: 'FORUM', label: 'Diễn Đàn' },
];

interface TierTheme {
  border: string;
  badgeBg: string;
  badgeText: string;
  iconBg: string;
  gradientBg: string;
}

const TIER_THEMES: Record<string, TierTheme> = {
  TIER_BRONZE: {
    border: 'border-amber-600/40 hover:border-amber-600/80',
    badgeBg: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-700',
    badgeText: 'text-amber-700 dark:text-amber-300',
    iconBg: 'bg-gradient-to-br from-amber-600 to-amber-800 text-white shadow-amber-600/20',
    gradientBg: 'from-amber-50/50 via-white to-amber-50/20 dark:from-amber-950/20 dark:via-slate-900 dark:to-slate-900',
  },
  TIER_SILVER: {
    border: 'border-slate-400/50 hover:border-slate-400/90',
    badgeBg: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-600',
    badgeText: 'text-slate-700 dark:text-slate-300',
    iconBg: 'bg-gradient-to-br from-slate-400 to-slate-600 text-white shadow-slate-500/20',
    gradientBg: 'from-slate-100/50 via-white to-slate-50/30 dark:from-slate-800/30 dark:via-slate-900 dark:to-slate-900',
  },
  TIER_GOLD: {
    border: 'border-yellow-500/50 hover:border-yellow-500/90',
    badgeBg: 'bg-yellow-100 text-yellow-900 dark:bg-yellow-950/60 dark:text-yellow-300 border-yellow-400 dark:border-yellow-600',
    badgeText: 'text-yellow-700 dark:text-yellow-300',
    iconBg: 'bg-gradient-to-br from-yellow-400 to-amber-500 text-white shadow-yellow-500/30',
    gradientBg: 'from-yellow-50/50 via-white to-amber-50/20 dark:from-yellow-950/20 dark:via-slate-900 dark:to-slate-900',
  },
  TIER_PLATINUM: {
    border: 'border-cyan-400/50 hover:border-cyan-400/90',
    badgeBg: 'bg-cyan-100 text-cyan-900 dark:bg-cyan-950/60 dark:text-cyan-300 border-cyan-300 dark:border-cyan-700',
    badgeText: 'text-cyan-600 dark:text-cyan-400',
    iconBg: 'bg-gradient-to-br from-cyan-400 to-blue-600 text-white shadow-cyan-500/30',
    gradientBg: 'from-cyan-50/40 via-white to-blue-50/20 dark:from-cyan-950/20 dark:via-slate-900 dark:to-slate-900',
  },
  TIER_LEGENDARY: {
    border: 'border-purple-500/50 hover:border-purple-500/90 shadow-purple-500/10',
    badgeBg: 'bg-gradient-to-r from-purple-100 to-amber-100 text-purple-900 dark:from-purple-950/60 dark:to-amber-950/60 dark:text-purple-300 border-purple-300 dark:border-purple-700',
    badgeText: 'text-purple-700 dark:text-purple-300',
    iconBg: 'bg-gradient-to-br from-purple-600 via-pink-600 to-amber-500 text-white shadow-purple-500/40 animate-pulse',
    gradientBg: 'from-purple-50/40 via-pink-50/20 to-amber-50/20 dark:from-purple-950/20 dark:via-slate-900 dark:to-slate-900',
  },
};

export default function StudentAchievementsPage() {
  const [items, setItems] = React.useState<AchievementItem[]>([]);
  const [summary, setSummary] = React.useState<AchievementSummary>({
    total: 0,
    unlockedCount: 0,
    totalRewardDiamonds: 0,
    totalRewardLightning: 0,
    highestTitle: null,
  });
  const [category, setCategory] = React.useState('ALL');
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    setLoading(true);
    const res = await achievementsService.getMyAchievements();
    setItems(res.items || []);
    setSummary(
      res.summary || {
        total: 0,
        unlockedCount: 0,
        totalRewardDiamonds: 0,
        totalRewardLightning: 0,
        highestTitle: null,
      }
    );
    setLoading(false);
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const filtered =
    category === 'ALL'
      ? items
      : items.filter((it) => it.category === category);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="primary" className="text-[11px] font-bold">
              Hệ Thống 5 Cấp Danh Hiệu & Thành Tựu
            </Badge>
            {summary.highestTitle && (
              <Badge variant="outline" className="text-[11px] font-bold border-amber-400 text-amber-700 dark:text-amber-300">
                👑 {summary.highestTitle}
              </Badge>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
            <Trophy className="w-7 h-7 text-amber-500" />
            <span>Thành Tựu & Danh Hiệu</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-3xl">
            Chinh phục 5 cấp bậc danh hiệu: <strong>Đồng</strong> (+2 Sét ⚡), <strong>Bạc</strong> (+5 Sét ⚡), <strong>Vàng</strong> (+2 Ngọc 💎), <strong>Bạch Kim</strong> (+2 Ngọc 💎), <strong>Huyền Thoại</strong> (+3 Ngọc 💎). Chỉ cần hoàn thành <strong>1 trong 3 điều kiện</strong> ở mỗi cấp là bạn mở khóa ngay danh hiệu và phần thưởng!
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={load}
          disabled={loading}
          leftIcon={<RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />}
        >
          Làm mới tiến độ
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-4 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/12 text-amber-600 flex items-center justify-center shrink-0">
            <Medal className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Đã mở khóa</p>
            <p className="text-xl font-black text-slate-900 dark:text-white tabular-nums">
              {summary.unlockedCount} / {summary.total}
            </p>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/12 text-amber-600 flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Sét thưởng (Tia Sáng)</p>
            <p className="text-xl font-black text-amber-600 tabular-nums">
              +{summary.totalRewardLightning || 0} ⚡
            </p>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#00B8DD]/12 text-[#009BBD] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Ngọc Tri Thức</p>
            <p className="text-xl font-black text-[#009BBD] tabular-nums">
              +{summary.totalRewardDiamonds} 💎
            </p>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-purple-500/12 text-purple-600 flex items-center justify-center shrink-0">
            <Crown className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-500 font-medium">Danh hiệu hiện tại</p>
            <p className="text-sm font-black text-purple-600 truncate">
              {summary.highestTitle || 'Chưa mở khóa'}
            </p>
          </div>
        </Card>
      </div>

      {/* Category filter */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            className={cn(
              'px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border',
              category === c.id
                ? 'bg-[#00B8DD] text-white border-[#00B8DD] shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-[#00B8DD]/40'
            )}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Achievements List */}
      {loading && items.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-500">Đang đồng bộ tiến độ thành tựu...</div>
      ) : filtered.length === 0 ? (
        <Card className="p-8 text-center text-sm text-slate-500">
          Chưa có thành tựu nào trong nhóm này.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((ach) => {
            const isTier = ach.category === 'TIER';
            const theme = isTier && ach.code in TIER_THEMES ? TIER_THEMES[ach.code] : null;

            return (
              <Card
                key={ach.id}
                className={cn(
                  'p-5 flex flex-col justify-between gap-4 transition-all border relative overflow-hidden bg-gradient-to-br shadow-sm',
                  theme ? theme.gradientBg : 'from-white to-slate-50 dark:from-slate-900 dark:to-slate-900/70',
                  theme ? theme.border : 'border-slate-200 dark:border-slate-800',
                  ach.unlocked && 'ring-1 ring-amber-400/30'
                )}
              >
                {/* Header: Icon, Title, Badge, Reward */}
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2.5">
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          'w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 shadow-md',
                          theme ? theme.iconBg : 'bg-slate-100 text-slate-700 dark:bg-slate-800'
                        )}
                      >
                        {ach.icon}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                            {ach.title}
                          </h3>
                        </div>
                        {ach.badgeTitle && (
                          <span className={cn('inline-block text-[11px] font-bold mt-0.5', theme?.badgeText || 'text-slate-600')}>
                            👑 {ach.badgeTitle}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Reward Pill */}
                    <div
                      className={cn(
                        'px-2.5 py-1 rounded-full text-xs font-black shrink-0 border flex items-center gap-1 shadow-xs',
                        ach.rewardType === 'LIGHTNING'
                          ? 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-700'
                          : 'bg-cyan-50 text-[#009BBD] border-cyan-300 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-700'
                      )}
                    >
                      {ach.rewardType === 'LIGHTNING' ? (
                        <>
                          <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                          <span>+{ach.rewardAmount} Sét</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5 text-cyan-500" />
                          <span>+{ach.rewardAmount} Ngọc</span>
                        </>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-3">
                    {ach.description}
                  </p>

                  {/* 3 Composite Tasks List (if Tier) */}
                  {ach.tasks && ach.tasks.length > 0 && (
                    <div className="space-y-2 bg-slate-50/80 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/80 mb-2">
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                          Nhiệm vụ mở khóa:
                        </p>
                        <span className="text-[10px] font-bold text-[#009BBD] bg-[#00B8DD]/10 px-2 py-0.5 rounded-full border border-[#00B8DD]/20">
                          Đạt 1 trong 3 điều kiện
                        </span>
                      </div>
                      {ach.tasks.map((task) => (
                        <div key={task.id} className="text-xs flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {task.completed || ach.unlocked ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            ) : (
                              <div className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-slate-600 shrink-0" />
                            )}
                            <span
                              className={cn(
                                'truncate',
                                task.completed
                                  ? 'text-emerald-700 dark:text-emerald-400 font-bold'
                                  : 'text-slate-500 dark:text-slate-400'
                              )}
                            >
                              {task.label}
                            </span>
                          </div>
                          <span
                            className={cn(
                              'text-[11px] tabular-nums shrink-0 font-bold',
                              task.completed
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-400'
                            )}
                          >
                            {task.completed ? `${task.target}/${task.target} ✓` : `${task.current}/${task.target}`}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Footer Progress & Status */}
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-500">
                      Tiến độ: {ach.unlocked ? 100 : ach.progress}%
                    </span>
                    {ach.unlocked ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Đã mở khóa
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-slate-400 font-medium">
                        <Lock className="w-3 h-3" />
                        Đang chinh phục
                      </span>
                    )}
                  </div>

                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all duration-500',
                        ach.unlocked
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                          : 'bg-gradient-to-r from-[#00B8DD] to-blue-500'
                      )}
                      style={{ width: `${ach.unlocked ? 100 : ach.progress}%` }}
                    />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
