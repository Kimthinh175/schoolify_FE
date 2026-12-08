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
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { catalogService, OrderItem } from '@/services/catalog.service';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const PENDING_EXPIRE_MINUTES = 15;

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

  const loadOrders = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await catalogService.getMyOrders();
      setOrders(data);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadOrders();
    return () => stopPolling();
  }, [loadOrders, stopPolling]);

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
        setOrders((prev) => prev.map((o) => (o.id === order.id ? res.order : o)));
        if (detailOrder?.id === order.id) setDetailOrder(res.order);
        if (resumingOrder?.id === order.id) {
          stopPolling();
          setResumingOrder(null);
        }
        toast.success(`Đã hủy giao dịch #${order.code}.`);
      } else {
        toast.error('Không thể hủy giao dịch này.');
      }
    } finally {
      setCancellingId(null);
    }
  };

  const paidOrders = orders.filter((o) => o.status === 'PAID');
  const pendingOrders = orders.filter((o) => o.status === 'PENDING');
  const cancelledOrders = orders.filter((o) => o.status === 'CANCELLED');

  const filteredOrders = React.useMemo(() => {
    if (statusFilter === 'ALL') return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  return (
    <div className="space-y-6 pb-12 max-w-5xl mx-auto font-sans text-slate-900 dark:text-slate-100">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Lịch Sử Thanh Toán
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#00B8DD]/10 text-[#007D99] dark:text-[#00B8DD]">
              {orders.length} giao dịch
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

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/60 dark:border-slate-700/60 text-xs w-fit">
        {[
          { id: 'ALL', label: `Tất cả (${orders.length})` },
          { id: 'PAID', label: `Đã thanh toán (${paidOrders.length})` },
          { id: 'PENDING', label: `Đang chờ (${pendingOrders.length})` },
          { id: 'CANCELLED', label: `Hết hạn / Đã hủy (${cancelledOrders.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id as any)}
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

      {/* Orders List */}
      <Card className="p-0 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-14 text-center text-xs text-slate-400">
            Đang tải lịch sử thanh toán...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="py-14 px-4 text-center space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
              <Receipt className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Chưa có giao dịch nào
            </p>
            <p className="text-xs text-slate-400">
              Khi bạn đăng ký hoặc gia hạn gói học tập, hóa đơn sẽ hiển thị tại đây.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredOrders.map((order) => {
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
