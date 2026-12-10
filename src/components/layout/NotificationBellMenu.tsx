'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import {
  Bell,
  BellOff,
  CheckCheck,
  Trash2,
  CheckCircle2,
  Info,
  AlertTriangle,
  AlertCircle,
  BookOpen,
  Sparkles,
  MessageSquare,
  RefreshCw,
  Search,
  Maximize2,
  ExternalLink,
  MoreVertical,
  Flag,
  Send,
} from 'lucide-react';
import { useSonner, toast } from 'sonner';
import {
  useNotificationsStore,
  isAdminOnlyNotification,
  NOTIFICATION_CATEGORY_META,
  resolveNotificationLink,
  type AppNotificationItem,
  type AppNotificationType,
  type NotificationCategory,
} from '@/store/notifications.store';
import { useAuthStore } from '@/store/auth.store';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { TiaSangIcon, NgocIcon } from '@/components/ui/point-icons';
import { cn } from '@/lib/utils';

const REPORT_ISSUE_PRESETS = [
  'Nhấn vào thông báo bị chuyển sai trang / mục',
  'Nội dung thông báo bị lặp hoặc sai số liệu',
  'Thông báo hiển thị sai danh mục hoặc lỗi giao diện',
  'Sự cố khác liên quan tới thông báo này',
];

function extractSonnerText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (typeof value === 'function') {
    try {
      const res = (value as () => unknown)();
      return typeof res === 'string' || typeof res === 'number' ? String(res) : '';
    } catch {
      return '';
    }
  }
  return '';
}

function mapSonnerType(raw?: string): AppNotificationType {
  if (raw === 'success') return 'success';
  if (raw === 'warning') return 'warning';
  if (raw === 'error') return 'error';
  return 'info';
}

function formatRelativeTime(iso: string): string {
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return 'Vừa xong';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} giờ trước`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay} ngày trước`;
}

/**
 * Kiểm tra xem toast của Sonner có phải là lỗi nhập liệu form tạm thời hoặc thao tác phản hồi UI nội bộ hay không
 * để tránh làm rác hoặc trùng lặp trong Trung tâm Thông báo hệ thống.
 */
function isTransientValidationToast(title: string): boolean {
  const lower = title.trim().toLowerCase();
  return (
    lower.startsWith('vui lòng ') ||
    lower.startsWith('số điện thoại không hợp lệ') ||
    lower.startsWith('email không hợp lệ') ||
    lower.startsWith('mật khẩu ') ||
    lower.startsWith('chưa có thay đổi') ||
    lower.startsWith('bắt buộc nhập') ||
    lower.startsWith('chỉ quản trị viên') ||
    lower.startsWith('không đủ quyền') ||
    lower.startsWith('không tìm thấy tài khoản') ||
    lower.startsWith('đã chọn ảnh') ||
    lower.startsWith('đã tải ảnh') ||
    lower.startsWith('đã sao chép') ||
    lower.startsWith('đã gửi thông báo') ||
    lower.startsWith('đã phát thông báo') ||
    lower.startsWith('đã gửi báo cáo sự cố') ||
    lower.startsWith('đã tắt thông báo') ||
    lower.startsWith('đã bật lại thông báo') ||
    lower.startsWith('đã xóa thông báo') ||
    lower.startsWith('đã tạo xong đề mới') ||
    lower.includes('đang chuyển bạn sang phòng thi') ||
    lower.startsWith('đã cập nhật điểm thành công') ||
    lower.startsWith('đã cập nhật điểm thưởng sau bài thi') ||
    lower.startsWith('điểm danh hàng ngày thành công') ||
    lower.startsWith('đã mở khóa tài khoản') ||
    lower.startsWith('đã khóa tài khoản') ||
    lower.startsWith('hôm nay bạn đã điểm danh') ||
    lower.startsWith('bạn cần ') ||
    lower.startsWith('không thể ') ||
    lower.startsWith('lỗi ') ||
    lower.startsWith('phiên đăng nhập') ||
    lower === 'unauthorized' ||
    lower.includes('unauthorized') ||
    lower.startsWith('có lỗi xảy ra')
  );
}

/**
 * Cầu nối tự động ghi các thông báo sự kiện quan trọng phát sinh vào trung tâm thông báo Header.
 */
export function SonnerNotificationSync() {
  const { toasts } = useSonner();
  const hydrate = useNotificationsStore((s) => s.hydrate);
  const addNotification = useNotificationsStore((s) => s.addNotification);
  const seenIdsRef = React.useRef<Set<string>>(new Set());

  React.useEffect(() => {
    hydrate();
  }, [hydrate]);

  React.useEffect(() => {
    for (const t of toasts) {
      if (!t || t.type === 'loading') continue;
      const title = extractSonnerText(t.title);
      if (!title || isTransientValidationToast(title)) continue;
      const description = extractSonnerText(t.description) || undefined;
      const key = `${String(t.id)}:${title}`;
      if (seenIdsRef.current.has(key)) continue;
      seenIdsRef.current.add(key);

      addNotification({
        id: key,
        type: mapSonnerType(t.type),
        title,
        description,
        message: description,
      });
    }
  }, [toasts, addNotification]);

  return null;
}

function NotificationTypeBadge({
  type,
  category,
  title,
  message,
}: {
  type: AppNotificationItem['type'];
  category?: NotificationCategory;
  title?: string;
  message?: string;
}) {
  const combined = `${title || ''} ${message || ''}`.toLowerCase();
  const mentionsTiaSang = combined.includes('tia sáng') || combined.includes('điểm danh');
  const mentionsNgoc = combined.includes('ngọc') || combined.includes('đổi quà');

  if (type === 'error') {
    return (
      <span className="w-8 h-8 rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
        <AlertCircle className="w-4 h-4" />
      </span>
    );
  }
  if (type === 'warning') {
    return (
      <span className="w-8 h-8 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
        <AlertTriangle className="w-4 h-4" />
      </span>
    );
  }
  if (category === 'REWARD' || mentionsTiaSang || mentionsNgoc) {
    if (mentionsNgoc && !mentionsTiaSang) {
      return (
        <span className="w-8 h-8 rounded-xl bg-cyan-500/12 border border-cyan-500/20 flex items-center justify-center shrink-0">
          <NgocIcon className="w-4 h-4" flat />
        </span>
      );
    }
    if (mentionsTiaSang && !mentionsNgoc) {
      return (
        <span className="w-8 h-8 rounded-xl bg-amber-500/12 border border-amber-500/20 flex items-center justify-center shrink-0">
          <TiaSangIcon className="w-4 h-4" flat />
        </span>
      );
    }
    if (mentionsTiaSang && mentionsNgoc) {
      return (
        <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500/15 to-cyan-500/15 border border-cyan-500/20 flex items-center justify-center shrink-0">
          <TiaSangIcon className="w-3.5 h-3.5 -mr-0.5" flat />
          <NgocIcon className="w-3.5 h-3.5" flat />
        </span>
      );
    }
    return (
      <span className="w-8 h-8 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
        <Sparkles className="w-4 h-4" />
      </span>
    );
  }
  if (category === 'LEARNING') {
    return (
      <span className="w-8 h-8 rounded-xl bg-[#00B8DD]/12 text-[#009BBD] dark:text-[#5CE1FF] flex items-center justify-center shrink-0">
        <BookOpen className="w-4 h-4" />
      </span>
    );
  }
  if (category === 'COMMUNITY') {
    return (
      <span className="w-8 h-8 rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
        <MessageSquare className="w-4 h-4" />
      </span>
    );
  }

  if (type === 'success') {
    return (
      <span className="w-8 h-8 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
        <CheckCircle2 className="w-4 h-4" />
      </span>
    );
  }
  return (
    <span className="w-8 h-8 rounded-xl bg-[#00B8DD]/12 text-[#009BBD] dark:text-[#5CE1FF] flex items-center justify-center shrink-0">
      <Info className="w-4 h-4" />
    </span>
  );
}

function getCategoryMeta(cat?: string): {
  label: string;
  muteLabel: string;
  badgeClass: string;
  category: NotificationCategory;
} {
  if (cat && cat in NOTIFICATION_CATEGORY_META) {
    const validCat = cat as NotificationCategory;
    return { ...NOTIFICATION_CATEGORY_META[validCat], category: validCat };
  }
  return { ...NOTIFICATION_CATEGORY_META.SYSTEM, category: 'SYSTEM' };
}

/**
 * Menu 3 chấm cuối mỗi thông báo:
 * 1. Xóa thông báo này
 * 2. Tắt thông báo về <nhóm liên quan>
 * 3. Báo cáo sự cố cho đội ngũ phụ trách thông báo
 */
function NotificationActionMenu({
  item,
  isOpen,
  onToggle,
  onClose,
  onDelete,
  onMuteCategory,
  onReport,
}: {
  item: AppNotificationItem;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onDelete: () => void;
  onMuteCategory: (cat: NotificationCategory) => void;
  onReport: () => void;
}) {
  const catMeta = getCategoryMeta(item.category);
  const category = catMeta.category;
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const [coords, setCoords] = React.useState<{ top: number; left: number; openUpward: boolean } | null>(null);

  React.useLayoutEffect(() => {
    if (!isOpen || !triggerRef.current || typeof window === 'undefined') return;
    const updatePosition = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const menuWidth = 256;
      const estimatedHeight = 164;
      const openUpward = rect.bottom + estimatedHeight + 12 > window.innerHeight && rect.top > estimatedHeight;
      const rawLeft = rect.right - menuWidth;
      const left = Math.max(12, Math.min(rawLeft, window.innerWidth - menuWidth - 12));
      const top = openUpward ? Math.max(12, rect.top - 6) : Math.min(window.innerHeight - 12, rect.bottom + 6);
      setCoords({ top, left, openUpward });
    };

    updatePosition();
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (triggerRef.current?.contains(target)) return;
      if (target?.closest?.('[data-notif-action-menu]')) return;
      onClose();
    };
    const handleScrollOrResize = () => onClose();

    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [isOpen, onClose]);

  const menuPortal =
    isOpen && coords && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="menu"
            data-notif-action-menu="true"
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              transform: coords.openUpward ? 'translateY(-100%)' : undefined,
            }}
            className="w-64 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-900/15 dark:shadow-black/60 p-1.5 z-[1005] text-left"
          >
            <button
              type="button"
              role="menuitem"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
                onDelete();
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer text-left"
            >
              <Trash2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>Xóa thông báo này</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
                onMuteCategory(category);
              }}
              className="w-full flex items-start gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer text-left"
            >
              <BellOff className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
              <span className="leading-snug">{catMeta.muteLabel}</span>
            </button>

            <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

            <button
              type="button"
              role="menuitem"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
                onReport();
              }}
              className="w-full flex items-start gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer text-left"
            >
              <Flag className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span className="leading-snug">Báo cáo sự cố cho đội ngũ phụ trách</span>
            </button>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
      <button
        ref={triggerRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        aria-label="Tùy chọn thông báo"
        aria-expanded={isOpen}
        title="Tùy chọn thông báo"
        className={cn(
          'w-7 h-7 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer',
          isOpen
            ? 'bg-[#00B8DD]/12 text-[#007D99] dark:text-[#00B8DD]'
            : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800'
        )}
      >
        <MoreVertical className="w-4 h-4" />
      </button>
      {menuPortal}
    </div>
  );
}

type FilterTabId = 'ALL' | 'UNREAD' | 'LEARNING' | 'REWARD' | 'COMMUNITY' | 'SYSTEM';

const emptySubscribe = () => () => {};

export function NotificationBellMenu() {
  const router = useRouter();
  const [isOpen, setIsOpen] = React.useState(false);
  const [isCenterModalOpen, setIsCenterModalOpen] = React.useState(false);
  const [centerSearchQuery, setCenterSearchQuery] = React.useState('');
  const [centerCategoryFilter, setCenterCategoryFilter] = React.useState<FilterTabId>('ALL');
  const [openMenuId, setOpenMenuId] = React.useState<string | null>(null);

  // Modal Báo cáo sự cố thông báo
  const [reportTarget, setReportTarget] = React.useState<AppNotificationItem | null>(null);
  const [reportIssueType, setReportIssueType] = React.useState<string>(REPORT_ISSUE_PRESETS[0]);
  const [reportDetails, setReportDetails] = React.useState<string>('');
  const [isSubmittingReport, setIsSubmittingReport] = React.useState<boolean>(false);

  const isMounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [activeTab, setActiveTab] = React.useState<FilterTabId>('ALL');
  const containerRef = React.useRef<HTMLDivElement>(null);

  const { isAuthenticated, user, currentRole } = useAuthStore();
  const normalizedRole = String(user?.role || currentRole || '').toUpperCase();
  const isAdminUser =
    isAuthenticated && (normalizedRole === 'SUPER_ADMIN' || normalizedRole === 'ADMIN');

  const rawItems = useNotificationsStore((s) => s.items);
  const mutedCategories = useNotificationsStore((s) => s.mutedCategories);
  const items = React.useMemo(() => {
    if (!isAuthenticated) return [];
    return rawItems.filter((it) => isAdminUser || !isAdminOnlyNotification(it));
  }, [rawItems, isAuthenticated, isAdminUser]);

  const isSyncing = useNotificationsStore((s) => s.isSyncing);
  const hydrate = useNotificationsStore((s) => s.hydrate);
  const rehydrateFromStorage = useNotificationsStore((s) => s.rehydrateFromStorage);
  const syncFromBackend = useNotificationsStore((s) => s.syncFromBackend);
  const muteCategory = useNotificationsStore((s) => s.muteCategory);
  const unmuteCategory = useNotificationsStore((s) => s.unmuteCategory);
  const reportNotificationIssue = useNotificationsStore((s) => s.reportNotificationIssue);
  const markAsRead = useNotificationsStore((s) => s.markAsRead);
  const markAllAsRead = useNotificationsStore((s) => s.markAllAsRead);
  const removeNotification = useNotificationsStore((s) => s.removeNotification);
  const clearAll = useNotificationsStore((s) => s.clearAll);

  const handleItemClick = (item: AppNotificationItem) => {
    markAsRead(item.id);
    setOpenMenuId(null);
    setIsOpen(false);
    setIsCenterModalOpen(false);
    const destination = resolveNotificationLink(item, isAdminUser);

    if (typeof window !== 'undefined') {
      try {
        const url = new URL(destination, window.location.origin);
        const postSlug =
          url.searchParams.get('post') ||
          (url.pathname.startsWith('/forum/') ? url.pathname.replace('/forum/', '') : null);

        if (postSlug && window.location.pathname === '/forum') {
          if (url.hash) {
            window.location.hash = url.hash;
          }
          window.dispatchEvent(
            new CustomEvent('schoolify:open-forum-post', {
              detail: { postSlug, hash: url.hash },
            })
          );
        }

        if (url.pathname === '/admin/forum') {
          const targetTab = url.searchParams.get('tab') || 'REPORTS';
          const reportId = url.searchParams.get('reportId') || undefined;
          if (targetTab === 'REPORTS' || targetTab === 'POSTS') {
            window.dispatchEvent(
              new CustomEvent('schoolify:admin-forum-open-tab', {
                detail: { tab: targetTab, reportId },
              })
            );
          }
        }
      } catch {}
    }

    router.push(destination);
  };

  const handleMuteCategoryAction = async (category: NotificationCategory) => {
    const label = NOTIFICATION_CATEGORY_META[category]?.label || category;
    await muteCategory(category);
    toast.success(`Đã tắt thông báo nhóm "${label}"`, {
      description: 'Bạn có thể bật lại bất kỳ lúc nào trong bảng Thông báo.',
    });
  };

  const handleUnmuteCategoryAction = async (category: NotificationCategory) => {
    const label = NOTIFICATION_CATEGORY_META[category]?.label || category;
    await unmuteCategory(category);
    toast.success(`Đã bật lại thông báo nhóm "${label}"`);
  };

  const openReportDialog = (item: AppNotificationItem) => {
    setIsOpen(false);
    setOpenMenuId(null);
    setReportTarget(item);
    setReportIssueType(REPORT_ISSUE_PRESETS[0]);
    setReportDetails('');
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    setIsSubmittingReport(true);
    try {
      const catMeta = getCategoryMeta(reportTarget.category);
      const result = await reportNotificationIssue({
        notificationId: reportTarget.id,
        notificationTitle: reportTarget.title,
        notificationMessage: reportTarget.message || reportTarget.description,
        notificationCategory: catMeta.category,
        issueType: reportIssueType,
        details: reportDetails.trim(),
      });
      if (result.ok) {
        toast.success('Đã gửi báo cáo sự cố thông báo!', {
          description: result.message,
        });
        setReportTarget(null);
      } else {
        toast.error('Gửi báo cáo sự cố thất bại', {
          description: result.message,
        });
      }
    } finally {
      setIsSubmittingReport(false);
    }
  };

  React.useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Đồng bộ từ Backend khi đăng nhập / đổi tài khoản, tự động cập nhật thông báo Admin khi có báo cáo mới & poll mỗi 30s
  React.useEffect(() => {
    if (!isMounted) return;
    if (!isAuthenticated) {
      useNotificationsStore.setState({ items: [] });
      return;
    }
    rehydrateFromStorage();
    syncFromBackend();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'schoolify_notifications_v1') {
        rehydrateFromStorage();
      } else if (
        isAdminUser &&
        (e.key === 'schoolify_admin_notifications_v1' || e.key === 'schoolify_forum_reports_v1')
      ) {
        rehydrateFromStorage();
        syncFromBackend();
      }
    };

    const handleAdminReportsUpdated = () => {
      if (!isAdminUser) return;
      rehydrateFromStorage();
      syncFromBackend();
    };

    let visSyncTimer: number | null = null;
    const isHomepageScrolling = () =>
      Boolean((window as unknown as { __hpScrolling?: boolean }).__hpScrolling);

    const handleVisibility = () => {
      if (visSyncTimer !== null) {
        window.clearTimeout(visSyncTimer);
        visSyncTimer = null;
      }
      if (document.visibilityState === 'visible') {
        // Debounce tab-return sync so returning to homepage and clicking Auto-Scroll
        // never triggers network + localStorage + Navbar re-render churn on frame 1
        visSyncTimer = window.setTimeout(() => {
          visSyncTimer = null;
          if (document.visibilityState !== 'visible' || isHomepageScrolling()) return;
          rehydrateFromStorage();
          syncFromBackend({ silent: true });
        }, 1800);
      }
    };

    window.addEventListener('storage', handleStorage);
    if (isAdminUser) {
      window.addEventListener('schoolify:admin-notifications-updated', handleAdminReportsUpdated);
      window.addEventListener('schoolify:forum-reports-updated', handleAdminReportsUpdated);
    }
    document.addEventListener('visibilitychange', handleVisibility);

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible' && !isHomepageScrolling()) {
        syncFromBackend({ silent: true });
      }
    }, 30000);

    return () => {
      if (visSyncTimer !== null) {
        window.clearTimeout(visSyncTimer);
      }
      window.clearInterval(interval);
      window.removeEventListener('storage', handleStorage);
      if (isAdminUser) {
        window.removeEventListener(
          'schoolify:admin-notifications-updated',
          handleAdminReportsUpdated
        );
        window.removeEventListener('schoolify:forum-reports-updated', handleAdminReportsUpdated);
      }
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isMounted, isAuthenticated, user?.id, isAdminUser, syncFromBackend, rehydrateFromStorage]);

  React.useEffect(() => {
    if (!isOpen || !isAuthenticated) return;
    syncFromBackend();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('tokens-updated', { detail: { refreshFromBackend: true } }));
    }
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.('[data-notif-action-menu]')) return;
      if (containerRef.current && !containerRef.current.contains(target)) {
        setIsOpen(false);
        setOpenMenuId(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenuId(null);
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, isAuthenticated, syncFromBackend]);

  // Lọc bỏ các nhóm thông báo người dùng đã chủ động tắt (vẫn giữ lỗi, cảnh báo kiểm duyệt và báo cáo Admin)
  const visibleItems = React.useMemo(() => {
    if (mutedCategories.length === 0) return items;
    const mutedSet = new Set(mutedCategories);
    return items.filter(
      (it) =>
        it.type === 'error' ||
        it.type === 'warning' ||
        isAdminOnlyNotification(it) ||
        !mutedSet.has(getCategoryMeta(it.category).category)
    );
  }, [items, mutedCategories]);

  const unreadCount = isMounted ? visibleItems.filter((it) => !it.read).length : 0;

  const filteredItems = React.useMemo(() => {
    switch (activeTab) {
      case 'UNREAD':
        return visibleItems.filter((it) => !it.read);
      case 'LEARNING':
        return visibleItems.filter((it) => it.category === 'LEARNING');
      case 'REWARD':
        return visibleItems.filter((it) => it.category === 'REWARD');
      default:
        return visibleItems;
    }
  }, [visibleItems, activeTab]);

  const filterTabs: Array<{ id: FilterTabId; label: string; count?: number }> = [
    { id: 'ALL', label: 'Tất cả', count: visibleItems.length },
    { id: 'UNREAD', label: 'Chưa đọc', count: unreadCount },
    { id: 'LEARNING', label: 'Học tập' },
    { id: 'REWARD', label: 'Điểm & Quà' },
  ];

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpenMenuId(null);
          setIsOpen((prev) => !prev);
        }}
        data-testid="navbar-notification-bell"
        aria-label={`Thông báo${unreadCount > 0 ? ` (${unreadCount} chưa đọc)` : ''}`}
        aria-expanded={isOpen}
        className={cn(
          'relative inline-flex h-9 w-9 items-center justify-center rounded-full border transition-all cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B8DD]',
          isOpen
            ? 'bg-[#00B8DD]/10 border-[#00B8DD]/45 text-[#009BBD] dark:text-[#5CE1FF]'
            : 'bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 shadow-xs'
        )}
        title="Thông báo hệ thống"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span
            data-testid="navbar-notification-badge"
            className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold leading-none inline-flex items-center justify-center ring-2 ring-white dark:ring-slate-950 tabular-nums"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Danh sách thông báo"
          data-testid="navbar-notification-dropdown"
          data-lenis-prevent=""
          data-lenis-prevent-wheel=""
          data-lenis-prevent-touch=""
          className="fixed inset-x-3 top-[68px] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[400px] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xl shadow-slate-900/15 dark:shadow-black/60 z-[999] overflow-hidden text-slate-800 dark:text-slate-100"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900/80">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900 dark:text-white">Thông báo</span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#00B8DD]/15 text-[#009BBD] dark:text-[#5CE1FF] tabular-nums">
                  {unreadCount} mới
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => syncFromBackend()}
                disabled={isSyncing}
                title="Đồng bộ thông báo mới"
                className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-[#00B8DD] hover:bg-[#00B8DD]/10 transition-colors cursor-pointer"
              >
                <RefreshCw className={cn('w-3.5 h-3.5', isSyncing && 'animate-spin text-[#00B8DD]')} />
              </button>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-[#009BBD] dark:text-[#5CE1FF] hover:bg-[#00B8DD]/10 transition-colors cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Đọc tất cả</span>
                </button>
              )}
              {visibleItems.length > 0 && (
                <button
                  type="button"
                  onClick={clearAll}
                  aria-label="Xóa tất cả thông báo"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa hết</span>
                </button>
              )}
            </div>
          </div>

          {/* Filter Tabs (Tất cả / Chưa đọc / Học tập / Điểm & Quà) */}
          <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-1 bg-white dark:bg-slate-900 overflow-x-auto no-scrollbar">
            {filterTabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    setActiveTab(tab.id);
                  }}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-all cursor-pointer shrink-0',
                    active
                      ? 'bg-[#00B8DD] text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  )}
                >
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && tab.count > 0 && (
                    <span
                      className={cn(
                        'px-1.5 py-0.2 rounded-full text-[10px] font-bold tabular-nums',
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      )}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Dải báo nhóm thông báo đang tắt (nếu có) -> cho phép bật lại 1 chạm */}
          {mutedCategories.length > 0 && (
            <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-950/80 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="inline-flex items-center gap-1 text-slate-500 font-medium">
                <BellOff className="w-3 h-3 text-amber-500" />
                Đang tắt:
              </span>
              {mutedCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => void handleUnmuteCategoryAction(cat)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#00B8DD] hover:text-[#007D99] transition-colors cursor-pointer"
                  title="Bấm để bật lại nhóm thông báo này"
                >
                  <span>{NOTIFICATION_CATEGORY_META[cat]?.label || cat}</span>
                  <span className="text-[#00B8DD] font-bold">Bật lại</span>
                </button>
              ))}
            </div>
          )}

          {/* Notification Items List */}
          <div
            data-lenis-prevent=""
            data-lenis-prevent-wheel=""
            data-lenis-prevent-touch=""
            onWheel={(e) => e.stopPropagation()}
            className="max-h-[min(390px,62dvh)] overflow-y-auto overscroll-contain divide-y divide-slate-100 dark:divide-slate-800/80"
          >
            {filteredItems.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center">
                  <Bell className="w-5 h-5" />
                </div>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {activeTab === 'UNREAD'
                    ? 'Bạn đã đọc hết mọi thông báo'
                    : 'Chưa có thông báo nào trong mục này'}
                </p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  Các thông báo về kết quả làm bài, Tia Sáng và lộ trình sẽ xuất hiện tại đây.
                </p>
              </div>
            ) : (
              filteredItems.map((item) => {
                const bodyText = item.message || item.description;
                const catMeta = getCategoryMeta(item.category);
                const menuKey = `drop:${item.id}`;

                return (
                  <div
                    key={item.id}
                    className={cn(
                      'group relative w-full text-left px-3.5 py-3 flex items-start gap-2.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60',
                      !item.read && 'bg-[#00B8DD]/[0.04] dark:bg-[#00B8DD]/[0.07]'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => handleItemClick(item)}
                      className="flex items-start gap-3 flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <NotificationTypeBadge
                        type={item.type}
                        category={catMeta.category}
                        title={item.title}
                        message={bodyText}
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <p
                            className={cn(
                              'text-xs leading-snug break-words',
                              !item.read
                                ? 'font-bold text-slate-900 dark:text-white'
                                : 'font-medium text-slate-700 dark:text-slate-300'
                            )}
                          >
                            {item.title}
                          </p>
                          {!item.read && (
                            <span className="w-2 h-2 rounded-full bg-[#00B8DD] shrink-0 mt-1" />
                          )}
                        </div>

                        {bodyText && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed break-words">
                            {bodyText}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <span
                            className={cn(
                              'px-1.5 py-0.5 rounded-md text-[10px] font-semibold',
                              catMeta.badgeClass
                            )}
                          >
                            {catMeta.label}
                          </span>
                          <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
                            {formatRelativeTime(item.createdAt || item.created_at || '')}
                          </span>
                        </div>
                      </div>
                    </button>

                    {/* Dấu 3 chấm tùy chọn cuối mỗi thông báo */}
                    <NotificationActionMenu
                      item={item}
                      isOpen={openMenuId === menuKey}
                      onToggle={() => setOpenMenuId((prev) => (prev === menuKey ? null : menuKey))}
                      onClose={() => setOpenMenuId(null)}
                      onDelete={() => {
                        removeNotification(item.id);
                        toast.success('Đã xóa thông báo này');
                      }}
                      onMuteCategory={(cat) => void handleMuteCategoryAction(cat)}
                      onReport={() => openReportDialog(item)}
                    />
                  </div>
                );
              })
            )}
          </div>

          {/* Footer: Mở Trung Tâm Thông Báo (Xem tất cả & Tìm kiếm) */}
          <div className="px-3.5 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 flex items-center justify-between">
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              Tổng cộng {visibleItems.length} thông báo
            </span>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setOpenMenuId(null);
                setIsCenterModalOpen(true);
                if (isAuthenticated) {
                  syncFromBackend();
                }
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#00B8DD] hover:text-[#009BBD] transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Mở Trung Tâm Thông Báo</span>
            </button>
          </div>
        </div>
      )}

      {/* ── MODAL TRUNG TÂM THÔNG BÁO (PORTAL RA BODY, CUỘN MƯỢT & KHÔNG LỖI CẮT KHUNG) ── */}
      <Dialog
        isOpen={isCenterModalOpen}
        onClose={() => {
          setOpenMenuId(null);
          setIsCenterModalOpen(false);
        }}
        maxWidth="2xl"
        containerClassName="z-[999]"
        className="h-[85dvh] sm:h-[82dvh] max-h-[760px]"
        bodyClassName="flex flex-col overflow-hidden pr-0 pt-3.5 pb-0"
        title={
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#00B8DD]/10 text-[#00B8DD] border border-[#00B8DD]/25 inline-flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </span>
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span>Trung Tâm Thông Báo</span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#00B8DD]/12 text-[#007D99] dark:text-[#5CE1FF] tabular-nums">
                  {unreadCount} chưa đọc
                </span>
              )}
            </div>
          </div>
        }
        description="Nhấn vào bất kỳ thông báo nào để mở đúng mục tương ứng, hoặc bấm dấu 3 chấm để xóa, tắt loại thông báo hay báo cáo sự cố."
      >
        {(() => {
          const q = centerSearchQuery.trim().toLowerCase();
          const filteredCenterList = visibleItems.filter((it) => {
            if (centerCategoryFilter === 'UNREAD' && it.read) return false;
            if (
              centerCategoryFilter !== 'ALL' &&
              centerCategoryFilter !== 'UNREAD' &&
              (it.category || 'SYSTEM') !== centerCategoryFilter
            ) {
              return false;
            }
            if (q) {
              const matchTitle = it.title.toLowerCase().includes(q);
              const matchBody = (it.message || it.description || '')
                .toLowerCase()
                .includes(q);
              if (!matchTitle && !matchBody) return false;
            }
            return true;
          });

          const hasCenterFilter = centerSearchQuery.trim() !== '' || centerCategoryFilter !== 'ALL';

          const centerTabs: Array<{ id: FilterTabId; label: string; count?: number }> = [
            { id: 'ALL', label: 'Tất cả', count: visibleItems.length },
            { id: 'UNREAD', label: 'Chưa đọc', count: unreadCount },
            { id: 'LEARNING', label: 'Học tập' },
            { id: 'REWARD', label: 'Điểm & Quà' },
            { id: 'COMMUNITY', label: 'Diễn đàn' },
            { id: 'SYSTEM', label: 'Hệ thống' },
          ];

          return (
            <div className="flex flex-col flex-1 min-h-0 gap-3">
              {/* Khu vực ghim cố định phía trên: Tìm kiếm + Hành động + Tabs */}
              <div className="shrink-0 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Input
                      placeholder="Tìm kiếm thông báo theo tiêu đề hoặc nội dung..."
                      value={centerSearchQuery}
                      onChange={(e) => setCenterSearchQuery(e.target.value)}
                      leftIcon={<Search className="w-4 h-4 text-[#00B8DD]" />}
                      className="h-9 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:bg-white dark:focus:bg-slate-950 focus:border-[#00B8DD]"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => syncFromBackend()}
                      disabled={isSyncing}
                      title="Đồng bộ thông báo mới"
                      className="h-9 px-2.5 rounded-xl text-xs border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-[#00B8DD]/60 hover:text-[#00B8DD] cursor-pointer"
                    >
                      <RefreshCw className={cn('w-3.5 h-3.5', isSyncing && 'animate-spin text-[#00B8DD]')} />
                    </Button>
                    {unreadCount > 0 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={markAllAsRead}
                        className="h-9 px-3 rounded-xl text-xs font-semibold gap-1.5 border-[#00B8DD]/35 text-[#007D99] dark:text-[#00B8DD] hover:bg-[#00B8DD]/10 cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>Đọc tất cả</span>
                      </Button>
                    )}
                    {visibleItems.length > 0 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={clearAll}
                        className="h-9 px-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa hết</span>
                      </Button>
                    )}
                  </div>
                </div>

                {/* Thanh lọc chuyên mục (cuộn ngang mượt trên mobile) */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                  {centerTabs.map((tab) => {
                    const active = centerCategoryFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setOpenMenuId(null);
                          setCenterCategoryFilter(tab.id);
                        }}
                        className={cn(
                          'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0',
                          active
                            ? 'bg-[#00B8DD] text-white shadow-xs'
                            : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-800 hover:border-[#00B8DD]/50 hover:text-slate-900 dark:hover:text-white'
                        )}
                      >
                        <span>{tab.label}</span>
                        {typeof tab.count === 'number' && tab.count > 0 && (
                          <span
                            className={cn(
                              'px-1.5 py-0.2 rounded-full text-[10px] font-bold tabular-nums',
                              active
                                ? 'bg-white/20 text-white'
                                : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                            )}
                          >
                            {tab.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Thanh bật lại các nhóm thông báo đang tắt */}
                {mutedCategories.length > 0 && (
                  <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 text-slate-500 font-medium">
                      <BellOff className="w-3.5 h-3.5 text-amber-500" />
                      Đang tắt thông báo:
                    </span>
                    {mutedCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => void handleUnmuteCategoryAction(cat)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#00B8DD] transition-colors cursor-pointer"
                      >
                        <span>{NOTIFICATION_CATEGORY_META[cat]?.label || cat}</span>
                        <span className="text-[#00B8DD] font-bold">Bật lại</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Vùng danh sách cuộn độc lập duy nhất (overscroll-contain, flex-1 min-h-0) */}
              <div
                data-lenis-prevent=""
                data-lenis-prevent-wheel=""
                data-lenis-prevent-touch=""
                onWheel={(e) => e.stopPropagation()}
                className="flex-1 min-h-0 overflow-y-auto overscroll-contain divide-y divide-slate-100 dark:divide-slate-800/80 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950"
              >
                {filteredCenterList.length === 0 ? (
                  <div className="py-14 px-4 text-center space-y-2.5">
                    <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-900 text-slate-400 mx-auto flex items-center justify-center">
                      <Bell className="w-5 h-5" />
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300">
                      {centerCategoryFilter === 'UNREAD'
                        ? 'Bạn đã đọc hết mọi thông báo'
                        : 'Không tìm thấy thông báo nào phù hợp'}
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                      {hasCenterFilter
                        ? 'Thử xóa từ khóa tìm kiếm hoặc chuyển về mục Tất cả.'
                        : 'Các thông báo về kết quả làm bài, Tia Sáng và lộ trình sẽ xuất hiện tại đây.'}
                    </p>
                    {hasCenterFilter && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setCenterSearchQuery('');
                          setCenterCategoryFilter('ALL');
                        }}
                        className="h-8 px-3 rounded-xl text-xs font-semibold text-[#007D99] dark:text-[#00B8DD] border-[#00B8DD]/40 hover:bg-[#00B8DD]/10 cursor-pointer"
                      >
                        Xem tất cả thông báo
                      </Button>
                    )}
                  </div>
                ) : (
                  filteredCenterList.map((item) => {
                    const bodyText = item.message || item.description;
                    const catMeta = getCategoryMeta(item.category);
                    const menuKey = `center:${item.id}`;

                    return (
                      <div
                        key={item.id}
                        className={cn(
                          'p-3.5 sm:p-4 flex items-start justify-between gap-3 transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-900/70',
                          !item.read && 'bg-[#00B8DD]/[0.04] dark:bg-[#00B8DD]/[0.07]'
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => handleItemClick(item)}
                          className="flex items-start gap-3 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <NotificationTypeBadge
                        type={item.type}
                        category={catMeta.category}
                        title={item.title}
                        message={bodyText}
                      />
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                              <span
                                className={cn(
                                  'px-2 py-0.5 rounded-md text-[10px] font-semibold',
                                  catMeta.badgeClass
                                )}
                              >
                                {catMeta.label}
                              </span>
                              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                                {formatRelativeTime(item.createdAt || item.created_at || '')}
                              </span>
                              {!item.read && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#00B8DD] text-white text-[9px] font-bold leading-none">
                                  MỚI
                                </span>
                              )}
                            </div>
                            <h4
                              className={cn(
                                'text-xs sm:text-sm leading-snug break-words',
                                !item.read
                                  ? 'font-bold text-slate-900 dark:text-white'
                                  : 'font-semibold text-slate-700 dark:text-slate-300'
                              )}
                            >
                              {item.title}
                            </h4>
                            {bodyText && (
                              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed break-words">
                                {bodyText}
                              </p>
                            )}
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleItemClick(item)}
                            className="h-8 px-2.5 rounded-xl text-[11px] font-semibold border-slate-200 dark:border-slate-700 hover:border-[#00B8DD] hover:text-[#00B8DD] gap-1 cursor-pointer"
                          >
                            <span className="hidden sm:inline">Mở mục</span>
                            <ExternalLink className="w-3 h-3" />
                          </Button>
                          {!item.read && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => markAsRead(item.id)}
                              className="h-8 w-8 p-0 rounded-xl text-[#00B8DD] hover:bg-[#00B8DD]/10 cursor-pointer"
                              title="Đánh dấu đã đọc"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </Button>
                          )}
                          <NotificationActionMenu
                            item={item}
                            isOpen={openMenuId === menuKey}
                            onToggle={() =>
                              setOpenMenuId((prev) => (prev === menuKey ? null : menuKey))
                            }
                            onClose={() => setOpenMenuId(null)}
                            onDelete={() => {
                              removeNotification(item.id);
                              toast.success('Đã xóa thông báo này');
                            }}
                            onMuteCategory={(cat) => void handleMuteCategoryAction(cat)}
                            onReport={() => openReportDialog(item)}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Thanh trạng thái gọn ở chân modal */}
              <div className="shrink-0 pt-2 pb-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>
                  Hiển thị <strong className="text-slate-800 dark:text-slate-200">{filteredCenterList.length}</strong> /{' '}
                  {visibleItems.length} thông báo
                </span>
                <span className="hidden sm:inline text-slate-400">
                  Nhấn vào thông báo để đi tới đúng mục liên quan
                </span>
              </div>
            </div>
          );
        })()}
      </Dialog>

      {/* ── MODAL BÁO CÁO SỰ CỐ THÔNG BÁO CHO ĐỘI NGŨ PHỤ TRÁCH ── */}
      <Dialog
        isOpen={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        maxWidth="lg"
        containerClassName="z-[1002]"
        title={
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200/80 dark:border-rose-900/50 inline-flex items-center justify-center shrink-0">
              <Flag className="w-4 h-4" />
            </span>
            <span>Báo Cáo Sự Cố Thông Báo</span>
          </div>
        }
        description="Gửi phản hồi chi tiết cho đội ngũ phụ trách thông báo Schoolify để kiểm tra và khắc phục nhanh."
      >
        {reportTarget && (
          <form onSubmit={handleSubmitReport} className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Thông báo gặp sự cố
              </span>
              <p className="font-bold text-slate-900 dark:text-white">{reportTarget.title}</p>
              {(reportTarget.message || reportTarget.description) && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {reportTarget.message || reportTarget.description}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label className="block font-bold text-slate-800 dark:text-slate-200">
                Chọn loại sự cố bạn gặp phải
              </label>
              <div className="grid grid-cols-1 gap-1.5">
                {REPORT_ISSUE_PRESETS.map((preset) => {
                  const selected = reportIssueType === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setReportIssueType(preset)}
                      className={cn(
                        'w-full text-left px-3 py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer',
                        selected
                          ? 'bg-[#00B8DD]/10 border-[#00B8DD] text-[#007D99] dark:text-[#00B8DD] font-semibold'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-[#00B8DD]/50'
                      )}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="notif-report-details"
                className="block font-bold text-slate-800 dark:text-slate-200"
              >
                Mô tả thêm (tùy chọn)
              </label>
              <textarea
                id="notif-report-details"
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Ví dụ: Bấm vào thông báo đổi quà nhưng không mở trang Túi đồ, hoặc thông báo bị gửi lặp 2 lần..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#00B8DD] focus:ring-2 focus:ring-[#00B8DD]/20"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setReportTarget(null)}
                className="h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSubmittingReport}
                className="h-9 px-4 rounded-xl text-xs font-semibold bg-[#00B8DD] hover:bg-[#009bbd] text-white gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSubmittingReport ? 'Đang gửi...' : 'Gửi báo cáo sự cố'}</span>
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}
