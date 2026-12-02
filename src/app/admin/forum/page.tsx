'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  Filter,
  Flag,
  HelpCircle,
  Lock,
  MessageSquare,
  MessagesSquare,
  Pin,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
  XCircle,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { ALL_FORUM_SEED_POSTS } from '@/data/forum-seed-posts';
import {
  forumService,
  applyModerationOverrides,
  type AdminForumReportItem,
} from '@/services/forum.service';

interface AdminForumPost {
  id: string;
  title: string;
  slug?: string;
  subject: string;
  grade: number;
  content?: string;
  author: {
    name: string;
    avatar?: string;
    role: string;
  };
  repliesCount: number;
  likesCount: number;
  viewsCount: number;
  isSolved: boolean;
  isPinned: boolean;
  isLocked: boolean;
  isHidden: boolean;
  timeAgo: string;
}

interface AdminForumReport {
  id: string;
  reporterId: string;
  reporterName: string;
  reporterRole: string;
  targetType: 'POST' | 'COMMENT';
  targetId: string;
  targetTitleOrSnippet: string;
  reason: string;
  reasonLabel: string;
  reasonLabels?: string[];
  description?: string;
  evidenceUrls?: string[];
  status: 'PENDING' | 'RESOLVED' | 'REJECTED';
  moderationAction?: string;
  adminNote?: string;
  createdAt: string;
  reportCount?: number;
  reportIds?: string[];
  reporters?: Array<{ id: string; name: string; role: string }>;
}

export default function AdminForumPage() {
  const [activeTab, setActiveTab] = React.useState<'POSTS' | 'REPORTS'>('POSTS');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [subjectFilter, setSubjectFilter] = React.useState('ALL');
  const [gradeFilter, setGradeFilter] = React.useState('ALL');
  const [statusFilter, setStatusFilter] = React.useState('ALL');
  const [reportStatusFilter, setReportStatusFilter] = React.useState<string>('PENDING');
  const [highlightedReportId, setHighlightedReportId] = React.useState<string | null>(null);
  const [previewEvidenceUrl, setPreviewEvidenceUrl] = React.useState<string | null>(null);

  // Dữ liệu quản trị bài viết: Khởi tạo với 20 câu seed chuẩn mới nhất từ Huân kèm override Ghim/Khóa/Ẩn
  const [posts, setPosts] = React.useState<AdminForumPost[]>(() =>
    ALL_FORUM_SEED_POSTS.map((p) => {
      const merged = applyModerationOverrides(p);
      return {
        id: merged.id,
        title: merged.title,
        slug: merged.slug,
        subject: merged.subject,
        grade: merged.grade,
        content: merged.content || '',
        author: merged.author,
        repliesCount: merged.repliesCount,
        likesCount: merged.likesCount,
        viewsCount: merged.viewsCount,
        isSolved: Boolean(merged.isSolved),
        isPinned: Boolean(merged.isPinned),
        isLocked: Boolean(merged.isLocked),
        isHidden: Boolean((merged as any).isHidden),
        timeAgo: merged.timeAgo,
      };
    })
  );

  // Dữ liệu quản trị báo cáo (tải trực tiếp từ Backend / đồng bộ từ Diễn đàn)
  const [reports, setReports] = React.useState<AdminForumReport[]>([]);
  const [selectedReport, setSelectedReport] = React.useState<AdminForumReport | null>(null);
  const [adminNoteInput, setAdminNoteInput] = React.useState('');
  const [actionSuccessMsg, setActionSuccessMsg] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);

  const loadAdminPosts = React.useCallback(async () => {
    try {
      const res = await forumService.getPosts({ page: 1, limit: 100 });
      if (res.items && res.items.length > 0) {
        setPosts(
          res.items.map((p) => {
            const merged = applyModerationOverrides(p);
            return {
              id: merged.id,
              title: merged.title,
              slug: merged.slug,
              subject: merged.subject,
              grade: merged.grade,
              content: merged.content || '',
              author: merged.author,
              repliesCount: merged.repliesCount,
              likesCount: merged.likesCount,
              viewsCount: merged.viewsCount,
              isSolved: Boolean(merged.isSolved),
              isPinned: Boolean(merged.isPinned),
              isLocked: Boolean(merged.isLocked),
              isHidden: Boolean((merged as any).isHidden),
              timeAgo: merged.timeAgo,
            };
          })
        );
      }
    } catch {
      // Fallback giữ nguyên 20 câu seed
    }
  }, []);

  const loadAdminReports = React.useCallback(async () => {
    try {
      const fetched: AdminForumReportItem[] = await forumService.getAdminReports();
      setReports(fetched);
      return fetched;
    } catch {
      setReports([]);
      return [] as AdminForumReportItem[];
    }
  }, []);

  const focusReportById = React.useCallback(
    async (reportId?: string) => {
      const fetched = await loadAdminReports();
      if (!reportId) {
        setReportStatusFilter('PENDING');
        return;
      }
      const matched = fetched.find(
        (r) => r.id === reportId || (r.reportIds && r.reportIds.includes(reportId))
      );
      if (matched) {
        setReportStatusFilter(matched.status);
        setHighlightedReportId(matched.id);
        setTimeout(() => {
          const el =
            document.querySelector(`[data-report-row="${CSS.escape(matched.id)}"]`) ||
            document.getElementById(`admin-report-${matched.id}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 180);
        setTimeout(() => {
          setHighlightedReportId((cur) => (cur === matched.id ? null : cur));
        }, 4500);
      } else {
        setReportStatusFilter('PENDING');
      }
    },
    [loadAdminReports]
  );

  const handleRefreshAll = React.useCallback(async () => {
    setIsLoading(true);
    try {
      await Promise.all([loadAdminPosts(), loadAdminReports()]);
    } finally {
      setIsLoading(false);
    }
  }, [loadAdminPosts, loadAdminReports]);

  // Đồng bộ tải dữ liệu bài viết & báo cáo mới nhất từ API + tự động cập nhật real-time không cần F5
  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      const reportIdParam = params.get('reportId') || undefined;
      if (tabParam === 'REPORTS' || tabParam === 'POSTS') {
        setActiveTab(tabParam);
      }
      if (tabParam === 'REPORTS' && reportIdParam) {
        void loadAdminPosts();
        void focusReportById(reportIdParam);
      } else {
        void handleRefreshAll();
      }
    } else {
      void handleRefreshAll();
    }

    const handleReportsUpdated = () => {
      void loadAdminReports();
    };

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'schoolify_forum_reports_v1') {
        void loadAdminReports();
      }
    };

    const handleOpenTab = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.tab === 'REPORTS' || detail?.tab === 'POSTS') {
        setActiveTab(detail.tab);
        if (detail.tab === 'REPORTS') {
          void focusReportById(detail.reportId);
        }
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void loadAdminReports();
      }
    };

    window.addEventListener('schoolify:forum-reports-updated', handleReportsUpdated);
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('schoolify:admin-forum-open-tab', handleOpenTab);
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    // Tự động đồng bộ báo cáo mới từ Backend mỗi 15 giây khi đang mở trang Admin
    const pollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadAdminReports();
      }
    }, 15000);

    return () => {
      window.clearInterval(pollTimer);
      window.removeEventListener('schoolify:forum-reports-updated', handleReportsUpdated);
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('schoolify:admin-forum-open-tab', handleOpenTab);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [handleRefreshAll, loadAdminPosts, loadAdminReports, focusReportById]);

  // Tải lại danh sách báo cáo mỗi khi Admin chuyển sang tab Báo cáo vi phạm
  React.useEffect(() => {
    if (activeTab === 'REPORTS') {
      void loadAdminReports();
    }
  }, [activeTab, loadAdminReports]);

  const showToast = (msg: string) => {
    setActionSuccessMsg(msg);
    setTimeout(() => setActionSuccessMsg(null), 3500);
  };

  // Thống kê 4 thẻ KPI
  const totalPosts = posts.length;
  const totalNormal = posts.filter((p) => !p.isLocked && !p.isHidden).length;
  const totalLocked = posts.filter((p) => p.isLocked).length;
  const totalPendingReports = reports.filter((r) => r.status === 'PENDING').length;
  const totalResolvedReports = reports.filter((r) => r.status === 'RESOLVED').length;
  const totalRejectedReports = reports.filter((r) => r.status === 'REJECTED').length;
  const totalHandledReports = totalResolvedReports + totalRejectedReports;

  // Lọc bài viết
  const filteredPosts = React.useMemo(() => {
    return posts.filter((p) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = p.title.toLowerCase().includes(q);
        const matchAuthor = p.author.name.toLowerCase().includes(q);
        const matchSubject = p.subject.toLowerCase().includes(q);
        if (!matchTitle && !matchAuthor && !matchSubject) return false;
      }
      if (subjectFilter !== 'ALL' && p.subject !== subjectFilter) {
        return false;
      }
      if (gradeFilter !== 'ALL' && String(p.grade) !== gradeFilter) {
        return false;
      }
      if (statusFilter === 'PINNED' && !p.isPinned) return false;
      if (statusFilter === 'LOCKED' && !p.isLocked) return false;
      if (statusFilter === 'HIDDEN' && !p.isHidden) return false;
      if (statusFilter === 'NORMAL' && (p.isLocked || p.isHidden)) return false;
      return true;
    });
  }, [posts, searchQuery, subjectFilter, gradeFilter, statusFilter]);

  // Lọc báo cáo vi phạm
  const filteredReports = React.useMemo(() => {
    return reports.filter((r) => {
      if (reportStatusFilter !== 'ALL' && r.status !== reportStatusFilter) {
        return false;
      }
      return true;
    });
  }, [reports, reportStatusFilter]);

  // Thao tác Ghim bài viết
  const handleTogglePin = async (postId: string) => {
    const post = posts.find((p) => p.id === postId);
    if (!post) return;
    const nextState = !post.isPinned;

    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, isPinned: nextState } : p))
    );

    const ok = await forumService.togglePinPost(postId, nextState, post.slug);
    if (!ok) {
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, isPinned: !nextState } : p))
      );
      showToast('Không thể cập nhật trạng thái ghim bài viết (vui lòng kiểm tra quyền quản trị).');
      return;
    }
    showToast(nextState ? '📌 Đã ghim bài viết lên đầu diễn đàn!' : 'Đã bỏ ghim bài viết.');
  };

  // Thao tác Khóa bài viết
  const handleToggleLock = async (postId: string) => {
    const post = posts.find((p) => p.id === postId);
    if (!post) return;
    const nextState = !post.isLocked;

    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, isLocked: nextState } : p))
    );

    const ok = await forumService.toggleLockPost(postId, nextState, post.slug);
    if (!ok) {
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, isLocked: !nextState } : p))
      );
      showToast('Không thể cập nhật trạng thái khóa bình luận.');
      return;
    }
    showToast(
      nextState
        ? '🔒 Đã khóa bình luận bài viết (ngăn chặn spam phản hồi).'
        : '🔓 Đã mở khóa bình luận cho bài viết.'
    );
  };

  // Thao tác Ẩn bài viết
  const handleToggleHide = async (postId: string) => {
    const post = posts.find((p) => p.id === postId);
    if (!post) return;
    const nextState = !post.isHidden;

    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, isHidden: nextState } : p))
    );

    const ok = await forumService.toggleHidePost(postId, nextState, post.slug);
    if (!ok) {
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, isHidden: !nextState } : p))
      );
      showToast('Không thể cập nhật trạng thái ẩn bài viết.');
      return;
    }
    showToast(
      nextState
        ? '👁️‍🗨️ Đã ẩn bài viết vi phạm khỏi diễn đàn công cộng.'
        : 'Đã khôi phục hiển thị bài viết công khai.'
    );
  };

  // Thao tác Duyệt 1 chạm Báo cáo vi phạm
  const handleResolveReport = async (
    reportId: string,
    status: 'RESOLVED' | 'REJECTED',
    action: string = 'NONE',
    note?: string
  ) => {
    const targetRep = reports.find((r) => r.id === reportId);
    const resolvedNote =
      note ||
      (status === 'RESOLVED'
        ? action === 'HIDE_CONTENT'
          ? 'Đã duyệt & ẩn nội dung vi phạm'
          : action === 'DELETE_CONTENT'
            ? 'Đã duyệt & xóa nội dung vi phạm'
            : 'Đã duyệt báo cáo vi phạm'
        : 'Bác bỏ báo cáo không có cơ sở');

    setReports((prev) =>
      prev.map((r) =>
        r.id === reportId
          ? {
              ...r,
              status,
              moderationAction: action,
              adminNote: resolvedNote,
            }
          : r
      )
    );

    // Nếu hành động là ẩn/xóa nội dung thì cập nhật bảng bài viết
    if (
      (action === 'HIDE_CONTENT' || action === 'DELETE_CONTENT') &&
      targetRep &&
      targetRep.targetType === 'POST'
    ) {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === targetRep.targetId || p.slug === targetRep.targetId
            ? { ...p, isHidden: true }
            : p
        )
      );
    }

    await forumService.resolveAdminReport(reportId, {
      status,
      moderationAction: action,
      adminNote: resolvedNote,
      targetType: targetRep?.targetType,
      targetId: targetRep?.targetId,
      reportIds: targetRep?.reportIds,
    });

    setSelectedReport(null);
    showToast(
      status === 'RESOLVED'
        ? `✅ Đã duyệt báo cáo & áp dụng chế tài: ${action === 'HIDE_CONTENT' ? 'Ẩn nội dung vi phạm' : action === 'DELETE_CONTENT' ? 'Xóa vĩnh viễn' : 'Cảnh báo'}`
        : '❌ Đã bác bỏ báo cáo vi phạm không có cơ sở.'
    );
  };

  // Xóa 1 lịch sử báo cáo đã xử lý (Đã giải quyết / Đã bác bỏ)
  const handleDeleteResolvedReport = async (rep: AdminForumReport) => {
    if (rep.status === 'PENDING') return;
    const confirmed = window.confirm(
      'Bạn có chắc muốn xóa lịch sử báo cáo đã xử lý này không?'
    );
    if (!confirmed) return;

    const idSet = new Set([rep.id, ...(rep.reportIds || [])]);
    setReports((prev) => prev.filter((item) => !idSet.has(item.id)));

    const res = await forumService.deleteAdminReport(rep.id, rep.reportIds);
    if (!res.ok) {
      await loadAdminReports();
      showToast(res.message || 'Không thể xóa lịch sử báo cáo này.');
      return;
    }
    showToast('🗑️ Đã xóa lịch sử báo cáo khỏi danh sách.');
  };

  // Dọn sạch toàn bộ lịch sử báo cáo đã xử lý (giữ nguyên các báo cáo đang chờ duyệt)
  const handleClearResolvedReports = async () => {
    if (totalHandledReports === 0) return;
    const confirmed = window.confirm(
      `Bạn có chắc muốn dọn sạch toàn bộ ${totalHandledReports} báo cáo đã xử lý (Đã giải quyết & Đã bác bỏ) không? Các báo cáo đang Chờ duyệt sẽ được giữ nguyên.`
    );
    if (!confirmed) return;

    setReports((prev) => prev.filter((item) => item.status === 'PENDING'));

    const res = await forumService.clearResolvedAdminReports();
    if (!res.ok) {
      await loadAdminReports();
      showToast(res.message || 'Không thể dọn lịch sử báo cáo.');
      return;
    }
    showToast(`🧹 ${res.message || 'Đã dọn sạch toàn bộ lịch sử báo cáo đã xử lý.'}`);
  };

  return (
    <div className="w-full max-w-full space-y-5 px-3 sm:px-6 py-4 overflow-hidden">
      {/* 1. Header & Nút liên kết */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-[#00B8DD]">
            <MessagesSquare className="w-6 h-6 text-[#00B8DD]" />
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Quản Trị Diễn Đàn &amp; Kiểm Duyệt
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Điều phối nội dung hỏi đáp, ghim chủ đề nổi bật, khóa bình luận và xử lý báo cáo vi phạm cộng đồng.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <button
            type="button"
            onClick={() => void handleRefreshAll()}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-[#00B8DD] hover:text-[#00B8DD] transition-all shadow-xs cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', isLoading && 'animate-spin')} />
            <span>Làm mới</span>
          </button>
          <Link
            href="/forum"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-[#00B8DD] hover:text-[#00B8DD] transition-all shadow-xs"
          >
            <span>Xem Diễn đàn công khai</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Thông báo Toast nhanh */}
      {actionSuccessMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-xs sm:text-sm font-semibold flex items-center gap-2.5 shadow-sm animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{actionSuccessMsg}</span>
        </div>
      )}

      {/* 2. Thống kê 4 thẻ KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Tổng Chủ Đề Hỏi Đáp
            </span>
            <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-[#00B8DD] flex items-center justify-center">
              <MessageSquare className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-2">
            {totalPosts}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Chủ đề thảo luận cộng đồng</p>
        </Card>

        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Trạng Thái Bình Thường
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-2">
            {totalNormal}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Đạt {totalPosts > 0 ? Math.round((totalNormal / totalPosts) * 100) : 0}% chủ đề đang hiển thị
          </p>
        </Card>

        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Đang Khóa Bình Luận
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-2">
            {totalLocked}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Tạm dừng nhận lời giải mới</p>
        </Card>

        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Báo Cáo Chờ Xử Lý
            </span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div
            className={cn(
              'text-2xl font-black mt-2',
              totalPendingReports > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'
            )}
          >
            {totalPendingReports}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Yêu cầu từ học sinh &amp; giáo viên</p>
        </Card>
      </div>

      {/* 3. Thanh Tab Điều Hướng */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('POSTS')}
          className={cn(
            'px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2',
            activeTab === 'POSTS'
              ? 'bg-white dark:bg-slate-900 text-[#00B8DD] shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          )}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Tab 1: Quản lý Chủ đề ({posts.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('REPORTS')}
          className={cn(
            'px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2',
            activeTab === 'REPORTS'
              ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          )}
        >
          <Flag className="w-4 h-4" />
          <span>Tab 2: Xử lý Báo cáo vi phạm</span>
          {totalPendingReports > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white">
              {totalPendingReports}
            </span>
          )}
        </button>
      </div>

      {/* ── TAB 1: QUẢN LÝ CHỦ ĐỀ HỎI BÀI ── */}
      {activeTab === 'POSTS' && (
        <div className="space-y-4">
          {/* Bộ lọc tìm kiếm */}
          <Card className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs space-y-3">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  type="text"
                  placeholder="Tìm kiếm chủ đề, tác giả hoặc môn học..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-10 text-xs sm:text-sm rounded-xl border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Lọc môn học */}
                <select
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value)}
                  className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer"
                >
                  <option value="ALL">Môn học: Tất cả</option>
                  <option value="Toán Học">Toán Học</option>
                  <option value="Tin Học">Tin Học</option>
                  <option value="Vật Lý">Vật Lý</option>
                  <option value="Hóa Học">Hóa Học</option>
                  <option value="Tiếng Anh">Tiếng Anh</option>
                  <option value="Sinh Học">Sinh Học</option>
                  <option value="Ngữ Văn">Ngữ Văn</option>
                  <option value="Hệ Thống">Hệ Thống (Nội Quy)</option>
                </select>

                {/* Lọc khối lớp */}
                <select
                  value={gradeFilter}
                  onChange={(e) => setGradeFilter(e.target.value)}
                  className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer"
                >
                  <option value="ALL">Khối lớp: Tất cả</option>
                  <option value="12">Lớp 12</option>
                  <option value="11">Lớp 11</option>
                  <option value="10">Lớp 10</option>
                </select>

                {/* Lọc trạng thái */}
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer"
                >
                  <option value="ALL">Trạng thái: Tất cả</option>
                  <option value="NORMAL">Bình thường</option>
                  <option value="PINNED">Đã ghim (Pin)</option>
                  <option value="LOCKED">Bị khóa bình luận (Lock)</option>
                  <option value="HIDDEN">Đã ẩn (Hidden)</option>
                </select>
              </div>
            </div>
          </Card>

          {/* Bảng danh sách bài viết */}
          <Card className="p-0 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
            {/* ── MOBILE CARD STACK (< 1024px) TỐI ƯU 375px: 0px CUỘN NGANG ── */}
            <div className="lg:hidden divide-y divide-slate-100 dark:divide-slate-800/80 w-full max-w-full overflow-hidden">
              {filteredPosts.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  Không tìm thấy chủ đề nào phù hợp với bộ lọc.
                </div>
              ) : (
                filteredPosts.map((post) => (
                  <div key={post.id} className="p-3.5 sm:p-4 space-y-3 w-full max-w-full">
                    {/* Header Thẻ Mobile */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#00B8DD]/10 text-[#007D99] dark:text-[#00B8DD]">
                            {post.subject} • Lớp {post.grade}
                          </span>
                          {post.isPinned && (
                            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400 flex items-center gap-0.5">
                              <Pin className="w-2.5 h-2.5" /> Ghim
                            </span>
                          )}
                          {post.isLocked && (
                            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-400 flex items-center gap-0.5">
                              <Lock className="w-2.5 h-2.5" /> Đã khóa
                            </span>
                          )}
                          {post.isHidden && (
                            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-500/20 text-slate-600 dark:text-slate-400">
                              Đã ẩn
                            </span>
                          )}
                          {!post.isLocked && !post.isHidden && (
                            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 flex items-center gap-0.5">
                              <ShieldCheck className="w-2.5 h-2.5" /> Bình thường
                            </span>
                          )}
                        </div>

                        <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white break-words line-clamp-2">
                          {post.title}
                        </h4>
                      </div>
                    </div>

                    {/* Metadata Mobile */}
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                      <span>Người đăng: <b>{post.author.name}</b></span>
                      <div className="flex items-center gap-2.5">
                        <span>💬 {post.repliesCount}</span>
                        <span>👍 {post.likesCount}</span>
                        <span>👁️ {post.viewsCount}</span>
                      </div>
                    </div>

                    {/* Nút hành động Mobile to bản, tiện chạm */}
                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleTogglePin(post.id)}
                        className={cn(
                          'text-[11px] font-bold py-1.5 h-auto rounded-xl flex items-center justify-center gap-1',
                          post.isPinned
                            ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-700'
                            : 'text-slate-600 dark:text-slate-400'
                        )}
                      >
                        <Pin className="w-3 h-3" />
                        <span>{post.isPinned ? 'Bỏ ghim' : 'Ghim'}</span>
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleLock(post.id)}
                        className={cn(
                          'text-[11px] font-bold py-1.5 h-auto rounded-xl flex items-center justify-center gap-1',
                          post.isLocked
                            ? 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-300 dark:border-rose-700'
                            : 'text-slate-600 dark:text-slate-400'
                        )}
                      >
                        {post.isLocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                        <span>{post.isLocked ? 'Mở khóa' : 'Khóa'}</span>
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleHide(post.id)}
                        className={cn(
                          'text-[11px] font-bold py-1.5 h-auto rounded-xl flex items-center justify-center gap-1',
                          post.isHidden
                            ? 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                            : 'text-slate-600 dark:text-slate-400'
                        )}
                      >
                        <Eye className="w-3 h-3" />
                        <span>{post.isHidden ? 'Bỏ ẩn' : 'Ẩn bài'}</span>
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* ── DESKTOP TABLE VIEW (>= 1024px) ── */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Chủ đề câu hỏi</th>
                    <th className="py-3 px-3">Môn học</th>
                    <th className="py-3 px-3">Tác giả</th>
                    <th className="py-3 px-3">Tương tác</th>
                    <th className="py-3 px-3">Trạng thái</th>
                    <th className="py-3 px-4 text-right">Thao tác kiểm duyệt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredPosts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        Không tìm thấy chủ đề nào.
                      </td>
                    </tr>
                  ) : (
                    filteredPosts.map((post) => (
                      <tr
                        key={post.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-850/50 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white max-w-xs break-words">
                          <Link
                            href={`/forum/${post.slug || post.id}`}
                            target="_blank"
                            className="hover:text-[#00B8DD] transition-colors"
                          >
                            {post.title}
                          </Link>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#00B8DD]/10 text-[#007D99] dark:text-[#00B8DD]">
                            {post.subject} (Lớp {post.grade})
                          </span>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="font-semibold text-slate-800 dark:text-slate-200">
                            {post.author.name}
                          </div>
                          <span className="text-[10px] text-slate-400">{post.author.role}</span>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap text-slate-500 text-[11px]">
                          <div>💬 {post.repliesCount} câu trả lời</div>
                          <div>👍 {post.likesCount} hữu ích</div>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-1 flex-wrap">
                            {post.isPinned && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400 flex items-center gap-0.5">
                                <Pin className="w-2.5 h-2.5" /> Ghim
                              </span>
                            )}
                            {post.isLocked && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-400 flex items-center gap-0.5">
                                <Lock className="w-2.5 h-2.5" /> Khóa
                              </span>
                            )}
                            {post.isHidden && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-500/20 text-slate-600 dark:text-slate-300">
                                Ẩn
                              </span>
                            )}
                            {!post.isLocked && !post.isHidden && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 flex items-center gap-0.5">
                                <ShieldCheck className="w-2.5 h-2.5" /> Bình thường
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleTogglePin(post.id)}
                              title={post.isPinned ? 'Bỏ ghim' : 'Ghim bài lên đầu'}
                              className={cn(
                                'p-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border',
                                post.isPinned
                                  ? 'bg-amber-500/20 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-700'
                                  : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800'
                              )}
                            >
                              <Pin className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleLock(post.id)}
                              title={post.isLocked ? 'Mở khóa bình luận' : 'Khóa bình luận'}
                              className={cn(
                                'p-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border',
                                post.isLocked
                                  ? 'bg-rose-500/20 text-rose-700 dark:text-rose-400 border-rose-300 dark:border-rose-700'
                                  : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800'
                              )}
                            >
                              {post.isLocked ? (
                                <Unlock className="w-3.5 h-3.5" />
                              ) : (
                                <Lock className="w-3.5 h-3.5" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleHide(post.id)}
                              title={post.isHidden ? 'Bỏ ẩn bài' : 'Ẩn bài viết'}
                              className={cn(
                                'p-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border',
                                post.isHidden
                                  ? 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 border-slate-400'
                                  : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800'
                              )}
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ── TAB 2: XỬ LÝ BÁO CÁO VI PHẠM (DUYỆT 1 CHẠM) ── */}
      {activeTab === 'REPORTS' && (
        <div className="space-y-4">
          {/* Bộ lọc báo cáo + Nút dọn lịch sử đã xử lý */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 text-xs w-fit">
              {[
                { id: 'PENDING', label: `Chờ duyệt (${totalPendingReports})` },
                { id: 'RESOLVED', label: `Đã giải quyết (${totalResolvedReports})` },
                { id: 'REJECTED', label: `Đã bác bỏ (${totalRejectedReports})` },
                { id: 'ALL', label: `Tất cả (${reports.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setReportStatusFilter(tab.id)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer',
                    reportStatusFilter === tab.id
                      ? 'bg-[#00B8DD] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {totalHandledReports > 0 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleClearResolvedReports}
                className="rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Dọn lịch sử đã xử lý ({totalHandledReports})</span>
              </Button>
            )}
          </div>

          {/* Danh sách báo cáo vi phạm */}
          <Card className="p-0 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
            {/* ── MOBILE CARD STACK (< 1024px) TỐI ƯU 375px: 0px CUỘN NGANG ── */}
            <div className="lg:hidden divide-y divide-slate-100 dark:divide-slate-800/80 w-full max-w-full overflow-hidden">
              {filteredReports.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  Không có báo cáo vi phạm nào trong danh mục này.
                </div>
              ) : (
                filteredReports.map((rep) => (
                  <div
                    key={rep.id}
                    id={`admin-report-${rep.id}`}
                    data-report-row={rep.id}
                    className={cn(
                      'p-3.5 sm:p-4 space-y-3 w-full max-w-full transition-colors',
                      highlightedReportId === rep.id &&
                        'bg-[#00B8DD]/10 ring-2 ring-inset ring-[#00B8DD]'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded-md text-[10px] font-bold uppercase',
                              rep.targetType === 'POST'
                                ? 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400'
                                : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                            )}
                          >
                            {rep.targetType === 'POST' ? 'Bài hỏi' : 'Bình luận'}
                          </span>

                          <span
                            className={cn(
                              'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black tabular-nums',
                              (rep.reportCount ?? 1) > 1
                                ? 'bg-rose-600 text-white shadow-xs'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                            )}
                          >
                            <Flag className="w-2.5 h-2.5" />
                            <span>{rep.reportCount ?? 1} lượt báo cáo</span>
                          </span>

                          {(rep.reasonLabels && rep.reasonLabels.length > 0
                            ? rep.reasonLabels
                            : [rep.reasonLabel]
                          ).map((label) => (
                            <span
                              key={label}
                              className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-400"
                            >
                              {label}
                            </span>
                          ))}

                          <span
                            className={cn(
                              'px-2 py-0.5 rounded-md text-[10px] font-bold',
                              rep.status === 'PENDING'
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                                : rep.status === 'RESOLVED'
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                  : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                            )}
                          >
                            {rep.status === 'PENDING'
                              ? 'Chờ duyệt'
                              : rep.status === 'RESOLVED'
                                ? 'Đã giải quyết'
                                : 'Đã bác bỏ'}
                          </span>
                        </div>

                        {/* Nội dung trích dẫn vi phạm */}
                        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 text-xs text-slate-800 dark:text-slate-200 italic break-words">
                          &ldquo;{rep.targetTitleOrSnippet}&rdquo;
                        </div>
                      </div>
                    </div>

                    {rep.description && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 break-words">
                        <b>Mô tả:</b> {rep.description}
                      </p>
                    )}

                    {rep.evidenceUrls && rep.evidenceUrls.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {rep.evidenceUrls.map((url, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setPreviewEvidenceUrl(url)}
                            className="group relative rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 hover:border-[#00B8DD] transition-colors cursor-pointer"
                            title={`Xem ảnh bằng chứng #${i + 1}`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={url}
                              alt={`Bằng chứng #${i + 1}`}
                              className="w-16 h-12 object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                      <span>
                        Báo cáo bởi: <b>{rep.reporterName}</b>
                        {(rep.reporters?.length ?? 1) > 1
                          ? ` +${(rep.reporters?.length ?? 1) - 1} người khác`
                          : ` (${rep.reporterRole})`}
                      </span>
                      <span>{rep.createdAt}</span>
                    </div>

                    {/* NÚT DUYỆT 1 CHẠM MOBILE */}
                    {rep.status === 'PENDING' ? (
                      <div className="grid grid-cols-3 gap-1.5 pt-1">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleResolveReport(rep.id, 'RESOLVED', 'HIDE_CONTENT')}
                          className="text-[10px] font-bold bg-rose-600 hover:bg-rose-700 text-white h-auto py-2 rounded-xl flex items-center justify-center gap-1 shadow-xs"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Ẩn &amp; Duyệt</span>
                        </Button>

                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleResolveReport(rep.id, 'RESOLVED', 'DELETE_CONTENT')}
                          className="text-[10px] font-bold text-rose-600 border-rose-300 dark:border-rose-700 h-auto py-2 rounded-xl flex items-center justify-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Xóa bỏ</span>
                        </Button>

                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleResolveReport(rep.id, 'REJECTED', 'NONE')}
                          className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 h-auto py-2 rounded-xl flex items-center justify-center gap-1"
                        >
                          <XCircle className="w-3 h-3" />
                          <span>Bác bỏ</span>
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] font-semibold text-slate-400 italic">
                          Đã xử lý: {rep.adminNote || 'Không có ghi chú'}
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleDeleteResolvedReport(rep)}
                          title="Xóa lịch sử báo cáo này"
                          className="text-[10px] font-bold text-rose-500 border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 h-7 px-2 rounded-lg gap-1 shrink-0"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Xóa</span>
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* ── DESKTOP TABLE VIEW (>= 1024px) ── */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Đối tượng vi phạm</th>
                    <th className="py-3 px-3">Lý do báo cáo</th>
                    <th className="py-3 px-3">Người báo cáo</th>
                    <th className="py-3 px-3">Trạng thái</th>
                    <th className="py-3 px-4 text-right">Duyệt 1 chạm</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredReports.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        Không có báo cáo nào.
                      </td>
                    </tr>
                  ) : (
                    filteredReports.map((rep) => (
                      <tr
                        key={rep.id}
                        data-report-row={rep.id}
                        className={cn(
                          'hover:bg-slate-50/70 dark:hover:bg-slate-850/50 transition-colors',
                          highlightedReportId === rep.id &&
                            'bg-[#00B8DD]/10 ring-2 ring-inset ring-[#00B8DD]'
                        )}
                      >
                        <td className="py-3.5 px-4 max-w-sm">
                          <div className="flex items-center gap-1.5 flex-wrap mb-1">
                            <span
                              className={cn(
                                'px-2 py-0.2 rounded text-[10px] font-bold uppercase',
                                rep.targetType === 'POST'
                                  ? 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400'
                                  : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                              )}
                            >
                              {rep.targetType === 'POST' ? 'Bài hỏi' : 'Bình luận'}
                            </span>
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black tabular-nums',
                                (rep.reportCount ?? 1) > 1
                                  ? 'bg-rose-600 text-white shadow-xs'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                              )}
                            >
                              <Flag className="w-2.5 h-2.5" />
                              <span>{rep.reportCount ?? 1} lượt báo cáo</span>
                            </span>
                            <span className="text-[10px] text-slate-400">{rep.createdAt}</span>
                          </div>
                          <p className="font-semibold text-slate-900 dark:text-white break-words line-clamp-2 italic">
                            &ldquo;{rep.targetTitleOrSnippet}&rdquo;
                          </p>
                          {rep.description && (
                            <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                              Mô tả: {rep.description}
                            </p>
                          )}
                          {rep.evidenceUrls && rep.evidenceUrls.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2 mt-1.5">
                              {rep.evidenceUrls.map((url, i) => (
                                <button
                                  key={i}
                                  type="button"
                                  onClick={() => setPreviewEvidenceUrl(url)}
                                  className="group relative rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 hover:border-[#00B8DD] transition-colors cursor-pointer"
                                  title={`Xem ảnh bằng chứng #${i + 1}`}
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={url}
                                    alt={`Bằng chứng #${i + 1}`}
                                    className="w-14 h-10 object-cover"
                                  />
                                </button>
                              ))}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-3">
                          <div className="flex flex-wrap gap-1">
                            {(rep.reasonLabels && rep.reasonLabels.length > 0
                              ? rep.reasonLabels
                              : [rep.reasonLabel]
                            ).map((label) => (
                              <span
                                key={label}
                                className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800 whitespace-nowrap"
                              >
                                {label}
                              </span>
                            ))}
                          </div>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                            <span>{rep.reporterName}</span>
                            {(rep.reporters?.length ?? 1) > 1 && (
                              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                                +{(rep.reporters?.length ?? 1) - 1} người khác
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400">
                            {rep.reporterRole}
                            {(rep.reportCount ?? 1) > 1 ? ` • Tổng ${rep.reportCount} lượt` : ''}
                          </span>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded-full text-[11px] font-bold',
                              rep.status === 'PENDING'
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                                : rep.status === 'RESOLVED'
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                  : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                            )}
                          >
                            {rep.status === 'PENDING'
                              ? 'Chờ duyệt'
                              : rep.status === 'RESOLVED'
                                ? 'Đã giải quyết'
                                : 'Đã bác bỏ'}
                          </span>
                        </td>

                        {/* CÁC NÚT DUYỆT 1 CHẠM DESKTOP */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          {rep.status === 'PENDING' ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                onClick={() =>
                                  handleResolveReport(rep.id, 'RESOLVED', 'HIDE_CONTENT')
                                }
                                className="bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold h-8 px-2.5 rounded-xl gap-1 shadow-xs"
                                title="Ẩn nội dung vi phạm và chấp thuận báo cáo"
                              >
                                <Eye className="w-3 h-3" />
                                <span>Ẩn &amp; Duyệt</span>
                              </Button>

                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  handleResolveReport(rep.id, 'RESOLVED', 'DELETE_CONTENT')
                                }
                                className="text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-300 dark:border-rose-700 text-[11px] font-bold h-8 px-2 rounded-xl"
                                title="Xóa bỏ hoàn toàn"
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>

                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => handleResolveReport(rep.id, 'REJECTED', 'NONE')}
                                className="text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold h-8 px-2 rounded-xl"
                                title="Bác bỏ báo cáo sai"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-2">
                              <span className="text-xs text-slate-400 italic">
                                {rep.adminNote || 'Đã xử lý xong'}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDeleteResolvedReport(rep)}
                                title="Xóa lịch sử báo cáo này"
                                className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 dark:hover:border-rose-800 transition-colors cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Modal xem phóng to ảnh bằng chứng vi phạm */}
      {previewEvidenceUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewEvidenceUrl(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-white dark:bg-slate-900 rounded-2xl p-3 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Ảnh bằng chứng báo cáo vi phạm
              </span>
              <button
                type="button"
                onClick={() => setPreviewEvidenceUrl(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[75vh] overflow-auto rounded-xl bg-slate-100 dark:bg-slate-950 flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewEvidenceUrl}
                alt="Ảnh bằng chứng vi phạm"
                className="max-w-full max-h-[75vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
