'use client';

import * as React from 'react';
import {
  getStoreAvatarFrame,
  STORE_FRAME_AVATAR_OVERSCAN,
} from '@/lib/avatar-frames';
import { cn } from '@/lib/utils';

interface StoreFramePreviewProps {
  frame: string;
  /** Ảnh đại diện; nếu trống sẽ hiện chữ cái viết tắt. */
  avatarUrl?: string | null;
  initials?: string;
  className?: string;
}

/**
 * Xem trước khung avatar của Cửa hàng: ảnh đại diện nằm trong lỗ khung, ảnh khung phủ lên trên.
 * Dùng cho thẻ vật phẩm ảo và Túi đồ. Chiếm 100% chiều rộng container (vuông).
 */
export function StoreFramePreview({ frame, avatarUrl, initials = 'HS', className }: StoreFramePreviewProps) {
  const def = getStoreAvatarFrame(frame);
  if (!def) return null;
  const size = def.hole * STORE_FRAME_AVATAR_OVERSCAN * 100;
  const offset = (100 - size) / 2;
  return (
    <div className={cn('relative aspect-square', className)}>
      <div
        className="absolute rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-300 font-bold"
        style={{ width: `${size}%`, height: `${size}%`, left: `${offset}%`, top: `${offset}%` }}
      >
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="text-lg">{initials}</span>
        )}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={def.src}
        alt={def.name}
        loading="lazy"
        draggable={false}
        className="absolute inset-0 h-full w-full select-none pointer-events-none"
      />
    </div>
  );
}
