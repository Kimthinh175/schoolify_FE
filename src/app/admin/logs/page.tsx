'use client';

import * as React from 'react';
import {
  Search,
  RefreshCw,
  ScrollText,
  Clock,
  Users,
  AlertTriangle,
  CheckCircle2,
  Eye,
  Download,
  RotateCcw,
  ChevronDown,
  Check,
  Shield,
  Globe,
  Monitor,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { Pagination } from '@/components/ui/pagination';
import { DropdownMenu, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  adminLogsService,
  type AdminLogItem,
  type AdminLogsSummary,
} from '@/services/admin-logs.service';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const LOGS_PER_PAGE = 15;

const MODULE_LABELS: Record<string, string> = {
  ALL: 'Tất cả phân hệ',
  auth: 'Xác thực & Đăng nhập',
  users: 'Người dùng & Phân quyền',
  points: 'Điểm & CSKH',
  orders: 'Hóa đơn & Thanh toán',
  packages: 'Gói đăng ký',
  questions: 'Ngân hàng câu hỏi',
  exams: 'Ma trận & Đề thi',
  forum: 'Diễn đàn & Kiểm duyệt',
  news: 'Tin tức CMS',
  achievements: 'Thành tựu & Danh hiệu',
  leaderboard: 'Bảng xếp hạng',
  notifications: 'Thông báo hệ thống',
  reports: 'Báo lỗi CSKH',
  store: 'Cửa hàng & Vật phẩm',
  agent: 'Trợ lý AI & Docx',
  reviews: 'Đánh giá học viên',
};

const METHOD_BADGE_MAP: Record<string, string> = {
  POST: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  PATCH: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800',
  PUT: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  DELETE: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
};

function formatDateTimeVN(iso: string) {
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

function LogFilterDropdown({
  value,
  options,
  onChange,
}: {
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (next: string) => void;
}) {
  const current = options.find((o) => o.value === value) || options[0];
  return (
    <DropdownMenu
      align="left"
      className="min-w-[210px] rounded-2xl p-1.5 shadow-xl border-slate-200 dark:border-slate-800"
      trigger={
        <div className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-[#00B8DD]/60 text-xs text-slate-800 dark:text-slate-200 font-semibold inline-flex items-center justify-between gap-2 transition-all select-none cursor-pointer">
          <span className="truncate">{current?.label}</span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        </div>
      }
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <DropdownMenuItem
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={cn(
              'py-2 px-2.5 rounded-xl text-xs',
              selected && 'bg-[#00B8DD]/10 text-[#007D99] dark:text-[#00B8DD] font-bold',
            )}
            icon={
              selected ? (
                <Check className="w-3.5 h-3.5 text-[#00B8DD]" />
              ) : (
                <span className="w-3.5 h-3.5 block" />
              )
            }
          >
            {opt.label}
          </DropdownMenuItem>
        );
      })}
    </DropdownMenu>
  );
}

export default function AdminLogsPage() {
  const [items, setItems] = React.useState<AdminLogItem[]>([]);
  const [summary, setSummary] = React.useState<AdminLogsSummary>({
    totalLogs: 0,
    todayLogs: 0,
    activeAdminsCount: 0,
    failedActionsCount: 0,
    moduleBreakdown: [],
    distinctAdmins: [],
  });
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [totalItems, setTotalItems] = React.useState(0);

  const [searchInput, setSearchInput] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [moduleFilter, setModuleFilter] = React.useState('ALL');
  const [statusFilter, setStatusFilter] = React.useState<'ALL' | 'SUCCESS' | 'ERROR'>('ALL');
  const [adminFilter, setAdminFilter] = React.useState('ALL');
  const [fromDate, setFromDate] = React.useState('');
  const [toDate, setToDate] = React.useState('');

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [selectedLog, setSelectedLog] = React.useState<AdminLogItem | null>(null);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 260);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  React.useEffect(() => {
    setPage(1);
  }, [moduleFilter, statusFilter, adminFilter, fromDate, toDate]);

  const fetchLogs = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminLogsService.getLogs({
        page,
        limit: LOGS_PER_PAGE,
        search: debouncedSearch || undefined,
        module: moduleFilter,
        adminId: adminFilter,
        statusGroup: statusFilter,
        from: fromDate || undefined,
        to: toDate || undefined,
      });
      setItems(res.items);
      setSummary(res.summary);
      setTotalItems(res.pagination.totalItems);
      setTotalPages(Math.max(1, res.pagination.totalPages));
    } catch (err: any) {
      setError(err?.message || 'Không thể tải nhật ký thao tác Admin.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, moduleFilter, adminFilter, statusFilter, fromDate, toDate]);

  React.useEffect(() => {
    void fetchLogs();
  }, [fetchLogs]);

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setModuleFilter('ALL');
    setStatusFilter('ALL');
    setAdminFilter('ALL');
    setFromDate('');
    setToDate('');
    setPage(1);
  };

  const handleExportCsv = () => {
    if (items.length === 0) {
      toast.info('Không có dữ liệu log để xuất');
      return;
    }
    const headers = [
      'Thoi gian',
      'Quan tri vien',
      'Email',
      'Phan he',
      'Hanh dong',
      'Method',
      'Endpoint',
      'Trang thai',
      'Tom tat',
      'IP',
    ];
    const escapeCsv = (val: any) =>
      `"${String(val ?? '').replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;
    const rows = items.map((log) =>
      [
        formatDateTimeVN(log.created_at).full,
        log.admin_name,
        log.admin_email,
        MODULE_LABELS[log.module] || log.module,
        log.action,
        log.method,
        log.path,
        log.status_code,
        log.summary,
        log.ip_address || '',
      ]
        .map(escapeCsv)
        .join(','),
    );
    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `schoolify-admin-logs-page-${page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Đã xuất tệp CSV trang nhật ký hiện tại');
  };

  const moduleOptions = React.useMemo(() => {
    const known = Object.entries(MODULE_LABELS).map(([value, label]) => ({ value, label }));
    const extra = summary.moduleBreakdown
      .filter((m) => !MODULE_LABELS[m.module])
      .map((m) => ({ value: m.module, label: m.module }));
    return [...known, ...extra];
  }, [summary.moduleBreakdown]);

  const adminOptions = React.useMemo(() => {
    const base = [{ value: 'ALL', label: 'Tất cả quản trị viên' }];
    const admins = (summary.distinctAdmins || [])
      .filter((a) => Boolean(a.admin_id))
      .map((a) => ({
        value: String(a.admin_id),
        label: `${a.admin_name} (${a.admin_email})`,
      }));
    return [...base, ...admins];
  }, [summary.distinctAdmins]);

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#00B8DD]/10 border border-[#00B8DD]/25 flex items-center justify-center text-[#00B8DD] shrink-0">
            <ScrollText className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Nhật Ký Hoạt Động Admin
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Theo dõi toàn bộ thao tác quản trị hệ thống, thời gian, đối tượng tác động và trạng thái phản hồi.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            className="h-9 rounded-xl border-slate-200 dark:border-slate-800 text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" />
            Xuất CSV
          </Button>
          <Button
            size="sm"
            onClick={() => void fetchLogs()}
            disabled={loading}
            className="h-9 rounded-xl bg-[#00B8DD] hover:bg-[#00A2C4] text-white text-xs font-semibold"
          >
            <RefreshCw className={cn('w-3.5 h-3.5 mr-1.5', loading && 'animate-spin')} />
            Làm mới
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Tổng lượt ghi nhận
            </span>
            <div className="w-8 h-8 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <ScrollText className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {summary.totalLogs.toLocaleString('vi-VN')}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Tự động lưu từ các API quản trị</p>
        </Card>

        <Card className="p-4 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Thao tác hôm nay
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {summary.todayLogs.toLocaleString('vi-VN')}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Tính từ 00:00 ngày hôm nay</p>
        </Card>

        <Card className="p-4 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Quản trị viên hoạt động
            </span>
            <div className="w-8 h-8 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {summary.activeAdminsCount.toLocaleString('vi-VN')}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Tài khoản SUPER_ADMIN phát sinh log</p>
        </Card>

        <Card className="p-4 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Thao tác lỗi (4xx / 5xx)
            </span>
            <div className="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {summary.failedActionsCount.toLocaleString('vi-VN')}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Yêu cầu lỗi khi thực thi lệnh quản trị</p>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-4 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm theo email admin, mô tả thao tác, endpoint, target ID, IP..."
              className="pl-9 h-9 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <LogFilterDropdown
              value={moduleFilter}
              options={moduleOptions}
              onChange={setModuleFilter}
            />
            <LogFilterDropdown
              value={adminFilter}
              options={adminOptions}
              onChange={setAdminFilter}
            />
            <LogFilterDropdown
              value={statusFilter}
              options={[
                { value: 'ALL', label: 'Mọi trạng thái HTTP' },
                { value: 'SUCCESS', label: 'Thành công (2xx/3xx)' },
                { value: 'ERROR', label: 'Thất bại (4xx/5xx)' },
              ]}
              onChange={(val) => setStatusFilter(val as 'ALL' | 'SUCCESS' | 'ERROR')}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Khoảng ngày:</span>
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="h-8 w-auto text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800"
            />
            <span className="text-slate-400">đến</span>
            <Input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="h-8 w-auto text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800"
            />
          </div>

          {(debouncedSearch ||
            moduleFilter !== 'ALL' ||
            adminFilter !== 'ALL' ||
            statusFilter !== 'ALL' ||
            fromDate ||
            toDate) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="h-8 px-2.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" />
              Đặt lại bộ lọc
            </Button>
          )}
        </div>
      </Card>

      {/* Logs Table */}
      <Card className="border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-xs overflow-hidden">
        {error ? (
          <div className="p-8 text-center space-y-3">
            <AlertTriangle className="w-8 h-8 text-rose-500 mx-auto" />
            <p className="text-sm font-semibold text-rose-600 dark:text-rose-400">{error}</p>
            <Button size="sm" variant="outline" onClick={() => void fetchLogs()}>
              Thử lại
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/80 dark:bg-slate-950/60">
                  <TableHead className="w-[155px] text-xs font-bold">Thời gian</TableHead>
                  <TableHead className="w-[210px] text-xs font-bold">Quản trị viên</TableHead>
                  <TableHead className="w-[175px] text-xs font-bold">Phân hệ / Hành động</TableHead>
                  <TableHead className="text-xs font-bold">Nội dung thao tác & Endpoint</TableHead>
                  <TableHead className="w-[120px] text-xs font-bold">Trạng thái</TableHead>
                  <TableHead className="w-[90px] text-right text-xs font-bold">Chi tiết</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-44 text-center text-sm text-slate-400">
                      <RefreshCw className="w-5 h-5 animate-spin inline-block mr-2 text-[#00B8DD]" />
                      Đang tải nhật ký hoạt động...
                    </TableCell>
                  </TableRow>
                ) : items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-44 text-center text-sm text-slate-400">
                      Chưa có bản ghi nhật ký phù hợp với bộ lọc hiện tại.
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((log) => {
                    const dt = formatDateTimeVN(log.created_at);
                    const rel = formatRelativeTimeVN(log.created_at);
                    const isError = log.status_code >= 400;
                    return (
                      <TableRow
                        key={log.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <TableCell className="align-top text-xs">
                          <div className="font-semibold text-slate-800 dark:text-slate-100">
                            {dt.time}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {dt.date}
                          </div>
                          {rel && (
                            <div className="text-[10.5px] text-[#009BBF] dark:text-[#00B8DD] mt-0.5 font-medium">
                              {rel}
                            </div>
                          )}
                        </TableCell>

                        <TableCell className="align-top text-xs">
                          <div className="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[195px]">
                            {log.admin_name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[195px]">
                            {log.admin_email}
                          </div>
                          {log.ip_address && (
                            <div className="text-[10.5px] text-slate-400 font-mono mt-0.5">
                              IP: {log.ip_address}
                            </div>
                          )}
                        </TableCell>

                        <TableCell className="align-top text-xs space-y-1.5">
                          <Badge
                            variant="outline"
                            className="text-[10.5px] font-semibold bg-slate-100/80 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                          >
                            {MODULE_LABELS[log.module] || log.module}
                          </Badge>
                          <div className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-300">
                            {log.action}
                          </div>
                        </TableCell>

                        <TableCell className="align-top text-xs">
                          <div className="font-medium text-slate-900 dark:text-slate-100 leading-snug">
                            {log.summary}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            <span
                              className={cn(
                                'px-1.5 py-0.5 rounded border text-[10px] font-bold font-mono',
                                METHOD_BADGE_MAP[log.method] ||
                                  'bg-slate-100 text-slate-700 border-slate-200',
                              )}
                            >
                              {log.method}
                            </span>
                            <code className="text-[11px] text-slate-500 dark:text-slate-400 font-mono break-all">
                              {log.path}
                            </code>
                            {log.target_id && (
                              <span className="text-[10.5px] text-slate-400 font-mono">
                                ({log.target_type || 'Target'}: {log.target_id})
                              </span>
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="align-top text-xs">
                          <div
                            className={cn(
                              'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold',
                              isError
                                ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
                            )}
                          >
                            {isError ? (
                              <AlertTriangle className="w-3 h-3" />
                            ) : (
                              <CheckCircle2 className="w-3 h-3" />
                            )}
                            {log.status_code}
                          </div>
                          {typeof log.duration_ms === 'number' && (
                            <div className="text-[10.5px] text-slate-400 mt-1 font-mono">
                              {log.duration_ms} ms
                            </div>
                          )}
                        </TableCell>

                        <TableCell className="align-top text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setSelectedLog(log)}
                            className="h-8 px-2.5 text-xs rounded-lg text-[#009BBF] hover:text-[#007D99] hover:bg-[#00B8DD]/10"
                          >
                            <Eye className="w-3.5 h-3.5 mr-1" />
                            Xem
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        )}

        <div className="px-4 pb-4">
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            totalItems={totalItems}
            itemsPerPage={LOGS_PER_PAGE}
            onPageChange={setPage}
          />
        </div>
      </Card>

      {/* Log Detail Modal */}
      <Dialog
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        maxWidth="2xl"
        title={
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#00B8DD]" />
            <span>Chi tiết nhật ký thao tác Admin</span>
          </div>
        }
        description={selectedLog ? selectedLog.summary : ''}
      >
        {selectedLog && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
              <div>
                <div className="text-slate-400 font-medium">Quản trị viên</div>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {selectedLog.admin_name}
                </div>
                <div className="text-slate-500">{selectedLog.admin_email}</div>
              </div>
              <div>
                <div className="text-slate-400 font-medium">Thời gian & Hiệu năng</div>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {formatDateTimeVN(selectedLog.created_at).full}
                </div>
                <div className="text-slate-500 font-mono">
                  HTTP {selectedLog.status_code} · {selectedLog.duration_ms ?? 0} ms
                </div>
              </div>
              <div>
                <div className="text-slate-400 font-medium">Endpoint</div>
                <div className="font-mono font-semibold text-slate-800 dark:text-slate-200 mt-0.5 break-all">
                  {selectedLog.method} {selectedLog.path}
                </div>
              </div>
              <div>
                <div className="text-slate-400 font-medium">Đối tượng tác động</div>
                <div className="font-mono text-slate-800 dark:text-slate-200 mt-0.5 break-all">
                  {selectedLog.target_type || 'N/A'}{' '}
                  {selectedLog.target_id ? `#${selectedLog.target_id}` : ''}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
                <Globe className="w-3.5 h-3.5" />
                <span>IP & Thiết bị</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 font-mono text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
                <div>IP: {selectedLog.ip_address || 'Không xác định'}</div>
                <div className="flex items-start gap-1.5 break-all">
                  <Monitor className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" />
                  <span>{selectedLog.user_agent || 'Không có User-Agent'}</span>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-slate-500 font-semibold">Dữ liệu chi tiết (Payload đã ẩn trường nhạy cảm)</div>
              <pre className="p-3 rounded-xl bg-slate-950 text-slate-100 font-mono text-[11px] overflow-x-auto max-h-72 leading-relaxed">
                {JSON.stringify(selectedLog.details || {}, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
