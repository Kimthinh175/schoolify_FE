'use client';

import { create } from 'zustand';
import { useAuthStore } from '@/store/auth.store';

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
  targetRole?: 'ADMIN' | 'USER' | 'ALL';
  type: AppNotificationType;
  rawType?: string;
  category?: NotificationCategory | string;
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
const ADMIN_STORAGE_KEY = 'schoolify_admin_notifications_v1';
const MUTED_CATEGORIES_PREFIX = 'schoolify_notif_muted_v1_';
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

export function isAdminOnlyNotification(item: {
  id?: string;
  title?: string;
  link?: string;
  targetRole?: string;
}): boolean {
  if (String(item.targetRole || '').toUpperCase() === 'ADMIN') return true;
  if (String(item.id || '').startsWith('forum-report-')) return true;
  if (String(item.link || '').startsWith('/admin')) return true;
  const t = String(item.title || '').toLowerCase();
  if (t.includes('báo cáo vi phạm mới')) return true;
  return false;
}

function getCurrentAuthMeta(): { isAuthenticated: boolean; isAdmin: boolean; userId: string } {
  try {
    const authState = useAuthStore.getState();
    if (authState?.isAuthenticated && authState?.user) {
      const role = String(authState.user.role || authState.currentRole || '').toUpperCase();
      return {
        isAuthenticated: true,
        isAdmin: role === 'SUPER_ADMIN' || role === 'ADMIN',
        userId: String(authState.user.id || ''),
      };
    }
  } catch {
    // fallback to localStorage below
  }

  if (typeof window === 'undefined') {
    return { isAuthenticated: false, isAdmin: false, userId: '' };
  }
  try {
    const raw = window.localStorage.getItem('schoolify-auth-storage');
    if (!raw) return { isAuthenticated: false, isAdmin: false, userId: '' };
    const parsed = JSON.parse(raw);
    const state = parsed?.state || {};
    const isAuthenticated = Boolean(state.isAuthenticated && state.user);
    const role = String(state.user?.role || state.currentRole || '').toUpperCase();
    const isAdmin = isAuthenticated && (role === 'SUPER_ADMIN' || role === 'ADMIN');
    const userId = String(state.user?.id || '');
    return { isAuthenticated, isAdmin, userId };
  } catch {
    return { isAuthenticated: false, isAdmin: false, userId: '' };
  }
}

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

export function resolveNotificationLink(
  item: Pick<AppNotificationItem, 'link' | 'title' | 'message' | 'description' | 'category' | 'rawType'>,
  isAdmin = false
): string {
  const text = `${item.title || ''} ${item.message || ''} ${item.description || ''} ${item.rawType || ''}`.toLowerCase();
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

  if (isExamScoreNotification || text.includes('lịch sử luyện đề')) {
    return '/student/exams';
  }
  if (text.includes('thành tựu') || text.includes('huy hiệu') || text.includes('danh hiệu')) {
    return '/student/achievements';
  }
  if (text.includes('bảng xếp hạng') || text.includes('mùa giải') || text.includes('đua top')) {
    return '/leaderboard';
  }
  if (text.includes('túi đồ') || text.includes('voucher') || text.includes('đổi quà')) {
    return '/student/inventory';
  }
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
  if (text.includes('tia sáng')) {
    return '/student/exams';
  }
  if (text.includes('điểm danh') || text.includes('ngọc') || text.includes('cửa hàng')) {
    return '/student/rewards';
  }
  if (text.includes('diễn đàn') || text.includes('bình luận') || text.includes('câu hỏi')) {
    return '/forum';
  }
  if (text.includes('gói ') || text.includes('thanh toán') || text.includes('nâng cấp') || text.includes('vip')) {
    return '/pricing';
  }
  if (
    text.includes('thông tin cá nhân') ||
    text.includes('hồ sơ') ||
    text.includes('mật khẩu') ||
    text.includes('số điện thoại') ||
    text.includes('tài khoản')
  ) {
    return isAdmin ? '/admin/users' : '/student';
  }

  const rawCat = item.category;
  const cat: NotificationCategory =
    rawCat === 'LEARNING' || rawCat === 'REWARD' || rawCat === 'COMMUNITY' || rawCat === 'SYSTEM'
      ? rawCat
      : inferNotificationCategory({ title: item.title, message: item.message, rawType: item.rawType });
  if (cat === 'SYSTEM' && isAdmin) return '/admin/dashboard';
  return NOTIFICATION_CATEGORY_META[cat]?.defaultLink || '/student';
}

export function mapRawNotificationToItem(
  raw: Record<string, unknown> | null | undefined,
  isRemote = true
): AppNotificationItem {
  const n = raw || {};
  const normalizePointText = (val: string) =>
    val
      .replace(/Kim Cương|Điểm Xịn/gi, 'Ngọc Tri Thức')
      .replace(/Điểm Free/gi, 'Tia Sáng')
      .replace(/\s*\(⚡\)/g, '')
      .replace(/⚡/g, '✨');
  const title = normalizePointText(String(n.title || 'Thông báo hệ thống').trim());
  const rawBody = String(n.message ?? n.description ?? '').trim();
  const textBody = rawBody ? normalizePointText(rawBody) : undefined;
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

  const rawTargetRole =
    typeof n.targetRole === 'string'
      ? (n.targetRole.toUpperCase() as AppNotificationItem['targetRole'])
      : isAdminOnlyNotification({
            id: String(n.id || ''),
            title,
            link: rawLink,
          })
        ? 'ADMIN'
        : undefined;

  const link = resolveNotificationLink(
    { link: rawLink, title, message: textBody, category, rawType },
    rawTargetRole === 'ADMIN'
  );

  return {
    id: String(n.id || `notif-${Date.now()}`),
    userId: n.user_id ? String(n.user_id) : n.userId ? String(n.userId) : undefined,
    targetRole: rawTargetRole,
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
    return parsed.filter(
      (c): c is NotificationCategory =>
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

function readAdminLocalNotifications(): AppNotificationItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return deduplicateNotifications(
      parsed.slice(0, MAX_ITEMS).map((item) => ({
        ...mapRawNotificationToItem(item, Boolean(item?.remote)),
        targetRole: 'ADMIN' as const,
      }))
    );
  } catch {
    return [];
  }
}

function persistAdminLocalNotifications(items: AppNotificationItem[]) {
  if (typeof window === 'undefined') return;
  try {
    const adminOnly = items
      .filter((it) => isAdminOnlyNotification(it))
      .map((it) => ({ ...it, targetRole: 'ADMIN' as const }))
      .slice(0, MAX_ITEMS);
    localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(adminOnly));
  } catch {}
}

function readInitialNotifications(): AppNotificationItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const { isAuthenticated, isAdmin } = getCurrentAuthMeta();
    const raw = localStorage.getItem(STORAGE_KEY);
    let userItems: AppNotificationItem[] = [];
    let migratedAdminItems: AppNotificationItem[] = [];

    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const mapped = parsed
          .slice(0, MAX_ITEMS)
          .map((item) => mapRawNotificationToItem(item, Boolean(item?.remote)))
          .filter((it) => it.title.trim().toLowerCase() !== 'unauthorized');

        // Tách sạch các thông báo báo cáo dành riêng cho Admin nếu trước đây bị lưu nhầm vào kho chung
        migratedAdminItems = mapped.filter((it) => isAdminOnlyNotification(it));
        userItems = mapped.filter((it) => !isAdminOnlyNotification(it));

        if (migratedAdminItems.length > 0) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(userItems.slice(0, MAX_ITEMS)));
          const existingAdmin = readAdminLocalNotifications();
          persistAdminLocalNotifications(
            deduplicateNotifications([...migratedAdminItems, ...existingAdmin])
          );
        }
      }
    }

    if (!isAuthenticated) return [];

    if (isAdmin) {
      const adminItems = readAdminLocalNotifications();
      return deduplicateNotifications(
        [...adminItems, ...userItems].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      ).slice(0, MAX_ITEMS);
    }

    return deduplicateNotifications(userItems).slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

function persistNotifications(items: AppNotificationItem[]) {
  if (typeof window === 'undefined') return;
  try {
    const { isAdmin } = getCurrentAuthMeta();
    const normalItems = items.filter((it) => !isAdminOnlyNotification(it)).slice(0, MAX_ITEMS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalItems));

    if (isAdmin) {
      const adminItems = items.filter((it) => isAdminOnlyNotification(it));
      persistAdminLocalNotifications(adminItems);
    }
  } catch {}
}

let isBackendSyncInFlight = false;
let seenRemoteForUserId = '';
let seenRemoteNotificationIds = new Set<string>();
let hasCompletedInitialRemoteSync = false;

function getNotificationStateSignature(
  items: AppNotificationItem[],
  mutedCategories: NotificationCategory[]
): string {
  const itemsSig = items
    .map((it) => `${it.id}:${it.read ? 1 : 0}:${it.title}:${it.createdAt}`)
    .join('|');
  const mutedSig = mutedCategories.slice().sort().join(',');
  return `${itemsSig}##${mutedSig}`;
}

interface NotificationsState {
  items: AppNotificationItem[];
  mutedCategories: NotificationCategory[];
  hydrated: boolean;
  isSyncing: boolean;
  hydrate: () => void;
  rehydrateFromStorage: () => void;
  syncFromBackend: (options?: { silent?: boolean }) => Promise<void>;
  addNotification: (payload: {
    id: string;
    type: AppNotificationType;
    title: string;
    description?: string;
    message?: string;
    link?: string;
    category?: NotificationCategory | string;
    userId?: string;
    targetRole?: 'ADMIN' | 'USER' | 'ALL';
  }) => void;
  addAdminNotification: (payload: {
    id: string;
    type: AppNotificationType;
    title: string;
    description?: string;
    message?: string;
    link?: string;
    category?: NotificationCategory | string;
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

  rehydrateFromStorage: () => {
    const latest = readInitialNotifications();
    const muted = readMutedCategories();
    const cur = get();
    if (
      cur.hydrated &&
      getNotificationStateSignature(cur.items, cur.mutedCategories) ===
        getNotificationStateSignature(latest, muted)
    ) {
      return;
    }
    set({ items: latest, mutedCategories: muted, hydrated: true });
  },

  syncFromBackend: async (options) => {
    if (typeof window === 'undefined' || isBackendSyncInFlight || get().isSyncing) return;
    const silent = Boolean(options?.silent);
    const { isAuthenticated, isAdmin, userId } = getCurrentAuthMeta();
    if (!isAuthenticated) {
      seenRemoteForUserId = '';
      seenRemoteNotificationIds = new Set<string>();
      hasCompletedInitialRemoteSync = false;
      const cur = get();
      if (cur.items.length || cur.mutedCategories.length || !cur.hydrated || cur.isSyncing) {
        set({ items: [], mutedCategories: [], hydrated: true, isSyncing: false });
      }
      return;
    }
    if (seenRemoteForUserId !== userId) {
      seenRemoteForUserId = userId;
      seenRemoteNotificationIds = new Set<string>();
      hasCompletedInitialRemoteSync = false;
    }

    isBackendSyncInFlight = true;
    if (!silent) {
      set({ isSyncing: true });
    }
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
          nextMuted = serverMuted.filter(
            (c: unknown): c is NotificationCategory =>
              c === 'LEARNING' || c === 'REWARD' || c === 'COMMUNITY' || c === 'SYSTEM'
          );
          const curMutedSig = get().mutedCategories.slice().sort().join(',');
          const nextMutedSig = nextMuted.slice().sort().join(',');
          if (curMutedSig !== nextMutedSig) {
            persistMutedCategories(nextMuted);
          }
        }
      }

      if (!res.ok) {
        const curMutedSig = get().mutedCategories.slice().sort().join(',');
        const nextMutedSig = nextMuted.slice().sort().join(',');
        if (curMutedSig !== nextMutedSig) {
          set({ mutedCategories: nextMuted });
        }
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

      const remoteItems: AppNotificationItem[] = rawList
        .map((n: Record<string, unknown>) => mapRawNotificationToItem(n, true))
        .filter((it: AppNotificationItem) => isAdmin || !isAdminOnlyNotification(it));

      // Giữ trạng thái đã đọc (read) nếu người dùng vừa đánh dấu đọc ở local
      const existingReadMap = new Map<string, boolean>();
      for (const cur of get().items) {
        if (cur.read) existingReadMap.set(cur.id, true);
      }

      const syncedRemote = remoteItems.map((it) =>
        existingReadMap.get(it.id) ? { ...it, read: true, is_read: true } : it
      );

      const remoteIds = new Set(syncedRemote.map((it) => it.id));
      const adminLocal = isAdmin ? readAdminLocalNotifications() : [];
      const localCandidates = [
        ...get().items.filter((it) => !it.remote && !remoteIds.has(it.id)),
        ...adminLocal.filter((it) => !remoteIds.has(it.id)),
      ].filter((it) => isAdmin || !isAdminOnlyNotification(it));

      const existingIds = new Set(get().items.map((it) => it.id));
      const merged = deduplicateNotifications(
        [...syncedRemote, ...localCandidates].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      ).slice(0, MAX_ITEMS);

      // Chỉ coi là thông báo mới nếu tồn tại sau dedupe VÀ chưa từng thấy ở cả state lẫn lịch sử sync phiên này
      // (tránh vòng lặp vô hạn khi 2 thông báo remote bị deduplicateNotifications gộp bỏ)
      const newRemoteItems = merged.filter(
        (it) => it.remote && !existingIds.has(it.id) && !seenRemoteNotificationIds.has(it.id)
      );
      for (const it of syncedRemote) {
        seenRemoteNotificationIds.add(it.id);
      }

      const hadPriorRemoteSync = hasCompletedInitialRemoteSync;
      hasCompletedInitialRemoteSync = true;

      const hasNewForumReportNotification =
        isAdmin &&
        hadPriorRemoteSync &&
        newRemoteItems.some(
          (it) =>
            Boolean(it.link?.includes('/admin/forum')) ||
            it.title.toLowerCase().includes('báo cáo vi phạm')
        );

      const hasNewBalanceNotification =
        hadPriorRemoteSync &&
        newRemoteItems.some((it) => {
          if (it.category === 'REWARD') return true;
          const txt = `${it.title || ''} ${it.message || ''} ${it.description || ''}`.toLowerCase();
          return (
            txt.includes('tia sáng') ||
            txt.includes('ngọc') ||
            txt.includes('điểm danh') ||
            txt.includes('cskh') ||
            txt.includes('số dư') ||
            txt.includes('thưởng') ||
            txt.includes('đổi quà')
          );
        });

      const curState = get();
      const unchanged =
        curState.hydrated &&
        getNotificationStateSignature(curState.items, curState.mutedCategories) ===
          getNotificationStateSignature(merged, nextMuted);

      if (!unchanged) {
        persistNotifications(merged);
        set({ items: merged, mutedCategories: nextMuted, hydrated: true });
      }

      if (typeof window !== 'undefined') {
        if (hasNewForumReportNotification) {
          window.dispatchEvent(new CustomEvent('schoolify:forum-reports-updated'));
        }
        if (hasNewBalanceNotification) {
          window.dispatchEvent(
            new CustomEvent('tokens-updated', { detail: { refreshFromBackend: true } })
          );
        }
      }
    } catch {
      // ignore offline
    } finally {
      isBackendSyncInFlight = false;
      if (!silent) {
        set({ isSyncing: false });
      }
    }
  },

  addAdminNotification: ({ id, type, title, description, message, link, category }) => {
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    const bodyText = (message ?? description)?.trim() || undefined;
    const nowIso = new Date().toISOString();

    const newItem: AppNotificationItem = {
      id,
      targetRole: 'ADMIN',
      type,
      category:
        category ||
        inferNotificationCategory({ rawType: type, title: cleanTitle, message: bodyText, link }),
      title: cleanTitle,
      message: bodyText,
      description: bodyText,
      link,
      remote: false,
      createdAt: nowIso,
      created_at: nowIso,
      read: false,
      is_read: false,
    };

    const existingAdmin = readAdminLocalNotifications();
    if (!existingAdmin.some((it) => it.id === id)) {
      const nextAdmin = deduplicateNotifications([newItem, ...existingAdmin]).slice(0, MAX_ITEMS);
      persistAdminLocalNotifications(nextAdmin);
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('schoolify:admin-notifications-updated', { detail: newItem }));
    }

    // Chỉ cập nhật vào chuông hiện tại nếu phiên đang đăng nhập là tài khoản Admin
    const { isAdmin } = getCurrentAuthMeta();
    if (!isAdmin) return;

    set((state) => {
      if (state.items.some((it) => it.id === id)) {
        return state;
      }
      const next = deduplicateNotifications([newItem, ...state.items]).slice(0, MAX_ITEMS);
      return { items: next, hydrated: true };
    });
  },

  addNotification: ({ id, type, title, description, message, link, category, userId, targetRole }) => {
    const cleanTitle = title.trim();
    if (!cleanTitle) return;

    if (isAdminOnlyNotification({ id, title: cleanTitle, link, targetRole })) {
      get().addAdminNotification({ id, type, title: cleanTitle, description, message, link, category });
      return;
    }

    const { isAuthenticated } = getCurrentAuthMeta();
    if (!isAuthenticated) return;

    const bodyText = (message ?? description)?.trim() || undefined;
    const rawCat =
      category ||
      inferNotificationCategory({ rawType: type, title: cleanTitle, message: bodyText, link });
    const resolvedCategory: NotificationCategory =
      rawCat === 'LEARNING' || rawCat === 'REWARD' || rawCat === 'COMMUNITY' || rawCat === 'SYSTEM'
        ? rawCat
        : 'SYSTEM';

    // Tôn trọng nhóm thông báo đã tắt (không bao giờ tắt thông báo lỗi hoặc cảnh báo)
    if (type !== 'error' && type !== 'warning' && get().mutedCategories.includes(resolvedCategory)) {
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
        targetRole,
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
      const next = deduplicateNotifications([newItem, ...state.items]).slice(0, MAX_ITEMS);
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

    // Chỉ thêm vào quả chuông hiện tại nếu là Broadcast toàn hệ thống hoặc gửi cho chính user đang đăng nhập
    if (userId === 'ALL' || !userId || (currentUserId && userId === currentUserId)) {
      get().addNotification({
        id: notifId,
        userId: userId === 'ALL' ? undefined : userId,
        type,
        title: cleanTitle,
        message: cleanMessage,
        description: cleanMessage,
        link: link?.trim() || undefined,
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
          title: cleanTitle,
          message: cleanMessage,
          link: link?.trim() || null,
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
    persistNotifications([]);
    set({ items: [], hydrated: true });
    fetch('/api/v1/notifications/clear-all', {
      method: 'DELETE',
      headers: getAuthHeaders(),
      credentials: 'include',
    }).catch(() => {});
  },
}));
