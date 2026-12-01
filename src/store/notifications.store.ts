'use client';

import { create } from 'zustand';

export type AppNotificationType = 'success' | 'info' | 'warning' | 'error';

export type NotificationCategory = 'LEARNING' | 'REWARD' | 'COMMUNITY' | 'SYSTEM';

/**
 * Chuẩn hóa đối tượng Thông báo (Module 03 - bảng `notifications`):
 * PK: id
 * FK: user_id
 * Columns: type, title, message, link, is_read, created_at
 * Tương thích ngược 100% với cả snake_case (ERD) và camelCase (FE Store).
 */
export interface AppNotificationItem {
  id: string;
  userId?: string;
  type: AppNotificationType;
  rawType?: string;
  category?: NotificationCategory;
  title: string;
  /** Nội dung thông báo (đồng bộ với cột `message` trong ERD và `description` trên UI) */
  message?: string;
  description?: string;
  link?: string;
  remote?: boolean;
  createdAt: string;
  created_at?: string;
  read: boolean;
  is_read?: boolean;
}

export interface NotificationReportPayload {
  notificationId: string;
  notificationTitle: string;
  notificationMessage?: string;
  notificationCategory?: NotificationCategory;
  issueType: string;
  details: string;
}

const STORAGE_KEY = 'schoolify_notifications_v1';
const MUTED_CATEGORIES_PREFIX = 'schoolify_notif_muted_v1_';
const DAILY_REMINDER_PREFIX = 'schoolify_notif_daily_reminders_v1_';
const MAX_ITEMS = 50;

export const NOTIFICATION_CATEGORY_META: Record<
  NotificationCategory,
  { label: string; muteLabel: string; badgeClass: string; defaultLink: string }
> = {
  LEARNING: {
    label: 'Học tập & Lộ trình',
    muteLabel: 'Tắt thông báo về Học tập & Lộ trình',
    badgeClass: 'bg-[#00B8DD]/10 text-[#007D99] dark:text-[#5CE1FF]',
    defaultLink: '/student/practice',
  },
  REWARD: {
    label: 'Điểm & Đổi thưởng',
    muteLabel: 'Tắt thông báo về Điểm thưởng & Đổi quà',
    badgeClass: 'bg-amber-500/12 text-amber-700 dark:text-amber-300',
    defaultLink: '/student/rewards',
  },
  COMMUNITY: {
    label: 'Diễn đàn & Hỏi đáp',
    muteLabel: 'Tắt thông báo về Diễn đàn & Hỏi đáp',
    badgeClass: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300',
    defaultLink: '/forum',
  },
  SYSTEM: {
    label: 'Hệ thống',
    muteLabel: 'Tắt thông báo về Hệ thống & Tài khoản',
    badgeClass: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
    defaultLink: '/student',
  },
};

function normalizeNotificationType(rawType?: string): AppNotificationType {
  const norm = String(rawType || 'info').trim().toLowerCase();
  if (
    norm === 'success' ||
    norm.includes('reward') ||
    norm.includes('achievement') ||
    norm.includes('paid') ||
    norm.includes('grade') ||
    norm.includes('unlock')
  ) {
    return 'success';
  }
  if (norm === 'warning' || norm.includes('expire') || norm.includes('trap') || norm.includes('remind')) {
    return 'warning';
  }
  if (norm === 'error' || norm.includes('penalty') || norm.includes('reject') || norm.includes('lock')) {
    return 'error';
  }
  return 'info';
}

export function inferNotificationCategory(item: {
  rawType?: string;
  title?: string;
  message?: string;
  link?: string;
}): NotificationCategory {
  const combined = `${item.rawType || ''} ${item.title || ''} ${item.message || ''} ${item.link || ''}`.toLowerCase();
  // Ưu tiên phân loại kết quả bài thi / bài khắc phục vào Học tập & Lộ trình
  if (
    /đạt\s*\d+(\.\d+)?\s*\/\s*10/.test(combined) ||
    combined.includes('câu đúng') ||
    combined.includes('bài khắc phục') ||
    combined.includes('khắc phục') ||
    combined.includes('kết quả bài thi') ||
    combined.includes('bài thi đạt') ||
    combined.includes('chấm bài') ||
    combined.includes('phòng thi')
  ) {
    return 'LEARNING';
  }
  // Thành tựu, Bảng xếp hạng, Đổi quà / Voucher luôn thuộc nhóm Điểm & Quà (trước từ khóa luyện tập chung)
  if (
    combined.includes('thành tựu') ||
    combined.includes('huy hiệu') ||
    combined.includes('danh hiệu') ||
    combined.includes('đổi quà') ||
    combined.includes('voucher') ||
    combined.includes('túi đồ') ||
    combined.includes('mùa giải') ||
    combined.includes('xếp hạng') ||
    combined.includes('đua top') ||
    combined.includes('achievements') ||
    combined.includes('inventory')
  ) {
    return 'REWARD';
  }
  if (
    combined.includes('lộ trình') ||
    combined.includes('luyện tập') ||
    combined.includes('luyện thi') ||
    combined.includes('lỗ hổng') ||
    combined.includes('chuyên đề') ||
    combined.includes('năng lực') ||
    combined.includes('practice') ||
    combined.includes('exam')
  ) {
    return 'LEARNING';
  }
  if (
    combined.includes('forum') ||
    combined.includes('diễn đàn') ||
    combined.includes('bình luận') ||
    combined.includes('chuyên mục')
  ) {
    return 'COMMUNITY';
  }
  if (
    combined.includes('tia sáng') ||
    combined.includes('ngọc') ||
    combined.includes('điểm danh') ||
    combined.includes('rewards')
  ) {
    return 'REWARD';
  }
  return 'SYSTEM';
}

/**
 * Luôn đảm bảo mọi thông báo khi click vào sẽ điều hướng chính xác đến đúng trang/mục liên quan.
 */
export function resolveNotificationLink(
  item: Pick<AppNotificationItem, 'link' | 'title' | 'message' | 'description' | 'category' | 'rawType'>,
  isAdmin = false
): string {
  const text = `${item.title || ''} ${item.message || ''} ${item.description || ''} ${item.rawType || ''}`.toLowerCase();

  // Nếu có link tường minh từ BE/FE và không phải link fallback sai cho kết quả bài thi -> dùng ngay
  const explicitLink = item.link?.trim();
  const isExamScoreNotification =
    /đạt\s*\d+(\.\d+)?\s*\/\s*10/.test(text) ||
    text.includes('câu đúng') ||
    text.includes('kết quả bài thi') ||
    text.includes('bài thi đạt') ||
    text.includes('chấm bài');

  if (explicitLink && explicitLink.startsWith('/')) {
    if (isExamScoreNotification && (explicitLink === '/student/rewards' || explicitLink === '/student')) {
      return '/student/exams';
    }
    return explicitLink;
  }

  // 1. Kết quả bài thi / Điểm bài làm (ưu tiên kiểm tra trước từ khóa "ngọc" / "tia sáng")
  if (isExamScoreNotification || text.includes('lịch sử luyện đề')) {
    return '/student/exams';
  }
  // 2. Thành tựu & Huy hiệu (kiểm tra trước "luyện tập" để thông báo thành tựu luyện tập về đúng trang Thành Tựu)
  if (text.includes('thành tựu') || text.includes('huy hiệu') || text.includes('danh hiệu')) {
    return '/student/achievements';
  }
  // 3. Bảng xếp hạng / Mùa giải
  if (text.includes('bảng xếp hạng') || text.includes('mùa giải') || text.includes('đua top')) {
    return '/leaderboard';
  }
  // 4. Túi đồ / Voucher vừa đổi
  if (text.includes('túi đồ') || text.includes('voucher') || text.includes('đổi quà')) {
    return '/student/rewards?tab=INVENTORY';
  }
  // 5. Bài khắc phục / Lộ trình / Chuyên đề / Luyện thi
  if (
    text.includes('bài khắc phục') ||
    text.includes('khắc phục') ||
    text.includes('phòng thi') ||
    text.includes('cập nhật lộ trình') ||
    text.includes('lộ trình') ||
    text.includes('luyện tập') ||
    text.includes('luyện thi') ||
    text.includes('chuyên đề') ||
    text.includes('lỗ hổng') ||
    text.includes('đề thi')
  ) {
    return '/student/practice';
  }
  // 6. Điểm danh / Tia Sáng / Ngọc / Cửa hàng
  if (text.includes('điểm danh') || text.includes('tia sáng') || text.includes('ngọc') || text.includes('cửa hàng')) {
    return '/student/rewards';
  }
  // 7. Diễn đàn & Hỏi đáp
  if (text.includes('diễn đàn') || text.includes('bình luận') || text.includes('câu hỏi')) {
    return '/forum';
  }
  // 8. Gói đăng ký / Thanh toán
  if (text.includes('gói ') || text.includes('thanh toán') || text.includes('nâng cấp') || text.includes('vip')) {
    return '/pricing';
  }
  // 9. Hồ sơ cá nhân / Số điện thoại / Mật khẩu
  if (
    text.includes('thông tin cá nhân') ||
    text.includes('hồ sơ') ||
    text.includes('mật khẩu') ||
    text.includes('số điện thoại') ||
    text.includes('tài khoản')
  ) {
    return isAdmin ? '/admin/users' : '/student';
  }

  const cat = item.category || inferNotificationCategory({ title: item.title, message: item.message, rawType: item.rawType });
  if (cat === 'SYSTEM' && isAdmin) return '/admin/dashboard';
  return NOTIFICATION_CATEGORY_META[cat]?.defaultLink || '/student';
}

export function mapRawNotificationToItem(
  raw: Record<string, unknown> | null | undefined,
  isRemote = true
): AppNotificationItem {
  const n = raw || {};
  const title = String(n.title || 'Thông báo hệ thống').trim();
  const textBody = String(n.message ?? n.description ?? '').trim() || undefined;
  const isRead = Boolean(n.is_read ?? n.read ?? false);
  const createdIso = String(n.created_at || n.createdAt || new Date().toISOString());
  const rawType = String(n.type || 'info');
  const rawLink = n.link ? String(n.link).trim() : undefined;
  const rawCategory = typeof n.category === 'string' ? (n.category as NotificationCategory) : undefined;
  const inferredCategory = inferNotificationCategory({ rawType, title, message: textBody, link: rawLink });
  const category =
    !rawCategory ||
    (rawCategory === 'REWARD' && inferredCategory === 'LEARNING') ||
    (rawCategory === 'LEARNING' && inferredCategory === 'REWARD')
      ? inferredCategory
      : rawCategory;
  const link = resolveNotificationLink({ link: rawLink, title, message: textBody, category, rawType });

  return {
    id: String(n.id || `notif-${Date.now()}`),
    userId: n.user_id ? String(n.user_id) : n.userId ? String(n.userId) : undefined,
    type: normalizeNotificationType(rawType),
    rawType,
    category,
    title,
    message: textBody,
    description: textBody,
    link,
    remote: isRemote,
    createdAt: createdIso,
    created_at: createdIso,
    read: isRead,
    is_read: isRead,
  };
}

function getAuthHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem('schoolify-auth-storage');
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const state = parsed?.state || {};
    const token = state.token || '';
    const userId = state.user?.id || '';
    const role = state.currentRole || state.user?.role || '';
    return {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(userId ? { 'x-user-id': String(userId) } : {}),
      ...(role ? { 'x-user-role': String(role) } : {}),
    };
  } catch {
    return {};
  }
}

function getCurrentUserIdFromStorage(): string {
  return getAuthHeaders()['x-user-id'] || 'guest';
}

function readMutedCategories(userId?: string): NotificationCategory[] {
  if (typeof window === 'undefined') return [];
  try {
    const uid = userId || getCurrentUserIdFromStorage();
    const raw = window.localStorage.getItem(`${MUTED_CATEGORIES_PREFIX}${uid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((c): c is NotificationCategory =>
      c === 'LEARNING' || c === 'REWARD' || c === 'COMMUNITY' || c === 'SYSTEM'
    );
  } catch {
    return [];
  }
}

function persistMutedCategories(categories: NotificationCategory[], userId?: string) {
  if (typeof window === 'undefined') return;
  try {
    const uid = userId || getCurrentUserIdFromStorage();
    window.localStorage.setItem(`${MUTED_CATEGORIES_PREFIX}${uid}`, JSON.stringify(categories));
  } catch {}
}

function getTitleSignature(title?: string): string {
  return String(title || '').trim().toLowerCase();
}

function getDedupeSignature(item: { title?: string; message?: string; description?: string }): string {
  const t = getTitleSignature(item.title);
  const b = String(item.message ?? item.description ?? '').trim().toLowerCase();
  return `${t}::${b}`;
}

function deduplicateNotifications(list: AppNotificationItem[]): AppNotificationItem[] {
  const seenIds = new Set<string>();
  const seenRecentSig = new Map<string, number>();
  const seenTitleWithBody = new Map<string, number>();
  const result: AppNotificationItem[] = [];

  // Ưu tiên giữ các bản ghi remote / có nội dung chi tiết hơn trước khi loại bỏ bản ghi ngắn lặp lại
  const sortedPriority = [...list].sort((a, b) => {
    const tDiff = new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    if (Math.abs(tDiff) <= 5 * 60 * 1000) {
      const aScore = (a.remote ? 2 : 0) + ((a.message || a.description || '').length > 0 ? 1 : 0);
      const bScore = (b.remote ? 2 : 0) + ((b.message || b.description || '').length > 0 ? 1 : 0);
      if (bScore !== aScore) return bScore - aScore;
    }
    return tDiff;
  });

  for (const item of sortedPriority) {
    if (seenIds.has(item.id)) continue;
    const sig = getDedupeSignature(item);
    const titleSig = getTitleSignature(item.title);
    const bodyText = String(item.message ?? item.description ?? '').trim();
    const ts = new Date(item.createdAt || item.created_at || 0).getTime() || 0;

    const prevSigTs = seenRecentSig.get(sig);
    if (prevSigTs !== undefined && Math.abs(prevSigTs - ts) <= 5 * 60 * 1000) {
      continue;
    }

    // Nếu bản ghi này chỉ là toast rỗng nội dung nhưng đã có thông báo cùng tiêu đề đầy đủ hơn trong vòng 5 phút -> bỏ qua
    const prevTitleTs = seenTitleWithBody.get(titleSig);
    if (!bodyText && prevTitleTs !== undefined && Math.abs(prevTitleTs - ts) <= 5 * 60 * 1000) {
      continue;
    }

    seenIds.add(item.id);
    seenRecentSig.set(sig, ts);
    if (bodyText) {
      seenTitleWithBody.set(titleSig, ts);
    }
    result.push(item);
  }
  return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

const DISMISSED_SMART_PREFIX = 'schoolify_dismissed_smart_notif_v1_';

function isCheckinSuccessText(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    lower.includes('điểm danh thành công') ||
    lower.includes('điểm danh nhận 9 tia sáng') ||
    lower.includes('nhận +9 tia sáng năng lượng đầu ngày')
  );
}

function isUnclaimedCheckinReminder(item: Pick<AppNotificationItem, 'id' | 'title'>): boolean {
  return (
    item.id.startsWith('smart-daily-checkin-') ||
    item.title.toLowerCase().includes('bạn chưa điểm danh')
  );
}

function pruneStaleCheckinReminders(list: AppNotificationItem[]): AppNotificationItem[] {
  const today = new Date().toISOString().slice(0, 10);
  const hasCheckinSuccessToday = list.some((it) => {
    const day = String(it.createdAt || it.created_at || '').slice(0, 10);
    return day === today && isCheckinSuccessText(`${it.title} ${it.message || ''}`);
  });
  if (!hasCheckinSuccessToday) return list;
  return list.filter((it) => !isUnclaimedCheckinReminder(it));
}

function readDismissedSmartIds(today: string): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(`${DISMISSED_SMART_PREFIX}${today}`);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function markSmartIdsDismissed(ids: string[]) {
  if (typeof window === 'undefined' || ids.length === 0) return;
  try {
    const today = new Date().toISOString().slice(0, 10);
    const key = `${DISMISSED_SMART_PREFIX}${today}`;
    const current = readDismissedSmartIds(today);
    for (const id of ids) {
      if (id.startsWith('smart-daily-')) current.add(id);
    }
    window.localStorage.setItem(key, JSON.stringify(Array.from(current)));
  } catch {}
}

function readInitialNotifications(): AppNotificationItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return pruneStaleCheckinReminders(
      deduplicateNotifications(
        parsed.slice(0, MAX_ITEMS).map((item) => mapRawNotificationToItem(item, Boolean(item?.remote)))
      )
    );
  } catch {
    return [];
  }
}

function persistNotifications(items: AppNotificationItem[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
  } catch {}
}

interface NotificationsState {
  items: AppNotificationItem[];
  mutedCategories: NotificationCategory[];
  hydrated: boolean;
  isSyncing: boolean;
  hydrate: () => void;
  syncFromBackend: () => Promise<void>;
  ensureDailySmartReminders: (params: {
    userId: string;
    isAdmin?: boolean;
    alreadyClaimedToday?: boolean;
    nextPracticeTopic?: string | null;
    achievementHint?: string | null;
  }) => void;
  addNotification: (payload: {
    id: string;
    type: AppNotificationType;
    title: string;
    description?: string;
    message?: string;
    link?: string;
    category?: NotificationCategory;
    userId?: string;
  }) => void;
  sendSystemNotification: (payload: {
    userId?: string | 'ALL';
    type: AppNotificationType;
    title: string;
    message: string;
    link?: string;
    category?: NotificationCategory;
  }) => Promise<boolean>;
  muteCategory: (category: NotificationCategory) => Promise<void>;
  unmuteCategory: (category: NotificationCategory) => Promise<void>;
  reportNotificationIssue: (
    payload: NotificationReportPayload
  ) => Promise<{ ok: boolean; message: string }>;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  removeNotification: (id: string) => void;
  clearAll: () => void;
}

export const useNotificationsStore = create<NotificationsState>((set, get) => ({
  items: [],
  mutedCategories: [],
  hydrated: false,
  isSyncing: false,

  hydrate: () => {
    if (!get().hydrated) {
      const initial = readInitialNotifications();
      const muted = readMutedCategories();
      set({ items: initial, mutedCategories: muted, hydrated: true });
    }
  },

  syncFromBackend: async () => {
    if (typeof window === 'undefined' || get().isSyncing) return;
    set({ isSyncing: true });
    try {
      const headers = getAuthHeaders();
      const [res, prefRes] = await Promise.all([
        fetch('/api/v1/notifications?limit=40', {
          method: 'GET',
          headers,
          credentials: 'include',
          cache: 'no-store',
        }),
        fetch('/api/v1/notifications/preferences', {
          method: 'GET',
          headers,
          credentials: 'include',
          cache: 'no-store',
        }).catch(() => null),
      ]);

      let nextMuted = readMutedCategories();
      if (prefRes && prefRes.ok) {
        const prefJson = await prefRes.json().catch(() => null);
        const serverMuted = prefJson?.data?.mutedCategories;
        if (!prefJson?.fallback && Array.isArray(serverMuted)) {
          nextMuted = serverMuted.filter((c: unknown): c is NotificationCategory =>
            c === 'LEARNING' || c === 'REWARD' || c === 'COMMUNITY' || c === 'SYSTEM'
          );
          persistMutedCategories(nextMuted);
        }
      }

      if (!res.ok) {
        set({ mutedCategories: nextMuted });
        return;
      }
      const json = await res.json().catch(() => null);
      const rawList = Array.isArray(json?.data?.items)
        ? json.data.items
        : Array.isArray(json?.items)
          ? json.items
          : Array.isArray(json?.data)
            ? json.data
            : [];

      const remoteItems: AppNotificationItem[] = rawList.map((n: Record<string, unknown>) =>
        mapRawNotificationToItem(n, true)
      );

      // Giữ trạng thái đã đọc (read) nếu người dùng vừa đánh dấu đọc ở local
      const existingReadMap = new Map<string, boolean>();
      for (const cur of get().items) {
        if (cur.read) existingReadMap.set(cur.id, true);
      }

      const syncedRemote = remoteItems.map((it) =>
        existingReadMap.get(it.id) ? { ...it, read: true, is_read: true } : it
      );

      const remoteIds = new Set(syncedRemote.map((it) => it.id));
      const localOnly = get().items.filter((it) => !it.remote && !remoteIds.has(it.id));
      const merged = deduplicateNotifications(
        [...syncedRemote, ...localOnly].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      ).slice(0, MAX_ITEMS);

      persistNotifications(merged);
      set({ items: merged, mutedCategories: nextMuted, hydrated: true });
    } catch {
      // ignore offline
    } finally {
      set({ isSyncing: false });
    }
  },

  ensureDailySmartReminders: ({
    userId,
    isAdmin = false,
    alreadyClaimedToday = false,
    nextPracticeTopic,
    achievementHint,
  }) => {
    if (typeof window === 'undefined' || !userId || isAdmin) return;
    const today = new Date().toISOString().slice(0, 10);
    const markerKey = `${DAILY_REMINDER_PREFIX}${userId}_${today}`;
    const muted = new Set(get().mutedCategories);

    // 1. Nhắc điểm danh hàng ngày nếu chưa nhận +9 Tia Sáng hôm nay (và tự gỡ lời nhắc ngay khi hôm nay đã điểm danh)
    const checkinId = `smart-daily-checkin-${userId}-${today}`;
    const dismissedToday = readDismissedSmartIds(today);
    const hasCheckinSuccessToday = get().items.some((it) => {
      const day = String(it.createdAt || it.created_at || '').slice(0, 10);
      return day === today && isCheckinSuccessText(`${it.title} ${it.message || ''}`);
    });

    if (alreadyClaimedToday || hasCheckinSuccessToday) {
      const hasStaleCheckinReminder = get().items.some((it) => isUnclaimedCheckinReminder(it));
      if (hasStaleCheckinReminder) {
        set((state) => {
          const next = state.items.filter((it) => !isUnclaimedCheckinReminder(it));
          persistNotifications(next);
          return { items: next };
        });
      }
    } else if (!muted.has('REWARD') && !dismissedToday.has(checkinId)) {
      if (!get().items.some((it) => it.id === checkinId)) {
        get().addNotification({
          id: checkinId,
          userId,
          type: 'warning',
          category: 'REWARD',
          title: 'Bạn chưa điểm danh nhận +9 Tia Sáng hôm nay',
          message:
            'Điểm danh ngay để cộng thêm +9 Tia Sáng tích lũy không giới hạn vào ví năng lượng luyện đề.',
          link: '/student/rewards',
        });
      }
    }

    // Chỉ sinh nhắc lộ trình & thành tựu 1 lần mỗi ngày cho mỗi tài khoản
    try {
      if (window.localStorage.getItem(markerKey) === '1') return;
      window.localStorage.setItem(markerKey, '1');
    } catch {}

    // 2. Nhắc bước luyện thi tiếp theo trên lộ trình
    if (!muted.has('LEARNING')) {
      const practiceId = `smart-daily-practice-${userId}-${today}`;
      if (!dismissedToday.has(practiceId)) {
        get().addNotification({
          id: practiceId,
          userId,
          type: 'info',
          category: 'LEARNING',
          title: nextPracticeTopic
            ? `Lộ trình tiếp theo: ${nextPracticeTopic}`
            : 'Tiếp tục luyện tập chuyên đề tiếp theo trên lộ trình',
          message:
            'Hoàn thành bài luyện tập hôm nay để cải thiện độ thành thạo Bloom và tích lũy thêm Tia Sáng.',
          link: '/student/practice',
        });
      }
    }

    // 3. Nhắc tiến độ mở khóa Thành tựu & Huy hiệu
    if (!muted.has('REWARD')) {
      const achId = `smart-daily-achievement-${userId}-${today}`;
      if (!dismissedToday.has(achId)) {
        get().addNotification({
          id: achId,
          userId,
          type: 'info',
          category: 'REWARD',
          title: 'Theo dõi tiến độ mở khóa Thành tựu & Huy hiệu',
          message:
            achievementHint ||
            'Hoàn thành thêm 1 đề đạt 8.5+ điểm hoặc duy trì chuỗi học tập để mở khóa danh hiệu & nhận thưởng Ngọc.',
          link: '/student/achievements',
        });
      }
    }
  },

  addNotification: ({ id, type, title, description, message, link, category, userId }) => {
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    const bodyText = (message ?? description)?.trim() || undefined;
    const resolvedCategory =
      category ||
      inferNotificationCategory({ rawType: type, title: cleanTitle, message: bodyText, link });

    // Tôn trọng tùy chọn tắt nhóm thông báo của người dùng (trừ thông báo lỗi trực tiếp)
    if (type !== 'error' && get().mutedCategories.includes(resolvedCategory)) {
      return;
    }

    const nowIso = new Date().toISOString();
    const resolvedLink =
      link?.trim() ||
      resolveNotificationLink({
        title: cleanTitle,
        message: bodyText,
        category: resolvedCategory,
        rawType: type,
      });

    set((state) => {
      if (state.items.some((it) => it.id === id)) {
        return state;
      }
      const newItem: AppNotificationItem = {
        id,
        userId,
        type,
        category: resolvedCategory,
        title: cleanTitle,
        message: bodyText,
        description: bodyText,
        link: resolvedLink,
        remote: false,
        createdAt: nowIso,
        created_at: nowIso,
        read: false,
        is_read: false,
      };
      const baseItems = isCheckinSuccessText(`${cleanTitle} ${bodyText || ''}`)
        ? state.items.filter((it) => !isUnclaimedCheckinReminder(it))
        : state.items;
      const next = deduplicateNotifications([newItem, ...baseItems]).slice(0, MAX_ITEMS);
      persistNotifications(next);
      return { items: next, hydrated: true };
    });
  },

  sendSystemNotification: async ({ userId, type, title, message, link, category }) => {
    const cleanTitle = title.trim();
    const cleanMessage = message.trim();
    if (!cleanTitle || !cleanMessage) return false;

    const notifId = `sys-notif-${Date.now()}`;
    const nowIso = new Date().toISOString();
    const authHeaders = getAuthHeaders();
    const currentUserId = authHeaders['x-user-id'];
    const resolvedLink =
      link?.trim() ||
      resolveNotificationLink({
        title: cleanTitle,
        message: cleanMessage,
        category,
        rawType: type,
      });

    // Chỉ thêm vào quả chuông hiện tại nếu là Broadcast toàn hệ thống hoặc gửi cho chính user đang đăng nhập
    if (userId === 'ALL' || !userId || (currentUserId && userId === currentUserId)) {
      get().addNotification({
        id: notifId,
        userId: userId === 'ALL' ? undefined : userId,
        type,
        title: cleanTitle,
        message: cleanMessage,
        description: cleanMessage,
        link: resolvedLink,
        category,
      });
    }

    try {
      const res = await fetch('/api/v1/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        credentials: 'include',
        body: JSON.stringify({
          id: notifId,
          user_id: userId === 'ALL' ? null : userId,
          target: userId === 'ALL' ? 'BROADCAST_ALL' : 'SINGLE_USER',
          type,
          category,
          title: cleanTitle,
          message: cleanMessage,
          link: resolvedLink,
          is_read: false,
          created_at: nowIso,
        }),
      });
      return res.ok;
    } catch {
      return true;
    }
  },

  muteCategory: async (category) => {
    const next = Array.from(new Set([...get().mutedCategories, category]));
    persistMutedCategories(next);
    set({ mutedCategories: next });
    try {
      await fetch('/api/v1/notifications/preferences', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        credentials: 'include',
        body: JSON.stringify({ mutedCategories: next }),
      });
    } catch {}
  },

  unmuteCategory: async (category) => {
    const next = get().mutedCategories.filter((c) => c !== category);
    persistMutedCategories(next);
    set({ mutedCategories: next });
    try {
      await fetch('/api/v1/notifications/preferences', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        credentials: 'include',
        body: JSON.stringify({ mutedCategories: next }),
      });
    } catch {}
  },

  reportNotificationIssue: async (payload) => {
    try {
      const res = await fetch('/api/v1/notifications/report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        credentials: 'include',
        body: JSON.stringify({
          ...payload,
          reportedAt: new Date().toISOString(),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        return {
          ok: false,
          message:
            json?.message || `Không thể gửi báo cáo sự cố thông báo (HTTP ${res.status}).`,
        };
      }
      return {
        ok: true,
        message:
          json?.message ||
          'Đã gửi báo cáo sự cố tới đội ngũ phụ trách thông báo. Cảm ơn bạn đã đóng góp!',
      };
    } catch {
      return {
        ok: false,
        message: 'Lỗi kết nối mạng khi gửi báo cáo sự cố thông báo. Vui lòng thử lại.',
      };
    }
  },

  markAsRead: (id) => {
    const target = get().items.find((it) => it.id === id);
    set((state) => {
      const next = state.items.map((it) =>
        it.id === id ? { ...it, read: true, is_read: true } : it
      );
      persistNotifications(next);
      return { items: next };
    });
    if (target?.remote) {
      fetch(`/api/v1/notifications/${encodeURIComponent(id)}/read`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        credentials: 'include',
      }).catch(() => {});
    }
  },

  markAllAsRead: () => {
    set((state) => {
      const next = state.items.map((it) => ({ ...it, read: true, is_read: true }));
      persistNotifications(next);
      return { items: next };
    });
    fetch('/api/v1/notifications/read-all', {
      method: 'PATCH',
      headers: getAuthHeaders(),
      credentials: 'include',
    }).catch(() => {});
  },

  removeNotification: (id) => {
    const target = get().items.find((it) => it.id === id);
    if (id.startsWith('smart-daily-')) {
      markSmartIdsDismissed([id]);
    }
    set((state) => {
      const next = state.items.filter((it) => it.id !== id);
      persistNotifications(next);
      return { items: next };
    });
    if (target?.remote) {
      fetch(`/api/v1/notifications/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
        credentials: 'include',
      }).catch(() => {});
    }
  },

  clearAll: () => {
    const smartIds = get()
      .items.map((it) => it.id)
      .filter((id) => id.startsWith('smart-daily-'));
    markSmartIdsDismissed(smartIds);
    persistNotifications([]);
    set({ items: [], hydrated: true });
    fetch('/api/v1/notifications/clear-all', {
      method: 'DELETE',
      headers: getAuthHeaders(),
      credentials: 'include',
    }).catch(() => {});
  },
}));
