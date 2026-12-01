'use client';

import * as React from 'react';
import {
  ArrowUp,
  Target,
  Gift,
  Navigation,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { LeaderboardUser } from '@/types/leaderboard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface StickyUserRankProps {
  currentUser: LeaderboardUser;
  nextRankUser?: LeaderboardUser | null;
  totalCount?: number;
  onScrollToMe?: () => void;
  onOpenRewardsModal?: () => void;
}

export function StickyUserRank({
  currentUser,
  nextRankUser = null,
  totalCount = 0,
  onScrollToMe,
  onOpenRewardsModal,
}: StickyUserRankProps) {
  const [isCollapsed, setIsCollapsed] = React.useState(false);

  const targetRank = nextRankUser ? nextRankUser.rank : Math.max(1, currentUser.rank - 1);
  const pointsGap = nextRankUser
    ? Math.max(1, nextRankUser.points - currentUser.points + 1)
    : 0;
  const percentile =
    totalCount > 1
      ? Math.max(0, Math.min(99, Math.round(((totalCount - currentUser.rank) / totalCount) * 100)))
      : currentUser.rank === 1
        ? 100
        : 0;

  return (
    <div className="fixed bottom-4 left-0 right-0 z-40 px-3 sm:px-6 pointer-events-none">
      <div className="max-w-4xl mx-auto pointer-events-auto">
        <div className="bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-white backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-2xl shadow-lg overflow-hidden">
          {/* Nút thu gọn / mở rộng */}
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="w-full flex items-center justify-between gap-2 px-3 sm:px-4 py-2 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer border-b border-slate-100 dark:border-slate-800"
          >
            <span className="flex items-center gap-2 font-medium">
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="w-5 h-5 rounded-full object-cover border border-slate-200 dark:border-slate-700"
              />
              <span className="font-bold text-[#007D99] dark:text-[#00B8DD] tabular-nums">
                #{currentUser.rank}
              </span>
              <span className="hidden sm:inline text-slate-700 dark:text-slate-200 font-semibold truncate">
                {currentUser.name}
              </span>
              <span className="text-slate-400">•</span>
              <span className="tabular-nums font-semibold text-slate-700 dark:text-slate-200">
                {currentUser.points.toLocaleString('vi-VN')} EXP
              </span>
            </span>
            {isCollapsed ? (
              <ChevronUp className="w-4 h-4 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" />
            )}
          </button>

          {/* Nội dung chi tiết (ẩn khi thu gọn) */}
          {!isCollapsed && (
            <div className="p-3 sm:px-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Left: User Rank & Avatar & Info */}
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex flex-col items-center justify-center shrink-0 min-w-[52px]">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wide">
                      Hạng của bạn
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="text-lg sm:text-xl font-bold text-[#007D99] dark:text-[#00B8DD] tabular-nums">
                        #{currentUser.rank}
                      </span>
                      {currentUser.rankChange === 'UP' && currentUser.rankChangeAmount > 0 && (
                        <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center">
                          <ArrowUp className="w-3 h-3 stroke-[2.5]" />
                          +{currentUser.rankChangeAmount}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="h-8 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block shrink-0" />

                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={currentUser.avatar}
                      alt={currentUser.name}
                      className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                          {currentUser.name}
                        </p>
                        <Badge variant="primary" className="text-[10px] py-0 px-1.5 font-semibold h-4">
                          Bạn
                        </Badge>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {currentUser.className} • {currentUser.schoolName}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Middle: Gap to next rank & points */}
                <div className="hidden lg:flex flex-col items-center justify-center px-4 border-x border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <Target className="w-3.5 h-3.5 text-[#00B8DD]" />
                    {currentUser.rank <= 1 || !nextRankUser ? (
                      <span>
                        Đang dẫn đầu bảng xếp hạng <strong className="text-slate-900 dark:text-white">(#1)</strong>
                      </span>
                    ) : (
                      <span>
                        Còn <strong className="text-slate-900 dark:text-white">+{pointsGap.toLocaleString('vi-VN')} EXP</strong> để lên hạng{' '}
                        <strong>#{targetRank}</strong>
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {totalCount > 0 ? (
                      <>
                        Vượt qua <strong>{percentile}%</strong> trong {totalCount} thí sinh
                      </>
                    ) : (
                      'Tiếp tục luyện đề để thăng hạng'
                    )}
                  </div>
                </div>

                {/* Right: Points + Action Buttons */}
                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t border-slate-200 dark:border-slate-800 sm:border-0">
                  <div className="text-left sm:text-right mr-2">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold block">
                      ĐIỂM HIỆN TẠI
                    </span>
                    <span className="text-sm sm:text-base font-bold text-[#007D99] dark:text-[#00B8DD] tabular-nums">
                      {currentUser.points.toLocaleString('vi-VN')} EXP
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={onScrollToMe}
                      className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#00B8DD] hover:text-[#00B8DD] text-xs h-8 px-2.5 rounded-xl flex items-center gap-1 cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5 text-[#00B8DD]" />
                      <span className="hidden sm:inline">Tới vị trí</span>
                    </Button>

                    <Button
                      size="sm"
                      variant="primary"
                      onClick={onOpenRewardsModal}
                      className="bg-[#00B8DD] hover:bg-[#009bbd] text-white text-xs h-8 px-3 rounded-xl font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      <span>Quà Mùa</span>
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
