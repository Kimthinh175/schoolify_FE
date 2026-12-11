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
  ChevronDown,
  Calendar,
  Crown,
  Wallet,
  Printer,
  Tag,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { NgocIcon } from '@/components/ui/point-icons';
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
  const [packageFilter, setPackageFilter] = React.useState<'ALL' | 'VIP' | 'PRO'>('ALL');
  const [searchInput, setSearchInput] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [fromDate, setFromDate] = React.useState('');
  const [toDate, setToDate] = React.useState('');
  const [datePopoverOpen, setDatePopoverOpen] = React.useState(false);
  const datePopoverRef = React.useRef<HTMLDivElement | null>(null);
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
  const [summary, setSummary] = React.useState({
    totalSpent: 0,
    totalSaved: 0,
    paidCount: 0,
    pendingCount: 0,
  });
  const [userPlan, setUserPlan] = React.useState<{
    fullname: string;
    email: string;
    activePackage: 'FREE' | 'STUDENT_50K' | 'STUDENT_100K';
    expiresAt: string | null;
    queuedPackages: Array<{
      tier: string;
      remaining_ms: number | null;
      package_name: string;
    }>;
  }>({
    fullname: '',
    email: '',
    activePackage: 'FREE',
    expiresAt: null,
    queuedPackages: [],
  });
  const [isLoading, setIsLoading] = React.useState(true);
  const [detailOrder, setDetailOrder] = React.useState<OrderItem | null>(null);
  const [resumingOrder, setResumingOrder] = React.useState<OrderItem | null>(null);
  const [qrRemainingSec, setQrRemainingSec] = React.useState<number | null>(null);
  const [isPaidSuccess, setIsPaidSuccess] = React.useState(false);
  const [cancellingId, setCancellingId] = React.useState<string | null>(null);
  const [rebuyingId, setRebuyingId] = React.useState<string | null>(null);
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

  const loadUserPlan = React.useCallback(async () => {
    try {
      const res = await fetch('/api/v1/auth/me', { credentials: 'include', cache: 'no-store' });
      if (!res.ok) return;
      const json = await res.json();
      const u = json?.user || json?.data?.user || json?.data || json || {};
      const sp = u?.student_profile || {};
      const rawPkg = String(
        u?.active_package || u?.activePackage || sp?.active_package || 'FREE'
      ).toUpperCase();
      const expIso: string | null =
        u?.package_expires_at ?? u?.packageExpiresAt ?? sp?.package_expires_at ?? null;
      const rawQueued = u?.queued_packages || u?.queuedPackages || sp?.queued_packages || [];
      const isExpired = expIso ? new Date(expIso).getTime() <= Date.now() : false;

      setUserPlan({
        fullname: u?.fullname || '',
        email: u?.email || '',
        activePackage:
          !isExpired && (rawPkg === 'STUDENT_50K' || rawPkg === 'STUDENT_100K') ? rawPkg : 'FREE',
        expiresAt: !isExpired ? expIso : null,
        queuedPackages: Array.isArray(rawQueued) ? rawQueued : [],
      });
    } catch {
      // Bỏ qua lỗi mạng tạm thời
    }
  }, []);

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
        packageType: packageFilter,
      });
      setOrders(res.items);
      setPagination(res.pagination);
      setCounts(res.counts);
      if (res.summary) setSummary(res.summary);
      if (res.pagination.page !== page) {
        setPage(res.pagination.page);
      }
    } finally {
      setIsLoading(false);
    }
  }, [page, statusFilter, debouncedSearch, fromDate, toDate, packageFilter]);

  React.useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  React.useEffect(() => {
    loadUserPlan();
  }, [loadUserPlan, isPaidSuccess]);

  React.useEffect(() => {
    return () => stopPolling();
  }, [stopPolling]);

  // Đóng popover chọn ngày khi click ra ngoài hoặc nhấn Escape
  React.useEffect(() => {
    if (!datePopoverOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (datePopoverRef.current && !datePopoverRef.current.contains(e.target as Node)) {
        setDatePopoverOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDatePopoverOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [datePopoverOpen]);

  const toLocalDateInput = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const applyDatePreset = (preset: 'today' | '7d' | '30d' | 'month') => {
    const now = new Date();
    const endStr = toLocalDateInput(now);
    const start = new Date(now);
    if (preset === '7d') {
      start.setDate(now.getDate() - 6);
    } else if (preset === '30d') {
      start.setDate(now.getDate() - 29);
    } else if (preset === 'month') {
      start.setDate(1);
    }
    setFromDate(toLocalDateInput(start));
    setToDate(endStr);
    setPage(1);
    setDatePopoverOpen(false);
  };

  const formatShortDateLabel = (iso: string) => {
    const parts = iso.split('-');
    if (parts.length !== 3) return iso;
    return `${parts[2]}/${parts[1]}`;
  };

  const dateTriggerLabel = React.useMemo(() => {
    if (fromDate && toDate) {
      return fromDate === toDate
        ? formatShortDateLabel(fromDate)
        : `${formatShortDateLabel(fromDate)} – ${formatShortDateLabel(toDate)}`;
    }
    if (fromDate) return `Từ ${formatShortDateLabel(fromDate)}`;
    if (toDate) return `Đến ${formatShortDateLabel(toDate)}`;
    return 'Thời gian';
  }, [fromDate, toDate]);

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

  const handlePrintReceipt = (order: OrderItem) => {
    const win = window.open('', '_blank', 'width=760,height=860');
    if (!win) {
      toast.error('Trình duyệt đang chặn cửa sổ bật lên. Vui lòng cho phép popup để in biên lai.');
      return;
    }
    const esc = (v?: string | null) =>
      String(v || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    const html = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>Biên lai thanh toán #${esc(order.code)} - Schoolify</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; color: #0f172a; margin: 0; padding: 32px; background: #f8fafc; }
    .receipt { max-width: 640px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; }
    .head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 24px; }
    .brand { font-size: 22px; font-weight: 900; color: #007D99; letter-spacing: -0.02em; }
    .sub { font-size: 12px; color: #64748b; margin-top: 4px; }
    .stamp { display: inline-block; padding: 6px 12px; border-radius: 999px; background: #ecfdf5; color: #059669; border: 1px solid #a7f3d0; font-size: 11px; font-weight: 800; letter-spacing: 0.04em; }
    h1 { font-size: 18px; margin: 0 0 16px; }
    .row { display: flex; justify-content: space-between; gap: 16px; padding: 10px 0; border-bottom: 1px dashed #e2e8f0; font-size: 13px; }
    .label { color: #64748b; }
    .val { font-weight: 700; text-align: right; }
    .total { display: flex; justify-content: space-between; align-items: center; padding-top: 18px; margin-top: 8px; border-top: 2px solid #0f172a; }
    .total-label { font-size: 14px; font-weight: 800; }
    .total-val { font-size: 22px; font-weight: 900; color: #007D99; }
    .foot { margin-top: 28px; font-size: 11px; color: #64748b; text-align: center; line-height: 1.6; }
    @media print { body { background: #fff; padding: 0; } .receipt { border: none; padding: 12px; } }
  </style>
</head>
<body>
  <div class="receipt">
    <div class="head">
      <div>
        <div class="brand">Schoolify</div>
        <div class="sub">Nền tảng Luyện thi Thông minh THPT</div>
      </div>
      <span class="stamp">ĐÃ THANH TOÁN</span>
    </div>
    <h1>Biên Lai Giao Dịch #${esc(order.code)}</h1>
    ${userPlan.fullname ? `<div class="row"><span class="label">Học sinh</span><span class="val">${esc(userPlan.fullname)}</span></div>` : ''}
    ${userPlan.email ? `<div class="row"><span class="label">Email tài khoản</span><span class="val">${esc(userPlan.email)}</span></div>` : ''}
    <div class="row"><span class="label">Mã hóa đơn</span><span class="val">#${esc(order.code)}</span></div>
    <div class="row"><span class="label">Gói dịch vụ</span><span class="val">${esc(order.item_name_snapshot)}</span></div>
    <div class="row"><span class="label">Chu kỳ sử dụng</span><span class="val">${esc(formatBillingCycle(order.billing_cycle, order.duration_days))}</span></div>
    <div class="row"><span class="label">Hình thức thanh toán</span><span class="val">Chuyển khoản VietQR / PayOS</span></div>
    <div class="row"><span class="label">Thời gian giao dịch</span><span class="val">${esc(formatDate(order.created_at))}</span></div>
    ${order.voucher_code ? `<div class="row"><span class="label">Mã ưu đãi (Voucher)</span><span class="val">${esc(order.voucher_code)}${order.discount_pct ? ` (-${order.discount_pct}%)` : ''}</span></div>` : ''}
    <div class="total">
      <span class="total-label">TỔNG THANH TOÁN</span>
      <span class="total-val">${esc(formatVND(Number(order.item_price_snapshot || 0)))}</span>
    </div>
    <div class="foot">
      Biên lai điện tử được xuất tự động từ hệ thống Schoolify.<br />
      Cảm ơn bạn đã đồng hành cùng Schoolify!
    </div>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;
    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  const activeDaysLeft = React.useMemo(() => {
    if (!userPlan.expiresAt) return null;
    const ms = new Date(userPlan.expiresAt).getTime() - Date.now();
    if (isNaN(ms) || ms <= 0) return 0;
    return Math.max(1, Math.ceil(ms / (24 * 60 * 60 * 1000)));
  }, [userPlan.expiresAt]);

  const handleRebuyOrder = async (order: OrderItem) => {
    if (rebuyingId) return;
    setRebuyingId(order.id);
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const res = await catalogService.createPayosPaymentLink({
        packageId: order.subscription_id || undefined,
        packageName: order.item_name_snapshot,
        billingCycle: order.billing_cycle || 'MONTHLY',
        returnUrl: `${origin}/student/orders`,
        cancelUrl: `${origin}/student/orders`,
      });
      if (res?.order && res?.payos?.qrCode) {
        setIsPaidSuccess(false);
        setResumingOrder({
          ...res.order,
          pending_payos: res.payos,
        });
        if (res.payos.reused) {
          toast.info('Đang mở lại mã VietQR còn hiệu lực cho gói này.');
        }
        loadOrders();
      } else {
        toast.error('Không thể khởi tạo mã QR cho gói này. Vui lòng thử lại tại trang Gói đăng ký.');
      }
    } finally {
      setRebuyingId(null);
    }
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
  const hasActiveFilter =
    statusFilter !== 'ALL' ||
    packageFilter !== 'ALL' ||
    Boolean(debouncedSearch) ||
    Boolean(fromDate) ||
    Boolean(toDate);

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

      {/* 3 Box Tóm Tắt: Gói hiện tại • Giao dịch thành công • Tổng chi tiêu */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {/* Box 1: Gói đang sử dụng & Thời gian còn lại */}
        <Card className="p-4 rounded-2xl border border-[#00B8DD]/30 bg-gradient-to-br from-[#00B8DD]/[0.06] to-white dark:from-[#00B8DD]/10 dark:to-slate-900 shadow-2xs flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#007D99] dark:text-[#00B8DD]">
              Gói đang sử dụng
            </span>
            <Crown className="w-4 h-4 text-[#00B8DD]" />
          </div>
          <div>
            <p className="text-base font-black text-slate-900 dark:text-white tracking-tight">
              {userPlan.activePackage === 'STUDENT_100K'
                ? 'Gói Thủ Khoa VIP'
                : userPlan.activePackage === 'STUDENT_50K'
                  ? 'Gói Bứt Phá'
                  : 'Tân Binh (Miễn Phí)'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {userPlan.activePackage === 'FREE'
                ? 'Cấp 9 Tia Sáng miễn phí mỗi ngày'
                : userPlan.expiresAt
                  ? `Còn ${activeDaysLeft} ngày • Hạn ${new Date(userPlan.expiresAt).toLocaleDateString('vi-VN')}`
                  : 'Hiệu lực vĩnh viễn'}
            </p>
          </div>
          {userPlan.queuedPackages.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {userPlan.queuedPackages.map((q) => {
                const days =
                  q.remaining_ms === null
                    ? null
                    : Math.max(1, Math.ceil(q.remaining_ms / (24 * 60 * 60 * 1000)));
                return (
                  <span
                    key={q.tier}
                    title="Tự kích hoạt ngay sau khi gói hiện tại hết hạn"
                    className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60"
                  >
                    Bảo lưu: {q.package_name || (q.tier === 'STUDENT_50K' ? 'Gói Bứt Phá' : 'Gói Thủ Khoa VIP')} ({days === null ? 'Vĩnh viễn' : `${days} ngày`})
                  </span>
                );
              })}
            </div>
          )}
        </Card>

        {/* Box 2: Giao dịch thành công */}
        <Card className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              Giao dịch thành công
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div>
            <p className="text-xl font-black text-slate-900 dark:text-white tabular-nums">
              {summary.paidCount}{' '}
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                gói đã mua
              </span>
            </p>
            {summary.pendingCount > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('PENDING');
                  setPage(1);
                }}
                className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline mt-0.5 cursor-pointer"
              >
                Có {summary.pendingCount} đơn đang chờ thanh toán →
              </button>
            ) : (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Không có giao dịch chờ xử lý
              </p>
            )}
          </div>
        </Card>

        {/* Box 3: Tổng chi tiêu */}
        <Card className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              Tổng chi tiêu
            </span>
            <Wallet className="w-4 h-4 text-[#00B8DD]" />
          </div>
          <div>
            <p className="text-xl font-black text-[#007D99] dark:text-[#00B8DD] tabular-nums">
              {formatVND(summary.totalSpent)}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {summary.totalSaved > 0
                ? `Đã tiết kiệm ${formatVND(summary.totalSaved)} từ voucher`
                : 'Tính trên các giao dịch đã thanh toán'}
            </p>
          </div>
        </Card>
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

          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 w-full lg:w-auto">
            {/* Bộ lọc loại gói */}
            <select
              aria-label="Lọc theo loại gói"
              value={packageFilter}
              onChange={(e) => {
                setPackageFilter(e.target.value as 'ALL' | 'VIP' | 'PRO');
                setPage(1);
              }}
              className="w-full sm:w-auto h-9 px-3 text-xs font-semibold rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00B8DD]/30 focus:border-[#00B8DD] transition-all cursor-pointer"
            >
              <option value="ALL">Tất cả gói</option>
              <option value="VIP">Gói Thủ Khoa VIP</option>
              <option value="PRO">Gói Bứt Phá</option>
            </select>

            {/* Popover Bộ lọc Thời gian gọn nhẹ (chọn nhanh + tùy chỉnh) */}
            <div ref={datePopoverRef} className="relative w-full sm:w-auto">
              <div
                className={cn(
                  'h-9 rounded-xl border flex items-center transition-all text-xs font-semibold',
                  fromDate || toDate
                    ? 'bg-[#00B8DD]/8 dark:bg-[#00B8DD]/15 border-[#00B8DD]/50 text-[#007D99] dark:text-[#00B8DD]'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                )}
              >
                <button
                  type="button"
                  onClick={() => setDatePopoverOpen((o) => !o)}
                  className="flex-1 sm:flex-initial h-full px-3 inline-flex items-center justify-between sm:justify-start gap-1.5 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span className="whitespace-nowrap">{dateTriggerLabel}</span>
                  </span>
                  <ChevronDown
                    className={cn(
                      'w-3.5 h-3.5 opacity-70 transition-transform',
                      datePopoverOpen && 'rotate-180'
                    )}
                  />
                </button>
                {(fromDate || toDate) && (
                  <button
                    type="button"
                    aria-label="Xóa lọc thời gian"
                    title="Xóa lọc thời gian"
                    onClick={() => {
                      setFromDate('');
                      setToDate('');
                      setPage(1);
                    }}
                    className="h-full px-2 border-l border-[#00B8DD]/25 hover:text-rose-600 transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {datePopoverOpen && (
                <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-[290px] sm:w-[310px] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-3.5 z-40 space-y-3">
                  <div>
                    <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-2">
                      Chọn nhanh
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { id: 'today', label: 'Hôm nay' },
                        { id: '7d', label: '7 ngày qua' },
                        { id: '30d', label: '30 ngày qua' },
                        { id: 'month', label: 'Tháng này' },
                      ].map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => applyDatePreset(p.id as 'today' | '7d' | '30d' | 'month')}
                          className="h-8 px-2.5 rounded-lg text-xs font-semibold bg-slate-100/90 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-[#00B8DD]/15 hover:text-[#007D99] dark:hover:text-[#00B8DD] transition-colors cursor-pointer text-left"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      Khoảng ngày tùy chỉnh
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="text-[10px] font-semibold text-slate-400 block">
                          Từ ngày
                        </span>
                        <input
                          type="date"
                          value={fromDate}
                          max={toDate || undefined}
                          onChange={(e) => {
                            setFromDate(e.target.value);
                            setPage(1);
                          }}
                          className="w-full h-8 px-2 text-[11px] rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#00B8DD]/30 focus:border-[#00B8DD]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[10px] font-semibold text-slate-400 block">
                          Đến ngày
                        </span>
                        <input
                          type="date"
                          value={toDate}
                          min={fromDate || undefined}
                          onChange={(e) => {
                            setToDate(e.target.value);
                            setPage(1);
                          }}
                          className="w-full h-8 px-2 text-[11px] rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#00B8DD]/30 focus:border-[#00B8DD]"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setFromDate('');
                        setToDate('');
                        setPage(1);
                        setDatePopoverOpen(false);
                      }}
                      className="text-xs font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      Xóa lọc ngày
                    </button>
                    <Button
                      size="sm"
                      onClick={() => setDatePopoverOpen(false)}
                      className="h-7 px-3 text-xs font-bold bg-[#00B8DD] hover:bg-[#009FC0] text-white cursor-pointer"
                    >
                      Xong
                    </Button>
                  </div>
                </div>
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
                  setPackageFilter('ALL');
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
                    className="p-4 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-5 hover:bg-slate-50/70 dark:hover:bg-slate-800/35 transition-colors"
                  >
                    {/* Trái: Icon trạng thái + Thông tin gói & đối soát */}
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div
                        className={cn(
                          'w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center shrink-0 border mt-0.5',
                          isPaid
                            ? 'bg-emerald-50 text-emerald-600 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800/70'
                            : isCancelled
                              ? 'bg-rose-50 text-rose-500 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-400 dark:border-rose-800/70'
                              : 'bg-amber-50 text-amber-600 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-400 dark:border-amber-800/70'
                        )}
                      >
                        {isPaid ? (
                          <CheckCircle2 className="w-5 h-5" />
                        ) : isCancelled ? (
                          <XCircle className="w-5 h-5" />
                        ) : (
                          <Clock className="w-5 h-5" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white leading-snug">
                            {order.item_name_snapshot}
                          </p>
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide',
                              isPaid
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800'
                                : isCancelled
                                  ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800'
                                  : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800'
                            )}
                          >
                            {isPaid
                              ? 'Đã thanh toán'
                              : isExpired
                                ? 'Hết hạn QR'
                                : isCancelled
                                  ? 'Đã hủy'
                                  : minsLeft !== null
                                    ? `Chờ thanh toán (${minsLeft}p)`
                                    : 'Chờ thanh toán'}
                          </span>
                          {order.voucher_code && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#00B8DD]/10 text-[#007D99] dark:text-[#00B8DD] border border-[#00B8DD]/25">
                              <Tag className="w-2.5 h-2.5" />
                              <span>
                                {order.voucher_code}
                                {order.discount_pct ? ` (-${order.discount_pct}%)` : ''}
                              </span>
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono font-semibold text-[11px] px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            #{order.code}
                          </span>
                          <span className="text-slate-300 dark:text-slate-700">•</span>
                          <span>{formatBillingCycle(order.billing_cycle, order.duration_days)}</span>
                          <span className="text-slate-300 dark:text-slate-700">•</span>
                          <span>{formatDate(order.created_at)}</span>
                          <span className="hidden md:inline text-slate-300 dark:text-slate-700">•</span>
                          <span className="hidden md:inline-flex items-center gap-1">
                            <CreditCard className="w-3 h-3 text-slate-400" />
                            VietQR / PayOS
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Phải: Số tiền theo màu trạng thái + Nút thao tác */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2.5 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800/70 shrink-0">
                      <span
                        className={cn(
                          'text-base sm:text-lg font-extrabold tabular-nums tracking-tight',
                          isPaid
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : isCancelled
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-amber-600 dark:text-amber-400'
                        )}
                      >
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
                        {!isPending && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={rebuyingId === order.id}
                            onClick={() => handleRebuyOrder(order)}
                            className="h-8 px-2.5 text-xs font-semibold border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-[#00B8DD] hover:text-[#007D99] dark:hover:text-[#00B8DD] cursor-pointer"
                          >
                            <RotateCcw
                              className={cn(
                                'w-3 h-3 mr-1',
                                rebuyingId === order.id && 'animate-spin'
                              )}
                            />
                            {rebuyingId === order.id ? 'Đang tạo QR...' : 'Gia hạn'}
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setDetailOrder(order)}
                          className="h-8 px-2.5 text-xs font-semibold border-transparent bg-slate-100/90 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-[#00B8DD]/12 hover:text-[#007D99] dark:hover:text-[#00B8DD] cursor-pointer"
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
                <span
                  className={cn(
                    'text-lg font-black tabular-nums',
                    detailOrder.status === 'PAID'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : detailOrder.status === 'CANCELLED'
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-amber-600 dark:text-amber-400'
                  )}
                >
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

            <div className="flex items-center justify-end gap-2 pt-1">
              {detailOrder.status === 'PAID' && (
                <Button
                  size="sm"
                  onClick={() => handlePrintReceipt(detailOrder)}
                  className="h-9 px-3.5 text-xs font-bold bg-[#00B8DD] hover:bg-[#009FC0] text-white cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 mr-1.5" />
                  In / Lưu biên lai
                </Button>
              )}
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

      {/* Modal Thanh Toán VietQR — Đồng nhất 100% với trang /pricing */}
      {(() => {
        const orderNameLower = String(resumingOrder?.item_name_snapshot || '').toLowerCase();
        const isOrderVip =
          orderNameLower.includes('vip') ||
          orderNameLower.includes('thủ khoa') ||
          Number(resumingOrder?.item_price_snapshot || 0) >= 100000;
        const orderTier: 'STUDENT_100K' | 'STUDENT_50K' = isOrderVip ? 'STUDENT_100K' : 'STUDENT_50K';
        const isRenew = Boolean(resumingOrder) && userPlan.activePackage === orderTier;
        const isQueue =
          Boolean(resumingOrder) &&
          userPlan.activePackage === 'STUDENT_100K' &&
          orderTier === 'STUDENT_50K';
        const isUpgradeFromPro =
          Boolean(resumingOrder) &&
          userPlan.activePackage === 'STUDENT_50K' &&
          orderTier === 'STUDENT_100K';

        const modalTitle = !resumingOrder
          ? 'Thanh Toán Gói Luyện Thi'
          : isRenew
            ? `Gia Hạn Gói: ${resumingOrder.item_name_snapshot}`
            : isQueue
              ? `Mua Bảo Lưu: ${resumingOrder.item_name_snapshot}`
              : `Nâng Cấp Gói: ${resumingOrder.item_name_snapshot}`;

        const modalDesc = isRenew
          ? 'Quét mã VietQR để cộng dồn thêm thời gian sử dụng cho gói hiện tại của bạn.'
          : isQueue
            ? 'Quét mã VietQR để bảo lưu gói vào hàng chờ — tự động kích hoạt ngay khi gói VIP hết hạn.'
            : isUpgradeFromPro
              ? 'Quét mã VietQR để chuyển lên VIP ngay — toàn bộ số ngày còn lại của Gói Bứt Phá sẽ tự động được bảo lưu.'
              : 'Quét mã VietQR chuyển khoản để kích hoạt tức thì quyền lợi AI và điểm thưởng.';

        const dailyTiaSang = isOrderVip ? 29 : 18;
        const dailyPoints = isOrderVip ? 10 : 5;
        const gemCap = isOrderVip ? 100 : 50;
        const payos = resumingOrder?.pending_payos;
        const qrImgSrc = payos?.qrCode?.startsWith('http')
          ? payos.qrCode
          : payos
            ? `https://img.vietqr.io/image/${payos.bin || '970422'}-${payos.accountNumber || '0903888899'}-compact2.png?amount=${payos.amount || Number(resumingOrder?.item_price_snapshot || 0)}&addInfo=${encodeURIComponent(payos.description || `SCH ${payos.orderCode}`)}&accountName=${encodeURIComponent(payos.accountName || 'CONG TY CO PHAN SCHOOLIFY')}`
            : '';

        return (
          <Dialog
            isOpen={Boolean(resumingOrder)}
            onClose={() => {
              stopPolling();
              setResumingOrder(null);
              setIsPaidSuccess(false);
            }}
            title={modalTitle}
            description={modalDesc}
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
                      {isQueue
                        ? `Gói ${resumingOrder.item_name_snapshot} đã được lưu vào hàng chờ bảo lưu và sẽ tự kích hoạt ngay khi VIP hết hạn.`
                        : `Gói ${resumingOrder.item_name_snapshot} đã được kích hoạt vào tài khoản của bạn.`}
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
                    {/* Authentic VietQR Card Box — đồng nhất 100% với /pricing */}
                    <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-lg relative flex flex-col items-center max-w-[290px] w-full">
                      <div className="w-full flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-black tracking-tight text-blue-900 dark:text-blue-400">
                            Viet
                          </span>
                          <span className="text-sm font-black tracking-tight text-red-600 dark:text-red-500">
                            QR
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 font-bold ml-1">
                            PayOS Pro
                          </span>
                        </div>
                        <div className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-[10px] font-black text-blue-700 dark:text-blue-300">
                          NAPAS 247
                        </div>
                      </div>

                      <div className="relative w-52 h-52 bg-white p-2 rounded-2xl border border-slate-100 shadow-inner flex items-center justify-center overflow-hidden">
                        {qrImgSrc && (
                          <img
                            src={qrImgSrc}
                            alt="VietQR PayOS"
                            className={cn(
                              'w-full h-full object-contain transition-all',
                              qrRemainingSec === 0 && 'opacity-20 blur-[2px]'
                            )}
                          />
                        )}
                        {qrRemainingSec === 0 && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/85 p-3 text-center gap-2">
                            <span className="text-xs font-bold text-slate-800">
                              Mã QR đã hết hạn (15 phút)
                            </span>
                            <Button
                              size="sm"
                              disabled={rebuyingId === resumingOrder.id}
                              onClick={() => handleRebuyOrder(resumingOrder)}
                              className="h-8 px-3 text-xs font-bold bg-[#00B8DD] hover:bg-[#009FC0] text-white rounded-lg cursor-pointer"
                            >
                              <RefreshCw
                                className={cn(
                                  'w-3.5 h-3.5 mr-1.5',
                                  rebuyingId === resumingOrder.id && 'animate-spin'
                                )}
                              />
                              Tạo mã QR mới
                            </Button>
                          </div>
                        )}
                      </div>

                      {qrRemainingSec === 0 ? (
                        <div className="flex items-center gap-1.5 mt-2.5 text-[11px] font-bold text-rose-600 dark:text-rose-400">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span>Hết thời gian thanh toán — bấm tạo mã mới</span>
                        </div>
                      ) : (
                        <div className="mt-2.5 flex flex-col items-center gap-1.5">
                          {qrRemainingSec !== null && (
                            <div
                              className={cn(
                                'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold font-mono',
                                qrRemainingSec <= 120
                                  ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                                  : 'bg-[#00B8DD]/10 text-[#007D99] dark:text-[#00B8DD]'
                              )}
                            >
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              <span>Còn hiệu lực: {formatCountdown(qrRemainingSec)}</span>
                            </div>
                          )}
                          <div className="flex items-center gap-2 text-[11px] font-bold text-slate-500">
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                            </span>
                            <span>Tự động kích hoạt khi nhận tiền...</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Thông tin chuyển khoản chi tiết */}
                    <div className="w-full rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4 text-xs space-y-2.5 text-left border border-slate-200/80 dark:border-slate-700">
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-slate-500">Gói cước:</span>
                        <span className="font-extrabold text-slate-900 dark:text-white text-right">
                          {resumingOrder.item_name_snapshot}
                        </span>
                      </div>

                      <div className="flex justify-between items-center gap-2">
                        <span className="text-slate-500">Số tiền thanh toán:</span>
                        <span className="font-black text-[#007D99] dark:text-[#00B8DD] text-base font-mono">
                          {formatVND(Number(payos?.amount || resumingOrder.item_price_snapshot || 0))}
                        </span>
                      </div>

                      <div className="flex justify-between items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/40 p-2 rounded-lg">
                        <span className="flex items-center gap-1 shrink-0">
                          <NgocIcon className="w-3.5 h-3.5" /> Quyền lợi hằng ngày:
                        </span>
                        <span className="text-right">
                          {dailyTiaSang} Tia Sáng • +{dailyPoints}{' '}
                          <NgocIcon
                            className="inline-block w-[1.1em] h-[1.1em] align-[-0.18em]"
                            flat
                          />{' '}
                          (tối đa {gemCap})
                        </span>
                      </div>

                      <div className="flex justify-between items-center gap-2">
                        <span className="text-slate-500">Ngân hàng thụ hưởng:</span>
                        <span className="font-bold text-slate-900 dark:text-white text-right">
                          MB Bank (Ngân hàng Quân Đội)
                        </span>
                      </div>

                      <div className="flex justify-between items-center gap-2">
                        <span className="text-slate-500">Số tài khoản:</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold font-mono text-slate-900 dark:text-white bg-slate-200/60 dark:bg-slate-700/60 px-2 py-0.5 rounded">
                            {payos?.accountNumber || '0903888899'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              copyText(payos?.accountNumber || '0903888899', 'số tài khoản')
                            }
                            className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                            title="Sao chép số tài khoản"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex justify-between items-center gap-2">
                        <span className="text-slate-500">Chủ tài khoản:</span>
                        <span className="font-medium text-slate-900 dark:text-white text-right">
                          {payos?.accountName || 'CONG TY CO PHAN SCHOOLIFY'}
                        </span>
                      </div>

                      <div className="flex justify-between items-center gap-2">
                        <span className="text-slate-500">Nội dung CK:</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold font-mono text-slate-900 dark:text-white bg-slate-200/60 dark:bg-slate-700/60 px-2 py-0.5 rounded">
                            {payos?.description || `SCH ${payos?.orderCode || resumingOrder.code}`}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              copyText(
                                payos?.description || `SCH ${payos?.orderCode || resumingOrder.code}`,
                                'nội dung chuyển khoản'
                              )
                            }
                            className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                            title="Sao chép nội dung"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Trạng thái lắng nghe tự động (Real-time Auto-Detection) */}
                    <div className="w-full rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 p-3.5 flex items-center gap-3">
                      <div className="relative flex h-3 w-3 shrink-0">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                      </div>
                      <div className="text-left">
                        <p className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                          Đang tự động nhận diện giao dịch...
                        </p>
                        <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 mt-0.5 leading-snug">
                          Hệ thống sẽ tự động kích hoạt ngay khi bạn chuyển tiền xong trên App ngân hàng. Không cần gửi ảnh biên lai!
                        </p>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </Dialog>
        );
      })()}
    </div>
  );
}
