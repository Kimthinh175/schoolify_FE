'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import {
  ShieldAlert,
  Bell,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  RefreshCw,
  Send,
  Loader2,
  X,
  MessageSquareText,
  ChevronLeft,
  ChevronRight,
  Headphones,
  AlertTriangle,
  History,
  SlidersHorizontal,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TiaSangIcon, NgocIcon } from '@/components/ui/point-icons';
import { AdminPointAdjustmentsPanel } from '@/components/features/admin/AdminPointAdjustmentsPanel';
import { examPointsService } from '@/services/exam-points.service';
import { useAuthStore } from '@/store/auth.store';
import { cn } from '@/lib/utils';

interface ReportUserInfo {
  id: string;
  fullname: string;
  email: string;
  phone?: string | null;
  avatarUrl?: string | null;
  role: string;
  examPoints: number;
  diamonds: number;
  activePackage: string;
  gradeLevel?: string | null;
}

interface ReportResponseEntry {
  id: string;
  status: string;
  adminName: string;
  adminReply: string;
  deltaExamPoints: number;
  deltaDiamonds: number;
  respondedAt: string;
}

interface AdminIssueReportItem {
  id: string;
  reportCode: string;
  reportType: 'POINT_CSKH' | 'NOTIFICATION';
  userId: string;
  user: ReportUserInfo | null;
  notificationId: string;
  notificationTitle: string;
  notificationMessage?: string | null;
  notificationCategory: string;
  issueType: string;
  details?: string | null;
  responses: ReportResponseEntry[];
  lastResponse?: ReportResponseEntry | null;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'REJECTED' | string;
  createdAt: string;
}

interface ReportsSummary {
  total: number;
  openCount: number;
  inProgressCount: number;
  resolvedCount: number;
  rejectedCount: number;
  pointCskhCount: number;
  notificationErrorCount: number;
}

const STATUS_META: Record<
  string,
  { label: string; badgeClass: string; dotClass: string }
> = {
  OPEN: {
    label: 'Chờ xử lý',
    badgeClass:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70',
    dotClass: 'bg-rose-500',
  },
  IN_PROGRESS: {
    label: 'Đang kiểm tra',
    badgeClass:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70',
    dotClass: 'bg-amber-500',
  },
  RESOLVED: {
    label: 'Đã xử lý',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
    dotClass: 'bg-emerald-500',
  },
  REJECTED: {
    label: 'Từ chối',
    badgeClass:
      'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    dotClass: 'bg-slate-400',
  },
};

const QUICK_REPLIES_POINT = [
  'CSKH đã đối soát lịch sử hệ thống và hoàn lại Tia Sáng bị trừ nhầm vào tài khoản của bạn. Chúc bạn học tốt!',
  'CSKH đã xác minh kết quả bài thi và cộng bổ sung thưởng điểm cao vào tài khoản của bạn.',
  'CSKH đã kiểm tra giao dịch Ngọc Tri Thức và cập nhật lại số dư chính xác cho bạn.',
  'CSKH đã đối soát toàn bộ nhật ký làm đề, số dư Tia Sáng và Ngọc hiện tại trên hệ thống đã được ghi nhận chính xác.',
];

const QUICK_REPLIES_NOTIFICATION = [
  'Cảm ơn bạn đã báo lỗi! Đội ngũ kỹ thuật đã kiểm tra và khắc phục sự cố hiển thị thông báo này.',
  'CSKH đã tiếp nhận báo cáo về liên kết/nội dung thông báo và đang tiến hành cập nhật lại cho chính xác.',
  'Thông báo bạn báo cáo thuộc lịch phát hệ thống hợp lệ; bạn có thể tùy chỉnh tắt/bật danh mục nhận tin tại biểu tượng Chuông thông báo.',
];

function formatDateTimeVN(iso?: string | null): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return `${d.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    })} · ${d.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })}`;
  } catch {
    return iso;
  }
}

function getPackageLabel(pkg?: string | null): string {
  const norm = String(pkg || 'FREE').toUpperCase();
  if (norm === 'STUDENT_100K') return 'Thủ Khoa VIP';
  if (norm === 'STUDENT_50K') return 'Gói Bứt Phá';
  return 'Tân Binh';
}

export default function AdminReportsPage() {
  const { token } = useAuthStore();
  const [activeTab, setActiveTab] = React.useState<'REPORTS' | 'CSKH_LOGS'>('REPORTS');
  const [cskhLogsCount, setCskhLogsCount] = React.useState<number>(0);
  const [cskhRefreshKey, setCskhRefreshKey] = React.useState<number>(0);
  const [items, setItems] = React.useState<AdminIssueReportItem[]>([]);
  const [summary, setSummary] = React.useState<ReportsSummary>({
    total: 0,
    openCount: 0,
    inProgressCount: 0,
    resolvedCount: 0,
    rejectedCount: 0,
    pointCskhCount: 0,
    notificationErrorCount: 0,
  });
  const [typeFilter, setTypeFilter] = React.useState<'ALL' | 'POINT_CSKH' | 'NOTIFICATION'>('ALL');
  const [statusFilter, setStatusFilter] = React.useState<string>('ALL');
  const [searchInput, setSearchInput] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [totalFiltered, setTotalFiltered] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Modal xử lý & phản hồi CSKH
  const [selectedReport, setSelectedReport] = React.useState<AdminIssueReportItem | null>(null);
  const [replyStatus, setReplyStatus] = React.useState<'IN_PROGRESS' | 'RESOLVED' | 'REJECTED'>('RESOLVED');
  const [adminReply, setAdminReply] = React.useState('');
  const [deltaExamPointsInput, setDeltaExamPointsInput] = React.useState<string>('0');
  const [deltaDiamondsInput, setDeltaDiamondsInput] = React.useState<string>('0');
  const deltaExamPoints = React.useMemo(() => {
    const n = parseInt(deltaExamPointsInput, 10);
    return Number.isFinite(n) ? n : 0;
  }, [deltaExamPointsInput]);
  const deltaDiamonds = React.useMemo(() => {
    const n = parseInt(deltaDiamondsInput, 10);
    return Number.isFinite(n) ? n : 0;
  }, [deltaDiamondsInput]);
  const [showPointAdjustBox, setShowPointAdjustBox] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchReports = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const authToken = token || useAuthStore.getState().token;
      const params = new URLSearchParams();
      params.set('type', typeFilter);
      params.set('status', statusFilter);
      params.set('page', String(page));
      params.set('limit', '15');
      if (debouncedSearch) params.set('search', debouncedSearch);

      const res = await fetch(`/api/v1/notifications/reports?${params.toString()}`, {
        headers: {
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        credentials: 'include',
        cache: 'no-store',
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(json?.message || 'Không thể tải danh sách báo lỗi.');
      }

      const payload = json?.data || json;
      setItems(Array.isArray(payload?.items) ? payload.items : []);
      if (payload?.summary) setSummary(payload.summary);
      setTotalPages(payload?.pagination?.totalPages || 1);
      setTotalFiltered(payload?.pagination?.total ?? payload?.items?.length ?? 0);
    } catch (err: any) {
      setError(err?.message || 'Lỗi kết nối máy chủ khi tải báo lỗi.');
    } finally {
      setLoading(false);
    }
  }, [token, typeFilter, statusFilter, page, debouncedSearch]);

  React.useEffect(() => {
    void fetchReports();
  }, [fetchReports]);

  React.useEffect(() => {
    examPointsService
      .getAdminAdjustments({ page: 1, limit: 1 })
      .then((res) => {
        if (res?.summary) {
          setCskhLogsCount(res.summary.totalAdjustments);
        }
      })
      .catch(() => {});
  }, [cskhRefreshKey]);

  React.useEffect(() => {
    if (!selectedReport) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) setSelectedReport(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [selectedReport, isSubmitting]);

  const openHandleModal = (item: AdminIssueReportItem) => {
    setSelectedReport(item);
    setReplyStatus(item.status === 'REJECTED' ? 'REJECTED' : 'RESOLVED');
    setAdminReply('');
    setDeltaExamPointsInput('0');
    setDeltaDiamondsInput('0');
    setShowPointAdjustBox(item.reportType === 'POINT_CSKH');
  };

  const handleSubmitResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport || isSubmitting) return;
    if (!adminReply.trim()) {
      toast.error('Vui lòng nhập nội dung phản hồi gửi tới người dùng.');
      return;
    }

    setIsSubmitting(true);
    try {
      const authToken = token || useAuthStore.getState().token;
      const res = await fetch(`/api/v1/notifications/reports/${selectedReport.id}/respond`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({
          status: replyStatus,
          adminReply: adminReply.trim(),
          deltaExamPoints: showPointAdjustBox ? Math.trunc(Number(deltaExamPoints) || 0) : 0,
          deltaDiamonds: showPointAdjustBox ? Math.trunc(Number(deltaDiamonds) || 0) : 0,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = Array.isArray(json?.message)
          ? json.message.join(', ')
          : json?.message || 'Gửi phản hồi thất bại.';
        toast.error(msg);
        return;
      }

      toast.success(json?.message || 'Đã xử lý và gửi thông báo phản hồi tới người dùng!', {
        description:
          selectedReport.reportType === 'POINT_CSKH' ||
          deltaExamPoints !== 0 ||
          deltaDiamonds !== 0
            ? 'Bản ghi đối soát cũng đã được đồng bộ sang mục Điều chỉnh CSKH.'
            : 'Học sinh sẽ nhận ngay thông báo phản hồi ở góc trên thanh điều hướng.',
      });

      setSelectedReport(null);
      setCskhRefreshKey((k) => k + 1);
      await fetchReports();
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi kết nối khi gửi phản hồi CSKH.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* ── 1. Page Header ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Quản Lý Báo Lỗi &amp; Phản Hồi CSKH
            </h1>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border tabular-nums',
                summary.openCount > 0
                  ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70'
              )}
            >
              <span
                className={cn(
                  'w-1.5 h-1.5 rounded-full',
                  summary.openCount > 0 ? 'bg-rose-500 animate-pulse' : 'bg-emerald-500'
                )}
              />
              {summary.openCount > 0
                ? `${summary.openCount} phiếu chờ xử lý`
                : 'Tất cả đã xử lý'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Kiểm soát, đối soát và phản hồi báo lỗi <strong>Thông báo</strong> &amp; <strong>Tia Sáng / Ngọc Tri Thức</strong>. Khi phản hồi, hệ thống tự gửi thông báo thật tới học sinh và ghi vết vào <strong>Điều chỉnh CSKH</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              void fetchReports();
              setCskhRefreshKey((k) => k + 1);
            }}
            disabled={loading}
            className="h-9 px-3.5 rounded-xl text-xs font-semibold cursor-pointer gap-1.5"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
            <span>Làm mới</span>
          </Button>
        </div>
      </div>

      {/* ── 1.5. Thanh Chuyển Tab: Phiếu Báo Lỗi & Nhật Ký Điều Chỉnh CSKH ── */}
      <div className="flex flex-wrap items-center gap-2 bg-slate-100/90 dark:bg-slate-900/90 p-1 rounded-2xl border border-slate-200/80 dark:border-slate-800 w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('REPORTS')}
          className={cn(
            'px-4 py-2 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-2 cursor-pointer',
            activeTab === 'REPORTS'
              ? 'bg-white dark:bg-slate-800 text-[#007D99] dark:text-[#00B8DD] shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          )}
        >
          <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
          <span>Danh sách Báo lỗi</span>
          <span
            className={cn(
              'px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums',
              activeTab === 'REPORTS'
                ? 'bg-[#00B8DD]/15 text-[#007D99] dark:text-[#00B8DD]'
                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            )}
          >
            {summary.total}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('CSKH_LOGS')}
          className={cn(
            'px-4 py-2 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-2 cursor-pointer',
            activeTab === 'CSKH_LOGS'
              ? 'bg-white dark:bg-slate-800 text-[#007D99] dark:text-[#00B8DD] shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          )}
        >
          <History className="w-3.5 h-3.5" />
          <span>Nhật ký Điều chỉnh CSKH</span>
          <span
            className={cn(
              'px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums',
              activeTab === 'CSKH_LOGS'
                ? 'bg-[#00B8DD]/15 text-[#007D99] dark:text-[#00B8DD]'
                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            )}
          >
            {cskhLogsCount}
          </span>
        </button>
      </div>

      {activeTab === 'CSKH_LOGS' ? (
        <AdminPointAdjustmentsPanel
          refreshKey={cskhRefreshKey}
          onTotalCountChange={setCskhLogsCount}
        />
      ) : (
        <>
          {/* ── 2. 4 KPI Summary Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="p-4 rounded-2xl border border-rose-200 dark:border-rose-800/60 bg-gradient-to-br from-rose-50/70 via-white to-white dark:from-rose-950/30 dark:via-slate-900 dark:to-slate-900 shadow-xs flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-800 dark:text-rose-300">
              Phiếu chờ xử lý
            </span>
            <span className="w-7 h-7 rounded-lg bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-300 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {summary.openCount}
            </span>
            <span className="text-xs font-medium text-amber-700 dark:text-amber-300 tabular-nums">
              • {summary.inProgressCount} đang kiểm tra
            </span>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400">
            Tổng {summary.total} báo lỗi đã ghi nhận từ người dùng
          </p>
        </Card>

        <Card className="p-4 rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-gradient-to-br from-amber-50/70 via-white to-white dark:from-amber-950/30 dark:via-slate-900 dark:to-slate-900 shadow-xs flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">
              Lỗi Tia Sáng &amp; Ngọc
            </span>
            <span className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center gap-0.5">
              <TiaSangIcon className="w-3.5 h-3.5" />
              <NgocIcon className="w-3 h-3 -ml-1" />
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {summary.pointCskhCount}
            </span>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              yêu cầu đối soát
            </span>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400">
            Hỗ trợ bù/hoàn điểm trực tiếp &amp; đồng bộ Điều chỉnh CSKH
          </p>
        </Card>

        <Card className="p-4 rounded-2xl border border-cyan-200 dark:border-cyan-800/60 bg-gradient-to-br from-cyan-50/70 via-white to-white dark:from-cyan-950/30 dark:via-slate-900 dark:to-slate-900 shadow-xs flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-cyan-800 dark:text-cyan-300">
              Lỗi Thông báo hệ thống
            </span>
            <span className="w-7 h-7 rounded-lg bg-cyan-100 dark:bg-cyan-900/50 text-cyan-700 dark:text-cyan-300 flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {summary.notificationErrorCount}
            </span>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              báo cáo sự cố
            </span>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400">
            Sai nội dung, trùng lặp, lỗi điều hướng từ Trung tâm thông báo
          </p>
        </Card>

        <Card className="p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-gradient-to-br from-emerald-50/65 via-white to-white dark:from-emerald-950/25 dark:via-slate-900 dark:to-slate-900 shadow-xs flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              Đã xử lý &amp; Phản hồi
            </span>
            <span className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {summary.resolvedCount}
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              • {summary.rejectedCount} từ chối
            </span>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400">
            Đã gửi thông báo kết quả trực tiếp tới tài khoản học sinh
          </p>
        </Card>
      </div>

      {/* ── 3. Filter Bar (1 hàng gọn gàng, không nhảy layout) ── */}
      <Card className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {/* Bộ lọc nguồn báo lỗi */}
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70 gap-0.5">
              {[
                { id: 'ALL' as const, label: 'Tất cả nguồn' },
                { id: 'POINT_CSKH' as const, label: 'Tia Sáng & Ngọc' },
                { id: 'NOTIFICATION' as const, label: 'Thông báo' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setTypeFilter(tab.id);
                    setPage(1);
                  }}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                    typeFilter === tab.id
                      ? 'bg-white dark:bg-slate-900 text-[#007D99] dark:text-[#5CE1FF] shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  )}
                >
                  {tab.id === 'POINT_CSKH' && <TiaSangIcon className="w-3.5 h-3.5" flat />}
                  {tab.id === 'NOTIFICATION' && <Bell className="w-3.5 h-3.5 text-cyan-600" />}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Bộ lọc trạng thái quy trình */}
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70 gap-0.5">
              {[
                { id: 'ALL', label: 'Mọi trạng thái' },
                { id: 'OPEN', label: 'Chờ xử lý' },
                { id: 'IN_PROGRESS', label: 'Đang kiểm tra' },
                { id: 'RESOLVED', label: 'Đã xử lý' },
                { id: 'REJECTED', label: 'Từ chối' },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st.id);
                    setPage(1);
                  }}
                  className={cn(
                    'px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                    statusFilter === st.id
                      ? 'bg-white dark:bg-slate-900 text-[#007D99] dark:text-[#5CE1FF] shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  )}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Ô tìm kiếm */}
          <div className="w-full sm:w-64 lg:w-72">
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm học sinh, email, nội dung lỗi..."
              leftIcon={<Search className="w-4 h-4 text-slate-400" />}
              className="h-9 text-xs rounded-xl"
            />
          </div>
        </div>
      </Card>

      {/* ── 4. Bảng Quản Lý Báo Lỗi ── */}
      <Card className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-5 space-y-3 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
            ))}
          </div>
        ) : error ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-rose-600 dark:text-rose-400">{error}</p>
            <Button type="button" size="sm" variant="outline" onClick={() => void fetchReports()}>
              Thử lại
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
              Không có phiếu báo lỗi nào khớp bộ lọc hiện tại
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Khi học sinh bấm <strong>Báo lỗi</strong> ở Trung tâm thông báo hoặc ở bảng <strong>Lịch sử Tia Sáng &amp; Ngọc</strong>, phiếu yêu cầu sẽ hiển thị ngay tại đây để CSKH xử lý.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/40 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 whitespace-nowrap">Mã phiếu &amp; Thời gian</th>
                  <th className="py-3 px-4 whitespace-nowrap">Người báo lỗi &amp; Số dư</th>
                  <th className="py-3 px-4">Phân loại &amp; Chi tiết sự cố</th>
                  <th className="py-3 px-4 whitespace-nowrap">Trạng thái</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {items.map((item) => {
                  const st = STATUS_META[item.status] || STATUS_META.OPEN;
                  const isPoint = item.reportType === 'POINT_CSKH';
                  const initial = (item.user?.fullname || 'U').trim().charAt(0).toUpperCase();

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/75 dark:hover:bg-slate-800/35 transition-colors align-top"
                    >
                      {/* Cột 1: Mã & Thời gian */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-xs font-bold font-mono text-slate-900 dark:text-white">
                          {item.reportCode}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3 shrink-0 text-slate-400" />
                          <span>{formatDateTimeVN(item.createdAt)}</span>
                        </div>
                      </td>

                      {/* Cột 2: Học sinh & Số dư thực tế */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-start gap-2.5 min-w-[200px]">
                          {item.user?.avatarUrl ? (
                            <img
                              src={item.user.avatarUrl}
                              alt={item.user.fullname}
                              className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0 mt-0.5"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-cyan-50 dark:bg-cyan-950/60 text-[#007D99] dark:text-[#5CE1FF] border border-cyan-200/80 dark:border-cyan-800/60 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                              {initial}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {item.user?.fullname || 'Người dùng Schoolify'}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {item.user?.email || item.userId}
                            </p>
                            {item.user && (
                              <div className="flex flex-wrap items-center gap-2 mt-1 text-[10.5px] font-semibold tabular-nums">
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/50">
                                  {item.user.examPoints}
                                  <TiaSangIcon className="w-3 h-3" flat />
                                </span>
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-cyan-50 dark:bg-cyan-950/40 text-cyan-800 dark:text-cyan-300 border border-cyan-200/70 dark:border-cyan-800/50">
                                  {item.user.diamonds}
                                  <NgocIcon className="w-3 h-3" flat />
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Cột 3: Phân loại & Sự cố */}
                      <td className="py-3.5 px-4 max-w-md">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {isPoint ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60">
                                <TiaSangIcon className="w-3 h-3" flat />
                                <span>Tia Sáng &amp; Ngọc</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-50 dark:bg-cyan-950/50 text-cyan-800 dark:text-cyan-300 border border-cyan-200/80 dark:border-cyan-800/60">
                                <Bell className="w-3 h-3" />
                                <span>Thông báo ({item.notificationCategory})</span>
                              </span>
                            )}
                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                              {item.issueType}
                            </span>
                          </div>
                          <p className="text-xs text-slate-700 dark:text-slate-200 line-clamp-1">
                            {item.notificationTitle}
                          </p>
                          {item.details && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 italic">
                              “{item.details}”
                            </p>
                          )}
                          {item.lastResponse && (
                            <div className="pt-1 flex flex-wrap items-center gap-1.5 text-[10.5px] text-emerald-700 dark:text-emerald-300">
                              <MessageSquareText className="w-3 h-3 shrink-0" />
                              <span className="line-clamp-1">
                                <strong>{item.lastResponse.adminName}:</strong> {item.lastResponse.adminReply}
                              </span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Cột 4: Trạng thái */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border',
                            st.badgeClass
                          )}
                        >
                          <span className={cn('w-1.5 h-1.5 rounded-full', st.dotClass)} />
                          <span>{st.label}</span>
                        </span>
                        {item.responses.length > 0 && (
                          <p className="text-[10.5px] text-slate-400 dark:text-slate-500 mt-1">
                            {item.responses.length} lần phản hồi
                          </p>
                        )}
                      </td>

                      {/* Cột 5: Thao tác */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <Button
                          type="button"
                          size="sm"
                          variant={item.status === 'OPEN' ? 'primary' : 'outline'}
                          onClick={() => openHandleModal(item)}
                          className={cn(
                            'h-8 px-3 rounded-xl text-xs font-bold cursor-pointer gap-1.5',
                            item.status === 'OPEN'
                              ? 'bg-[#00B8DD] hover:bg-[#009bbd] text-white shadow-2xs'
                              : 'text-slate-700 dark:text-slate-200'
                          )}
                        >
                          <Headphones className="w-3.5 h-3.5" />
                          <span>
                            {item.status === 'OPEN' || item.status === 'IN_PROGRESS'
                              ? 'Xử lý & Trả lời'
                              : 'Xem / Bổ sung'}
                          </span>
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer phân trang */}
        {items.length > 0 && (
          <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/40 dark:bg-slate-950/30">
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Hiển thị <strong>{items.length}</strong> / <strong>{totalFiltered}</strong> phiếu • Trang {page}/{totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-8 px-2.5 rounded-lg text-xs cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Trước
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="h-8 px-2.5 rounded-lg text-xs cursor-pointer"
              >
                Sau
                <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        )}
      </Card>
        </>
      )}

      {/* ── 5. Modal Xử Lý & Phản Hồi CSKH (Portal lên document.body để không bị Header che) ── */}
      {selectedReport &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[999] flex items-center justify-center p-4 sm:p-6 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
            onClick={() => {
              if (!isSubmitting) setSelectedReport(null);
            }}
          >
            <div
              className="w-full max-w-2xl max-h-[calc(100vh-2.5rem)] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
            {/* Header Modal */}
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-gradient-to-r from-cyan-50/70 via-white to-amber-50/50 dark:from-cyan-950/30 dark:via-slate-900 dark:to-amber-950/20 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-[#00B8DD]/15 text-[#007D99] dark:text-[#5CE1FF] flex items-center justify-center shrink-0">
                  <Headphones className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                      Xử Lý Phiếu {selectedReport.reportCode}
                    </h2>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border',
                        selectedReport.reportType === 'POINT_CSKH'
                          ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                          : 'bg-cyan-50 text-cyan-800 border-cyan-200 dark:bg-cyan-950/50 dark:text-cyan-300 dark:border-cyan-800'
                      )}
                    >
                      {selectedReport.reportType === 'POINT_CSKH'
                        ? 'Lỗi Tia Sáng & Ngọc'
                        : 'Lỗi Thông báo'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Gửi lúc {formatDateTimeVN(selectedReport.createdAt)} • Học sinh:{' '}
                    <strong className="text-slate-700 dark:text-slate-200">
                      {selectedReport.user?.fullname || selectedReport.userId}
                    </strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setSelectedReport(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Nội dung cuộn được */}
            <form onSubmit={handleSubmitResponse} className="overflow-y-auto p-5 space-y-4">
              {/* Khối 1: Hồ sơ học sinh & Bản chụp sự cố gốc */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 space-y-3">
                {selectedReport.user && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70 dark:border-slate-700/70">
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {selectedReport.user.fullname}{' '}
                        <span className="font-normal text-slate-500">
                          ({selectedReport.user.email})
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {selectedReport.user.gradeLevel || 'Học sinh'} • Gói:{' '}
                        <strong>{getPackageLabel(selectedReport.user.activePackage)}</strong>
                        {selectedReport.user.phone ? ` • SĐT: ${selectedReport.user.phone}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
                        {selectedReport.user.examPoints}
                        <TiaSangIcon className="w-3.5 h-3.5" />
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-50 dark:bg-cyan-950/50 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800/60">
                        {selectedReport.user.diamonds}
                        <NgocIcon className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                )}

                <div className="space-y-1.5 text-xs">
                  <p className="font-bold text-rose-700 dark:text-rose-300">
                    Loại sự cố: {selectedReport.issueType}
                  </p>
                  <p className="text-slate-800 dark:text-slate-100 font-semibold">
                    Nội dung gốc: {selectedReport.notificationTitle}
                  </p>
                  {selectedReport.notificationMessage && (
                    <p className="text-[11.5px] text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900/70 p-2.5 rounded-lg border border-slate-200/70 dark:border-slate-700/70 break-words">
                      {selectedReport.notificationMessage}
                    </p>
                  )}
                  {selectedReport.details && (
                    <div className="pt-1">
                      <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                        Mô tả thêm của học sinh:
                      </span>
                      <p className="text-xs text-slate-700 dark:text-slate-200 mt-0.5 italic">
                        “{selectedReport.details}”
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Khối 2: Lịch sử phản hồi trước đó (nếu có) */}
              {selectedReport.responses.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Lịch sử xử lý trước đó ({selectedReport.responses.length})
                  </p>
                  <div className="space-y-1.5">
                    {selectedReport.responses.map((r) => {
                      const rSt = STATUS_META[r.status] || STATUS_META.RESOLVED;
                      return (
                        <div
                          key={r.id}
                          className="p-2.5 rounded-xl bg-emerald-50/45 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-800/50 text-xs space-y-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-slate-800 dark:text-slate-100">
                              {r.adminName}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <span
                                className={cn(
                                  'px-2 py-0.5 rounded-full text-[10px] font-bold border',
                                  rSt.badgeClass
                                )}
                              >
                                {rSt.label}
                              </span>
                              <span className="text-[10.5px] text-slate-400 tabular-nums">
                                {formatDateTimeVN(r.respondedAt)}
                              </span>
                            </div>
                          </div>
                          <p className="text-slate-700 dark:text-slate-300">{r.adminReply}</p>
                          {(r.deltaExamPoints !== 0 || r.deltaDiamonds !== 0) && (
                            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] font-bold tabular-nums">
                              {r.deltaExamPoints !== 0 && (
                                <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                                  {r.deltaExamPoints > 0 ? `+${r.deltaExamPoints}` : r.deltaExamPoints}{' '}
                                  Tia Sáng <TiaSangIcon className="w-3 h-3" flat />
                                </span>
                              )}
                              {r.deltaDiamonds !== 0 && (
                                <span className="inline-flex items-center gap-1 text-cyan-700 dark:text-cyan-300">
                                  {r.deltaDiamonds > 0 ? `+${r.deltaDiamonds}` : r.deltaDiamonds}{' '}
                                  Ngọc Tri Thức <NgocIcon className="w-3 h-3" flat />
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Khối 3: Bước 1 — Chọn trạng thái xử lý */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                  1. Trạng thái xử lý phiếu <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    {
                      id: 'IN_PROGRESS' as const,
                      label: 'Đang kiểm tra',
                      icon: Clock,
                      active: 'border-amber-400 bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
                    },
                    {
                      id: 'RESOLVED' as const,
                      label: 'Đã giải quyết',
                      icon: CheckCircle2,
                      active: 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300',
                    },
                    {
                      id: 'REJECTED' as const,
                      label: 'Từ chối',
                      icon: XCircle,
                      active: 'border-slate-500 bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100',
                    },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const isSel = replyStatus === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setReplyStatus(opt.id)}
                        className={cn(
                          'flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer',
                          isSel
                            ? opt.active
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        )}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bước 2 — Bù / Hoàn Tia Sáng & Ngọc Tri Thức (hiển thị ngay cho POINT_CSKH, tùy chọn mở cho NOTIFICATION) */}
              <div className="rounded-xl border border-amber-200/80 dark:border-amber-800/50 bg-amber-50/35 dark:bg-amber-950/15 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      2. Điều chỉnh / Bù hoàn Tia Sáng &amp; Ngọc Tri Thức
                    </span>
                  </div>
                  {selectedReport.reportType !== 'POINT_CSKH' && (
                    <button
                      type="button"
                      onClick={() => setShowPointAdjustBox((v) => !v)}
                      className="text-[11px] font-semibold text-[#007D99] dark:text-[#5CE1FF] hover:underline cursor-pointer"
                    >
                      {showPointAdjustBox ? 'Ẩn bù điểm' : '+ Kèm bù điểm'}
                    </button>
                  )}
                </div>

                {showPointAdjustBox && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Tia Sáng */}
                    <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-amber-800/50 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-amber-800 dark:text-amber-300">
                        <span className="inline-flex items-center gap-1">
                          <TiaSangIcon className="w-3.5 h-3.5" />
                          Bù / Thu hồi Tia Sáng
                        </span>
                        {selectedReport.user && (
                          <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                            {selectedReport.user.examPoints} →{' '}
                            <strong className="text-slate-900 dark:text-white">
                              {Math.max(0, selectedReport.user.examPoints + (Number(deltaExamPoints) || 0))}
                            </strong>
                          </span>
                        )}
                      </div>
                      <Input
                        type="text"
                        inputMode="numeric"
                        value={deltaExamPointsInput}
                        onChange={(e) => {
                          const v = e.target.value.trim();
                          if (v === '' || v === '-' || /^-?\d+$/.test(v)) {
                            setDeltaExamPointsInput(v);
                          }
                        }}
                        className="h-9 text-xs font-bold tabular-nums"
                        placeholder="0"
                      />
                      <div className="flex flex-wrap gap-1">
                        {[-3, -1, 0, 1, 3, 4, 9].map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => setDeltaExamPointsInput(String(v))}
                            className={cn(
                              'px-2 py-0.5 rounded-md text-[10.5px] font-bold border cursor-pointer tabular-nums',
                              deltaExamPoints === v
                                ? 'bg-amber-500 text-white border-amber-500'
                                : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                            )}
                          >
                            {v > 0 ? `+${v}` : v}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Ngọc Tri Thức */}
                    <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-cyan-200/80 dark:border-cyan-800/50 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-cyan-800 dark:text-cyan-300">
                        <span className="inline-flex items-center gap-1">
                          <NgocIcon className="w-3.5 h-3.5" />
                          Bù / Thu hồi Ngọc Tri Thức
                        </span>
                        {selectedReport.user && (
                          <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                            {selectedReport.user.diamonds} →{' '}
                            <strong className="text-slate-900 dark:text-white">
                              {Math.max(0, selectedReport.user.diamonds + deltaDiamonds)}
                            </strong>
                          </span>
                        )}
                      </div>
                      <Input
                        type="text"
                        inputMode="numeric"
                        value={deltaDiamondsInput}
                        onChange={(e) => {
                          const v = e.target.value.trim();
                          if (v === '' || v === '-' || /^-?\d+$/.test(v)) {
                            setDeltaDiamondsInput(v);
                          }
                        }}
                        className="h-9 text-xs font-bold tabular-nums"
                        placeholder="0"
                      />
                      <div className="flex flex-wrap gap-1">
                        {[-2, -1, 0, 1, 2, 5, 10].map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => setDeltaDiamondsInput(String(v))}
                            className={cn(
                              'px-2 py-0.5 rounded-md text-[10.5px] font-bold border cursor-pointer tabular-nums',
                              deltaDiamonds === v
                                ? 'bg-[#00B8DD] text-white border-[#00B8DD]'
                                : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#00B8DD]'
                            )}
                          >
                            {v > 0 ? `+${v}` : v}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Bước 3 — Soạn phản hồi gửi người dùng */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                  3. Nội dung phản hồi gửi tới người dùng <span className="text-rose-500">*</span>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(selectedReport.reportType === 'POINT_CSKH'
                    ? QUICK_REPLIES_POINT
                    : QUICK_REPLIES_NOTIFICATION
                  ).map((tpl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setAdminReply(tpl)}
                      className="px-2.5 py-1 rounded-lg text-[10.5px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-cyan-50 hover:text-[#007D99] dark:hover:bg-cyan-950/50 dark:hover:text-[#5CE1FF] border border-slate-200/70 dark:border-slate-700 transition-colors cursor-pointer text-left"
                    >
                      + Mẫu {idx + 1}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  required
                  value={adminReply}
                  onChange={(e) => setAdminReply(e.target.value)}
                  placeholder="Nhập câu trả lời rõ ràng, chuyên nghiệp để gửi tới chuông thông báo của học sinh..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00B8DD]"
                />
                <div className="p-2.5 rounded-xl bg-cyan-50/60 dark:bg-cyan-950/25 border border-cyan-200/70 dark:border-cyan-800/50 text-[11px] text-cyan-900 dark:text-cyan-200 space-y-0.5">
                  <p>• Tự động gửi <strong>thông báo thời gian thực</strong> tới tài khoản của học sinh.</p>
                  {(selectedReport.reportType === 'POINT_CSKH' ||
                    (showPointAdjustBox && (deltaExamPoints !== 0 || deltaDiamonds !== 0))) && (
                    <p>
                      • Tự động ghi nhật ký vào mục <strong>Điều chỉnh CSKH</strong> (hiển thị ngay ở trang Thông Tin Cá Nhân của học sinh &amp; Nhật ký CSKH của Admin).
                    </p>
                  )}
                </div>
              </div>

              {/* Footer Modal */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSubmitting}
                  onClick={() => setSelectedReport(null)}
                  className="rounded-xl text-xs cursor-pointer"
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmitting}
                  className="rounded-xl text-xs font-bold bg-[#00B8DD] hover:bg-[#009bbd] text-white px-5 cursor-pointer gap-1.5 shadow-xs"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang xử lý...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Gửi Phản Hồi &amp; Lưu CSKH</span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>,
          document.body
        )}
    </div>
  );
}
