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

const STORAGE_KEY = 'schoolify_notifications_v1';
const ADMIN_STORAGE_KEY = 'schoolify_admin_notifications_v1';
const MAX_ITEMS = 50;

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
    combined.includes('thành tựu') ||
    combined.includes('danh hiệu') ||
    combined.includes('đổi quà') ||
    combined.includes('mùa giải') ||
    combined.includes('xếp hạng') ||
    combined.includes('rewards') ||
    combined.includes('achievements')
  ) {
    return 'REWARD';
  }
  if (
    combined.includes('đề thi') ||
    combined.includes('lộ trình') ||
    combined.includes('luyện') ||
    combined.includes('chấm bài') ||
    combined.includes('lỗ hổng') ||
    combined.includes('chuyên đề') ||
    combined.includes('practice') ||
    combined.includes('exam')
  ) {
    return 'LEARNING';
  }
  return 'SYSTEM';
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
  const link = n.link ? String(n.link) : undefined;
  const rawCategory = typeof n.category === 'string' ? (n.category as NotificationCategory) : undefined;

  const rawTargetRole =
    typeof n.targetRole === 'string'
      ? (n.targetRole.toUpperCase() as AppNotificationItem['targetRole'])
      : isAdminOnlyNotification({
            id: String(n.id || ''),
            title,
            link,
          })
        ? 'ADMIN'
        : undefined;

  return {
    id: String(n.id || `notif-${Date.now()}`),
    userId: n.user_id ? String(n.user_id) : n.userId ? String(n.userId) : undefined,
    targetRole: rawTargetRole,
    type: normalizeNotificationType(rawType),
    rawType,
    category: rawCategory || inferNotificationCategory({ rawType, title, message: textBody, link }),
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
    return {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(userId ? { 'x-user-id': String(userId) } : {}),
    };
  } catch {
    return {};
  }
}

function getDedupeSignature(item: { title?: string; message?: string; description?: string }): string {
  const t = String(item.title || '').trim().toLowerCase();
  const b = String(item.message ?? item.description ?? '').trim().toLowerCase();
  return `${t}::${b}`;
}

function deduplicateNotifications(list: AppNotificationItem[]): AppNotificationItem[] {
  const seenIds = new Set<string>();
  const seenRecentSig = new Map<string, number>();
  const result: AppNotificationItem[] = [];

  for (const item of list) {
    if (seenIds.has(item.id)) continue;
    const sig = getDedupeSignature(item);
    const ts = new Date(item.createdAt || item.created_at || 0).getTime() || 0;
    const prevTs = seenRecentSig.get(sig);
    // Loại bỏ bản ghi trùng nội dung tuyệt đối trong vòng 5 phút (tránh lặp toast + remote)
    if (prevTs !== undefined && Math.abs(prevTs - ts) <= 5 * 60 * 1000) {
      continue;
    }
    seenIds.add(item.id);
    seenRecentSig.set(sig, ts);
    result.push(item);
  }
  return result;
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

interface NotificationsState {
  items: AppNotificationItem[];
  hydrated: boolean;
  isSyncing: boolean;
  hydrate: () => void;
  rehydrateFromStorage: () => void;
  syncFromBackend: () => Promise<void>;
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
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  removeNotification: (id: string) => void;
  clearAll: () => void;
}

export const useNotificationsStore = create<NotificationsState>((set, get) => ({
  items: [],
  hydrated: false,
  isSyncing: false,

  hydrate: () => {
    if (!get().hydrated) {
      const initial = readInitialNotifications();
      set({ items: initial, hydrated: true });
    }
  },

  rehydrateFromStorage: () => {
    const latest = readInitialNotifications();
    set({ items: latest, hydrated: true });
  },

  syncFromBackend: async () => {
    if (typeof window === 'undefined' || get().isSyncing) return;
    const { isAuthenticated, isAdmin } = getCurrentAuthMeta();
    if (!isAuthenticated) {
      set({ items: [], hydrated: true, isSyncing: false });
      return;
    }

    set({ isSyncing: true });
    try {
      const res = await fetch('/api/v1/notifications?limit=40', {
        method: 'GET',
        headers: getAuthHeaders(),
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) return;
      const json = await res.json();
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
      const hasNewForumReportNotification =
        isAdmin &&
        syncedRemote.some(
          (it) =>
            !existingIds.has(it.id) &&
            (Boolean(it.link?.includes('/admin/forum')) ||
              it.title.toLowerCase().includes('báo cáo vi phạm'))
        );

      const merged = deduplicateNotifications(
        [...syncedRemote, ...localCandidates].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      ).slice(0, MAX_ITEMS);

      persistNotifications(merged);
      set({ items: merged, hydrated: true });

      if (hasNewForumReportNotification && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('schoolify:forum-reports-updated'));
      }
    } catch {
      // ignore offline
    } finally {
      set({ isSyncing: false });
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
    const nowIso = new Date().toISOString();

    set((state) => {
      if (state.items.some((it) => it.id === id)) {
        return state;
      }
      const newItem: AppNotificationItem = {
        id,
        userId,
        targetRole,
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
