/**
 * Khung avatar mua bằng Ngọc ở Cửa hàng đổi quà.
 * `slug` trùng với `meta.frame` ở BE (store-catalog.ts) và cột `equipped_avatar_frame`.
 * `hole` = đường kính lỗ tròn chứa avatar / cạnh ảnh khung (đo từ ảnh gốc).
 */
export interface StoreAvatarFrame {
  slug: string;
  name: string;
  src: string;
  hole: number;
}

export const STORE_AVATAR_FRAMES: Record<string, StoreAvatarFrame> = {
  'ngoc-tu-tien': { slug: 'ngoc-tu-tien', name: 'Ngọc Tu Tiên', src: '/images/store/frames/ngoc-tu-tien.webp', hole: 0.591 },
  'pixel-retro': { slug: 'pixel-retro', name: 'Pixel Retro', src: '/images/store/frames/pixel-retro.webp', hole: 0.5815 },
  'thuy-mac': { slug: 'thuy-mac', name: 'Thủy Mặc', src: '/images/store/frames/thuy-mac.webp', hole: 0.5449 },
  'cyber-hud': { slug: 'cyber-hud', name: 'Cyber HUD', src: '/images/store/frames/cyber-hud.webp', hole: 0.571 },
  'so-tay-doodle': { slug: 'so-tay-doodle', name: 'Sổ Tay Doodle', src: '/images/store/frames/so-tay-doodle.webp', hole: 0.5408 },
  'co-khi-dong': { slug: 'co-khi-dong', name: 'Cơ Khí Đồng', src: '/images/store/frames/co-khi-dong.webp', hole: 0.5334 },
  'thien-ha': { slug: 'thien-ha', name: 'Thiên Hà', src: '/images/store/frames/thien-ha.webp', hole: 0.5391 },
  'hoa-anh-dao': { slug: 'hoa-anh-dao', name: 'Hoa Anh Đào', src: '/images/store/frames/hoa-anh-dao.webp', hole: 0.6521 },
  'chrome-y2k': { slug: 'chrome-y2k', name: 'Chrome Y2K', src: '/images/store/frames/chrome-y2k.webp', hole: 0.5664 },
};

/** Avatar được vẽ lớn hơn lỗ khung 4% để mép khung che kín đường viền avatar. */
export const STORE_FRAME_AVATAR_OVERSCAN = 1.04;

export function getStoreAvatarFrame(slug?: string | null): StoreAvatarFrame | null {
  if (!slug) return null;
  return STORE_AVATAR_FRAMES[slug] || null;
}
