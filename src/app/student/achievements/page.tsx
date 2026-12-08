'use client';

import * as React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Crown,
  Lock,
  Medal,
  RefreshCw,
  Trophy,
} from 'lucide-react';
import { TiaSangIcon, NgocIcon } from '@/components/ui/point-icons';
import {
  achievementsService,
  AchievementItem,
  AchievementSummary,
  getAchievementRewards,
  notifyUnlockedAchievements,
} from '@/services/achievements.service';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import { AchievementBadgeIcon } from '@/components/achievements/AchievementBadgeIcon';

const CATEGORIES = [
  { id: 'ALL', label: 'Tất Cả' },
  { id: 'TIER', label: '5 Cấp Danh Hiệu' },
  { id: 'EXAM', label: 'Luyện Đề' },
  { id: 'SCORE', label: 'Điểm Số' },
  { id: 'STREAK', label: 'Chuyên Cần' },
  { id: 'FORUM', label: 'Diễn Đàn' },
  { id: 'SPECIAL', label: 'Đặc Biệt & BXH' },
];

const subscribeAuthHydration = (onStoreChange: () => void) => {
  const unsub = useAuthStore.persist?.onFinishHydration?.(onStoreChange);
  return () => {
    if (typeof unsub === 'function') unsub();
  };
};
const getAuthHydratedSnapshot = () => useAuthStore.persist?.hasHydrated?.() ?? true;
const getAuthHydratedServerSnapshot = () => false;

export default function StudentAchievementsPage() {
  const { user, token, isAuthenticated } = useAuthStore();
  const authHydrated = React.useSyncExternalStore(
    subscribeAuthHydration,
    getAuthHydratedSnapshot,
    getAuthHydratedServerSnapshot
  );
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
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const activeUserId = isAuthenticated && user?.id ? String(user.id) : null;
  const activeToken = isAuthenticated && token ? String(token) : null;

  const load = React.useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await achievementsService.getMyAchievements(activeUserId, activeToken);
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
      if (res.newlyUnlocked && res.newlyUnlocked.length > 0) {
        notifyUnlockedAchievements(res.newlyUnlocked);
      } else if (typeof window !== 'undefined' && (res.summary?.unlockedCount || 0) > 0) {
        window.dispatchEvent(
          new CustomEvent('tokens-updated', { detail: { refreshFromBackend: true } })
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tải dữ liệu thành tựu từ máy chủ');
    } finally {
      setLoading(false);
    }
  }, [activeUserId, activeToken]);

  React.useEffect(() => {
    if (!authHydrated) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await achievementsService.getMyAchievements(activeUserId, activeToken);
        if (!cancelled) {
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
          if (res.newlyUnlocked && res.newlyUnlocked.length > 0) {
            notifyUnlockedAchievements(res.newlyUnlocked);
          } else if (typeof window !== 'undefined' && (res.summary?.unlockedCount || 0) > 0) {
            window.dispatchEvent(
              new CustomEvent('tokens-updated', { detail: { refreshFromBackend: true } })
            );
          }
          setErrorMsg(null);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error ? err.message : 'Không thể tải dữ liệu thành tựu từ máy chủ'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authHydrated, activeUserId, activeToken]);

  const filtered =
    category === 'ALL'
      ? items
      : items.filter((it) => {
          if (category === 'EXAM') {
            return it.category === 'EXAM' || it.category === 'LEARNING';
          }
          if (category === 'SPECIAL') {
            return it.category === 'SPECIAL' || it.category === 'LEADERBOARD';
          }
          return it.category === category;
        });

  return (
    <div className="space-y-6">
      {/* Header Banner — đồng nhất tông #00B8DD + Slate */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <Badge className="bg-[#00B8DD]/10 text-[#0089A7] dark:text-[#5CE1FF] border border-[#00B8DD]/25 text-[11px] font-bold">
              Hệ Thống 5 Cấp Danh Hiệu &amp; Thành Tựu
            </Badge>
            {summary.highestTitle && (
              <Badge className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-[11px] font-bold">
                {summary.highestTitle}
              </Badge>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
            <Trophy className="w-7 h-7 text-[#00B8DD]" />
            <span>Thành Tựu &amp; Danh Hiệu</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-3xl">
            Chinh phục 5 cấp bậc danh hiệu: <strong>Đồng</strong> (+2 Tia Sáng), <strong>Bạc</strong>{' '}
            (+5 Tia Sáng), <strong>Vàng</strong> (+2 Ngọc), <strong>Bạch Kim</strong> (+2 Ngọc),{' '}
            <strong>Huyền Thoại</strong> (+3 Ngọc). Hoàn thành{' '}
            <strong>đủ cả 3 điều kiện</strong> ở mỗi cấp để nhận thưởng và gắn huy hiệu lên bài
            đăng, bình luận Diễn đàn.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={load}
          disabled={loading}
          className="rounded-xl border-slate-200 dark:border-slate-800 hover:border-[#00B8DD] hover:text-[#00B8DD]"
          leftIcon={<RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />}
        >
          Làm mới tiến độ
        </Button>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <Button variant="outline" size="sm" onClick={load} className="rounded-xl">
            Thử lại
          </Button>
        </div>
      )}

      {/* KPI Cards — đồng nhất bảng màu */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-4 flex items-center gap-3 rounded-2xl border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="w-11 h-11 rounded-2xl bg-[#00B8DD]/10 text-[#009BBD] dark:text-[#5CE1FF] flex items-center justify-center shrink-0">
            <Medal className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Đã mở khóa</p>
            <p className="text-xl font-black text-slate-900 dark:text-white tabular-nums">
              {summary.unlockedCount} / {summary.total}
            </p>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3 rounded-2xl border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/10 flex items-center justify-center shrink-0">
            <TiaSangIcon className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Tia Sáng thưởng</p>
            <p className="text-xl font-black text-amber-600 dark:text-amber-400 tabular-nums">
              +{summary.totalRewardLightning || 0} Tia Sáng
            </p>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3 rounded-2xl border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="w-11 h-11 rounded-2xl bg-[#00B8DD]/10 flex items-center justify-center shrink-0">
            <NgocIcon className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Ngọc Tri Thức</p>
            <p className="text-xl font-black text-[#009BBD] dark:text-[#5CE1FF] tabular-nums">
              +{summary.totalRewardDiamonds} Ngọc
            </p>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3 rounded-2xl border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="w-11 h-11 rounded-2xl bg-[#00B8DD]/10 text-[#009BBD] dark:text-[#5CE1FF] flex items-center justify-center shrink-0">
            <Crown className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-500 font-medium">Danh hiệu hiện tại</p>
            <p className="text-sm font-black text-slate-900 dark:text-white truncate">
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
                ? 'bg-[#00B8DD] text-white border-[#00B8DD] shadow-xs'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-[#00B8DD]/50 hover:text-[#00B8DD]'
            )}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Achievements List */}
      {loading && items.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-500">
          Đang đồng bộ tiến độ thành tựu từ máy chủ...
        </div>
      ) : filtered.length === 0 ? (
        <Card className="p-8 text-center text-sm text-slate-500 rounded-2xl">
          Chưa có thành tựu nào trong nhóm này.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
          {filtered.map((ach) => (
            <Card
              key={ach.id}
              className={cn(
                'h-full p-5 flex flex-col justify-between gap-4 transition-all rounded-2xl border bg-white dark:bg-slate-900 shadow-xs',
                ach.unlocked
                  ? 'border-[#00B8DD]/50 ring-1 ring-[#00B8DD]/15'
                  : 'border-slate-200/80 dark:border-slate-800 hover:border-[#00B8DD]/40'
              )}
            >
              <div className="flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div
                      className={cn(
                        'w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 border',
                        ach.unlocked
                          ? 'bg-[#00B8DD]/10 border-[#00B8DD]/30'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                      )}
                    >
                      <AchievementBadgeIcon code={ach.code} icon={ach.icon} size={30} />
                    </div>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <h3 className="font-extrabold text-base leading-snug text-slate-900 dark:text-white">
                        {ach.title}
                      </h3>
                      {ach.badgeTitle && (
                        <span className="inline-block text-[11px] font-semibold mt-0.5 leading-snug text-[#0089A7] dark:text-[#5CE1FF]">
                          {ach.badgeTitle}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Reward Pill(s): Tia Sáng ở trên, Ngọc ở dưới */}
                  {(() => {
                    const { lightning, gem } = getAchievementRewards(ach);
                    return (
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        {lightning > 0 && (
                          <div className="px-2.5 py-1 rounded-full text-xs font-bold border inline-flex items-center gap-1 whitespace-nowrap bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60">
                            <TiaSangIcon className="w-3.5 h-3.5 shrink-0" flat />
                            <span>+{lightning} Tia Sáng</span>
                          </div>
                        )}
                        {(gem > 0 || lightning === 0) && (
                          <div className="px-2.5 py-1 rounded-full text-xs font-bold border inline-flex items-center gap-1 whitespace-nowrap bg-[#00B8DD]/10 text-[#0089A7] border-[#00B8DD]/25 dark:text-[#5CE1FF]">
                            <NgocIcon className="w-3.5 h-3.5 shrink-0" flat />
                            <span>+{gem} Ngọc</span>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-3.5 min-h-[2.75rem]">
                  {ach.description}
                </p>

                {ach.tasks && ach.tasks.length > 0 ? (
                  <div className="space-y-2 bg-slate-50/90 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-200/60 dark:border-slate-800 mb-2">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        Nhiệm vụ mở khóa:
                      </p>
                      <span className="text-[10px] font-bold text-[#0089A7] dark:text-[#5CE1FF] bg-[#00B8DD]/10 px-2 py-0.5 rounded-full border border-[#00B8DD]/20">
                        Đủ {ach.completedTasksCount ?? 0}/{ach.tasks.length} điều kiện
                      </span>
                    </div>
                    {ach.tasks.map((task) => {
                      const isDone = Boolean(task.completed || ach.unlocked);
                      return (
                        <div key={task.id} className="text-xs flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {isDone ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#00B8DD] shrink-0" />
                            ) : (
                              <div className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-slate-600 shrink-0" />
                            )}
                            <span
                              className={cn(
                                'truncate',
                                isDone
                                  ? 'text-slate-900 dark:text-white font-semibold'
                                  : 'text-slate-500 dark:text-slate-400'
                              )}
                            >
                              {task.label}
                            </span>
                          </div>
                          <span
                            className={cn(
                              'text-[11px] tabular-nums shrink-0 font-bold',
                              isDone
                                ? 'text-[#0089A7] dark:text-[#5CE1FF]'
                                : 'text-slate-400'
                            )}
                          >
                            {isDone
                              ? `${task.target}/${task.target} ✓`
                              : `${task.current ?? 0}/${task.target}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="bg-slate-50/90 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-200/60 dark:border-slate-800 mb-2 flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-600 dark:text-slate-300 font-medium truncate">
                      {ach.ruleLabel || 'Điều kiện hoàn thành'}
                    </span>
                    <span
                      className={cn(
                        'text-[11px] tabular-nums shrink-0 font-bold',
                        ach.unlocked
                          ? 'text-[#0089A7] dark:text-[#5CE1FF]'
                          : 'text-slate-500 dark:text-slate-400'
                      )}
                    >
                      {ach.unlocked
                        ? `${ach.threshold}/${ach.threshold} ✓`
                        : `${Math.min(ach.currentProgress ?? 0, ach.threshold)}/${ach.threshold}`}
                    </span>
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
                    <span className="inline-flex items-center gap-1 text-[#0089A7] dark:text-[#5CE1FF] font-bold">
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
                    className="h-full rounded-full transition-all duration-500 bg-[#00B8DD]"
                    style={{ width: `${ach.unlocked ? 100 : ach.progress}%` }}
                  />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
