'use client';

import * as React from 'react';
import { RefreshCw, ArrowUpRight, ArrowDownRight, History, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TiaSangIcon, NgocIcon } from '@/components/ui/point-icons';
import {
  examPointsService,
  ExamPointLogItem,
  ExamPointsBalanceResponse,
} from '@/services/exam-points.service';
import { useAuthStore } from '@/store/auth.store';

const ACTION_FILTERS = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'DAILY_CHECKIN', label: 'Điểm danh' },
  { id: 'START_EXAM', label: 'Làm đề (Tia Sáng)' },
  { id: 'SCORE_REWARD', label: 'Thưởng điểm cao' },
  { id: 'DAILY_GRANT_XIN', label: 'Cấp Ngọc gói' },
  { id: 'REDEEM_REWARD', label: 'Đổi quà' },
  { id: 'ADMIN_CSKH_ADJUST', label: 'Điều chỉnh CSKH' },
] as const;

const ACTION_META: Record<
  string,
  { label: string; currency: 'TIA_SANG' | 'NGOC' }
> = {
  DAILY_CHECKIN: { label: 'Điểm danh hàng ngày (+1 Ngọc)', currency: 'NGOC' },
  DAILY_GRANT_FREE: { label: 'Cấp Tia Sáng đầu ngày (Reset)', currency: 'TIA_SANG' },
  DAILY_GRANT_XIN: { label: 'Cấp Ngọc theo gói', currency: 'NGOC' },
  START_EXAM: { label: 'Phí bắt đầu bài thi', currency: 'TIA_SANG' },
  START_EXAM_FREE: { label: 'Phí bắt đầu bài thi', currency: 'TIA_SANG' },
  START_EXAM_DIAMONDS: { label: 'Phí bắt đầu bài thi (Ngọc)', currency: 'NGOC' },
  START_EXAM_XIN: { label: 'Phí bài thi (Ngọc)', currency: 'NGOC' },
  SCORE_REWARD: { label: 'Thưởng kết quả làm đề', currency: 'TIA_SANG' },
  SCORE_REWARD_8_5_SPARK: { label: 'Thưởng đạt 8.5–9.9đ (+1 Tia Sáng)', currency: 'TIA_SANG' },
  SCORE_REWARD_10_SPARK: { label: 'Thưởng đạt 10đ (+2 Tia Sáng)', currency: 'TIA_SANG' },
  SCORE_REWARD_8_5_XIN: { label: 'Thưởng cấp Khó 8.5–9.9đ (+1 Ngọc)', currency: 'NGOC' },
  SCORE_REWARD_10_XIN: { label: 'Thưởng cấp Khó 10đ (+2 Ngọc)', currency: 'NGOC' },
  SCORE_REWARD_XIN: { label: 'Thưởng Ngọc điểm cao', currency: 'NGOC' },
  SCORE_PENALTY: { label: 'Trừ điểm dưới ngưỡng', currency: 'TIA_SANG' },
  SCORE_PENALTY_UNDER_5: { label: 'Trừ điểm dưới 5.0đ (-1 Tia Sáng)', currency: 'TIA_SANG' },
  ACHIEVEMENT_REWARD: { label: 'Thưởng Thành tựu', currency: 'TIA_SANG' },
  REDEEM_REWARD: { label: 'Đổi quà Cửa hàng', currency: 'NGOC' },
  ADMIN_CSKH_ADJUST: { label: 'Hỗ trợ CSKH', currency: 'TIA_SANG' },
  ADMIN_MANUAL_ADJUST: { label: 'Điều chỉnh CSKH', currency: 'TIA_SANG' },
};

function resolveLogMeta(log: ExamPointLogItem) {
  const mapped = ACTION_META[log.actionType];
  if (log.examLevel === 'NGOC_TRI_THUC') {
    return {
      label:
        log.actionType === 'ADMIN_CSKH_ADJUST' || log.actionType === 'ADMIN_MANUAL_ADJUST'
          ? 'Hỗ trợ CSKH (Ngọc Tri Thức)'
          : mapped?.label || log.actionType,
      isNgoc: true,
    };
  }
  if (log.examLevel === 'TIA_SANG') {
    return {
      label:
        log.actionType === 'ADMIN_CSKH_ADJUST' || log.actionType === 'ADMIN_MANUAL_ADJUST'
          ? 'Hỗ trợ CSKH (Tia Sáng)'
          : mapped?.label || log.actionType,
      isNgoc: false,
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
  };
}

function formatDateTimeVN(iso: string): string {
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function ExamPointHistoryPanel() {
  const { user, isAuthenticated } = useAuthStore();
  const [balance, setBalance] = React.useState<ExamPointsBalanceResponse | null>(null);
  const [logs, setLogs] = React.useState<ExamPointLogItem[]>([]);
  const [actionFilter, setActionFilter] = React.useState<string>('ALL');
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [totalItems, setTotalItems] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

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
          userId: user.id,
          page,
          limit: 15,
          actionType: actionFilter === 'ALL' ? undefined : actionFilter,
        }),
      ]);
      if (balRes) setBalance(balRes);
      if (histRes) {
        setLogs(histRes.items || []);
        setTotalItems(histRes.pagination?.totalItems ?? histRes.items?.length ?? 0);
        setTotalPages(Math.max(1, histRes.pagination?.totalPages ?? 1));
      } else {
        setError('Không thể tải lịch sử biến động Tia Sáng & Ngọc từ máy chủ.');
      }
    } catch (err: any) {
      setError(err?.message || 'Lỗi kết nối khi tải lịch sử điểm.');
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

  const handleFilterChange = (next: string) => {
    setActionFilter(next);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      {/* 3 KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Tia Sáng hiện có</span>
            <TiaSangIcon className="w-4 h-4 text-amber-500" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {balance?.currentPoints ?? '—'}
            </span>
            <span className="text-xs text-slate-500">Tia Sáng</span>
          </div>
          <p className="text-[11px] text-slate-400">
            Hôm nay đã dùng {balance?.todaySummary?.pointsSpentToday ?? 0} • Thưởng +{balance?.todaySummary?.pointsRewardedToday ?? 0}
          </p>
        </Card>

        <Card className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Ngọc Tri Thức hiện có</span>
            <NgocIcon className="w-4 h-4 text-[#00B8DD]" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {typeof balance?.diamonds === 'number'
                ? new Intl.NumberFormat('vi-VN').format(balance.diamonds)
                : '—'}
            </span>
            <span className="text-xs text-slate-500">Ngọc</span>
          </div>
          <p className="text-[11px] text-slate-400">
            Tích lũy vĩnh viễn từ điểm danh, đề Khó (≥8.5đ), BXH &amp; thành tựu
          </p>
        </Card>

        <Card className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Tổng nhật ký giao dịch</span>
            <History className="w-4 h-4 text-[#00B8DD]" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {totalItems}
            </span>
            <span className="text-xs text-slate-500">bản ghi</span>
          </div>
          <p className="text-[11px] text-slate-400">
            Đồng bộ trực tiếp từ bảng exam_point_logs
          </p>
        </Card>
      </div>

      {/* Filter & Refresh */}
      <Card className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            {ACTION_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => handleFilterChange(f.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  actionFilter === f.id
                    ? 'bg-[#00B8DD] text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void fetchData()}
            disabled={loading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
            className="rounded-xl text-xs shrink-0 cursor-pointer"
          >
            Làm mới
          </Button>
        </div>

        {loading ? (
          <div className="space-y-2.5 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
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
          <div className="py-10 text-center space-y-1.5">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Chưa có giao dịch Tia Sáng / Ngọc nào trong mục này
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Mọi lượt điểm danh, bắt đầu làm đề, thưởng điểm cao và đổi quà đều sẽ được ghi lại minh bạch tại đây.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {logs.map((log) => {
              const meta = resolveLogMeta(log);
              const isPositive = log.pointsDelta >= 0;
              return (
                <div
                  key={log.id}
                  className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isPositive
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {isPositive ? (
                        <ArrowUpRight className="w-4 h-4" />
                      ) : (
                        <ArrowDownRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {meta.label}
                        </span>
                        {log.examTitle && (
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            • {log.examTitle}
                          </span>
                        )}
                      </div>
                      {log.note && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 break-words">
                          {log.note
                            .replace(/Kim Cương|Điểm Xịn/gi, 'Ngọc Tri Thức')
                            .replace(/Điểm Free/gi, 'Tia Sáng')
                            .replace(/\s*\(⚡\)/g, '')
                            .replace(/⚡/g, '✨')}
                        </p>
                      )}
                      <p className="text-[11px] text-slate-400">
                        {formatDateTimeVN(log.createdAt)} • Số dư: {log.pointsBefore} → {log.pointsAfter}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums ${
                        isPositive
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {isPositive ? `+${log.pointsDelta}` : log.pointsDelta}
                      {meta.isNgoc ? (
                        <NgocIcon className="w-3.5 h-3.5" />
                      ) : (
                        <TiaSangIcon className="w-3.5 h-3.5" />
                      )}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>
              Trang {page} / {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
                className="h-8 rounded-lg text-xs"
              >
                Trước
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                className="h-8 rounded-lg text-xs"
              >
                Sau
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
