'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import {
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  History,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Headphones,
  Flag,
  Clock,
  CheckCircle2,
  X,
  Send,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TiaSangIcon, NgocIcon } from '@/components/ui/point-icons';
import {
  examPointsService,
  ExamPointLogItem,
  ExamPointsBalanceResponse,
} from '@/services/exam-points.service';
import { useAuthStore } from '@/store/auth.store';
import { cn } from '@/lib/utils';

const ACTION_FILTERS = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'DAILY_CHECKIN', label: 'Điểm danh' },
  { id: 'START_EXAM', label: 'Làm đề (Tia Sáng)' },
  { id: 'SCORE_REWARD', label: 'Thưởng điểm cao' },
  { id: 'DAILY_GRANT_XIN', label: 'Cấp Ngọc gói' },
  { id: 'REDEEM_REWARD', label: 'Đổi quà' },
  { id: 'ADMIN_CSKH_ADJUST', label: 'Điều chỉnh CSKH' },
] as const;

const CSKH_ISSUE_TYPES = [
  'Bị trừ đúp / trừ sai Tia Sáng khi làm đề',
  'Nộp bài điểm cao (≥8.5đ) nhưng chưa nhận thưởng',
  'Điểm danh hàng ngày chưa cộng +9 Tia Sáng',
  'Sai lệch số dư Ngọc Tri Thức',
  'Lỗi cộng / trừ điểm khác cần CSKH đối soát',
] as const;

const ACTION_META: Record<
  string,
  { label: string; currency: 'TIA_SANG' | 'NGOC'; isCskh?: boolean }
> = {
  DAILY_CHECKIN: { label: 'Điểm danh tự động hàng ngày', currency: 'TIA_SANG' },
  DAILY_GRANT_FREE: { label: 'Cấp Tia Sáng khởi tạo', currency: 'TIA_SANG' },
  DAILY_GRANT_XIN: { label: 'Cấp Ngọc theo gói', currency: 'NGOC' },
  START_EXAM: { label: 'Phí bắt đầu bài thi', currency: 'TIA_SANG' },
  START_EXAM_FREE: { label: 'Phí bắt đầu bài thi', currency: 'TIA_SANG' },
  START_EXAM_DIAMONDS: { label: 'Phí bắt đầu bài thi', currency: 'NGOC' },
  START_EXAM_XIN: { label: 'Phí bắt đầu bài thi', currency: 'NGOC' },
  SCORE_REWARD: { label: 'Thưởng kết quả làm đề', currency: 'TIA_SANG' },
  SCORE_REWARD_8_5_SPARK: { label: 'Thưởng đạt 8.5–9.9đ', currency: 'TIA_SANG' },
  SCORE_REWARD_10_SPARK: { label: 'Thưởng đạt 10 điểm tuyệt đối', currency: 'TIA_SANG' },
  SCORE_REWARD_8_5_XIN: { label: 'Thưởng cấp Khó đạt 8.5–9.9đ', currency: 'NGOC' },
  SCORE_REWARD_10_XIN: { label: 'Thưởng cấp Khó đạt 10 điểm', currency: 'NGOC' },
  SCORE_REWARD_XIN: { label: 'Thưởng Ngọc điểm cao', currency: 'NGOC' },
  SCORE_PENALTY: { label: 'Trừ điểm dưới ngưỡng', currency: 'TIA_SANG' },
  SCORE_PENALTY_UNDER_5: { label: 'Trừ điểm bài thi dưới 5.0đ', currency: 'TIA_SANG' },
  ACHIEVEMENT_REWARD: { label: 'Thưởng mở khóa Thành tựu', currency: 'TIA_SANG' },
  REDEEM_REWARD: { label: 'Đổi quà Cửa hàng', currency: 'NGOC' },
  ADMIN_CSKH_ADJUST: { label: 'Hỗ trợ & điều chỉnh từ CSKH', currency: 'TIA_SANG', isCskh: true },
  ADMIN_MANUAL_ADJUST: { label: 'Hỗ trợ & điều chỉnh từ CSKH', currency: 'TIA_SANG', isCskh: true },
};

function resolveLogMeta(log: ExamPointLogItem) {
  const mapped = ACTION_META[log.actionType];
  const isCskh =
    Boolean(mapped?.isCskh) ||
    log.actionType === 'ADMIN_CSKH_ADJUST' ||
    log.actionType === 'ADMIN_MANUAL_ADJUST';

  if (log.examLevel === 'NGOC_TRI_THUC') {
    return {
      label: isCskh ? 'Hỗ trợ CSKH (Ngọc Tri Thức)' : mapped?.label || log.actionType,
      isNgoc: true,
      isCskh,
    };
  }
  if (log.examLevel === 'TIA_SANG') {
    return {
      label: isCskh ? 'Hỗ trợ CSKH (Tia Sáng)' : mapped?.label || log.actionType,
      isNgoc: false,
      isCskh,
    };
  }
  const noteLower = (log.note || '').toLowerCase();
  const mentionsSpark =
    noteLower.includes('tia sáng') || noteLower.includes('⚡') || noteLower.includes('✨');
  const mentionsNgoc =
    noteLower.includes('ngọc') || noteLower.includes('kim cương') || noteLower.includes('💎');
  const isNgoc = mentionsNgoc
    ? true
    : mentionsSpark
      ? false
      : mapped?.currency === 'NGOC';
  return {
    label: mapped?.label || log.actionType,
    isNgoc,
    isCskh,
  };
}

/**
 * Chuẩn hóa nội dung ghi chú giao dịch:
 * - Đồng bộ thuật ngữ Tia Sáng / Ngọc Tri Thức.
 * - Loại bỏ emoji thô (✨, ⚡, 💎) và ngoặc thừa để dùng thống nhất icon SVG chuẩn trên toàn hệ thống.
 */
function sanitizePointNote(raw?: string | null): string {
  if (!raw) return '';
  return raw
    .replace(/Kim Cương|Điểm Xịn/gi, 'Ngọc Tri Thức')
    .replace(/Điểm Free/gi, 'Tia Sáng')
    .replace(/\(\s*[+-]?\d+\s*[✨⚡💎]\s*\)/g, '')
    .replace(/\(\s*[✨⚡💎]+\s*\)/g, '')
    .replace(/[✨⚡💎]/g, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,!?:;])/g, '$1')
    .trim();
}

function formatDateTimeVN(iso: string): string {
  try {
    const d = new Date(iso);
    const time = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    const date = d.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    return `${time} · ${date}`;
  } catch {
    return iso;
  }
}

export interface ExamPointHistoryPanelProps {
  showSummaryCards?: boolean;
  onClose?: () => void;
}

export function ExamPointHistoryPanel({
  showSummaryCards = true,
  onClose,
}: ExamPointHistoryPanelProps = {}) {
  const { user, isAuthenticated, token } = useAuthStore();
  const [balance, setBalance] = React.useState<ExamPointsBalanceResponse | null>(null);
  const [logs, setLogs] = React.useState<ExamPointLogItem[]>([]);
  const [actionFilter, setActionFilter] = React.useState<string>('ALL');
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [totalItems, setTotalItems] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // State cho Modal Báo cáo CSKH
  const [reportingLog, setReportingLog] = React.useState<ExamPointLogItem | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = React.useState(false);
  const [reportIssueType, setReportIssueType] = React.useState<string>(CSKH_ISSUE_TYPES[0]);
  const [reportDetails, setReportDetails] = React.useState<string>('');
  const [isSubmittingReport, setIsSubmittingReport] = React.useState(false);
  const [reportedLogIds, setReportedLogIds] = React.useState<Record<string, boolean>>({});

  const fetchData = React.useCallback(async () => {
    if (!isAuthenticated || !user?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [balRes, histRes] = await Promise.all([
        examPointsService.getBalance(user.id),
        examPointsService.getHistory({
          page,
          limit: 12,
          actionType: actionFilter === 'ALL' ? undefined : actionFilter,
        }),
      ]);
      if (balRes) setBalance(balRes);
      if (histRes) {
        setLogs(histRes.items || []);
        setTotalPages(histRes.pagination?.totalPages || 1);
        setTotalItems(histRes.pagination?.totalItems || histRes.items?.length || 0);
      }
    } catch (err: any) {
      setError(err?.message || 'Không thể tải lịch sử điểm Tia Sáng lúc này.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user?.id, page, actionFilter]);

  React.useEffect(() => {
    void fetchData();
  }, [fetchData]);

  React.useEffect(() => {
    const handleTokensUpdated = () => {
      void fetchData();
    };
    window.addEventListener('tokens-updated', handleTokensUpdated);
    return () => {
      window.removeEventListener('tokens-updated', handleTokensUpdated);
    };
  }, [fetchData]);

  // Đóng Modal khi nhấn Esc
  React.useEffect(() => {
    if (!isReportModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmittingReport) {
        setIsReportModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isReportModalOpen, isSubmittingReport]);

  const handleFilterChange = (next: string) => {
    setActionFilter(next);
    setPage(1);
  };

  const openReportModal = (log: ExamPointLogItem | null) => {
    setReportingLog(log);
    if (log) {
      const meta = resolveLogMeta(log);
      if (meta.isNgoc) {
        setReportIssueType('Sai lệch số dư Ngọc Tri Thức');
      } else if (log.pointsDelta < 0) {
        setReportIssueType('Bị trừ đúp / trừ sai Tia Sáng khi làm đề');
      } else if (log.actionType === 'DAILY_CHECKIN') {
        setReportIssueType('Điểm danh hàng ngày chưa cộng +9 Tia Sáng');
      } else {
        setReportIssueType('Nộp bài điểm cao (≥8.5đ) nhưng chưa nhận thưởng');
      }
    } else {
      setReportIssueType(CSKH_ISSUE_TYPES[0]);
    }
    setReportDetails('');
    setIsReportModalOpen(true);
  };

  const handleSubmitCskhReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || isSubmittingReport) return;

    setIsSubmittingReport(true);
    try {
      const authToken = token || useAuthStore.getState().token;
      const meta = reportingLog ? resolveLogMeta(reportingLog) : null;
      const currencyLabel = meta ? (meta.isNgoc ? 'Ngọc Tri Thức' : 'Tia Sáng') : 'Tia Sáng / Ngọc Tri Thức';

      const notificationId = reportingLog
        ? `point-log-${reportingLog.id}`
        : `point-general-${Date.now()}`;

      const notificationTitle = reportingLog
        ? `[${currencyLabel}] ${meta?.label} (${reportingLog.pointsDelta >= 0 ? `+${reportingLog.pointsDelta}` : reportingLog.pointsDelta}) — Số dư ${reportingLog.pointsBefore} → ${reportingLog.pointsAfter}`
        : `Yêu cầu đối soát số dư Tia Sáng (${balance?.currentPoints ?? 0}) & Ngọc Tri Thức (${balance?.diamonds ?? 0})`;

      const snapshotParts: string[] = [];
      if (reportingLog) {
        snapshotParts.push(`Mã GD: ${reportingLog.id}`);
        snapshotParts.push(`Thời gian: ${formatDateTimeVN(reportingLog.createdAt)}`);
        if (reportingLog.examTitle) snapshotParts.push(`Đề thi: ${reportingLog.examTitle}`);
        if (typeof reportingLog.examScore === 'number') {
          snapshotParts.push(`Điểm thi: ${reportingLog.examScore}/10`);
        }
        const cleanedNote = sanitizePointNote(reportingLog.note);
        if (cleanedNote) snapshotParts.push(`Ghi chú hệ thống: ${cleanedNote}`);
      } else {
        snapshotParts.push(
          `Số dư hiện tại: ${balance?.currentPoints ?? 0} Tia Sáng • ${balance?.diamonds ?? 0} Ngọc Tri Thức`
        );
      }

      const res = await fetch('/api/v1/notifications/report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({
          notificationId,
          notificationTitle: notificationTitle.slice(0, 250),
          notificationMessage: snapshotParts.join(' | '),
          notificationCategory: 'POINT_CSKH',
          issueType: reportIssueType,
          details: reportDetails.trim() || undefined,
          reportedAt: new Date().toISOString(),
        }),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = Array.isArray(json?.message)
          ? json.message.join(', ')
          : json?.message || 'Không thể gửi báo cáo CSKH lúc này.';
        toast.error(msg);
        return;
      }

      if (reportingLog) {
        setReportedLogIds((prev) => ({ ...prev, [reportingLog.id]: true }));
      }
      setIsReportModalOpen(false);
      setReportingLog(null);
      setReportDetails('');
      const reportCode = json?.data?.reportId
        ? `#${String(json.data.reportId).slice(0, 8).toUpperCase()}`
        : '';
      toast.success(`Đã gửi báo cáo CSKH thành công${reportCode ? ` (${reportCode})` : ''}!`, {
        description:
          'Đội ngũ CSKH đã nhận được thông tin giao dịch và sẽ kiểm tra, bù/hoàn điểm cho bạn sớm nhất.',
      });
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi kết nối khi gửi báo cáo CSKH.');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* 3 KPI cards (hiển thị khi đứng độc lập; ẩn khi nhúng ngay dưới 4 KPI của trang Hồ sơ cá nhân) */}
      {showSummaryCards && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-amber-800/50 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-amber-800 dark:text-amber-300">
              <span>Tia Sáng hiện có</span>
              <span className="w-7 h-7 rounded-lg bg-amber-100/90 dark:bg-amber-900/45 flex items-center justify-center">
                <TiaSangIcon className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {balance?.currentPoints ?? '—'}
              </span>
              <span className="text-xs text-slate-600 dark:text-slate-400">Tia Sáng</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Hôm nay đã dùng {balance?.todaySummary?.pointsSpentToday ?? 0} • Thưởng +{balance?.todaySummary?.pointsRewardedToday ?? 0}
            </p>
          </Card>

          <Card className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-cyan-200/80 dark:border-cyan-800/50 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-cyan-800 dark:text-cyan-300">
              <span>Ngọc Tri Thức hiện có</span>
              <span className="w-7 h-7 rounded-lg bg-cyan-100/90 dark:bg-cyan-900/45 flex items-center justify-center">
                <NgocIcon className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {typeof balance?.diamonds === 'number'
                  ? new Intl.NumberFormat('vi-VN').format(balance.diamonds)
                  : '—'}
              </span>
              <span className="text-xs text-slate-600 dark:text-slate-400">Ngọc Tri Thức</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Tích lũy vĩnh viễn từ đề Khó (≥8.5đ), BXH &amp; thành tựu
            </p>
          </Card>

          <Card className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span>Tổng nhật ký giao dịch</span>
              <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-[#00B8DD] flex items-center justify-center">
                <History className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {totalItems}
              </span>
              <span className="text-xs text-slate-600 dark:text-slate-400">giao dịch</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Đồng bộ trực tiếp từ bảng exam_point_logs
            </p>
          </Card>
        </div>
      )}

      {/* Bảng sổ cái giao dịch Tia Sáng & Ngọc Tri Thức */}
      <Card className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-amber-800/50 shadow-xs space-y-4">
        {/* Header sổ cái + nút Báo cáo CSKH chung + Thu gọn */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-50 to-cyan-50 dark:from-amber-950/50 dark:to-cyan-950/50 border border-amber-200/80 dark:border-amber-800/50 flex items-center justify-center gap-0.5 shrink-0">
              <TiaSangIcon className="w-4 h-4" />
              <NgocIcon className="w-3.5 h-3.5 -ml-1" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight">
                  Lịch Sử Biến Động Tia Sáng &amp; Ngọc Tri Thức
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold tabular-nums bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60">
                  {totalItems} giao dịch
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Hôm nay đã dùng <strong className="text-slate-700 dark:text-slate-200">{balance?.todaySummary?.pointsSpentToday ?? 0}</strong> Tia Sáng • Thưởng <strong className="text-emerald-600 dark:text-emerald-400">+{balance?.todaySummary?.pointsRewardedToday ?? 0}</strong> • Nếu phát hiện cộng/trừ nhầm, hãy bấm Báo lỗi ở từng giao dịch để CSKH đối soát.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void fetchData()}
              disabled={loading}
              className="h-8 px-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 cursor-pointer gap-1.5"
            >
              <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
              <span>Làm mới</span>
            </Button>
            {onClose && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClose}
                className="h-8 px-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 cursor-pointer gap-1"
              >
                <span>Thu gọn</span>
                <ChevronUp className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        </div>

        {/* Bộ lọc danh mục */}
        <div className="flex flex-wrap items-center gap-1.5">
          {ACTION_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => handleFilterChange(f.id)}
              className={cn(
                'px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer',
                actionFilter === f.id
                  ? 'bg-[#00B8DD] text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Danh sách giao dịch */}
        {loading ? (
          <div className="space-y-2.5 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-20 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
            ))}
          </div>
        ) : error ? (
          <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20 flex items-center justify-between gap-3">
            <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
            <Button type="button" size="sm" variant="outline" onClick={() => void fetchData()}>
              Thử lại
            </Button>
          </div>
        ) : logs.length === 0 ? (
          <div className="py-10 text-center space-y-1.5 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/30">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Chưa có giao dịch Tia Sáng / Ngọc Tri Thức nào trong mục này
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Mọi lượt điểm danh, bắt đầu làm đề, thưởng điểm cao, đổi quà và điều chỉnh CSKH đều được ghi nhận minh bạch tại đây.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {logs.map((log) => {
              const meta = resolveLogMeta(log);
              const isPositive = log.pointsDelta >= 0;
              const cleanedNote = sanitizePointNote(log.note);
              const isReported = Boolean(reportedLogIds[log.id]);

              return (
                <div
                  key={log.id}
                  className="group p-3.5 sm:p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-950/50 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-2xs transition-all flex flex-col sm:flex-row sm:items-stretch justify-between gap-3"
                >
                  {/* Trái + Giữa: Icon chiều giao dịch + Chi tiết có phân cấp */}
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div
                      className={cn(
                        'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border',
                        meta.isCskh
                          ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800/60'
                          : isPositive
                            ? meta.isNgoc
                              ? 'bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-300 border-cyan-200/80 dark:border-cyan-800/60'
                              : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/60'
                            : 'bg-rose-50 dark:bg-rose-950/35 text-rose-600 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/60'
                      )}
                    >
                      {meta.isCskh ? (
                        <Headphones className="w-4 h-4" />
                      ) : isPositive ? (
                        <ArrowUpRight className="w-4 h-4" />
                      ) : (
                        <ArrowDownRight className="w-4 h-4" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      {/* Dòng 1: Tiêu đề hành động + Nhãn loại điểm đồng bộ SVG + Điểm bài thi */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white">
                          {meta.label}
                        </span>

                        <span
                          className={cn(
                            'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border',
                            meta.isNgoc
                              ? 'bg-cyan-50 dark:bg-cyan-950/50 text-cyan-800 dark:text-cyan-300 border-cyan-200/80 dark:border-cyan-800/60'
                              : 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60'
                          )}
                        >
                          {meta.isNgoc ? (
                            <NgocIcon className="w-3 h-3" flat />
                          ) : (
                            <TiaSangIcon className="w-3 h-3" flat />
                          )}
                          <span>{meta.isNgoc ? 'Ngọc Tri Thức' : 'Tia Sáng'}</span>
                        </span>

                        {typeof log.examScore === 'number' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 tabular-nums">
                            Điểm: {Number(log.examScore).toFixed(log.examScore % 1 === 0 ? 0 : 2)}/10
                          </span>
                        )}
                      </div>

                      {/* Dòng 2: Tên đề thi (nếu có) & Nội dung giải thích đã làm sạch emoji */}
                      {log.examTitle && !meta.isCskh && (
                        <p className="text-[11.5px] font-medium text-slate-700 dark:text-slate-200 truncate">
                          {log.examTitle}
                        </p>
                      )}
                      {cleanedNote && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed break-words">
                          {cleanedNote}
                        </p>
                      )}

                      {/* Dòng 3: Metadata thời gian + Biến động số dư + Mã GD */}
                      <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{formatDateTimeVN(log.createdAt)}</span>
                        </span>

                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100/90 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-medium tabular-nums">
                          <span>
                            Số dư: {log.pointsBefore} → <strong>{log.pointsAfter}</strong>
                          </span>
                          {meta.isNgoc ? (
                            <NgocIcon className="w-3 h-3" flat />
                          ) : (
                            <TiaSangIcon className="w-3 h-3" flat />
                          )}
                        </span>

                        <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                          #{log.id.slice(0, 8).toUpperCase()}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Phải: Nút Báo lỗi nhỏ gọn góc trên + Khối biến động điểm phía dưới */}
                  <div className="flex flex-row-reverse sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                    {isReported ? (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
                        <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                        <span>Đã báo</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openReportModal(log)}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200/80 dark:hover:border-rose-800/60 transition-colors cursor-pointer"
                        title="Báo cáo CSKH nếu giao dịch này cộng/trừ sai"
                      >
                        <Flag className="w-2.5 h-2.5 shrink-0" />
                        <span>Báo lỗi</span>
                      </button>
                    )}

                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-sm font-extrabold tabular-nums border my-auto',
                        log.pointsDelta === 0
                          ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200/90 dark:border-indigo-800/60'
                          : isPositive
                            ? meta.isNgoc
                              ? 'bg-cyan-50 dark:bg-cyan-950/50 text-cyan-700 dark:text-cyan-300 border-cyan-200/90 dark:border-cyan-800/60'
                              : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200/90 dark:border-emerald-800/60'
                            : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200/90 dark:border-rose-800/60'
                      )}
                    >
                      <span>
                        {log.pointsDelta === 0
                          ? 'Đối soát'
                          : isPositive
                            ? `+${log.pointsDelta}`
                            : log.pointsDelta}
                      </span>
                      {meta.isNgoc ? (
                        <NgocIcon className="w-4 h-4" />
                      ) : (
                        <TiaSangIcon className="w-4 h-4" />
                      )}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Phân trang */}
        {totalPages > 1 && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Trang {page} / {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-xl text-xs cursor-pointer"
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
                className="rounded-xl text-xs cursor-pointer"
              >
                Sau
                <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Modal Gửi Báo Cáo CSKH (Portal lên document.body để không bị Navbar che) */}
      {isReportModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[999] flex items-center justify-center p-4 sm:p-6 bg-slate-950/55 backdrop-blur-xs animate-in fade-in duration-150"
            onClick={() => {
              if (!isSubmittingReport) setIsReportModalOpen(false);
            }}
          >
            <div
              className="w-full max-w-lg max-h-[calc(100vh-2.5rem)] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl animate-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
            {/* Header Modal */}
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-gradient-to-r from-rose-50/70 via-white to-amber-50/50 dark:from-rose-950/30 dark:via-slate-900 dark:to-amber-950/20">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-4.5 h-4.5" />
                </span>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Báo Cáo CSKH — Đối Soát Tia Sáng &amp; Ngọc
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Yêu cầu được gửi trực tiếp tới quản trị viên CSKH để kiểm tra &amp; bù/hoàn điểm.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isSubmittingReport}
                onClick={() => setIsReportModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitCskhReport} className="p-5 space-y-4">
              {/* Khung tóm tắt giao dịch đang báo cáo */}
              {reportingLog ? (
                (() => {
                  const m = resolveLogMeta(reportingLog);
                  const pos = reportingLog.pointsDelta >= 0;
                  return (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Giao dịch cần kiểm tra • #{reportingLog.id.slice(0, 8).toUpperCase()}
                        </span>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold tabular-nums',
                            pos
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                          )}
                        >
                          {pos ? `+${reportingLog.pointsDelta}` : reportingLog.pointsDelta}
                          {m.isNgoc ? (
                            <NgocIcon className="w-3.5 h-3.5" />
                          ) : (
                            <TiaSangIcon className="w-3.5 h-3.5" />
                          )}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {m.label}
                        {reportingLog.examTitle ? ` — ${reportingLog.examTitle}` : ''}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                        {formatDateTimeVN(reportingLog.createdAt)} • Số dư: {reportingLog.pointsBefore} →{' '}
                        <strong>{reportingLog.pointsAfter}</strong> {m.isNgoc ? 'Ngọc Tri Thức' : 'Tia Sáng'}
                      </p>
                    </div>
                  );
                })()
              ) : (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Số dư hiện tại của bạn:
                  </span>
                  <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
                    <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                      {balance?.currentPoints ?? 0}
                      <TiaSangIcon className="w-3.5 h-3.5" />
                    </span>
                    <span className="inline-flex items-center gap-1 text-cyan-700 dark:text-cyan-300">
                      {balance?.diamonds ?? 0}
                      <NgocIcon className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              )}

              {/* Chọn loại sự cố */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Loại sự cố gặp phải <span className="text-rose-500">*</span>
                </label>
                <div className="space-y-1.5">
                  {CSKH_ISSUE_TYPES.map((item) => (
                    <label
                      key={item}
                      className={cn(
                        'flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors',
                        reportIssueType === item
                          ? 'border-[#00B8DD] bg-cyan-50/50 dark:bg-cyan-950/30 text-slate-900 dark:text-white font-semibold'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      )}
                    >
                      <input
                        type="radio"
                        name="cskh_issue_type"
                        checked={reportIssueType === item}
                        onChange={() => setReportIssueType(item)}
                        className="accent-[#00B8DD]"
                      />
                      <span>{item}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Mô tả chi tiết */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Mô tả chi tiết <span className="text-slate-400 font-normal">(Không bắt buộc)</span>
                </label>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Ví dụ: Em nộp đề Toán cơ bản được 9.0 điểm lúc 13:45 nhưng chưa thấy cộng +1 Tia Sáng, hoặc bị trừ 2 lần..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00B8DD]"
                />
              </div>

              {/* Footer Modal */}
              <div className="pt-2 flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSubmittingReport}
                  onClick={() => setIsReportModalOpen(false)}
                  className="rounded-xl text-xs cursor-pointer"
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmittingReport}
                  className="rounded-xl text-xs font-bold bg-[#00B8DD] hover:bg-[#009bbd] text-white px-4 cursor-pointer gap-1.5"
                >
                  {isSubmittingReport ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang gửi...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Gửi báo cáo CSKH</span>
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
