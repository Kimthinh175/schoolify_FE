'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Crown, Flame } from 'lucide-react';
import { LeaderboardUser } from '@/types/leaderboard';
import { cn } from '@/lib/utils';

interface PodiumTopThreeProps {
  topThree: LeaderboardUser[];
  onSelectUser?: (user: LeaderboardUser) => void;
}

function getInitials(name?: string) {
  const safeName = (name || 'HS').trim();
  if (!safeName) return 'HS';
  const parts = safeName.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

function PyramidPedestal({ place }: { place: 1 | 2 | 3 }) {
  const accentColor =
    place === 1 ? '#F59E0B' : place === 2 ? '#00B8DD' : '#94A3B8';
  const glowColor =
    place === 1
      ? 'rgba(245, 158, 11, 0.25)'
      : place === 2
        ? 'rgba(0, 184, 221, 0.22)'
        : 'rgba(148, 163, 184, 0.2)';
  const sizeClass = place === 1 ? 'w-44 h-32 md:w-52 md:h-36' : 'w-36 h-26 md:w-44 md:h-30';

  return (
    <div className={cn('relative mx-auto flex items-center justify-center', sizeClass)}>
      <div
        className="absolute bottom-2 h-4 w-3/4 rounded-full blur-md"
        style={{ backgroundColor: glowColor }}
      />
      <svg
        viewBox="0 0 200 130"
        className="w-full h-full drop-shadow-sm"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Outer orbit ring */}
        <ellipse
          cx="100"
          cy="98"
          rx="86"
          ry="20"
          stroke={accentColor}
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
        {/* Left wing */}
        <polygon points="100,10 18,92 100,108" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
        {/* Right wing */}
        <polygon points="100,10 182,92 100,108" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="1" />
        {/* Center fold */}
        <polygon points="100,10 76,98 100,112" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.8" />
        <polygon points="100,10 124,98 100,112" fill="#CBD5E1" stroke="#94A3B8" strokeWidth="0.8" />
        {/* Colored tip */}
        <polygon points="100,10 92,32 100,36 108,32" fill={accentColor} />
      </svg>
    </div>
  );
}

export function PodiumTopThree({ topThree, onSelectUser }: PodiumTopThreeProps) {
  const router = useRouter();
  const [isFlyingToPractice, setIsFlyingToPractice] = React.useState(false);

  const handleRaceTopClick = () => {
    if (isFlyingToPractice) return;
    setIsFlyingToPractice(true);
    setTimeout(() => {
      router.push('/student/practice/exam-room');
    }, 700);
  };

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
    <div className="relative rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[linear-gradient(to_right,#f1f5f9_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:24px_24px] bg-white dark:bg-slate-900/70 px-4 pt-8 pb-4 overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-4 items-end">
        {entries.map(({ user, place, orderClass }) => {
          const isFirst = place === 1;
          const ringClass =
            place === 1
              ? 'border-amber-400 text-amber-600 dark:text-amber-400 shadow-amber-200/60'
              : place === 2
                ? 'border-[#00B8DD] text-[#009bbd] dark:text-[#00B8DD] shadow-cyan-200/60'
                : 'border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300';
          const badgeBg =
            place === 1
              ? 'bg-amber-400 text-white'
              : place === 2
                ? 'bg-[#00B8DD] text-white'
                : 'bg-slate-400 text-white';
          const pillClass =
            place === 1
              ? 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60'
              : 'bg-cyan-50 text-[#007D99] border-cyan-200/80 dark:bg-cyan-950/50 dark:text-cyan-300 dark:border-cyan-800/60';

          return (
            <button
              key={user.id}
              type="button"
              onClick={() => onSelectUser?.(user)}
              className={cn(
                'group flex flex-col items-center text-center cursor-pointer transition-transform hover:-translate-y-1 focus:outline-none',
                orderClass,
                isFirst ? 'md:pb-3' : ''
              )}
            >
              {/* Crown for #1 */}
              <div className="h-6 flex items-center justify-center mb-1">
                {isFirst && <Crown className="w-6 h-6 text-amber-400 fill-amber-400" />}
              </div>

              {/* Avatar + Rank Badge */}
              <div className="relative mb-3">
                <div
                  className={cn(
                    'rounded-full border-[3px] ring-4 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 bg-white dark:bg-slate-900 flex items-center justify-center font-extrabold shadow-md overflow-hidden',
                    isFirst ? 'w-16 h-16 text-lg ring-amber-300/60' : place === 2 ? 'w-14 h-14 text-base ring-[#00B8DD]/40' : 'w-14 h-14 text-base ring-slate-300/50',
                    ringClass
                  )}
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{getInitials(user.fullName || (user as any).name)}</span>
                  )}
                </div>
                <span
                  className={cn(
                    'absolute -bottom-2 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center shadow-sm ring-2 ring-white dark:ring-slate-900',
                    badgeBg
                  )}
                >
                  {place}
                </span>
              </div>

              {/* Name & School */}
              <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-[#00B8DD] transition-colors line-clamp-1">
                {user.fullName || (user as any).name || 'Học sinh'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5 mb-2">
                {user.schoolName || 'Schoolify Academy'}
              </p>

              {/* Score, Ngọc & Streak lửa */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 mb-3">
                <div
                  className={cn(
                    'inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-bold',
                    pillClass
                  )}
                >
                  <span>+{user.points.toLocaleString('vi-VN')} Ngọc</span>
                </div>
                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-orange-200 dark:border-orange-800/60 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 text-[11px] font-bold">
                  <Flame className="w-3.5 h-3.5 fill-orange-500 text-orange-500" />
                  <span>{user.streakDays || 0} ngày</span>
                </div>
              </div>

              {/* Pyramid Pedestal */}
              <PyramidPedestal place={place} />
            </button>
          );
        })}
      </div>

      {/* CTA Đua Top Ngay */}
      <div className="mt-6 flex justify-center">
        <button
          type="button"
          onClick={handleRaceTopClick}
          className="group inline-flex items-center gap-2.5 px-6 py-2.5 rounded-full bg-[#00B8DD] hover:bg-[#009bbd] text-white font-bold text-xs tracking-wide shadow-md shadow-[#00B8DD]/25 transition-all hover:-translate-y-0.5 cursor-pointer"
        >
          <span>ĐUA TOP NGAY</span>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-0.5"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M22 2L11 13M22 2L15 22L11 13M22 2L2 9L11 13"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      {isFlyingToPractice && (
        <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden flex items-center">
          <style>{`
            @keyframes raceTopPlaneFly {
              0% { transform: translateX(-15vw) translateY(20px) scale(0.9); opacity: 0; }
              15% { opacity: 1; }
              85% { opacity: 1; }
              100% { transform: translateX(110vw) translateY(-30px) scale(1.1); opacity: 0; }
            }
          `}</style>
          <div
            className="flex items-center"
            style={{ animation: 'raceTopPlaneFly 0.7s cubic-bezier(0.22, 1, 0.36, 1) forwards' }}
          >
            <svg width="520" height="180" viewBox="0 0 520 180" fill="none" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-xl">
              <line x1="0" y1="90" x2="110" y2="90" stroke="#00B8DD" strokeWidth="3" strokeDasharray="8 6" />
              <polygon points="510,90 110,20 150,85" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
              <polygon points="510,90 110,160 150,95" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
              <polygon points="510,90 150,85 165,90 150,95" fill="#E0F7FA" stroke="#0F172A" strokeWidth="2" />
              <polygon points="510,90 455,81 462,90 455,99" fill="#00B8DD" />
              <text x="210" y="74" fill="#00B8DD" fontSize="13" fontWeight="800" fontFamily="sans-serif">
                ĐUA TOP NGAY!
              </text>
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}
