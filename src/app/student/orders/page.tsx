'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Receipt,
  RefreshCw,
  CheckCircle2,
  Clock,
  XCircle,
  CreditCard,
  Copy,
  ArrowUpRight,
  QrCode,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  Calendar,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { catalogService, OrderItem } from '@/services/catalog.service';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const PENDING_EXPIRE_MINUTES = 15;
const PAGE_SIZE = 10;

const isAutoExpiredOrder = (order: OrderItem) =>
  order.status === 'CANCELLED' &&
  String(order.cancel_reason || '').toLowerCase().includes('quá hạn');

const getPendingMinutesLeft = (createdAt?: string | null) => {
  if (!createdAt) return null;
  const ts = new Date(createdAt).getTime();
  if (isNaN(ts)) return null;
  const diffMin = Math.ceil((ts + PENDING_EXPIRE_MINUTES * 60 * 1000 - Date.now()) / 60000);
  return Math.max(0, Math.min(PENDING_EXPIRE_MINUTES, diffMin));
};

export default function StudentOrdersPage() {
  const [orders, setOrders] = React.useState<OrderItem[]>([]);
  const [statusFilter, setStatusFilter] = React.useState<'ALL' | 'PAID' | 'PENDING' | 'CANCELLED'>('ALL');
  const [searchInput, setSearchInput] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [fromDate, setFromDate] = React.useState('');
  const [toDate, setToDate] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [pagination, setPagination] = React.useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [counts, setCounts] = React.useState({
    ALL: 0,
    PAID: 0,
    PENDING: 0,
    CANCELLED: 0,
  });
  const [isLoading, setIsLoading] = React.useState(true);
  const [detailOrder, setDetailOrder] = React.useState<OrderItem | null>(null);
  const [resumingOrder, setResumingOrder] = React.useState<OrderItem | null>(null);
  const [qrRemainingSec, setQrRemainingSec] = React.useState<number | null>(null);
  const [isPaidSuccess, setIsPaidSuccess] = React.useState(false);
  const [cancellingId, setCancellingId] = React.useState<string | null>(null);
  const pollingRef = React.useRef<NodeJS.Timeout | null>(null);

  const stopPolling = React.useCallback(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  }, []);

  // Debounce từ khóa tìm kiếm 300ms và đưa về trang 1
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadOrders = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await catalogService.getMyOrders({
        page,
        limit: PAGE_SIZE,
        status: statusFilter,
        search: debouncedSearch,
        fromDate,
        toDate,
      });
      setOrders(res.items);
      setPagination(res.pagination);
      setCounts(res.counts);
      if (res.pagination.page !== page) {
        setPage(res.pagination.page);
      }
    } finally {
      setIsLoading(false);
    }
  }, [page, statusFilter, debouncedSearch, fromDate, toDate]);

  React.useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  React.useEffect(() => {
    return () => stopPolling();
  }, [stopPolling]);

  // Đếm ngược & polling PayOS khi mở lại popup tiếp tục thanh toán
  React.useEffect(() => {
    if (!resumingOrder || !resumingOrder.pending_payos || isPaidSuccess) {
      stopPolling();
      setQrRemainingSec(null);
      return;
    }

    const createdTs = new Date(resumingOrder.created_at).getTime();
    const expiresAtMs = (isNaN(createdTs) ? Date.now() : createdTs) + PENDING_EXPIRE_MINUTES * 60 * 1000;

    const tick = () => {
      const left = Math.max(0, Math.ceil((expiresAtMs - Date.now()) / 1000));
      setQrRemainingSec(left);
      if (left <= 0) {
        stopPolling();
      }
    };
    tick();
    const countdownTimer = setInterval(tick, 1000);

    const orderCode = resumingOrder.pending_payos.orderCode;
    if (orderCode && expiresAtMs > Date.now()) {
      stopPolling();
      pollingRef.current = setInterval(async () => {
        try {
          const result = await catalogService.getPayosOrderStatus(orderCode);
          if (result?.status === 'PAID') {
            stopPolling();
            setIsPaidSuccess(true);
            toast.success('Thanh toán thành công! Gói học tập của bạn đã được kích hoạt.');
            window.dispatchEvent(new Event('tokens-updated'));
            loadOrders();
          }
        } catch {
          // Bỏ qua lỗi mạng tạm thời
        }
      }, 1500);
    }

    return () => {
      clearInterval(countdownTimer);
      stopPolling();
    };
  }, [resumingOrder, isPaidSuccess, stopPolling, loadOrders]);

  const formatVND = (amount: number) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(amount);

  const formatDate = (iso?: string | null) => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatBillingCycle = (cycle?: string, durationDays?: number | null) => {
    if (cycle === 'YEARLY') return `Theo năm (${durationDays || 365} ngày)`;
    if (cycle === 'LIFETIME') return 'Trọn đời';
    return `Theo tháng (${durationDays || 30} ngày)`;
  };

  const formatCountdown = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`Đã sao chép ${label}`);
  };

  const handleCancelOrder = async (order: OrderItem) => {
    if (cancellingId) return;
    if (!confirm(`Bạn muốn hủy giao dịch #${order.code}?`)) return;
    setCancellingId(order.id);
    try {
      const res = await catalogService.cancelOrder(order.id, 'Người dùng tự hủy giao dịch');
      if (res?.order) {
        if (detailOrder?.id === order.id) setDetailOrder(res.order);
        if (resumingOrder?.id === order.id) {
          stopPolling();
          setResumingOrder(null);
        }
        toast.success(`Đã hủy giao dịch #${order.code}.`);
        loadOrders();
      } else {
        toast.error('Không thể hủy giao dịch này.');
      }
    } finally {
      setCancellingId(null);
    }
  };

  const pageNumbers = React.useMemo(() => {
    const total = pagination.totalPages;
    const current = pagination.page;
    if (total <= 5) {
      return Array.from({ length: total }, (_, idx) => idx + 1);
    }
    const pages: (number | 'ellipsis')[] = [1];
    if (current > 3) pages.push('ellipsis');
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    for (let i = start; i <= end; i += 1) pages.push(i);
    if (current < total - 2) pages.push('ellipsis');
    pages.push(total);
    return pages;
  }, [pagination.page, pagination.totalPages]);

  const rangeStart = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const rangeEnd = Math.min(pagination.total, pagination.page * pagination.limit);
  const hasActiveFilter = statusFilter !== 'ALL' || Boolean(debouncedSearch) || Boolean(fromDate) || Boolean(toDate);

  return (
    <div className="space-y-6 pb-10 w-full font-sans text-slate-900 dark:text-slate-100">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Lịch Sử Thanh Toán
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#00B8DD]/10 text-[#007D99] dark:text-[#00B8DD]">
              {counts.ALL} giao dịch
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Theo dõi các gói học tập đã đăng ký, mã hóa đơn đối soát và tiếp tục thanh toán mã QR còn hạn.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadOrders}
            disabled={isLoading}
            className="h-9 px-3 text-xs font-semibold border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isLoading ? 'animate-spin' : ''}`} />
            Làm mới
          </Button>
          <Link href="/pricing">
            <Button
              size="sm"
              className="h-9 px-3.5 text-xs font-bold bg-[#00B8DD] hover:bg-[#009FC0] text-white cursor-pointer"
            >
              <span>Nâng cấp / Gia hạn</span>
              <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter Tabs + Date Range + Search Input */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/60 dark:border-slate-700/60 text-xs w-full lg:w-fit">
            {[
              { id: 'ALL', label: `Tất cả (${counts.ALL})` },
              { id: 'PAID', label: `Đã thanh toán (${counts.PAID})` },
              { id: 'PENDING', label: `Đang chờ (${counts.PENDING})` },
              { id: 'CANCELLED', label: `Hết hạn / Đã hủy (${counts.CANCELLED})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id as any);
                  setPage(1);
                }}
                className={cn(
                  'px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer',
                  statusFilter === tab.id
                    ? 'bg-white dark:bg-slate-900 text-[#007D99] dark:text-[#00B8DD] shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full lg:w-auto">
            {/* Bộ lọc Từ ngày - Đến ngày */}
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
              <div className="relative flex items-center">
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
                <input
                  type="date"
                  aria-label="Từ ngày"
                  title="Từ ngày"
                  value={fromDate}
                  max={toDate || undefined}
                  onChange={(e) => {
                    setFromDate(e.target.value);
                    setPage(1);
                  }}
                  className="w-full sm:w-[142px] h-9 pl-8 pr-2 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00B8DD]/30 focus:border-[#00B8DD] transition-all"
                />
              </div>
              <span className="hidden sm:inline text-xs text-slate-400">–</span>
              <div className="relative flex items-center">
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
                <input
                  type="date"
                  aria-label="Đến ngày"
                  title="Đến ngày"
                  value={toDate}
                  min={fromDate || undefined}
                  onChange={(e) => {
                    setToDate(e.target.value);
                    setPage(1);
                  }}
                  className="w-full sm:w-[142px] h-9 pl-8 pr-2 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00B8DD]/30 focus:border-[#00B8DD] transition-all"
                />
              </div>
              {(fromDate || toDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setFromDate('');
                    setToDate('');
                    setPage(1);
                  }}
                  title="Xóa lọc ngày"
                  className="col-span-2 sm:col-span-1 h-9 px-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-rose-600 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-rose-200 transition-colors cursor-pointer inline-flex items-center justify-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  <span className="sm:hidden">Xóa lọc ngày</span>
                </button>
              )}
            </div>

            {/* Ô tìm kiếm */}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm mã hóa đơn, tên gói, voucher..."
                className="w-full h-9 pl-9 pr-8 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00B8DD]/30 focus:border-[#00B8DD] transition-all"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Orders List */}
      <Card className="p-0 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-14 text-center text-xs text-slate-400">
            Đang tải lịch sử thanh toán...
          </div>
        ) : orders.length === 0 ? (
          <div className="py-14 px-4 text-center space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
              <Receipt className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              {hasActiveFilter ? 'Không tìm thấy giao dịch phù hợp' : 'Chưa có giao dịch nào'}
            </p>
            <p className="text-xs text-slate-400">
              {hasActiveFilter
                ? 'Hãy thử đổi từ khóa tìm kiếm hoặc chọn lại trạng thái lọc.'
                : 'Khi bạn đăng ký hoặc gia hạn gói học tập, hóa đơn sẽ hiển thị tại đây.'}
            </p>
            {hasActiveFilter && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchInput('');
                  setDebouncedSearch('');
                  setFromDate('');
                  setToDate('');
                  setStatusFilter('ALL');
                  setPage(1);
                }}
                className="h-8 px-3 text-xs font-semibold cursor-pointer"
              >
                Xóa bộ lọc
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {orders.map((order) => {
              const isPaid = order.status === 'PAID';
              const isPending = order.status === 'PENDING';
              const isCancelled = order.status === 'CANCELLED';
              const isExpired = isAutoExpiredOrder(order);
              const minsLeft = isPending ? getPendingMinutesLeft(order.created_at) : null;
              const canResume = isPending && Boolean(order.pending_payos?.qrCode) && (minsLeft ?? 0) > 0;

              return (
                <div
                  key={order.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-xs text-slate-900 dark:text-white">
                        #{order.code}
                      </span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold',
                          isPaid
                            ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                            : isCancelled
                            ? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                            : 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                        )}
                      >
                        {isPaid ? (
                          <CheckCircle2 className="w-3 h-3 shrink-0" />
                        ) : isCancelled ? (
                          <XCircle className="w-3 h-3 shrink-0" />
                        ) : (
                          <Clock className="w-3 h-3 shrink-0" />
                        )}
                        {isPaid
                          ? 'ĐÃ THANH TOÁN'
                          : isExpired
                          ? 'HẾT HẠN QR'
                          : isCancelled
                          ? 'ĐÃ HỦY'
                          : minsLeft !== null
                          ? `CHỜ THANH TOÁN (${minsLeft}P)`
                          : 'CHỜ THANH TOÁN'}
                      </span>
                    </div>

                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {order.item_name_snapshot}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {formatBillingCycle(order.billing_cycle, order.duration_days)} • {formatDate(order.created_at)}
                    </p>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                    <span className="text-base sm:text-lg font-extrabold text-[#007D99] dark:text-[#00B8DD]">
                      {formatVND(Number(order.item_price_snapshot || 0))}
                    </span>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {canResume && (
                        <Button
                          size="sm"
                          onClick={() => {
                            setIsPaidSuccess(false);
                            setResumingOrder(order);
                          }}
                          className="h-8 px-3 text-xs font-bold bg-[#00B8DD] hover:bg-[#009FC0] text-white cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5 mr-1.5" />
                          Tiếp tục thanh toán
                        </Button>
                      )}
                      {isPending && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={cancellingId === order.id}
                          onClick={() => handleCancelOrder(order)}
                          className="h-8 px-2.5 text-xs font-semibold border-slate-200 dark:border-slate-700 text-slate-600 hover:text-rose-600 hover:border-rose-200 cursor-pointer"
                        >
                          Hủy
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDetailOrder(order)}
                        className="h-8 px-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#007D99] cursor-pointer"
                      >
                        Chi tiết
                      </Button>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>

            {/* Pagination Footer */}
            <div className="px-4 sm:px-5 py-3.5 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <span className="text-slate-500 dark:text-slate-400 text-center sm:text-left">
                Hiển thị{' '}
                <strong className="font-semibold text-slate-700 dark:text-slate-200">
                  {rangeStart}–{rangeEnd}
                </strong>{' '}
                trên tổng{' '}
                <strong className="font-semibold text-slate-700 dark:text-slate-200">
                  {pagination.total}
                </strong>{' '}
                giao dịch
              </span>

              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pagination.page <= 1 || isLoading}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="h-8 px-2.5 text-xs font-semibold border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5 sm:mr-1" />
                    <span className="hidden sm:inline">Trước</span>
                  </Button>

                  {pageNumbers.map((item, idx) =>
                    item === 'ellipsis' ? (
                      <span key={`e-${idx}`} className="px-1.5 text-slate-400 select-none">
                        …
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        disabled={isLoading}
                        onClick={() => setPage(item)}
                        className={cn(
                          'min-w-[32px] h-8 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                          item === pagination.page
                            ? 'bg-[#00B8DD] text-white shadow-2xs'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                        )}
                      >
                        {item}
                      </button>
                    )
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pagination.page >= pagination.totalPages || isLoading}
                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                    className="h-8 px-2.5 text-xs font-semibold border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer"
                  >
                    <span className="hidden sm:inline">Sau</span>
                    <ChevronRight className="w-3.5 h-3.5 sm:ml-1" />
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </Card>

      {/* Modal Chi Tiết Hóa Đơn (An toàn, không lộ UUID nội bộ) */}
      <Dialog
        isOpen={Boolean(detailOrder)}
        onClose={() => setDetailOrder(null)}
        maxWidth="lg"
        title={
          detailOrder ? (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Hóa Đơn #{detailOrder.code}
              </span>
              <Badge
                variant={
                  detailOrder.status === 'PAID'
                    ? 'success'
                    : detailOrder.status === 'CANCELLED'
                    ? 'secondary'
                    : 'warning'
                }
                className="text-[11px] font-semibold uppercase"
              >
                {detailOrder.status === 'PAID'
                  ? 'Đã Thanh Toán'
                  : isAutoExpiredOrder(detailOrder)
                  ? 'Hết Hạn QR'
                  : detailOrder.status === 'CANCELLED'
                  ? 'Đã Hủy'
                  : 'Chờ Thanh Toán'}
              </Badge>
            </div>
          ) : undefined
        }
        description={detailOrder ? `Tạo lúc: ${formatDate(detailOrder.created_at)}` : undefined}
      >
        {detailOrder && (
          <div className="space-y-3 text-xs pt-1">
            <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200/70 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Mã hóa đơn</span>
                <button
                  type="button"
                  onClick={() => copyText(detailOrder.code, 'mã hóa đơn')}
                  className="inline-flex items-center gap-1 font-mono font-bold text-slate-900 dark:text-white hover:text-[#00B8DD] cursor-pointer"
                >
                  <span>#{detailOrder.code}</span>
                  <Copy className="w-3 h-3 opacity-70" />
                </button>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Gói dịch vụ</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {detailOrder.item_name_snapshot}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Chu kỳ</span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {formatBillingCycle(detailOrder.billing_cycle, detailOrder.duration_days)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Hình thức</span>
                <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
                  <CreditCard className="w-3.5 h-3.5 text-[#00B8DD]" />
                  Chuyển khoản VietQR / PayOS
                </span>
              </div>
              {detailOrder.voucher_code && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Voucher</span>
                  <span className="font-mono font-bold text-[#007D99] dark:text-[#00B8DD]">
                    {detailOrder.voucher_code}
                    {detailOrder.discount_pct ? ` (-${detailOrder.discount_pct}%)` : ''}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-700">
                <span className="font-bold text-slate-700 dark:text-slate-200">Số tiền</span>
                <span className="text-lg font-black text-[#007D99] dark:text-[#00B8DD]">
                  {formatVND(Number(detailOrder.item_price_snapshot || 0))}
                </span>
              </div>
            </div>

            {detailOrder.cancel_reason && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                <span className="font-semibold text-slate-500">Ghi chú: </span>
                {detailOrder.cancel_reason}
              </div>
            )}

            <div className="flex justify-end pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDetailOrder(null)}
                className="h-9 px-4 text-xs font-semibold cursor-pointer"
              >
                Đóng
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Modal Tiếp Tục Thanh Toán VietQR (Tái sử dụng mã QR cũ + đếm ngược 15p) */}
      <Dialog
        isOpen={Boolean(resumingOrder)}
        onClose={() => {
          stopPolling();
          setResumingOrder(null);
          setIsPaidSuccess(false);
        }}
        title={resumingOrder ? `Tiếp Tục Thanh Toán #${resumingOrder.code}` : 'Tiếp Tục Thanh Toán'}
        description="Quét lại mã VietQR bên dưới trước khi hết hạn để kích hoạt gói tự động."
      >
        {resumingOrder && (
          <div className="py-2 flex flex-col items-center text-center space-y-4">
            {isPaidSuccess ? (
              <div className="py-6 space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Thanh toán thành công!
                </h3>
                <p className="text-xs text-slate-500">
                  Gói {resumingOrder.item_name_snapshot} đã được kích hoạt vào tài khoản của bạn.
                </p>
                <Button
                  size="sm"
                  onClick={() => {
                    setResumingOrder(null);
                    setIsPaidSuccess(false);
                  }}
                  className="bg-[#00B8DD] hover:bg-[#009FC0] text-white font-bold cursor-pointer"
                >
                  Hoàn tất
                </Button>
              </div>
            ) : (
              <>
                <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm flex flex-col items-center max-w-[280px] w-full">
                  <div className="relative w-48 h-48 bg-white p-2 rounded-xl border border-slate-100 flex items-center justify-center overflow-hidden">
                    {resumingOrder.pending_payos?.qrCode && (
                      <img
                        src={resumingOrder.pending_payos.qrCode}
                        alt="VietQR PayOS"
                        className={cn(
                          'w-full h-full object-contain transition-all',
                          qrRemainingSec === 0 && 'opacity-20 blur-[2px]'
                        )}
                      />
                    )}
                    {qrRemainingSec === 0 && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/85 p-3 gap-2">
                        <span className="text-xs font-bold text-slate-800">Mã QR đã hết hạn</span>
                        <Link href="/pricing">
                          <Button size="sm" className="h-8 text-xs bg-[#00B8DD] hover:bg-[#009FC0] text-white font-bold cursor-pointer">
                            Tạo giao dịch mới
                          </Button>
                        </Link>
                      </div>
                    )}
                  </div>

                  {qrRemainingSec !== null && qrRemainingSec > 0 && (
                    <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold font-mono bg-[#00B8DD]/10 text-[#007D99] dark:text-[#00B8DD]">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Còn hiệu lực: {formatCountdown(qrRemainingSec)}</span>
                    </div>
                  )}
                </div>

                <div className="w-full rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5 text-xs space-y-2 text-left border border-slate-200/70 dark:border-slate-700">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Số tiền:</span>
                    <span className="font-black text-[#007D99] dark:text-[#00B8DD]">
                      {formatVND(Number(resumingOrder.item_price_snapshot || 0))}
                    </span>
                  </div>
                  {resumingOrder.pending_payos?.description && (
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-slate-500">Nội dung CK:</span>
                      <button
                        type="button"
                        onClick={() => copyText(resumingOrder.pending_payos!.description, 'nội dung chuyển khoản')}
                        className="inline-flex items-center gap-1 font-mono font-bold text-slate-800 dark:text-white hover:text-[#00B8DD] cursor-pointer"
                      >
                        <span>{resumingOrder.pending_payos.description}</span>
                        <Copy className="w-3 h-3 opacity-70" />
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </Dialog>
    </div>
  );
}
