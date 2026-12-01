'use client';

import * as React from 'react';

export interface AuthorAchievementBadge {
  code: string;
  title: string;
  icon: string;
  badgeTitle?: string | null;
  category?: string;
}

interface AchievementBadgeIconProps {
  code?: string | null;
  icon?: string | null;
  size?: number;
  className?: string;
}

const DEFAULT_MEDAL_EMOJIS = new Set(['🥉', '🥈', '🥇', '🏅', '']);

const TIER_MEDAL_STYLES: Record<
  string,
  {
    rank: string;
    outerFill: string;
    innerFill: string;
    stroke: string;
    textFill: string;
    label: string;
  }
> = {
  TIER_BRONZE: {
    rank: '1',
    outerFill: '#D98A4E',
    innerFill: '#C26D32',
    stroke: '#9A4E1C',
    textFill: '#FFF7ED',
    label: 'Huy hiệu Đồng Cấp 1',
  },
  TIER_SILVER: {
    rank: '2',
    outerFill: '#CBD5E1',
    innerFill: '#94A3B8',
    stroke: '#64748B',
    textFill: '#FFFFFF',
    label: 'Huy hiệu Bạc Cấp 2',
  },
  TIER_GOLD: {
    rank: '3',
    outerFill: '#FCD34D',
    innerFill: '#F59E0B',
    stroke: '#B45309',
    textFill: '#FFFBEB',
    label: 'Huy hiệu Vàng Cấp 3',
  },
};

export function AchievementBadgeIcon({
  code,
  icon,
  size = 28,
  className,
}: AchievementBadgeIconProps) {
  const normalizedCode = (code || '').trim().toUpperCase();
  const normalizedIcon = (icon || '').trim();
  const medal = TIER_MEDAL_STYLES[normalizedCode];

  if (medal && DEFAULT_MEDAL_EMOJIS.has(normalizedIcon)) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={medal.label}
        className={className}
      >
        {/* Ribbon */}
        <path d="M10 4H16.5L19 13.5H13.5L10 4Z" fill="#00B8DD" />
        <path d="M26 4H19.5L17 13.5H22.5L26 4Z" fill="#0284C7" />
        {/* Medal outer ring */}
        <circle
          cx="18"
          cy="22"
          r="10.5"
          fill={medal.outerFill}
          stroke={medal.stroke}
          strokeWidth="1.5"
        />
        {/* Medal inner disc */}
        <circle cx="18" cy="22" r="8" fill={medal.innerFill} />
        {/* Tier number 1 -> 2 -> 3 */}
        <text
          x="18"
          y="26"
          textAnchor="middle"
          fill={medal.textFill}
          fontSize="12"
          fontWeight="800"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          {medal.rank}
        </text>
      </svg>
    );
  }

  return (
    <span className={className} aria-hidden="true">
      {normalizedIcon || '🏆'}
    </span>
  );
}

interface ForumCornerAchievementBadgeProps {
  badge?: AuthorAchievementBadge | null;
  compact?: boolean;
}

/**
 * Huy hiệu thành tựu gắn cố định ở góc trên cùng bên trái của bài đăng hoặc bình luận Diễn đàn
 * khi tác giả sở hữu huy hiệu.
 */
export function ForumCornerAchievementBadge({
  badge,
  compact = false,
}: ForumCornerAchievementBadgeProps) {
  if (!badge) return null;

  const tooltip = badge.badgeTitle
    ? `Huy hiệu: ${badge.title} — ${badge.badgeTitle}`
    : `Huy hiệu: ${badge.title}`;

  return (
    <div
      className={
        compact
          ? 'absolute -top-2.5 -left-2.5 z-20 w-7 h-7 rounded-xl bg-white dark:bg-slate-900 border border-[#00B8DD]/40 shadow-md shadow-slate-900/10 ring-2 ring-white dark:ring-slate-950 flex items-center justify-center text-sm select-none'
          : 'absolute -top-3 -left-3 z-20 w-9 h-9 rounded-2xl bg-white dark:bg-slate-900 border border-[#00B8DD]/45 shadow-md shadow-slate-900/12 ring-2 ring-white dark:ring-slate-950 flex items-center justify-center text-lg select-none'
      }
      title={tooltip}
      aria-label={tooltip}
    >
      <AchievementBadgeIcon
        code={badge.code}
        icon={badge.icon}
        size={compact ? 18 : 24}
      />
    </div>
  );
}
