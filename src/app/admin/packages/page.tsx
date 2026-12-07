'use client';

import * as React from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  RefreshCw,
  Package,
  CheckCircle2,
  Sparkles,
  Zap,
  Eye,
  EyeOff,
  Check,
  X,
  CreditCard,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { catalogService, OrderItem } from '@/services/catalog.service';
import { SubscriptionPackage } from '@/types';
import { toast } from 'sonner';

export default function AdminPackagesPage() {
  const [packages, setPackages] = React.useState<SubscriptionPackage[]>([]);
  const [orders, setOrders] = React.useState<OrderItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [editingPkg, setEditingPkg] = React.useState<SubscriptionPackage | null>(null);

  // Form states
  const [name, setName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [price, setPrice] = React.useState('50000');
  const [billingCycle, setBillingCycle] = React.useState<'MONTHLY' | 'YEARLY' | 'LIFETIME'>('MONTHLY');
  const [durationDays, setDurationDays] = React.useState('30');
  const [featuresText, setFeaturesText] = React.useState('');
  const [isActive, setIsActive] = React.useState(true);

  const loadPackages = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const [pkgData, orderData] = await Promise.all([
        catalogService.getPackages(),
        catalogService.getOrders(),
      ]);
      if (pkgData.length > 0) {
        setPackages(pkgData);
      }
      setOrders(orderData);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadPackages();
  }, [loadPackages]);

  const formatVND = (amount: number) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(amount);

  const openCreateModal = () => {
    setEditingPkg(null);
    setName('');
    setDescription('');
    setPrice('50000');
    setBillingCycle('MONTHLY');
    setDurationDays('30');
    setFeaturesText(
      'Bao gồm toàn bộ quyền lợi của gói Tân Binh (Miễn Phí)\nTổng 18 Tia Sáng / ngày (+9 Tia Sáng cộng thêm mỗi ngày)\nTích lũy tự động +5 Ngọc Tri Thức / ngày (giới hạn trên 50 Ngọc)\nMở khóa Gia Sư AI 24/7 & Sinh đề thi ma trận 2025'
    );
    setIsActive(true);
    setIsModalOpen(true);
  };

  const openEditModal = (pkg: SubscriptionPackage) => {
    setEditingPkg(pkg);
    setName(pkg.name || '');
    setDescription(pkg.description || '');
    setPrice(String(pkg.price ?? 0));
    const cycle = (pkg.billing_cycle as 'MONTHLY' | 'YEARLY' | 'LIFETIME') || 'MONTHLY';
    setBillingCycle(cycle);
    setDurationDays(
      cycle === 'LIFETIME'
        ? ''
        : String(pkg.duration_days ?? (cycle === 'YEARLY' ? 365 : 30))
    );
    setFeaturesText(
      Array.isArray(pkg.features)
        ? pkg.features.join('\n')
        : typeof pkg.features === 'string'
        ? pkg.features
        : ''
    );
    setIsActive(pkg.is_active ?? true);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Vui lòng nhập tên gói đăng ký!');
      return;
    }

    const featureList = featuresText
      .split('\n')
      .map((f) => f.trim())
      .filter(Boolean);

    const resolvedDurationDays =
      billingCycle === 'LIFETIME'
        ? null
        : Math.max(1, Number(durationDays) || (billingCycle === 'YEARLY' ? 365 : 30));

    const payload: Partial<SubscriptionPackage> = {
      name: name.trim(),
      description: description.trim(),
      price: Math.max(0, Number(price) || 0),
      billing_cycle: billingCycle,
      duration_days: resolvedDurationDays,
      is_active: isActive,
      features: featureList,
    };

    if (editingPkg) {
      const updated = await catalogService.updatePackage(editingPkg.id, payload);
      if (updated) {
        setPackages((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        toast.success(`Đã cập nhật gói "${name}" thành công!`);
      } else {
        setPackages((prev) =>
          prev.map((p) => (p.id === editingPkg.id ? { ...p, ...payload } : p))
        );
        toast.success(`Đã cập nhật gói "${name}"!`);
      }
    } else {
      const created = await catalogService.createPackage(payload);
      if (created) {
        setPackages((prev) => [...prev, created]);
        toast.success(`Đã thêm gói mới "${name}" thành công!`);
      } else {
        toast.error('Không thể tạo gói mới. Vui lòng thử lại.');
      }
    }

    setIsModalOpen(false);
    setEditingPkg(null);
  };

  const handleToggleActive = async (pkg: SubscriptionPackage) => {
    const nextActive = !pkg.is_active;
    const updated = await catalogService.updatePackage(pkg.id, { is_active: nextActive });
    if (updated) {
      setPackages((prev) => prev.map((p) => (p.id === pkg.id ? updated : p)));
    } else {
      setPackages((prev) =>
        prev.map((p) => (p.id === pkg.id ? { ...p, is_active: nextActive } : p))
      );
    }
    toast.success(nextActive ? `Đã mở bán gói "${pkg.name}"` : `Đã tạm ẩn gói "${pkg.name}"`);
  };

  const handleDelete = async (pkg: SubscriptionPackage) => {
    const linkedOrdersCount = orders.filter((o) => o.subscription_id === pkg.id).length;
    if (Number(pkg.price || 0) === 0) {
      toast.error('Không thể xóa gói Miễn Phí mặc định của hệ thống.');
      return;
    }
    if (linkedOrdersCount > 0) {
      toast.error(
        `Gói "${pkg.name}" đã có ${linkedOrdersCount} hóa đơn phát sinh nên không thể xóa. Hãy bấm "Tạm dừng" để ngừng bán.`
      );
      return;
    }
    if (!confirm(`Bạn có chắc chắn muốn xóa gói "${pkg.name}" khỏi cơ sở dữ liệu?`)) return;
    const res = await catalogService.deletePackage(pkg.id);
    if (res.ok) {
      setPackages((prev) => prev.filter((p) => p.id !== pkg.id));
      toast.success(`Đã xóa gói "${pkg.name}" thành công!`);
    } else {
      toast.error(res.message || 'Không thể xóa gói đăng ký.');
    }
  };


  const getPackageMeta = (pkg: SubscriptionPackage) => {
    const nameLower = String(pkg.name || '').toLowerCase();
    const price = Number(pkg.price || 0);

    if (price === 0) {
      return {
        tier: 'FREE' as const,
        badge: 'Khởi động miễn phí',
        badgeClass: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
        cardClass: 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs',
        defaultTagline: 'Làm quen phương pháp luyện đề ma trận & cày Ngọc Tri Thức miễn phí từ bài thi.',
      };
    }

    if (nameLower.includes('vip') || nameLower.includes('thủ khoa')) {
      return {
        tier: 'VIP' as const,
        badge: 'Mục tiêu 9+ • Thủ khoa VIP',
        badgeClass: 'bg-white/20 text-white border border-white/25',
        cardClass:
          'bg-[linear-gradient(155deg,#00B8DD_0%,#0095B6_56%,#007999_100%)] text-white border border-[#009BBD]/50 shadow-xl shadow-[#009BBD]/25',
        defaultTagline: 'Chinh phục câu Vận dụng cao, ĐGNL ĐHQG, ĐGTD Bách Khoa & kỳ thi Học sinh giỏi.',
      };
    }

    return {
      tier: 'PRO' as const,
      badge: 'Phổ biến nhất • Bứt phá 8+',
      badgeClass: 'bg-[#00B8DD]/12 text-[#007D99] dark:text-[#00B8DD]',
      cardClass: 'bg-white dark:bg-slate-900 border-2 border-[#00B8DD] shadow-lg shadow-[#00B8DD]/10',
      defaultTagline: 'Luyện thi chuyên sâu hàng ngày, bứt tốc vững chắc từ 6–7 lên 8–9 điểm.',
    };
  };

  const activeCount = packages.filter((p) => p.is_active).length;

  // Thống kê lượt bán & doanh thu thật theo từng gói trả phí (từ bảng orders PAID)
  const paidOrders = React.useMemo(() => orders.filter((o) => o.status === 'PAID'), [orders]);
  const totalPaidRevenue = React.useMemo(
    () => paidOrders.reduce((sum, o) => sum + Number(o.item_price_snapshot || 0), 0),
    [paidOrders]
  );

  const packageSalesStats = React.useMemo(() => {
    const paidPkgs = packages.filter((p) => Number(p.price || 0) > 0);
    return paidPkgs.map((pkg) => {
      const pkgNameLower = String(pkg.name || '').toLowerCase();
      const isVipPkg = pkgNameLower.includes('vip') || pkgNameLower.includes('thủ khoa');
      const isProPkg = pkgNameLower.includes('bứt phá') || pkgNameLower.includes('pro') || Number(pkg.price) === 50000;

      const matched = paidOrders.filter((o) => {
        if (o.subscription_id && o.subscription_id === pkg.id) return true;
        const snap = String(o.item_name_snapshot || '').toLowerCase();
        if (isVipPkg && (snap.includes('vip') || snap.includes('thủ khoa'))) return true;
        if (isProPkg && (snap.includes('bứt phá') || snap.includes('pro'))) return true;
        return false;
      });

      const soldCount = matched.length;
      const revenue = matched.reduce((sum, o) => sum + Number(o.item_price_snapshot || 0), 0);
      const sharePct = paidOrders.length > 0 ? Math.round((soldCount / paidOrders.length) * 100) : 0;

      return {
        id: pkg.id,
        name: pkg.name,
        price: Number(pkg.price || 0),
        isVip: isVipPkg,
        soldCount,
        revenue,
        sharePct,
      };
    });
  }, [packages, paidOrders]);

  const topSellingPkg = React.useMemo(() => {
    if (packageSalesStats.length === 0) return null;
    return [...packageSalesStats].sort((a, b) => b.soldCount - a.soldCount)[0];
  }, [packageSalesStats]);

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto font-sans text-slate-900 dark:text-slate-100">
      {/* 1. Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Quản Lý Gói Dịch Vụ SaaS
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
              {packages.length} gói cước
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Thiết lập các gói luyện thi (Free, Bứt Phá, Thủ Khoa VIP), quyền lợi làm bài và bảng giá.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadPackages}
            disabled={isLoading}
            className="h-8 px-3 text-xs font-semibold border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isLoading ? 'animate-spin' : ''}`} />
            Làm mới
          </Button>
          <Button
            size="sm"
            onClick={openCreateModal}
            className="h-8 px-3 text-xs font-semibold bg-[#00B8DD] hover:bg-[#009BBD] text-white shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            Tạo gói mới
          </Button>
        </div>
      </div>

      {/* 2. Thống Kê Lượt Đăng Ký Theo Từng Gói (Tập trung số lượt mua, không lặp lại doanh thu bên Hóa đơn) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {packageSalesStats.map((stat) => (
          <Card
            key={stat.id}
            className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                {stat.name}
              </span>
              <span className="text-[11px] font-bold text-[#007D99] dark:text-[#00B8DD] bg-[#00B8DD]/10 px-2 py-0.5 rounded-full shrink-0">
                {stat.sharePct}% lượt chọn
              </span>
            </div>

            <div className="text-2xl font-bold text-slate-900 dark:text-white">
              {stat.soldCount}{' '}
              <span className="text-xs font-medium text-slate-400">lượt đã mua</span>
            </div>

            <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#00B8DD] transition-all duration-500"
                style={{ width: `${Math.min(100, stat.sharePct)}%` }}
              />
            </div>
          </Card>
        ))}

        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Tổng Gói Đã Mua
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" /> {activeCount}/{packages.length} đang mở
            </span>
          </div>

          <div className="text-2xl font-bold text-slate-900 dark:text-white my-1">
            {paidOrders.length}{' '}
            <span className="text-xs font-medium text-slate-400">lượt đăng ký</span>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {topSellingPkg && topSellingPkg.soldCount > 0 ? (
              <>
                Phổ biến nhất: <strong className="text-[#007D99] dark:text-[#00B8DD]">{topSellingPkg.name}</strong> ({topSellingPkg.soldCount} lượt)
              </>
            ) : (
              'Chưa có lượt đăng ký gói trả phí'
            )}
          </p>
        </Card>
      </div>

      {/* 3. Lưới Các Gói Dịch Vụ — Đồng nhất 100% thiết kế với trang /pricing (không có voucher) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2 items-stretch">
        {packages.map((pkg) => {
          const isFree = Number(pkg.price) === 0;
          const linkedOrdersCount = orders.filter((o) => o.subscription_id === pkg.id).length;
          const isDeleteLocked = isFree || linkedOrdersCount > 0;
          const deleteTooltip = isFree
            ? 'Không thể xóa gói Miễn Phí mặc định'
            : linkedOrdersCount > 0
            ? `Gói đã có ${linkedOrdersCount} hóa đơn — không thể xóa, hãy bấm "Tạm dừng"`
            : 'Xóa gói';
          const meta = getPackageMeta(pkg);
          const isVip = meta.tier === 'VIP';
          const isPopular = meta.tier === 'PRO';
          const features: string[] = Array.isArray(pkg.features)
            ? pkg.features
            : typeof pkg.features === 'string'
            ? [pkg.features]
            : [];

          return (
            <div
              key={pkg.id}
              className={`relative rounded-2xl p-6 sm:p-7 flex flex-col justify-between transition-all duration-200 ${meta.cardClass} ${
                !pkg.is_active ? 'opacity-60 grayscale-[0.3]' : ''
              }`}
            >
              <div>
                {/* Header card: Badge đồng nhất /pricing & Nút bật/tắt trạng thái */}
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className={`inline-block px-3 py-1 rounded-full text-[11px] font-bold tracking-wide ${meta.badgeClass}`}>
                    {meta.badge}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleToggleActive(pkg)}
                    className="cursor-pointer transition-transform active:scale-95 shrink-0"
                    title="Bấm để bật/tắt hiển thị gói"
                  >
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                        isVip
                          ? 'bg-white/15 text-white border-white/25 hover:bg-white/25'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          pkg.is_active ? (isVip ? 'bg-white' : 'bg-emerald-500') : 'bg-slate-400'
                        }`}
                      />
                      {pkg.is_active ? 'Đang mở bán' : 'Tạm dừng'}
                    </span>
                  </button>
                </div>

                {/* Tên gói & Mô tả */}
                <h3
                  className={`text-xl sm:text-2xl font-extrabold tracking-tight ${
                    isVip ? 'text-white' : 'text-slate-900 dark:text-white'
                  }`}
                >
                  {pkg.name}
                </h3>
                <p
                  className={`text-xs sm:text-[13px] mt-1.5 leading-relaxed min-h-[38px] ${
                    isVip ? 'text-white/90' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {pkg.description || meta.defaultTagline}
                </p>

                {/* Giá tiền nổi bật */}
                <div
                  className={`mt-5 mb-6 pb-5 border-b ${
                    isVip ? 'border-white/25' : 'border-slate-100 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span
                      className={`text-3xl sm:text-4xl font-black tracking-tight ${
                        isVip ? 'text-white' : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {isFree ? 'Miễn Phí' : formatVND(Number(pkg.price || 0))}
                    </span>
                    {!isFree && (
                      <span className={`text-xs font-medium ${isVip ? 'text-white/85' : 'text-slate-500'}`}>
                        / {pkg.billing_cycle === 'YEARLY' ? 'năm' : pkg.billing_cycle === 'LIFETIME' ? 'trọn đời' : 'tháng'}
                        {pkg.billing_cycle !== 'LIFETIME' && pkg.duration_days
                          ? ` (${pkg.duration_days} ngày)`
                          : ''}
                      </span>
                    )}
                  </div>
                </div>

                {/* Danh sách quyền lợi — đồng nhất kiểu checkmark tròn của /pricing */}
                {features.length > 0 ? (
                  <ul className="space-y-3 mb-7">
                    {features.map((feat, idx) => {
                      const isInherit = feat.toLowerCase().includes('bao gồm toàn bộ');
                      return (
                        <li key={idx} className="flex items-start gap-2.5 text-[13px] leading-snug">
                          <span
                            className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                              isVip
                                ? 'bg-white/20 text-white'
                                : isInherit
                                ? 'bg-[#00B8DD]/15 text-[#007D99] dark:text-[#00B8DD]'
                                : 'bg-slate-100 dark:bg-slate-800 text-[#00B8DD]'
                            }`}
                          >
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                          <span
                            className={
                              isInherit
                                ? isVip
                                  ? 'font-bold text-white'
                                  : 'font-bold text-slate-900 dark:text-white'
                                : isVip
                                ? 'text-white/95'
                                : 'text-slate-700 dark:text-slate-300'
                            }
                          >
                            {feat}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className={`text-xs italic mb-7 ${isVip ? 'text-white/75' : 'text-slate-400'}`}>
                    Chưa có quyền lợi cụ thể
                  </p>
                )}
              </div>

              {/* Action buttons chân thẻ (Admin Edit / Delete) */}
              <div
                className={`pt-4 border-t flex items-center gap-2 ${
                  isVip ? 'border-white/20' : 'border-slate-100 dark:border-slate-800'
                }`}
              >
                <Button
                  variant={isPopular ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => openEditModal(pkg)}
                  className={`flex-1 h-10 text-xs font-bold rounded-xl cursor-pointer transition-all ${
                    isVip
                      ? 'bg-white hover:bg-cyan-50 text-[#007999] border-transparent shadow-sm'
                      : isPopular
                      ? 'bg-[#00B8DD] hover:bg-[#009FC0] text-white border-transparent shadow-sm'
                      : 'border-slate-300 dark:border-slate-700 hover:border-[#00B8DD] hover:text-[#007D99] text-slate-800 dark:text-slate-200 bg-transparent'
                  }`}
                >
                  <Edit2 className="w-3.5 h-3.5 mr-1.5" /> Sửa thông tin
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(pkg)}
                  disabled={isDeleteLocked}
                  className={`h-10 px-2.5 text-xs rounded-xl transition-colors ${
                    isDeleteLocked
                      ? isVip
                        ? 'text-white/35 cursor-not-allowed'
                        : 'text-slate-300 dark:text-slate-600 cursor-not-allowed'
                      : isVip
                      ? 'text-white/80 hover:text-white hover:bg-white/15 cursor-pointer'
                      : 'text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer'
                  }`}
                  title={deleteTooltip}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* 4. Modal Tạo / Sửa Gói Dịch Vụ */}
      <Dialog
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        maxWidth="lg"
        title={editingPkg ? 'Chỉnh Sửa Gói Dịch Vụ' : 'Tạo Gói Dịch Vụ Mới'}
        description="Cập nhật thông tin gói cước và quyền lợi ôn thi."
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs pt-1">
            {/* Tên gói */}
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Tên Gói Dịch Vụ *
              </label>
              <Input
                required
                placeholder="Ví dụ: Gói Bứt Phá (50k), Gói Thủ Khoa VIP..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-9 text-xs"
              />
            </div>

            {/* Giá tiền, Chu kỳ & Thời hạn */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Giá Tiền (VNĐ) *
                </label>
                <Input
                  required
                  type="number"
                  min="0"
                  step="1000"
                  placeholder="50000"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Chu Kỳ Tính Phí
                </label>
                <select
                  value={billingCycle}
                  onChange={(e) => {
                    const next = e.target.value as 'MONTHLY' | 'YEARLY' | 'LIFETIME';
                    setBillingCycle(next);
                    if (next === 'LIFETIME') {
                      setDurationDays('');
                    } else if (next === 'YEARLY' && (!durationDays || durationDays === '30')) {
                      setDurationDays('365');
                    } else if (next === 'MONTHLY' && (!durationDays || durationDays === '365')) {
                      setDurationDays('30');
                    }
                  }}
                  className="w-full h-9 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 font-medium focus:outline-none focus:border-[#00B8DD]"
                >
                  <option value="MONTHLY">Hàng tháng (Monthly)</option>
                  <option value="YEARLY">Hàng năm (Yearly)</option>
                  <option value="LIFETIME">Trọn đời (Lifetime)</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Số Ngày Hiệu Lực
                </label>
                <Input
                  type="number"
                  min="1"
                  disabled={billingCycle === 'LIFETIME'}
                  placeholder={billingCycle === 'LIFETIME' ? 'Vô thời hạn' : '30'}
                  value={durationDays}
                  onChange={(e) => setDurationDays(e.target.value)}
                  className="h-9 text-xs disabled:opacity-60"
                />
              </div>
            </div>

            {/* Mô tả ngắn */}
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Mô Tả Ngắn
              </label>
              <textarea
                rows={2}
                placeholder="Ví dụ: +5 Điểm Xịn mỗi ngày, +9 Điểm Free để tạo & luyện đề thả ga..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#00B8DD]"
              />
            </div>

            {/* Danh sách tính năng */}
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Danh Sách Quyền Lợi & Hạn Mức (Mỗi dòng một quyền lợi)
              </label>
              <textarea
                rows={4}
                placeholder={`+5 Điểm Xịn (💎) mỗi ngày\n+9 Điểm Free (✨) mỗi ngày\nLuyện đề không giới hạn`}
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs font-mono text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#00B8DD]"
              />
            </div>

            {/* Trạng thái mở bán */}
            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="is-active"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 rounded text-[#00B8DD] border-slate-300 focus:ring-[#00B8DD]"
              />
              <label htmlFor="is-active" className="text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                Kích hoạt mở bán ngay trên Cổng Thanh Toán & Trang Bảng Giá
              </label>
            </div>

            {/* Actions */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsModalOpen(false)}
                className="h-8 text-xs font-semibold"
              >
                Hủy bỏ
              </Button>
              <Button
                type="submit"
                size="sm"
                className="h-8 text-xs font-semibold bg-[#00B8DD] hover:bg-[#009BBD] text-white"
              >
                Lưu thay đổi
              </Button>
            </div>
          </form>
      </Dialog>
    </div>
  );
}
