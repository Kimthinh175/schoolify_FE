'use client';

import * as React from 'react';
import {
  Search,
  RefreshCw,
  Download,
  ShieldCheck,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRight,
  Clock,
  Users,
  History,
  X,
  Eye,
  Sliders,
  FileText,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { Pagination } from '@/components/ui/pagination';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { TiaSangIcon, NgocIcon } from '@/components/ui/point-icons';
import {
  examPointsService,
  type AdminPointAdjustmentItem,
  type AdminPointAdjustmentsSummary,
} from '@/services/exam-points.service';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface AdminPointAdjustmentsPanelProps {
  refreshKey?: number;
  selectedUser?: { id: string; name: string; email: string } | null;
  onClearSelectedUser?: () => void;
  onSelectStudentById?: (userId: string) => void;
  onOpenAdjustForUserId?: (userId: string) => void;
  onTotalCountChange?: (total: number) => void;
}

const ITEMS_PER_PAGE = 12;

function formatDateTimeVN(iso: string): { date: string; time: string; full: string } {
  try {
    const d = new Date(iso);
    const date = d.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    const time = d.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    return { date, time, full: `${date} ${time}` };
  } catch {
    return { date: iso, time: '', full: iso };
  }
}

function formatRelativeTimeVN(iso: string): string {
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} giờ trước`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay} ngày trước`;
  return '';
}

function formatNum(val: number): string {
  return new Intl.NumberFormat('vi-VN').format(val);
}

export function AdminPointAdjustmentsPanel({
  refreshKey = 0,
  selectedUser = null,
  onClearSelectedUser,
  onSelectStudentById,
  onOpenAdjustForUserId,
  onTotalCountChange,
}: AdminPointAdjustmentsPanelProps) {
  const [items, setItems] = React.useState<AdminPointAdjustmentItem[]>([]);
  const [summary, setSummary] = React.useState<AdminPointAdjustmentsSummary>({
    totalAdjustments: 0,
    todayAdjustments: 0,
    uniqueStudentsHelped: 0,
    totalTiaSangAdded: 0,
    totalTiaSangDeducted: 0,
    netTiaSang: 0,
    totalNgocAdded: 0,
    totalNgocDeducted: 0,
    netNgoc: 0,
  });
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [totalItems, setTotalItems] = React.useState(0);

  const [searchInput, setSearchInput] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [currencyFilter, setCurrencyFilter] = React.useState<'ALL' | 'TIA_SANG' | 'NGOC_TRI_THUC'>('ALL');
  const [directionFilter, setDirectionFilter] = React.useState<'ALL' | 'CREDIT' | 'DEBIT'>('ALL');

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [detailLog, setDetailLog] = React.useState<AdminPointAdjustmentItem | null>(null);

  // Debounce search input
  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 260);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Reset page when filter changes
  React.useEffect(() => {
    setPage(1);
  }, [currencyFilter, directionFilter, selectedUser?.id]);

  const fetchAdjustments = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await examPointsService.getAdminAdjustments({
        page,
        limit: ITEMS_PER_PAGE,
        search: debouncedSearch || undefined,
        userId: selectedUser?.id || undefined,
        currency: currencyFilter,
        direction: directionFilter,
      });
      if (!res) {
        setError('Không thể tải nhật ký bù / hoàn điểm từ máy chủ.');
        return;
      }
      setItems(res.items || []);
      setSummary(res.summary);
      setTotalItems(res.pagination?.totalItems ?? res.items.length);
      setTotalPages(Math.max(1, res.pagination?.totalPages ?? 1));
      if (!selectedUser?.id && onTotalCountChange) {
        onTotalCountChange(res.summary?.totalAdjustments ?? 0);
      }
    } catch (err: any) {
      setError(err?.message || 'Lỗi kết nối khi tải nhật ký kiểm toán.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, selectedUser?.id, currencyFilter, directionFilter, onTotalCountChange]);

  React.useEffect(() => {
    void fetchAdjustments();
  }, [fetchAdjustments, refreshKey]);

  const hasActiveFilters =
    Boolean(debouncedSearch) ||
    currencyFilter !== 'ALL' ||
    directionFilter !== 'ALL' ||
    Boolean(selectedUser);

  const handleExportCsv = () => {
    if (items.length === 0) {
      toast.info('Không có bản ghi nào để xuất CSV.');
      return;
    }
    const escapeCsv = (v: unknown) => {
      const s = String(v ?? '').replace(/"/g, '""');
      return `"${s}"`;
    };
    const headers = [
      'Mã giao dịch',
      'Thời gian',
      'Học sinh',
      'Email',
      'Số điện thoại',
      'Loại điểm',
      'Số dư trước',
      'Biến động',
      'Số dư sau',
      'Lý do CSKH',
      'Quản trị viên thực hiện',
    ];
    const rows = items.map((it) => [
      it.id,
      formatDateTimeVN(it.createdAt).full,
      it.student.fullname,
      it.student.email,
      it.student.phone || '',
      it.currency === 'NGOC_TRI_THUC' ? 'Ngọc Tri Thức' : 'Tia Sáng',
      it.pointsBefore,
      it.pointsDelta > 0 ? `+${it.pointsDelta}` : String(it.pointsDelta),
      it.pointsAfter,
      it.reason,
      it.adminActor,
    ]);
    const csvContent =
      '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `schoolify-bu-hoan-diem-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Đã xuất ${items.length} bản ghi bù / hoàn điểm ra tệp CSV!`);
  };

  return (
    <div className="space-y-5">
      {/* 1. 4 Thẻ KPI Tổng Hợp CSKH */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Tổng lượt bù / hoàn
            </span>
            <span className="w-8 h-8 rounded-xl bg-[#00B8DD]/10 text-[#00B8DD] flex items-center justify-center">
              <History className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {formatNum(summary.totalAdjustments)}
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-800/60">
              Hôm nay: +{summary.todayAdjustments}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">Lưu vết trực tiếp từ bảng exam_point_logs</p>
        </Card>

        <Card className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200/70 dark:border-amber-900/40 shadow-xs flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
              Tia Sáng bù / thu hồi
            </span>
            <span className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center">
              <TiaSangIcon className="w-4 h-4" flat />
            </span>
          </div>
          <div className="flex items-baseline gap-2.5 tabular-nums">
            <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              +{formatNum(summary.totalTiaSangAdded)}
            </span>
            {summary.totalTiaSangDeducted > 0 && (
              <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                / -{formatNum(summary.totalTiaSangDeducted)}
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400 tabular-nums">
            Biến động ròng:{' '}
            <strong className="text-slate-700 dark:text-slate-300">
              {summary.netTiaSang >= 0 ? '+' : ''}
              {formatNum(summary.netTiaSang)} Tia Sáng
            </strong>
          </p>
        </Card>

        <Card className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-cyan-200/70 dark:border-cyan-900/40 shadow-xs flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#007D99] dark:text-[#00B8DD]">
              Ngọc Tri Thức bù / thu hồi
            </span>
            <span className="w-8 h-8 rounded-xl bg-cyan-50 dark:bg-cyan-950/50 flex items-center justify-center">
              <NgocIcon className="w-4 h-4" flat />
            </span>
          </div>
          <div className="flex items-baseline gap-2.5 tabular-nums">
            <span className="text-2xl font-bold text-[#007D99] dark:text-[#00B8DD]">
              +{formatNum(summary.totalNgocAdded)}
            </span>
            {summary.totalNgocDeducted > 0 && (
              <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                / -{formatNum(summary.totalNgocDeducted)}
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400 tabular-nums">
            Biến động ròng:{' '}
            <strong className="text-slate-700 dark:text-slate-300">
              {summary.netNgoc >= 0 ? '+' : ''}
              {formatNum(summary.netNgoc)} Ngọc
            </strong>
          </p>
        </Card>

        <Card className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Học sinh đã hỗ trợ
            </span>
            <span className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatNum(summary.uniqueStudentsHelped)}
          </div>
          <p className="text-[11px] text-slate-400">
            Tài khoản được ghi nhận hoàn / bù CSKH
          </p>
        </Card>
      </div>

      {/* 2. Thanh Bộ Lọc & Tìm Kiếm */}
      <Card className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
        {selectedUser && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#00B8DD]/10 border border-[#00B8DD]/30 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 text-[#00B8DD] shrink-0" />
              <span className="text-slate-700 dark:text-slate-200 truncate">
                Đang xem nhật ký CSKH của học sinh:{' '}
                <strong className="text-[#007D99] dark:text-[#00B8DD]">{selectedUser.name}</strong>{' '}
                <span className="text-slate-500 font-mono text-[11px]">({selectedUser.email})</span>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {onOpenAdjustForUserId && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => onOpenAdjustForUserId(selectedUser.id)}
                  className="h-7 px-2.5 text-[11px] font-semibold bg-[#00B8DD] hover:bg-[#009BBD] text-white cursor-pointer"
                >
                  <Sliders className="w-3 h-3 mr-1" />
                  Bù / hoàn thêm
                </Button>
              )}
              {onClearSelectedUser && (
                <button
                  type="button"
                  onClick={onClearSelectedUser}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Xem tất cả
                </button>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
          {/* Lọc Loại điểm & Chiều */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-800/80 p-0.5 rounded-xl border border-slate-200/60 dark:border-slate-700/60 text-xs">
              {[
                { id: 'ALL', label: 'Tất cả loại' },
                { id: 'TIA_SANG', label: 'Tia Sáng' },
                { id: 'NGOC_TRI_THUC', label: 'Ngọc Tri Thức' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCurrencyFilter(opt.id as any)}
                  className={cn(
                    'px-2.5 py-1.5 rounded-lg font-semibold transition-all cursor-pointer inline-flex items-center gap-1 whitespace-nowrap',
                    currencyFilter === opt.id
                      ? 'bg-white dark:bg-slate-900 text-[#00B8DD] shadow-2xs'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  )}
                >
                  {opt.id === 'TIA_SANG' && <TiaSangIcon className="w-3.5 h-3.5" />}
                  {opt.id === 'NGOC_TRI_THUC' && <NgocIcon className="w-3.5 h-3.5" />}
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-800/80 p-0.5 rounded-xl border border-slate-200/60 dark:border-slate-700/60 text-xs">
              {[
                { id: 'ALL', label: 'Mọi chiều' },
                { id: 'CREDIT', label: 'Cộng bù (+)' },
                { id: 'DEBIT', label: 'Thu hồi (-)' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDirectionFilter(opt.id as any)}
                  className={cn(
                    'px-2.5 py-1.5 rounded-lg font-semibold transition-all cursor-pointer whitespace-nowrap',
                    directionFilter === opt.id
                      ? 'bg-white dark:bg-slate-900 text-[#00B8DD] shadow-2xs'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Ô tìm kiếm & Nút thao tác */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 xl:flex-1 xl:justify-end min-w-0">
            <div className="relative flex-1 min-w-[180px] xl:max-w-[260px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm học sinh, SĐT, lý do, admin..."
                className="h-9 w-full pl-8 text-xs bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800"
              />
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void fetchAdjustments()}
              disabled={loading}
              className="h-9 px-3 text-xs font-semibold border-slate-200 dark:border-slate-700 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <RefreshCw className={cn('w-3.5 h-3.5 mr-1.5', loading && 'animate-spin')} />
              Làm mới
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              disabled={items.length === 0}
              className="h-9 px-3 text-xs font-semibold border-[#00B8DD]/40 text-[#007D99] dark:text-[#00B8DD] hover:bg-[#00B8DD]/10 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" />
              Xuất CSV
            </Button>
          </div>
        </div>
      </Card>

      {/* 3. Bảng Nhật Ký Kiểm Toán Bù / Hoàn Điểm */}
      <Card className="p-0 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        {error ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{error}</p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void fetchAdjustments()}
              className="h-8 text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              Thử lại
            </Button>
          </div>
        ) : loading && items.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-[#00B8DD]" />
            <span>Đang tải nhật ký bù / hoàn điểm CSKH...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
              <FileText className="w-5 h-5" />
            </div>
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              Chưa có bản ghi bù / hoàn điểm nào
            </p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              {hasActiveFilters
                ? 'Không tìm thấy giao dịch phù hợp với bộ lọc hiện tại. Hãy thử thay đổi từ khóa hoặc đặt lại bộ lọc.'
                : 'Khi Quản trị viên thực hiện bù hoặc hoàn Tia Sáng / Ngọc Tri Thức cho học sinh, toàn bộ biên lai kiểm toán sẽ tự động lưu tại đây.'}
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Card Stack (< lg) */}
            <div className="lg:hidden divide-y divide-slate-100 dark:divide-slate-800/70">
              {items.map((item) => {
                const isNgoc = item.currency === 'NGOC_TRI_THUC';
                const isCredit = item.pointsDelta >= 0;
                const dt = formatDateTimeVN(item.createdAt);
                const rel = formatRelativeTimeVN(item.createdAt);
                const initial = (item.student.fullname || 'H').charAt(0).toUpperCase();

                return (
                  <div
                    key={item.id}
                    onClick={() => setDetailLog(item)}
                    className="p-4 space-y-2.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center shrink-0">
                          {initial}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {item.student.fullname}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">{item.student.email}</p>
                        </div>
                      </div>

                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold tabular-nums shrink-0',
                          isCredit
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/60'
                        )}
                      >
                        {isNgoc ? <NgocIcon className="w-3.5 h-3.5" flat /> : <TiaSangIcon className="w-3.5 h-3.5" flat />}
                        <span>
                          {isCredit ? '+' : ''}
                          {formatNum(item.pointsDelta)}
                        </span>
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-950/60 rounded-xl px-3 py-2 border border-slate-100 dark:border-slate-800">
                      {item.reason}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1 tabular-nums font-medium">
                        Số dư: <strong>{formatNum(item.pointsBefore)}</strong>
                        <ArrowRight className="w-3 h-3 text-slate-400" />
                        <strong className="text-[#007D99] dark:text-[#00B8DD]">
                          {formatNum(item.pointsAfter)}
                        </strong>
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-400">
                        <Clock className="w-3 h-3" />
                        {rel || dt.full}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1 text-[11px]">
                      <span className="inline-flex items-center gap-1 text-slate-500 truncate">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#00B8DD] shrink-0" />
                        <span className="truncate">{item.adminActor}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table (lg+) */}
            <div className="hidden lg:block">
              <Table>
                <TableHeader className="bg-slate-50/80 dark:bg-slate-800/40 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <TableRow className="border-b border-slate-200/70 dark:border-slate-800">
                    <TableHead className="py-3 px-4 w-[145px]">Thời gian</TableHead>
                    <TableHead className="py-3 px-4">Học sinh được bù / hoàn</TableHead>
                    <TableHead className="py-3 px-4">Loại điểm & Biến động</TableHead>
                    <TableHead className="py-3 px-4">Số dư Trước → Sau</TableHead>
                    <TableHead className="py-3 px-4">Lý do CSKH & Người thực hiện</TableHead>
                    <TableHead className="py-3 px-4 text-right w-[105px]">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
                  {items.map((item) => {
                    const isNgoc = item.currency === 'NGOC_TRI_THUC';
                    const isCredit = item.pointsDelta >= 0;
                    const dt = formatDateTimeVN(item.createdAt);
                    const rel = formatRelativeTimeVN(item.createdAt);
                    const initial = (item.student.fullname || 'H').charAt(0).toUpperCase();

                    return (
                      <TableRow
                        key={item.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                      >
                        {/* Thời gian */}
                        <TableCell className="py-3.5 px-4 align-top whitespace-nowrap">
                          <div className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                            {dt.date}
                          </div>
                          <div className="text-[11px] text-slate-400 tabular-nums flex items-center gap-1 mt-0.5">
                            <span>{dt.time}</span>
                            {rel && (
                              <span className="text-[10px] text-[#007D99] dark:text-[#00B8DD] font-medium">
                                · {rel}
                              </span>
                            )}
                          </div>
                        </TableCell>

                        {/* Học sinh */}
                        <TableCell className="py-3.5 px-4 align-top">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center shrink-0">
                              {initial}
                            </div>
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() =>
                                  onSelectStudentById
                                    ? onSelectStudentById(item.student.userId)
                                    : setDetailLog(item)
                                }
                                className="font-bold text-slate-900 dark:text-white hover:text-[#00B8DD] transition-colors truncate block max-w-[200px] text-left cursor-pointer"
                                title={
                                  onSelectStudentById
                                    ? 'Xem hồ sơ chi tiết học sinh'
                                    : 'Xem biên lai kiểm toán chi tiết'
                                }
                              >
                                {item.student.fullname}
                              </button>
                              <p className="text-[11px] text-slate-400 truncate max-w-[210px]">
                                {item.student.email}
                                {item.student.phone ? ` • ${item.student.phone}` : ''}
                              </p>
                            </div>
                          </div>
                        </TableCell>

                        {/* Loại điểm & Biến động */}
                        <TableCell className="py-3.5 px-4 align-top whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border',
                                isNgoc
                                  ? 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/40 dark:text-cyan-300 border-cyan-200/70 dark:border-cyan-800/60'
                                  : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200/70 dark:border-amber-800/60'
                              )}
                            >
                              {isNgoc ? (
                                <NgocIcon className="w-3.5 h-3.5" flat />
                              ) : (
                                <TiaSangIcon className="w-3.5 h-3.5" flat />
                              )}
                              <span>{isNgoc ? 'Ngọc Tri Thức' : 'Tia Sáng'}</span>
                            </span>

                            <span
                              className={cn(
                                'inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-extrabold tabular-nums',
                                item.pointsDelta === 0
                                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                                  : isCredit
                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                                    : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                              )}
                            >
                              {item.pointsDelta === 0 ? (
                                <span>Đối soát</span>
                              ) : (
                                <>
                                  {isCredit ? (
                                    <ArrowUpRight className="w-3.5 h-3.5" />
                                  ) : (
                                    <ArrowDownRight className="w-3.5 h-3.5" />
                                  )}
                                  {isCredit ? '+' : ''}
                                  {formatNum(item.pointsDelta)}
                                </>
                              )}
                            </span>
                          </div>
                        </TableCell>

                        {/* Số dư Trước -> Sau */}
                        <TableCell className="py-3.5 px-4 align-top whitespace-nowrap tabular-nums">
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800">
                            <span className="text-slate-500 font-medium">
                              {formatNum(item.pointsBefore)}
                            </span>
                            <ArrowRight className="w-3 h-3 text-slate-400" />
                            <span className="font-bold text-slate-900 dark:text-white">
                              {formatNum(item.pointsAfter)}
                            </span>
                          </div>
                        </TableCell>

                        {/* Lý do & Người thực hiện */}
                        <TableCell className="py-3.5 px-4 align-top max-w-[320px]">
                          <p
                            className="text-slate-800 dark:text-slate-200 font-medium leading-snug line-clamp-2"
                            title={item.reason}
                          >
                            {item.reason}
                          </p>
                          <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <ShieldCheck className="w-3 h-3 text-[#00B8DD] shrink-0" />
                            <span className="truncate max-w-[260px]" title={item.adminActor}>
                              {item.adminActor}
                            </span>
                          </div>
                        </TableCell>

                        {/* Thao tác */}
                        <TableCell className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setDetailLog(item)}
                              className="h-7 px-2 text-xs text-[#00B8DD] hover:bg-[#00B8DD]/10 cursor-pointer"
                              title="Xem biên lai kiểm toán chi tiết"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </Button>
                            {onOpenAdjustForUserId && item.student.userId && (
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => onOpenAdjustForUserId(item.student.userId)}
                                className="h-7 px-2 text-xs text-slate-600 hover:text-[#00B8DD] hover:bg-[#00B8DD]/10 dark:text-slate-300 cursor-pointer"
                                title="Tiếp tục bù / hoàn cho học sinh này"
                              >
                                <Sliders className="w-3.5 h-3.5" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            <Pagination
              currentPage={page}
              totalPages={totalPages}
              totalItems={totalItems}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={setPage}
              className="px-4 py-3 border-t border-slate-100 dark:border-slate-800"
            />
          </>
        )}
      </Card>

      {/* 4. Modal Biên Lai Kiểm Toán Chi Tiết */}
      <Dialog
        isOpen={Boolean(detailLog)}
        onClose={() => setDetailLog(null)}
        maxWidth="lg"
        title="Biên Lai Kiểm Toán Bù / Hoàn Điểm (CSKH)"
        description="Thông tin đối soát lưu trữ vĩnh viễn trong bảng exam_point_logs."
      >
        {detailLog && (
          <div className="space-y-4 text-xs pt-1">
            {/* Banner số tiền biến động */}
            <div
              className={cn(
                'p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3',
                detailLog.currency === 'NGOC_TRI_THUC'
                  ? 'bg-cyan-50/60 dark:bg-cyan-950/30 border-cyan-200/80 dark:border-cyan-800/60'
                  : 'bg-amber-50/60 dark:bg-amber-950/30 border-amber-200/80 dark:border-amber-800/60'
              )}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 flex items-center justify-center shadow-2xs">
                  {detailLog.currency === 'NGOC_TRI_THUC' ? (
                    <NgocIcon className="w-5 h-5" flat />
                  ) : (
                    <TiaSangIcon className="w-5 h-5" flat />
                  )}
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {detailLog.currency === 'NGOC_TRI_THUC' ? 'Ngọc Tri Thức' : 'Tia Sáng'}
                  </p>
                  <p
                    className={cn(
                      'text-xl font-black tabular-nums',
                      detailLog.pointsDelta >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    )}
                  >
                    {detailLog.pointsDelta >= 0 ? '+' : ''}
                    {formatNum(detailLog.pointsDelta)}{' '}
                    {detailLog.currency === 'NGOC_TRI_THUC' ? 'Ngọc' : 'Tia Sáng'}
                  </p>
                </div>
              </div>

              <div className="text-right tabular-nums">
                <p className="text-[10px] uppercase font-semibold text-slate-400">
                  Biến động số dư
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-white flex items-center justify-end gap-1.5 mt-0.5">
                  <span className="text-slate-500">{formatNum(detailLog.pointsBefore)}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-[#007D99] dark:text-[#00B8DD]">
                    {formatNum(detailLog.pointsAfter)}
                  </span>
                </p>
              </div>
            </div>

            {/* Grid thông tin đối soát */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase">
                  Học sinh nhận hỗ trợ
                </span>
                <p className="font-bold text-slate-900 dark:text-white">
                  {detailLog.student.fullname}
                </p>
                <p className="text-[11px] text-slate-500 font-mono truncate">
                  {detailLog.student.email}
                  {detailLog.student.phone ? ` • ${detailLog.student.phone}` : ''}
                </p>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase">
                  Quản trị viên thực hiện
                </span>
                <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00B8DD] shrink-0" />
                  <span className="truncate">{detailLog.adminActor}</span>
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {formatDateTimeVN(detailLog.createdAt).full}
                </p>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1 sm:col-span-2">
                <span className="text-[10px] font-semibold text-slate-400 uppercase">
                  Lý do CSKH đã ghi nhận
                </span>
                <p className="font-semibold text-slate-800 dark:text-slate-200 leading-relaxed">
                  {detailLog.reason}
                </p>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase">
                  Mã bản ghi (exam_point_logs.id)
                </span>
                <p className="font-mono text-[11px] text-slate-600 dark:text-slate-300 break-all">
                  {detailLog.id}
                </p>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase">
                  Số dư hiện tại của học sinh
                </span>
                <div className="flex items-center gap-2 pt-0.5">
                  <Badge className="bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200/70 gap-1">
                    <TiaSangIcon className="w-3 h-3" flat />
                    {formatNum(detailLog.student.currentExamPoints)} Tia
                  </Badge>
                  <Badge className="bg-cyan-50 text-cyan-700 dark:bg-cyan-950/40 dark:text-cyan-300 border border-cyan-200/70 gap-1">
                    <NgocIcon className="w-3 h-3" flat />
                    {formatNum(detailLog.student.currentDiamonds)} Ngọc
                  </Badge>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
              {onSelectStudentById && detailLog.student.userId && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const uid = detailLog.student.userId;
                    setDetailLog(null);
                    onSelectStudentById(uid);
                  }}
                  className="h-8 text-xs font-semibold cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 mr-1" />
                  Xem hồ sơ 360°
                </Button>
              )}
              {onOpenAdjustForUserId && detailLog.student.userId && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    const uid = detailLog.student.userId;
                    setDetailLog(null);
                    onOpenAdjustForUserId(uid);
                  }}
                  className="h-8 text-xs font-semibold bg-[#00B8DD] hover:bg-[#009BBD] text-white cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5 mr-1" />
                  Bù / hoàn thêm
                </Button>
              )}
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
