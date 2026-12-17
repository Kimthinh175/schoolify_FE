'use client';

import * as React from 'react';
import { Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import { getStoreAvatarFrame, STORE_FRAME_AVATAR_OVERSCAN } from '@/lib/avatar-frames';

export type AvatarFrameTier = 'DEFAULT' | 'FREE' | 'STUDENT_50K' | '50K' | 'STUDENT_100K' | '100K' | 'VIP';
export type NormalizedAvatarFrameTier = 'DEFAULT' | 'STUDENT_50K' | 'STUDENT_100K';

export interface AvatarFrameProps extends React.HTMLAttributes<HTMLDivElement> {
  tier?: AvatarFrameTier | string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  showBadge?: boolean;
  /**
   * Khung avatar mua ở Cửa hàng (slug). Bỏ trống = dùng khung đã trang bị của người đang đăng nhập;
   * truyền `null` để tắt. Chỉ hiển thị từ cỡ lg trở lên (cỡ nhỏ vẫn dùng viền theo gói).
   */
  storeFrame?: string | null;
  children: React.ReactNode;
}

// Chuẩn hóa tier về 3 cấp bậc gói chính
export function normalizeTier(tier?: string | null): NormalizedAvatarFrameTier {
  if (!tier) return 'DEFAULT';
  const upper = String(tier).toUpperCase();
  if (
    upper.includes('100K') ||
    upper.includes('VIP') ||
    upper.includes('THỦ KHOA') ||
    upper.includes('THU_KHOA')
  ) {
    return 'STUDENT_100K';
  }
  if (
    upper.includes('50K') ||
    upper.includes('BỨT PHÁ') ||
    upper.includes('BUT_PHA') ||
    upper.includes('PRO')
  ) {
    return 'STUDENT_50K';
  }
  return 'DEFAULT';
}

export function getAvatarTierRank(tier?: string | null): number {
  const norm = normalizeTier(tier);
  if (norm === 'STUDENT_100K') return 2;
  if (norm === 'STUDENT_50K') return 1;
  return 0;
}

export function isAvatarTierUnlocked(
  targetTier?: string | null,
  activePackage?: string | null
): boolean {
  return getAvatarTierRank(targetTier) <= getAvatarTierRank(activePackage);
}

export function getSubscriptionBadgeLabel(activePackage?: string | null): string {
  const norm = normalizeTier(activePackage);
  if (norm === 'STUDENT_100K') return 'Gói Thủ Khoa VIP (100K)';
  if (norm === 'STUDENT_50K') return 'Gói Bứt Phá (50K)';
  return 'Gói Tân Binh (Miễn phí)';
}

/**
 * Hook để lấy và cập nhật khung avatar hiện tại của người dùng.
 * Luôn ràng buộc và đồng bộ khung hiển thị theo gói đăng ký đang sử dụng (activePackage):
 * - Tự động cập nhật mặc định khung tương ứng mỗi khi gói đang sử dụng thay đổi (nâng cấp hoặc hết hạn chuyển về gói thấp hơn).
 * - Chỉ cho phép chọn khung có cấp bậc bằng hoặc thấp hơn gói đang sử dụng.
 */
export function useActiveAvatarFrame(activePackage?: string | null) {
  const maxUnlockedTier = normalizeTier(activePackage);
  const [frameTier, setFrameTier] = React.useState<NormalizedAvatarFrameTier>(maxUnlockedTier);

  React.useEffect(() => {
    const readTier = () => {
      if (typeof window === 'undefined') return;
      const stored = localStorage.getItem('schoolify_avatar_frame');
      const prevPkg = localStorage.getItem('schoolify_avatar_pkg_tier');
      const maxRank = getAvatarTierRank(maxUnlockedTier);

      // Khi gói đang sử dụng thay đổi (nâng cấp lên gói cao hơn hoặc đổi tài khoản / hạ gói khi hết hạn)
      // -> tự động cập nhật khung avatar tương ứng với gói đang sử dụng
      if (prevPkg !== maxUnlockedTier) {
        localStorage.setItem('schoolify_avatar_pkg_tier', maxUnlockedTier);
        localStorage.setItem('schoolify_avatar_frame', maxUnlockedTier);
        setFrameTier(maxUnlockedTier);
        return;
      }

      if (stored) {
        const normStored = normalizeTier(stored);
        if (getAvatarTierRank(normStored) <= maxRank) {
          setFrameTier(normStored);
          return;
        }
        // Nếu khung từng lưu cao hơn gói hiện tại -> tự động hạ về đúng gói đang sở hữu
        localStorage.setItem('schoolify_avatar_frame', maxUnlockedTier);
      }
      setFrameTier(maxUnlockedTier);
    };

    readTier();

    const handleUpdate = (e: Event) => {
      const customEvt = e as CustomEvent<{ tier: AvatarFrameTier }>;
      if (customEvt.detail?.tier) {
        const normIncoming = normalizeTier(customEvt.detail.tier);
        if (getAvatarTierRank(normIncoming) <= getAvatarTierRank(maxUnlockedTier)) {
          setFrameTier(normIncoming);
        } else {
          setFrameTier(maxUnlockedTier);
        }
      } else {
        readTier();
      }
    };

    window.addEventListener('avatar-frame-updated', handleUpdate);
    window.addEventListener('storage', readTier);
    return () => {
      window.removeEventListener('avatar-frame-updated', handleUpdate);
      window.removeEventListener('storage', readTier);
    };
  }, [maxUnlockedTier]);

  const setTier = React.useCallback(
    (tier: AvatarFrameTier): boolean => {
      const normalized = normalizeTier(tier);
      if (!isAvatarTierUnlocked(normalized, maxUnlockedTier)) {
        return false;
      }
      setFrameTier(normalized);
      if (typeof window !== 'undefined') {
        localStorage.setItem('schoolify_avatar_frame', normalized);
        window.dispatchEvent(
          new CustomEvent('avatar-frame-updated', { detail: { tier: normalized } })
        );
      }
      return true;
    },
    [maxUnlockedTier]
  );

  return { frameTier, setTier, maxUnlockedTier };
}

/**
 * Biểu tượng Ngôi sao 4 cánh hình học tối giản (Geometric 4-point Star ✦)
 * Chuẩn luxury & high-tech hiện đại
 */
function FourPointStar({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 0L14.4 9.6L24 12L14.4 14.4L12 24L9.6 14.4L0 12L9.6 9.6L12 0Z" />
    </svg>
  );
}

/**
 * Biểu tượng Tia năng lượng tối giản (Energy Spark)
 */
function EnergySpark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M13 2L4 14h7v8l9-12h-7V2z" />
    </svg>
  );
}

/**
 * Component AvatarFrame:
 * Thiết kế tối giản, hiện đại, sang trọng theo 3 gói:
 * - 'DEFAULT' (Tiêu Chuẩn): Viền hairline mỏng nhẹ tinh tế, thanh lịch thuần khiết.
 * - 'STUDENT_50K' (Bứt Phá): Viền gradient Sunset / Cyber hiện đại, chuyển sắc mượt mà kèm micro-emblem năng lượng.
 * - 'STUDENT_100K' (Thủ Khoa VIP): Viền ánh kim Champagne & Royal Gold cao cấp, hào quang dịu mắt, micro-star ✦ hoàng kim.
 */
export function AvatarFrame({
  tier = 'DEFAULT',
  size = 'md',
  showBadge = true,
  storeFrame,
  children,
  className,
  ...props
}: AvatarFrameProps) {
  const equippedFrame = useAuthStore((s) => s.user?.equippedAvatarFrame ?? s.user?.equipped_avatar_frame ?? null);
  const storeFrameDef = size === 'xs' || size === 'sm' || size === 'md' ? null : getStoreAvatarFrame(storeFrame === undefined ? equippedFrame : storeFrame);
  const normalizedTier = normalizeTier(tier);

  // Kích thước chuẩn tỉ lệ cho viền, đệm trong và micro-badge
  const sizeConfig = {
    xs: {
      wrapPadding: 'p-[1.5px]',
      gapPadding: 'p-[1px]',
      badgeSize: 'w-3 h-3 -top-0.5 -right-0.5',
      iconSize: 'w-1.5 h-1.5',
    },
    sm: {
      wrapPadding: 'p-[1.5px]',
      gapPadding: 'p-[1px]',
      badgeSize: 'w-3.5 h-3.5 -top-0.5 -right-0.5',
      iconSize: 'w-2 h-2',
    },
    md: {
      wrapPadding: 'p-[2px]',
      gapPadding: 'p-[1.5px]',
      badgeSize: 'w-4 h-4 -top-0.5 -right-0.5',
      iconSize: 'w-2.5 h-2.5',
    },
    lg: {
      wrapPadding: 'p-[2px]',
      gapPadding: 'p-[1.5px]',
      badgeSize: 'w-4.5 h-4.5 -top-0.5 -right-0.5',
      iconSize: 'w-2.5 h-2.5',
    },
    xl: {
      wrapPadding: 'p-[2.5px]',
      gapPadding: 'p-[1.5px]',
      badgeSize: 'w-5 h-5 -top-1 -right-1',
      iconSize: 'w-3 h-3',
    },
    '2xl': {
      wrapPadding: 'p-[3px]',
      gapPadding: 'p-[2px]',
      badgeSize: 'w-6 h-6 -top-1 -right-1',
      iconSize: 'w-3.5 h-3.5',
    },
  }[size];

  if (storeFrameDef) {
    // Khung Cửa hàng: ảnh khung đặt absolute khớp kích thước avatar gốc để không kéo giãn layout,
    // sau đó scale đúng tỉ lệ lỗ khung quanh tâm avatar.
    const scale = 1 / (storeFrameDef.hole * STORE_FRAME_AVATAR_OVERSCAN);
    return (
      <div
        className={cn('relative inline-flex items-center justify-center shrink-0', className)}
        {...props}
      >
        <div className="relative rounded-full overflow-hidden flex items-center justify-center">
          {children}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={storeFrameDef.src}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="pointer-events-none absolute inset-0 z-10 h-full w-full max-w-none object-contain select-none"
          style={{ transform: `scale(${scale})` }}
        />
      </div>
    );
  }

  return (
    <div className={cn('relative inline-flex items-center justify-center shrink-0', className)} {...props}>
      {/* ── 1. GÓI 100K: THỦ KHOA VIP (Luxury Metallic Gold & Champagne Aura) ── */}
      {normalizedTier === 'STUDENT_100K' && (
        <>
          {/* Viền ngoài ánh kim hoàng gia cao cấp + hào quang vàng dịu mắt */}
          <div
            className={cn(
              'relative rounded-full bg-gradient-to-tr from-amber-300 via-yellow-200 to-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.28)] ring-1 ring-amber-400/40 dark:ring-amber-300/30',
              sizeConfig.wrapPadding
            )}
          >
            {/* Đệm trong tạo hairline sắc nét */}
            <div className={cn('rounded-full bg-white dark:bg-slate-950', sizeConfig.gapPadding)}>
              <div className="relative rounded-full overflow-hidden flex items-center justify-center">
                {children}
              </div>
            </div>
          </div>

          {/* Micro-badge hoàng kim góc trên: Ngôi sao 4 cánh ✦ hình học tối giản */}
          {showBadge && (
            <div
              className={cn(
                'absolute z-10 flex items-center justify-center rounded-full bg-gradient-to-tr from-amber-400 via-yellow-300 to-amber-500 text-amber-950 ring-1.5 ring-white dark:ring-slate-900 shadow-sm select-none',
                sizeConfig.badgeSize
              )}
              title="Thủ Khoa VIP"
            >
              <FourPointStar className={sizeConfig.iconSize} />
            </div>
          )}
        </>
      )}

      {/* ── 2. GÓI 50K: BỨT PHÁ (Modern Cyber / Electric Sunset Gradient) ── */}
      {normalizedTier === 'STUDENT_50K' && (
        <>
          {/* Viền gradient hiện đại chuyển sắc mượt mà */}
          <div
            className={cn(
              'relative rounded-full bg-gradient-to-tr from-amber-400 via-rose-500 to-purple-500 shadow-[0_0_10px_rgba(244,63,94,0.2)] ring-1 ring-rose-400/30 dark:ring-rose-400/20',
              sizeConfig.wrapPadding
            )}
          >
            {/* Đệm trong tạo hairline sắc nét */}
            <div className={cn('rounded-full bg-white dark:bg-slate-950', sizeConfig.gapPadding)}>
              <div className="relative rounded-full overflow-hidden flex items-center justify-center">
                {children}
              </div>
            </div>
          </div>

          {/* Micro-badge năng lượng góc trên: Tia sáng hình học tối giản */}
          {showBadge && (
            <div
              className={cn(
                'absolute z-10 flex items-center justify-center rounded-full bg-gradient-to-tr from-rose-500 to-amber-400 text-white ring-1.5 ring-white dark:ring-slate-900 shadow-xs select-none',
                sizeConfig.badgeSize
              )}
              title="Gói Bứt Phá"
            >
              <EnergySpark className={sizeConfig.iconSize} />
            </div>
          )}
        </>
      )}

      {/* ── 3. GÓI MẶC ĐỊNH: TIÊU CHUẨN (Minimalist Clean Hairline) ── */}
      {normalizedTier === 'DEFAULT' && (
        <div
          className={cn(
            'relative rounded-full bg-slate-200/90 dark:bg-slate-700/80 ring-1 ring-slate-200 dark:ring-slate-700',
            sizeConfig.wrapPadding
          )}
        >
          {/* Đệm trong tạo hairline sắc nét */}
          <div className={cn('rounded-full bg-white dark:bg-slate-950', sizeConfig.gapPadding)}>
            <div className="relative rounded-full overflow-hidden flex items-center justify-center">
              {children}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Component Trình Chọn Khung Avatar (Dành cho Trang Cá Nhân / Hub)
 * Thiết kế tối giản, hiện đại, cao cấp
 */
export function AvatarFrameSelector({
  currentTier,
  unlockedPackage,
  onSelectTier,
  onLockedClick,
}: {
  currentTier: AvatarFrameTier;
  unlockedPackage?: string | null;
  onSelectTier: (tier: AvatarFrameTier) => void;
  onLockedClick?: (frame: { id: AvatarFrameTier; name: string; badge: string }) => void;
}) {
  const normalized = normalizeTier(currentTier);

  const FRAMES_CONFIG = [
    {
      id: 'DEFAULT' as AvatarFrameTier,
      name: 'Tiêu Chuẩn',
      badge: 'Gói Tân Binh (Miễn phí)',
      desc: 'Viền hairline tối giản, thanh lịch và sạch sẽ.',
      price: '0đ',
    },
    {
      id: 'STUDENT_50K' as AvatarFrameTier,
      name: 'Bứt Phá',
      badge: 'Gói Bứt Phá (50K)',
      desc: 'Viền gradient hiện đại, chuyển sắc năng động.',
      price: '50.000đ',
    },
    {
      id: 'STUDENT_100K' as AvatarFrameTier,
      name: 'Thủ Khoa VIP',
      badge: 'Gói Thủ Khoa VIP (100K)',
      desc: 'Viền hoàng kim ánh kim và hào quang quý phái.',
      price: '100.000đ',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {FRAMES_CONFIG.map((frame) => {
        const isUnlocked = isAvatarTierUnlocked(frame.id, unlockedPackage);
        const isSelected = isUnlocked && normalized === frame.id;

        return (
          <button
            key={frame.id}
            type="button"
            aria-disabled={!isUnlocked}
            onClick={() => {
              if (!isUnlocked) {
                onLockedClick?.({ id: frame.id, name: frame.name, badge: frame.badge });
                return;
              }
              onSelectTier(frame.id);
            }}
            className={cn(
              'flex flex-col items-center text-center p-3.5 sm:p-4 rounded-xl border transition-all relative group text-left',
              isSelected
                ? 'border-[#00B8DD] bg-[#E6F8FC]/25 dark:bg-cyan-950/20 ring-1 ring-[#00B8DD]/40 shadow-2xs cursor-pointer'
                : isUnlocked
                  ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 cursor-pointer'
                  : 'border-slate-200/80 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/50 opacity-75 hover:opacity-90 cursor-not-allowed'
            )}
          >
            {/* Active check pill hoặc Khóa chưa mở */}
            {isSelected ? (
              <span className="absolute top-2.5 right-2.5 inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-[#00B8DD] text-white">
                Đang chọn
              </span>
            ) : !isUnlocked ? (
              <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-semibold bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                <Lock className="w-2.5 h-2.5" />
                Chưa mở
              </span>
            ) : null}

            {/* Avatar Preview */}
            <div className={cn('my-2 flex items-center justify-center', !isUnlocked && 'grayscale-[35%]')}>
              <AvatarFrame tier={frame.id} size="lg" storeFrame={null}>
                <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-slate-600 dark:text-slate-300 text-xs">
                  HS
                </div>
              </AvatarFrame>
            </div>

            {/* Info */}
            <div className="mt-1 text-center w-full">
              <div className="flex items-center justify-center gap-1.5">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  {frame.name}
                </h4>
              </div>
              <div className="mt-1 flex justify-center">
                <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/70">
                  {frame.badge}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed line-clamp-2">
                {isUnlocked ? frame.desc : `Cần nâng cấp ${frame.badge} để mở khóa khung này.`}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
