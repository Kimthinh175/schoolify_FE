'use client';

import * as React from 'react';
import {
  Search,
  CheckCircle2,
  RefreshCw,
  Clock,
  CreditCard,
  AlertCircle,
  QrCode,
  ArrowUpRight,
  User,
  Filter,
  XCircle,
  RotateCcw,
  Calendar,
  Copy,
  Phone,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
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
import { catalogService, OrderItem } from '@/services/catalog.service';
import { SubscriptionPackage } from '@/types';
import { toast } from 'sonner';

const ORDERS_PER_PAGE = 10;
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

const parseLocalDateBoundary = (dateStr: string, boundary: 'start' | 'end') => {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return NaN;
  return boundary === 'start'
    ? new Date(y, m - 1, d, 0, 0, 0, 0).getTime()
    : new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = React.useState<OrderItem[]>([]);
  const [packages, setPackages] = React.useState<SubscriptionPackage[]>([]);
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<'ALL' | 'PENDING' | 'PAID' | 'CANCELLED'>('ALL');
  const [timeRange, setTimeRange] = React.useState<
    'ALL' | 'TODAY' | '7_DAYS' | 'THIS_MONTH' | 'LAST_MONTH' | 'CUSTOM_DATE' | 'CUSTOM_RANGE'
  >('ALL');
  const [customDate, setCustomDate] = React.useState('');
  const [customStartDate, setCustomStartDate] = React.useState('');
  const [customEndDate, setCustomEndDate] = React.useState('');
  const [packageFilter, setPackageFilter] = React.useState<string>('ALL');
  const [currentPage, setCurrentPage] = React.useState(1);
  const [isLoading, setIsLoading] = React.useState(false);
  const [selectedOrder, setSelectedOrder] = React.useState<OrderItem | null>(null);
  const [cancellingOrder, setCancellingOrder] = React.useState<OrderItem | null>(null);
  const [cancelReason, setCancelReason] = React.useState('');
  const [isCancelling, setIsCancelling] = React.useState(false);

  const loadOrders = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const [orderData, pkgData] = await Promise.all([
        catalogService.getOrders(),
        catalogService.getPackages(),
      ]);
      if (orderData.length > 0) {
        setOrders(orderData);
      }
      if (pkgData.length > 0) {
        setPackages(pkgData);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadOrders();
  }, [loadOrders]);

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

  const copyText = (text: string, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    toast.success(`Đã sao chép ${label}`);
  };

  const formatBillingCycle = (cycle?: string, durationDays?: number | null) => {
    if (cycle === 'YEARLY') return `Theo năm (${durationDays || 365} ngày)`;
    if (cycle === 'LIFETIME') return 'Trọn đời';
    return `Theo tháng (${durationDays || 30} ngày)`;
  };

  const formatExpiryDate = (createdAt?: string | null) => {
    if (!createdAt) return '—';
    const ts = new Date(createdAt).getTime();
    if (isNaN(ts)) return '—';
    return formatDate(new Date(ts + PENDING_EXPIRE_MINUTES * 60 * 1000).toISOString());
  };

  const handleOpenCancelModal = (order: OrderItem) => {
    setCancellingOrder(order);
    setCancelReason('');
  };

  const handleConfirmCancelOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancellingOrder || isCancelling) return;
    setIsCancelling(true);
    try {
      const res = await catalogService.cancelOrder(cancellingOrder.id, cancelReason);
      const updatedOrder =
        res?.order ||
        ({
          ...cancellingOrder,
          status: 'CANCELLED',
          cancel_reason: cancelReason.trim() || null,
        } as OrderItem);

      setOrders((prev) => prev.map((o) => (o.id === cancellingOrder.id ? updatedOrder : o)));
      if (selectedOrder?.id === cancellingOrder.id) {
        setSelectedOrder(updatedOrder);
      }
      toast.success(`Đã hủy đơn #${cancellingOrder.code}.`);
      setCancellingOrder(null);
      setCancelReason('');
    } catch (err: any) {
      toast.error(err?.message || 'Không thể hủy đơn hàng này.');
    } finally {
      setIsCancelling(false);
    }
  };

  // Chuẩn hóa gói của từng hóa đơn về đúng danh sách gói dịch vụ hiện hành (gộp Tháng/Năm/tên cũ gọn gàng)
  const paidPackages = React.useMemo(
    () =>
      packages
        .filter((p) => Number(p.price || 0) > 0)
        .sort((a, b) => Number(a.price || 0) - Number(b.price || 0)),
    [packages]
  );

  const resolveOrderPackageKey = React.useCallback(
    (order: OrderItem): string => {
      if (order.subscription_id && paidPackages.some((p) => p.id === order.subscription_id)) {
        return order.subscription_id;
      }
      const snap = String(order.item_name_snapshot || '').toLowerCase();
      for (const pkg of paidPackages) {
        const pkgName = String(pkg.name || '').toLowerCase();
        const isVipPkg = pkgName.includes('vip') || pkgName.includes('thủ khoa');
        const isProPkg = pkgName.includes('bứt phá') || pkgName.includes('pro');
        if (pkgName && snap.includes(pkgName)) return pkg.id;
        if (isVipPkg && (snap.includes('vip') || snap.includes('thủ khoa'))) return pkg.id;
        if (isProPkg && (snap.includes('bứt phá') || snap.includes('pro'))) return pkg.id;
      }
      return 'OTHER';
    },
    [paidPackages]
  );

  const packageOptions = React.useMemo(() => {
    const opts = paidPackages.map((p) => ({ id: p.id, label: p.name }));
    const hasOther = orders.some((o) => resolveOrderPackageKey(o) === 'OTHER');
    if (hasOther) {
      opts.push({ id: 'OTHER', label: 'Gói cũ / Khác' });
    }
    return opts;
  }, [paidPackages, orders, resolveOrderPackageKey]);

  // Reset trang về 1 mỗi khi đổi bộ lọc / từ khóa
  React.useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, timeRange, customDate, customStartDate, customEndDate, packageFilter]);

  const filteredOrders = React.useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();

    return orders.filter((order) => {
      const q = search.toLowerCase().trim();
      const matchSearch =
        !q ||
        String(order.code || '').toLowerCase().includes(q) ||
        String(order.buyer_name || '').toLowerCase().includes(q) ||
        String(order.buyer_email || '').toLowerCase().includes(q) ||
        String(order.item_name_snapshot || '').toLowerCase().includes(q);

      const matchStatus = statusFilter === 'ALL' || order.status === statusFilter;
      const matchPackage =
        packageFilter === 'ALL' || resolveOrderPackageKey(order) === packageFilter;

      let matchTime = true;
      if (timeRange !== 'ALL') {
        const ts = new Date(order.created_at).getTime();
        if (isNaN(ts)) {
          matchTime = false;
        } else if (timeRange === 'TODAY') {
          matchTime = ts >= startOfToday;
        } else if (timeRange === '7_DAYS') {
          matchTime = ts >= sevenDaysAgo;
        } else if (timeRange === 'THIS_MONTH') {
          matchTime = ts >= startOfThisMonth;
        } else if (timeRange === 'LAST_MONTH') {
          matchTime = ts >= startOfLastMonth && ts < startOfThisMonth;
        } else if (timeRange === 'CUSTOM_DATE' && customDate) {
          const dayStart = parseLocalDateBoundary(customDate, 'start');
          const dayEnd = parseLocalDateBoundary(customDate, 'end');
          matchTime = !isNaN(dayStart) && ts >= dayStart && ts <= dayEnd;
        } else if (timeRange === 'CUSTOM_RANGE') {
          const rangeStart = customStartDate ? parseLocalDateBoundary(customStartDate, 'start') : null;
          const rangeEnd = customEndDate ? parseLocalDateBoundary(customEndDate, 'end') : null;
          if (rangeStart !== null && !isNaN(rangeStart) && ts < rangeStart) matchTime = false;
          if (rangeEnd !== null && !isNaN(rangeEnd) && ts > rangeEnd) matchTime = false;
        }
      }

      return matchSearch && matchStatus && matchPackage && matchTime;
    });
  }, [orders, search, statusFilter, packageFilter, resolveOrderPackageKey, timeRange, customDate, customStartDate, customEndDate]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / ORDERS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedOrders = filteredOrders.slice(
    (safePage - 1) * ORDERS_PER_PAGE,
    safePage * ORDERS_PER_PAGE
  );

  const isFiltered =
    search !== '' ||
    statusFilter !== 'ALL' ||
    timeRange !== 'ALL' ||
    customDate !== '' ||
    customStartDate !== '' ||
    customEndDate !== '' ||
    packageFilter !== 'ALL';

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setTimeRange('ALL');
    setCustomDate('');
    setCustomStartDate('');
    setCustomEndDate('');
    setPackageFilter('ALL');
    setCurrentPage(1);
  };

  // Số liệu tổng hợp từ dữ liệu thật
  const paidOrders = orders.filter((o) => o.status === 'PAID');
  const pendingOrders = orders.filter((o) => o.status === 'PENDING');
  const cancelledOrders = orders.filter((o) => o.status === 'CANCELLED');
  const totalRevenuePaid = paidOrders.reduce((sum, o) => sum + Number(o.item_price_snapshot || 0), 0);

  const { thisMonthRevenue, thisMonthPaidCount, todayRevenue } = React.useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    let monthRev = 0;
    let monthCnt = 0;
    let dayRev = 0;
    for (const o of paidOrders) {
      const ts = new Date(o.created_at).getTime();
      if (isNaN(ts)) continue;
      const price = Number(o.item_price_snapshot || 0);
      if (ts >= startOfMonth) {
        monthRev += price;
        monthCnt += 1;
      }
      if (ts >= startOfToday) {
        dayRev += price;
      }
    }
    return { thisMonthRevenue: monthRev, thisMonthPaidCount: monthCnt, todayRevenue: dayRev };
  }, [paidOrders]);

  const avgOrderValue = paidOrders.length > 0 ? Math.round(totalRevenuePaid / paidOrders.length) : 0;
  const successRate = orders.length > 0 ? Math.round((paidOrders.length / orders.length) * 100) : 0;

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto font-sans text-slate-900 dark:text-slate-100">
      {/* 1. Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Quản Lý Hóa Đơn & Doanh Thu
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
              {orders.length} giao dịch
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Theo dõi dòng tiền nạp gói luyện thi VietQR / PayOS. Đơn chưa thanh toán tự động hết hạn sau {PENDING_EXPIRE_MINUTES} phút.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadOrders}
            disabled={isLoading}
            className="h-8 px-3 text-xs font-semibold border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isLoading ? 'animate-spin' : ''}`} />
            Làm mới
          </Button>
        </div>
      </div>

      {/* 2. Thẻ KPI Tóm Tắt (Responsive 1 / 2 / 4 cột) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Tổng Doanh Thu</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {formatVND(totalRevenuePaid)}
          </div>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1.5 flex items-center gap-1 font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{paidOrders.length} đơn thanh toán thành công</span>
          </p>
        </Card>

        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Doanh Thu Tháng Này</div>
          <div className="text-2xl font-bold text-[#007D99] dark:text-[#00B8DD] mt-1">
            {formatVND(thisMonthRevenue)}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
            {thisMonthPaidCount} đơn tháng này • Hôm nay: <strong className="text-slate-700 dark:text-slate-200">{formatVND(todayRevenue)}</strong>
          </p>
        </Card>

        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Giá Trị Trung Bình / Đơn</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {formatVND(avgOrderValue)}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
            Tỷ lệ hoàn tất: <strong className="text-[#007D99] dark:text-[#00B8DD]">{successRate}%</strong> ({paidOrders.length}/{orders.length} đơn)
          </p>
        </Card>

        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Tổng Quan Giao Dịch</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {orders.length} <span className="text-sm font-medium text-slate-400">đơn</span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 flex items-center gap-2 flex-wrap">
            <span className="text-amber-600 dark:text-amber-400 font-semibold">{pendingOrders.length} đang chờ</span>
            <span>•</span>
            <span>{cancelledOrders.length} hết hạn / hủy</span>
          </p>
        </Card>
      </div>

      {/* 3. Bộ Lọc Tìm Kiếm & Tabs Trạng Thái */}
      <Card className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Tabs trạng thái */}
          <div className="flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-0.5 rounded-xl border border-slate-200/60 dark:border-slate-700/60 text-xs w-fit">
            {[
              { id: 'ALL', label: `Tất cả (${orders.length})` },
              { id: 'PAID', label: `Đã thu (${paidOrders.length})` },
              { id: 'PENDING', label: `Đang chờ (${pendingOrders.length})` },
              { id: 'CANCELLED', label: `Hết hạn / Đã hủy (${cancelledOrders.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id as any)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-white dark:bg-slate-900 text-[#00B8DD] shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Ô tìm kiếm + Lọc thời gian + Lọc gói */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-64 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                placeholder="Tìm mã đơn, tên, email khách..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 pl-8 text-xs bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800"
              />
            </div>

            <select
              aria-label="Lọc theo thời gian"
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as any)}
              className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#00B8DD] cursor-pointer"
            >
              <option value="ALL">Tất cả thời gian</option>
              <option value="TODAY">Hôm nay</option>
              <option value="7_DAYS">7 ngày qua</option>
              <option value="THIS_MONTH">Tháng này</option>
              <option value="LAST_MONTH">Tháng trước</option>
              <option value="CUSTOM_DATE">Chọn ngày cụ thể...</option>
              <option value="CUSTOM_RANGE">Khoảng ngày...</option>
            </select>

            <select
              aria-label="Lọc theo gói dịch vụ"
              value={packageFilter}
              onChange={(e) => setPackageFilter(e.target.value)}
              className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#00B8DD] max-w-[190px] truncate cursor-pointer"
            >
              <option value="ALL">Tất cả gói dịch vụ</option>
              {packageOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            {isFiltered && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-9 px-2.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Đặt lại
              </Button>
            )}
          </div>
        </div>

        {(timeRange === 'CUSTOM_DATE' || timeRange === 'CUSTOM_RANGE') && (
          <div className="flex flex-wrap items-center gap-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
              <Calendar className="w-3.5 h-3.5 text-[#00B8DD]" />
              {timeRange === 'CUSTOM_DATE' ? 'Chọn ngày:' : 'Khoảng thời gian:'}
            </span>

            {timeRange === 'CUSTOM_DATE' ? (
              <Input
                type="date"
                aria-label="Chọn ngày cụ thể"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                className="h-8 w-44 text-xs bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800"
              />
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 dark:text-slate-400">Từ</span>
                  <Input
                    type="date"
                    aria-label="Từ ngày"
                    value={customStartDate}
                    max={customEndDate || undefined}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    className="h-8 w-40 text-xs bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 dark:text-slate-400">đến</span>
                  <Input
                    type="date"
                    aria-label="Đến ngày"
                    value={customEndDate}
                    min={customStartDate || undefined}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    className="h-8 w-40 text-xs bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* 4. Bảng Danh Sách Hóa Đơn */}
      <Card className="p-0 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
        {/* Mobile & Tablet Card Stack (< 1024px) — Zero Horizontal Scroll */}
        <div className="lg:hidden divide-y divide-slate-100 dark:divide-slate-800/60">
          {paginatedOrders.length > 0 ? (
            paginatedOrders.map((order) => {
              const isPaid = order.status === 'PAID';
              const isCancelled = order.status === 'CANCELLED';
              const isPending = order.status === 'PENDING';
              const isExpired = isAutoExpiredOrder(order);
              const minsLeft = isPending ? getPendingMinutesLeft(order.created_at) : null;
              return (
                <div key={order.id} className="p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-bold text-xs text-slate-900 dark:text-white">
                      #{order.code}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        isPaid
                          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                          : isCancelled
                            ? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                            : 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                      }`}
                    >
                      {isPaid ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : isCancelled ? (
                        <XCircle className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      {isPaid
                        ? 'ĐÃ THU TIỀN'
                        : isExpired
                          ? 'HẾT HẠN QR'
                          : isCancelled
                            ? 'ĐÃ HỦY'
                            : minsLeft !== null
                              ? `CHỜ THANH TOÁN (${minsLeft}P)`
                              : 'CHỜ THANH TOÁN'}
                    </span>
                  </div>

                  <div className="space-y-0.5 min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white break-words">
                      {order.buyer_name || 'Học sinh'}
                    </p>
                    {order.buyer_email && (
                      <p className="text-[11px] text-slate-400 break-all">{order.buyer_email}</p>
                    )}
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300 break-words pt-0.5">
                      {order.item_name_snapshot || 'Gói SaaS'} •{' '}
                      <span className="font-bold text-slate-900 dark:text-white">
                        {formatVND(Number(order.item_price_snapshot || 0))}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-400">{formatDate(order.created_at)}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-1.5 pt-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setSelectedOrder(order)}
                      className="h-8 px-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 cursor-pointer"
                    >
                      Chi tiết
                    </Button>
                    {isPending && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleOpenCancelModal(order)}
                        className="h-8 px-2.5 text-xs font-semibold border-slate-200 dark:border-slate-700 text-slate-600 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50/70 dark:text-slate-300 dark:hover:text-rose-400 cursor-pointer"
                      >
                        Hủy
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-12 px-4 text-center text-xs text-slate-400">
              Không tìm thấy hóa đơn nào phù hợp với bộ lọc.
            </div>
          )}
        </div>

        {/* Desktop Table (lg+) */}
        <div className="hidden lg:block">
          <Table>
            <TableHeader className="bg-slate-50/70 dark:bg-slate-800/40 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <TableRow className="border-b border-slate-200/70 dark:border-slate-800">
                <TableHead className="py-3 px-3 whitespace-nowrap">Mã Hóa Đơn</TableHead>
                <TableHead className="py-3 px-3 whitespace-nowrap">Khách Hàng</TableHead>
                <TableHead className="py-3 px-3 whitespace-nowrap">Gói Dịch Vụ</TableHead>
                <TableHead className="py-3 px-3 whitespace-nowrap">Số Tiền</TableHead>
                <TableHead className="py-3 px-3 whitespace-nowrap">Thời Gian</TableHead>
                <TableHead className="py-3 px-3 text-center whitespace-nowrap">Trạng Thái</TableHead>
                <TableHead className="py-3 px-3 text-right whitespace-nowrap">Thao Tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
              {paginatedOrders.length > 0 ? (
                paginatedOrders.map((order) => {
                  const isPaid = order.status === 'PAID';
                  const isCancelled = order.status === 'CANCELLED';
                  const isPending = order.status === 'PENDING';
                  const isExpired = isAutoExpiredOrder(order);
                  const minsLeft = isPending ? getPendingMinutesLeft(order.created_at) : null;
                  return (
                    <TableRow
                      key={order.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      {/* Mã đơn */}
                      <TableCell className="py-3.5 px-3 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        #{order.code}
                      </TableCell>

                      {/* Khách hàng */}
                      <TableCell className="py-3.5 px-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {order.buyer_name || 'Học sinh'}
                        </div>
                        {order.buyer_email && (
                          <div className="text-[11px] text-slate-400 truncate max-w-[180px]">
                            {order.buyer_email}
                          </div>
                        )}
                      </TableCell>

                      {/* Tên gói */}
                      <TableCell className="py-3.5 px-3">
                        <span className="font-medium text-slate-800 dark:text-slate-200 block truncate max-w-[200px]">
                          {order.item_name_snapshot || 'Gói SaaS'}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {order.payment_method === 'BANK' ? 'Chuyển khoản VietQR' : 'Trực tiếp'}
                        </span>
                      </TableCell>

                      {/* Số tiền */}
                      <TableCell className="py-3.5 px-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {formatVND(Number(order.item_price_snapshot || 0))}
                      </TableCell>

                      {/* Ngày tạo */}
                      <TableCell className="py-3.5 px-3 text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatDate(order.created_at)}
                      </TableCell>

                      {/* Trạng thái */}
                      <TableCell className="py-3.5 px-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                            isPaid
                              ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                              : isCancelled
                                ? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                                : 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                          }`}
                        >
                          {isPaid ? (
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                          ) : isCancelled ? (
                            <XCircle className="w-3 h-3 shrink-0" />
                          ) : (
                            <Clock className="w-3 h-3 shrink-0" />
                          )}
                          {isPaid
                            ? 'ĐÃ THU TIỀN'
                            : isExpired
                              ? 'HẾT HẠN QR'
                              : isCancelled
                                ? 'ĐÃ HỦY'
                                : minsLeft !== null
                                  ? `CHỜ THANH TOÁN (${minsLeft}P)`
                                  : 'CHỜ THANH TOÁN'}
                        </span>
                      </TableCell>

                      {/* Thao tác */}
                      <TableCell className="py-3.5 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setSelectedOrder(order)}
                            className="h-7 px-2 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 cursor-pointer"
                          >
                            Chi tiết
                          </Button>
                          {isPending && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleOpenCancelModal(order)}
                              className="h-7 px-2 text-xs font-semibold border-slate-200 dark:border-slate-700 text-slate-600 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50/70 dark:text-slate-300 dark:hover:text-rose-400 cursor-pointer"
                            >
                              Hủy
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="py-12 text-center text-slate-400">
                    Không tìm thấy hóa đơn nào phù hợp với bộ lọc.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <Pagination
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={filteredOrders.length}
          itemsPerPage={ORDERS_PER_PAGE}
          onPageChange={setCurrentPage}
          className="px-4 py-3"
        />
      </Card>

      {/* 5. Modal Xem Chi Tiết Hóa Đơn */}
      <Dialog
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        maxWidth="xl"
        title={
          selectedOrder ? (
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-lg font-bold text-slate-900 dark:text-white">
                Hóa Đơn #{selectedOrder.code}
              </span>
              <Badge
                variant={
                  selectedOrder.status === 'PAID'
                    ? 'success'
                    : selectedOrder.status === 'CANCELLED'
                      ? 'secondary'
                      : 'warning'
                }
                className="text-[11px] font-semibold uppercase px-2 py-0.5"
              >
                {selectedOrder.status === 'PAID'
                  ? 'Đã Thanh Toán'
                  : isAutoExpiredOrder(selectedOrder)
                    ? 'Hết Hạn QR'
                    : selectedOrder.status === 'CANCELLED'
                      ? 'Đã Hủy'
                      : 'Chờ Thanh Toán'}
              </Badge>
            </div>
          ) : undefined
        }
        description={selectedOrder ? `Thời gian tạo: ${formatDate(selectedOrder.created_at)}` : undefined}
      >
        {selectedOrder && (
          <div className="space-y-4 text-xs font-sans pt-1">
            {/* 1. Thông tin khách hàng & Đối soát giao dịch */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200/70 dark:border-slate-800">
              <div className="space-y-1.5">
                <span className="text-slate-400 text-[11px] font-medium block">Khách hàng</span>
                <p className="font-bold text-slate-900 dark:text-white text-sm">
                  {selectedOrder.buyer_name || 'Học sinh'}
                </p>
                {selectedOrder.buyer_email && (
                  <button
                    type="button"
                    onClick={() => copyText(selectedOrder.buyer_email!, 'email khách hàng')}
                    className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 hover:text-[#007D99] dark:hover:text-[#00B8DD] text-xs cursor-pointer transition-colors"
                    title="Bấm để sao chép email"
                  >
                    <span className="truncate max-w-[210px]">{selectedOrder.buyer_email}</span>
                    <Copy className="w-3 h-3 shrink-0 opacity-60" />
                  </button>
                )}
                {selectedOrder.buyer_phone && (
                  <button
                    type="button"
                    onClick={() => copyText(selectedOrder.buyer_phone!, 'số điện thoại')}
                    className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 hover:text-[#007D99] dark:hover:text-[#00B8DD] text-xs cursor-pointer transition-colors"
                    title="Bấm để sao chép số điện thoại"
                  >
                    <Phone className="w-3 h-3 shrink-0 text-slate-400" />
                    <span>{selectedOrder.buyer_phone}</span>
                    <Copy className="w-3 h-3 shrink-0 opacity-60" />
                  </button>
                )}
              </div>

              <div className="space-y-1.5 sm:border-l sm:border-slate-200/70 dark:sm:border-slate-700/70 sm:pl-3.5">
                <span className="text-slate-400 text-[11px] font-medium block">Đối soát &amp; Thanh toán</span>
                <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                  <CreditCard className="w-3.5 h-3.5 text-[#00B8DD] shrink-0" />
                  <span>{selectedOrder.payment_method === 'BANK' ? 'Chuyển khoản VietQR / PayOS' : 'Thanh toán trực tiếp'}</span>
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Mã đơn:</span>
                  <button
                    type="button"
                    onClick={() => copyText(selectedOrder.code, 'mã đơn hàng')}
                    className="inline-flex items-center gap-1 font-mono font-bold text-slate-800 dark:text-slate-200 hover:text-[#00B8DD] cursor-pointer"
                  >
                    <span>#{selectedOrder.code}</span>
                    <Copy className="w-3 h-3 opacity-70" />
                  </button>
                </div>
                {selectedOrder.payos_order_code && (
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>Mã PayOS:</span>
                    <button
                      type="button"
                      onClick={() => copyText(selectedOrder.payos_order_code!, 'mã PayOS')}
                      className="inline-flex items-center gap-1 font-mono text-slate-700 dark:text-slate-200 hover:text-[#00B8DD] cursor-pointer"
                    >
                      <span>{selectedOrder.payos_order_code}</span>
                      <Copy className="w-3 h-3 opacity-70" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 2. Chi tiết gói mua, chu kỳ & Voucher */}
            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 font-medium">Gói dịch vụ</span>
                <span className="font-bold text-slate-900 dark:text-white text-right">
                  {selectedOrder.item_name_snapshot}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500 font-medium">Chu kỳ &amp; thời hạn</span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {formatBillingCycle(selectedOrder.billing_cycle, selectedOrder.duration_days)}
                </span>
              </div>

              {selectedOrder.voucher_code && (
                <>
                  {selectedOrder.original_price != null && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-500 font-medium">Giá gốc</span>
                      <span className="text-slate-400 line-through">
                        {formatVND(selectedOrder.original_price)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500 font-medium">Voucher áp dụng</span>
                    <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[#007D99] dark:text-[#00B8DD] bg-[#00B8DD]/10 px-2 py-0.5 rounded-md">
                      {selectedOrder.voucher_code}
                      {selectedOrder.discount_pct ? ` (-${selectedOrder.discount_pct}%)` : ''}
                    </span>
                  </div>
                </>
              )}

              <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                    Tổng tiền thanh toán
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {selectedOrder.status === 'PAID'
                      ? 'Số tiền thực thu qua PayOS'
                      : 'Giá trị đơn hàng'}
                  </span>
                </div>
                <span className="font-extrabold text-xl text-[#00B8DD]">
                  {formatVND(Number(selectedOrder.item_price_snapshot || 0))}
                </span>
              </div>
            </div>

            {/* 3. Mốc thời gian & Kết quả xử lý */}
            <div className="bg-slate-50/80 dark:bg-slate-800/40 p-3.5 rounded-xl border border-slate-200/70 dark:border-slate-800 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                <div className="flex items-center justify-between sm:block">
                  <span className="text-slate-400 block">Tạo đơn lúc</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {formatDate(selectedOrder.created_at)}
                  </span>
                </div>
                <div className="flex items-center justify-between sm:block">
                  <span className="text-slate-400 block">
                    {selectedOrder.status === 'PAID'
                      ? 'Hoàn tất lúc'
                      : selectedOrder.status === 'CANCELLED'
                        ? isAutoExpiredOrder(selectedOrder)
                          ? 'Hết hạn lúc'
                          : 'Đã hủy lúc'
                        : 'Hạn thanh toán QR'}
                  </span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {selectedOrder.status === 'PENDING'
                      ? formatExpiryDate(selectedOrder.created_at)
                      : formatDate(selectedOrder.updated_at || selectedOrder.created_at)}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 text-[11px]">
                <span className="font-semibold text-slate-500 dark:text-slate-400">Ghi chú xử lý: </span>
                <span className="text-slate-700 dark:text-slate-200">
                  {selectedOrder.status === 'PAID'
                    ? 'Đã khớp giao dịch VietQR / PayOS và tự động kích hoạt gói cho khách hàng.'
                    : selectedOrder.status === 'PENDING'
                      ? `Đang chờ khách hàng quét mã QR (còn ${getPendingMinutesLeft(selectedOrder.created_at) ?? 0} phút trước khi tự động hết hạn).`
                      : selectedOrder.cancel_reason || 'Đã hủy thủ công bởi Admin (không ghi chú lý do).'}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedOrder(null)}
                className="h-9 px-4 text-xs font-semibold cursor-pointer"
              >
                Đóng
              </Button>
              {selectedOrder.status === 'PENDING' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenCancelModal(selectedOrder)}
                  className="h-9 px-4 text-xs font-semibold border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-400 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5 mr-1.5" /> Hủy đơn
                </Button>
              )}
            </div>
          </div>
        )}
      </Dialog>

      {/* 6. Modal Xác Nhận Hủy Đơn Chờ Thanh Toán */}
      <Dialog
        isOpen={Boolean(cancellingOrder)}
        onClose={() => {
          if (!isCancelling) {
            setCancellingOrder(null);
            setCancelReason('');
          }
        }}
        maxWidth="md"
        title={
          cancellingOrder ? (
            <span className="text-base font-bold text-slate-900 dark:text-white">
              Hủy Hóa Đơn #{cancellingOrder.code}
            </span>
          ) : undefined
        }
        description="Chỉ áp dụng cho đơn chưa thanh toán (PENDING). Đơn đã thu tiền (PAID) sẽ được giữ làm chứng từ cố định."
      >
        {cancellingOrder && (
          <form onSubmit={handleConfirmCancelOrder} className="space-y-4 text-xs pt-1">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 space-y-1">
              <div className="font-semibold text-slate-800 dark:text-slate-200">
                {cancellingOrder.item_name_snapshot}
              </div>
              <div className="text-slate-500 dark:text-slate-400">
                Khách hàng: {cancellingOrder.buyer_name} • Số tiền:{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {formatVND(Number(cancellingOrder.item_price_snapshot || 0))}
                </strong>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300 block">
                Lý do hủy đơn (không bắt buộc):
              </label>
              <Input
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Ví dụ: Học sinh tạo nhầm đơn / Quá hạn chuyển khoản VietQR..."
                className="h-9 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isCancelling}
                onClick={() => {
                  setCancellingOrder(null);
                  setCancelReason('');
                }}
                className="h-8.5 px-3.5 text-xs font-semibold"
              >
                Quay lại
              </Button>
              <Button
                type="submit"
                size="sm"
                isLoading={isCancelling}
                className="h-8.5 px-4 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                Xác nhận hủy đơn
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}
