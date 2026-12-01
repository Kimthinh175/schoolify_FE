'use client';

import * as React from 'react';
import { Flame, Medal, Trophy } from 'lucide-react';
import { LeaderboardUser } from '@/types/leaderboard';
import { cn } from '@/lib/utils';
import { NgocIcon } from '@/components/ui/point-icons';

interface PodiumTopThreeProps {
  topThree: LeaderboardUser[];
  onSelectUser?: (user: LeaderboardUser) => void;
}

export function PodiumTopThree({ topThree, onSelectUser }: PodiumTopThreeProps) {
  if (!topThree || topThree.length === 0) {
    return (
      <div className="py-8 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
        Chưa có thí sinh nào phù hợp với bộ lọc môn học / khối lớp hiện tại.
      </div>
    );
  }

  const first = topThree.find((u) => u.rank === 1) || topThree[0];
  const second = topThree.find((u) => u.rank === 2) || topThree[1];
  const third = topThree.find((u) => u.rank === 3) || topThree[2];

  const entries = [
    first ? { user: first, place: 1 as const, orderClass: 'md:order-2' } : null,
    second ? { user: second, place: 2 as const, orderClass: 'md:order-1' } : null,
    third ? { user: third, place: 3 as const, orderClass: 'md:order-3' } : null,
  ].filter(Boolean) as { user: LeaderboardUser; place: 1 | 2 | 3; orderClass: string }[];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-end">
      {entries.map(({ user, place, orderClass }) => {
        const isFirst = place === 1;
        const badgeStyle =
          place === 1
            ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60'
            : place === 2
              ? 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
              : 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800/60';

        return (
          <button
            key={user.id}
            type="button"
            onClick={() => onSelectUser?.(user)}
            className={cn(
              'text-left w-full rounded-2xl border p-4 transition-all cursor-pointer flex flex-col justify-between',
              orderClass,
              isFirst
                ? 'bg-[#00B8DD]/[0.04] dark:bg-[#00B8DD]/[0.06] border-[#00B8DD]/40 hover:border-[#00B8DD] md:py-5'
                : 'bg-slate-50/70 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            )}
          >
            {/* Header hạng */}
            <div className="flex items-center justify-between gap-2 mb-3">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-bold border',
                  badgeStyle
                )}
              >
                {isFirst ? <Trophy className="w-3.5 h-3.5" /> : <Medal className="w-3.5 h-3.5" />}
                Hạng #{place}
              </span>

              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {user.className}
              </span>
            </div>

            {/* Thông tin thí sinh */}
            <div className="flex items-center gap-3 min-w-0 mb-4">
              <img
                src={user.avatar}
                alt={user.name}
                className={cn(
                  'rounded-full object-cover shrink-0 border',
                  isFirst
                    ? 'w-13 h-13 border-[#00B8DD]'
                    : 'w-11 h-11 border-slate-200 dark:border-slate-700'
                )}
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {user.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {user.schoolName}
                </p>
              </div>
            </div>

            {/* Chỉ số */}
            <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] uppercase tracking-wide text-slate-400 font-semibold block">
                  Điểm mùa giải
                </span>
                <span
                  className={cn(
                    'text-base font-bold tabular-nums',
                    isFirst ? 'text-[#007D99] dark:text-[#00B8DD]' : 'text-slate-900 dark:text-white'
                  )}
                >
                  {user.points.toLocaleString('vi-VN')} EXP
                </span>
              </div>

              <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 font-medium tabular-nums" title="Chuỗi ngày học">
                  <Flame className="w-3.5 h-3.5 text-amber-500" />
                  {user.streakDays}d
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#007D99] dark:text-[#00B8DD] tabular-nums" title="Ngọc thưởng">
                  {user.gems}
                  <NgocIcon className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
