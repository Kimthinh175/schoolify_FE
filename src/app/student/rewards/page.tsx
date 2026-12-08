'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Check,
  CheckCircle2,
  Copy,
  Gift,
  History,
  RotateCcw,
  Search,
  ShoppingBag,
  TrendingDown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Dialog } from '@/components/ui/dialog';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { StoreFramePreview } from '@/components/ui/store-frame-preview';
import { NgocIcon } from '@/components/ui/point-icons';
import { StoreItem } from '@/types';
import { useAuthStore } from '@/store/auth.store';
import {
  examPointsService,
  ExamPointLogItem,
  notifyExamPointsUpdated,
} from '@/services/exam-points.service';
import { catalogService } from '@/services/catalog.service';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type ItemGroup = 'REAL' | 'VOUCHER' | 'VIRTUAL';
type KindFilter = 'ALL' | ItemGroup;

const HISTORY_ITEMS_PER_PAGE = 8;

const GROUPS: { key: ItemGroup; title: string; hint: string }[] = [
  { key: 'REAL', title: 'Vật phẩm thật', hint: 'Quà hiện vật in logo Schoolify, giao tận nơi' },
  { key: 'VOUCHER', title: 'Voucher', hint: 'Miễn phí, hoàn thành điều kiện để nhận' },
  { key: 'VIRTUAL', title: 'Vật phẩm ảo', hint: 'Khung avatar dùng vĩnh viễn trên hồ sơ' },
];

const KIND_OPTIONS: { value: KindFilter; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'REAL', label: 'Vật phẩm thật' },
  { value: 'VOUCHER', label: 'Voucher' },
  { value: 'VIRTUAL', label: 'Vật phẩm ảo' },
];

function groupOf(item: StoreItem): ItemGroup {
  if (item.group) return item.group;
  if (item.type === 'VOUCHER') return 'VOUCHER';
  if (item.type === 'FRAME') return 'VIRTUAL';
  return 'REAL';
}

function itemMetaLine(item: StoreItem): string {
  const g = groupOf(item);
  if (g === 'REAL') return `Vật phẩm thật · Còn ${item.quantity_available} · Giao tận nơi`;
  if (g === 'VOUCHER') return `Voucher · Còn ${item.quantity_available} mã`;
  return 'Khung avatar · Dùng vĩnh viễn';
}

const selectClass =
  'h-9 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs rounded-xl px-3 py-1.5 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#00B8DD] font-medium';

export default function StudentRewardsStorePage() {
  const { user, updateUser } = useAuthStore();
  const [activeTab, setActiveTab] = React.useState<'STORE' | 'HISTORY'>('STORE');

  const [diamonds, setDiamonds] = React.useState<number>(0);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [storeItems, setStoreItems] = React.useState<StoreItem[]>([]);

  const [kindFilter, setKindFilter] = React.useState<KindFilter>('ALL');
  const [affordableOnly, setAffordableOnly] = React.useState(false);
  const [search, setSearch] = React.useState('');

  const [confirmItem, setConfirmItem] = React.useState<StoreItem | null>(null);
  const [redeemingId, setRedeemingId] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<{ item: StoreItem; code: string } | null>(null);
  const [copied, setCopied] = React.useState(false);
  const [isEquipping, setIsEquipping] = React.useState(false);

  const [historyItems, setHistoryItems] = React.useState<ExamPointLogItem[]>([]);
  const [historyPage, setHistoryPage] = React.useState(1);

  const avatarUrl =
    user?.avatar_url || (user as unknown as { avatarUrl?: string | null } | null)?.avatarUrl || null;
  const initials = (user?.fullname || 'HS')
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  const loadAllData = React.useCallback(async () => {
    setIsLoading(true);
    try {
      if (!user?.id) {
        setDiamonds(0);
        setHistoryItems([]);
        setStoreItems(await catalogService.getStoreItems(false));
        return;
      }
      const [bal, hist, items] = await Promise.all([
        examPointsService.getBalance(user.id),
        examPointsService.getHistory({ userId: user.id, page: 1, limit: 100, actionType: 'REDEEM_REWARD' }),
        catalogService.getStoreItems(true),
      ]);
      if (bal) {
        setDiamonds(typeof bal.diamonds === 'number' ? bal.diamonds : 0);
      }
      setHistoryItems((hist?.items || []).filter((l) => l.actionType === 'REDEEM_REWARD'));
      setStoreItems(Array.isArray(items) ? items : []);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  React.useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const requestRedeem = (item: StoreItem) => {
    if (!user?.id) {
      toast.error('Vui lòng đăng nhập để đổi quà.');
      return;
    }
    setConfirmItem(item);
  };

  const handleRedeem = async () => {
    const item = confirmItem;
    if (!item) return;
    setRedeemingId(item.id);
    try {
      const res = await catalogService.redeemStoreItem(item.id, user?.id);
      if (res?.ok && res?.success && res?.data) {
        const next = Number(res.data.diamonds ?? diamonds - item.points_required);
        setDiamonds(next);
        notifyExamPointsUpdated(undefined, next);
        setConfirmItem(null);
        setCopied(false);
        setResult({ item, code: res.data.voucherCode || '' });
        await loadAllData();
      } else {
        toast.error(res?.message || 'Không thể đổi phần thưởng này.');
        setConfirmItem(null);
        await loadAllData();
      }
    } catch {
      toast.error('Có lỗi xảy ra khi đổi quà.');
    } finally {
      setRedeemingId(null);
    }
  };

  const handleEquipFromResult = async () => {
    const frame = result?.item.frame;
    if (!frame) return;
    setIsEquipping(true);
    const res = await catalogService.equipAvatarFrame(frame);
    setIsEquipping(false);
    if (res.ok) {
      updateUser({ equippedAvatarFrame: res.equippedAvatarFrame });
      toast.success('Đã trang bị khung avatar.');
      setResult(null);
    } else {
      toast.error(res.message || 'Không thể trang bị khung này.');
    }
  };

  const filteredItems = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return storeItems.filter((item) => {
      if (kindFilter !== 'ALL' && groupOf(item) !== kindFilter) return false;
      if (affordableOnly) {
        if (item.owned) return false;
        if (item.points_required > diamonds) return false;
        if (groupOf(item) === 'VOUCHER' && !item.conditions_met) return false;
      }
      if (q && !item.name.toLowerCase().includes(q) && !(item.description || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [storeItems, kindFilter, affordableOnly, search, diamonds]);

  const affordableCount = React.useMemo(
    () =>
      storeItems.filter((i) => {
        if (i.owned) return false;
        if (groupOf(i) === 'VIRTUAL') return i.points_required <= diamonds;
        if (i.quantity_available <= 0) return false;
        if (groupOf(i) === 'VOUCHER') return Boolean(i.conditions_met);
        return i.points_required <= diamonds;
      }).length,
    [storeItems, diamonds]
  );

  const totalHistoryPages = Math.max(1, Math.ceil(historyItems.length / HISTORY_ITEMS_PER_PAGE));
  const pagedHistory = React.useMemo(() => {
    const start = (historyPage - 1) * HISTORY_ITEMS_PER_PAGE;
    return historyItems.slice(start, start + HISTORY_ITEMS_PER_PAGE);
  }, [historyItems, historyPage]);

  const isFiltered = kindFilter !== 'ALL' || affordableOnly || search !== '';

  const renderPreview = (item: StoreItem) => {
    if (groupOf(item) === 'VIRTUAL' && item.frame) {
      return (
        <div className="h-[92%]">
          <StoreFramePreview frame={item.frame} avatarUrl={avatarUrl} initials={initials || 'HS'} className="h-full" />
        </div>
      );
    }
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={item.image_url || ''}
        alt={item.name}
        loading="lazy"
        className="h-full w-full object-cover"
      />
    );
  };

  const renderAction = (item: StoreItem) => {
    const g = groupOf(item);
    const busy = redeemingId === item.id;
    const base = 'h-8 px-3 rounded-xl text-xs font-semibold whitespace-nowrap';
    if (item.owned) {
      return (
        <Button size="sm" variant="outline" disabled className={cn(base, 'gap-1')}>
          <Check className="w-3.5 h-3.5" />
          {g === 'VOUCHER' ? 'Đã nhận' : 'Đã sở hữu'}
        </Button>
      );
    }
    if (g === 'VOUCHER') {
      const ok = Boolean(item.conditions_met) && item.quantity_available > 0;
      return (
        <Button
          size="sm"
          variant={ok ? 'primary' : 'outline'}
          disabled={!ok || busy}
          isLoading={busy}
          onClick={() => requestRedeem(item)}
          className={cn(base, ok ? 'bg-[#00B8DD] hover:bg-[#009bbd] text-white' : 'text-slate-400')}
        >
          {item.quantity_available <= 0 ? 'Hết mã' : ok ? 'Nhận voucher' : 'Chưa đủ điều kiện'}
        </Button>
      );
    }
    if (g === 'REAL' && item.quantity_available <= 0) {
      return (
        <Button size="sm" variant="outline" disabled className={cn(base, 'text-slate-400')}>
          Hết hàng
        </Button>
      );
    }
    const short = item.points_required - diamonds;
    if (short > 0) {
      return (
        <Button size="sm" variant="outline" disabled className={cn(base, 'text-slate-400')}>
          Thiếu {Math.ceil(short)}
        </Button>
      );
    }
    return (
      <Button
        size="sm"
        variant="outline"
        disabled={busy}
        isLoading={busy}
        onClick={() => requestRedeem(item)}
        className={cn(base, 'hover:border-[#00B8DD] hover:text-[#007D99] cursor-pointer')}
      >
        Đổi ngay
      </Button>
    );
  };

  const renderCard = (item: StoreItem) => {
    const g = groupOf(item);
    return (
      <Card
        key={item.id}
        className="p-0 overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col"
      >
        <div className="h-48 sm:h-52 bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden">
          {renderPreview(item)}
        </div>
        <div className="p-4 flex flex-col gap-2.5 flex-1">
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">{item.name}</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{itemMetaLine(item)}</p>
          </div>

          {g === 'VOUCHER' && (item.conditions?.length ?? 0) > 0 && (
            <ul className="space-y-1.5">
              {item.conditions!.map((c) => (
                <li key={c.key} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <span
                    className={cn(
                      'mt-0.5 h-3.5 w-3.5 shrink-0 rounded-full border flex items-center justify-center',
                      c.done
                        ? 'bg-[#00B8DD] border-[#00B8DD] text-white'
                        : 'border-slate-300 dark:border-slate-600'
                    )}
                  >
                    {c.done && <Check className="w-2.5 h-2.5" strokeWidth={3.5} />}
                  </span>
                  <span className={cn(c.done && 'text-slate-400 line-through decoration-slate-300')}>
                    {c.label}
                    {typeof c.target === 'number' ? ` (${c.progress ?? 0}/${c.target})` : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-auto pt-1 flex items-center justify-between gap-2">
            {item.points_required > 0 ? (
              <span className="inline-flex items-center gap-1 text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                <NgocIcon className="w-4 h-4" />
                {item.points_required}
              </span>
            ) : (
              <span className="text-sm font-bold text-slate-900 dark:text-white">Miễn phí</span>
            )}
            {renderAction(item)}
          </div>
        </div>
      </Card>
    );
  };

  const confirmCost = confirmItem?.points_required ?? 0;

  return (
    <div className="space-y-5 pb-24">
      {/* Ví Ngọc + liên kết Túi đồ */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Cửa hàng đổi quà
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Dùng Ngọc Tri Thức để đổi vật phẩm, voucher và khung avatar.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div
              className="h-9 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 inline-flex items-center gap-2 text-sm font-bold text-[#007D99] dark:text-[#00B8DD] tabular-nums"
              data-testid="rewards-points-card"
              title="Ngọc Tri Thức"
            >
              {isLoading ? <Skeleton className="h-4 w-10" /> : <span>{diamonds}</span>}
              <NgocIcon className="w-4 h-4" />
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Ngọc Tri Thức</span>
            </div>
            <Link href="/student/inventory">
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-3.5 rounded-xl text-xs font-semibold gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#00B8DD]" />
                Túi đồ
              </Button>
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-950 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 w-fit">
          {(
            [
              ['STORE', 'Đổi quà', Gift],
              ['HISTORY', `Lịch sử (${historyItems.length})`, History],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={cn(
                'flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                activeTab === key
                  ? 'bg-[#00B8DD] text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* ───────── TAB: ĐỔI QUÀ ───────── */}
      {activeTab === 'STORE' && (
        <div className="space-y-6">
          <Card className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
              <button
                type="button"
                onClick={() => setAffordableOnly((v) => !v)}
                className={cn(
                  'h-9 px-3.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
                  affordableOnly
                    ? 'bg-[#00B8DD]/10 border-[#00B8DD]/40 text-[#007D99] dark:text-[#00B8DD]'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                )}
              >
                Đủ Ngọc đổi ngay{!isLoading ? ` (${affordableCount})` : ''}
              </button>

              <div className="flex-1" />

              <label className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="whitespace-nowrap">Loại item</span>
                <select
                  value={kindFilter}
                  onChange={(e) => setKindFilter(e.target.value as KindFilter)}
                  className={selectClass}
                >
                  {KIND_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="relative min-w-[200px]">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#00B8DD]" />
                <Input
                  placeholder="Tìm phần thưởng..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 h-9 rounded-xl bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-xs focus:border-[#00B8DD]"
                />
              </div>

              {isFiltered && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setKindFilter('ALL');
                    setAffordableOnly(false);
                    setSearch('');
                  }}
                  className="h-9 px-2.5 rounded-xl text-xs text-slate-500 hover:text-[#00B8DD] hover:bg-[#00B8DD]/10 gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Làm mới
                </Button>
              )}
            </div>
          </Card>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="p-0 overflow-hidden animate-pulse border border-slate-200 dark:border-slate-800">
                  <div className="h-48 bg-slate-200 dark:bg-slate-800" />
                  <div className="p-4 space-y-2.5">
                    <div className="h-4 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-3 w-1/2 bg-slate-200 dark:bg-slate-800 rounded" />
                  </div>
                </Card>
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <Card className="p-10 text-center text-xs text-slate-400 border border-slate-200/80 dark:border-slate-800">
              {storeItems.length === 0
                ? 'Cửa hàng đang được cập nhật, bạn quay lại sau nhé.'
                : 'Không tìm thấy phần thưởng phù hợp với bộ lọc hiện tại.'}
            </Card>
          ) : (
            GROUPS.map((group) => {
              const list = filteredItems.filter((i) => groupOf(i) === group.key);
              if (list.length === 0) return null;
              return (
                <section key={group.key} className="space-y-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">{group.title}</h2>
                    <span className="text-xs text-slate-500 dark:text-slate-400 text-right">{group.hint}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{list.map(renderCard)}</div>
                </section>
              );
            })
          )}
        </div>
      )}

      {/* ───────── TAB: LỊCH SỬ ───────── */}
      {activeTab === 'HISTORY' && (
        <Card className="p-0 overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          {isLoading ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </div>
          ) : pagedHistory.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">Bạn chưa đổi phần thưởng nào.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-semibold border-b border-slate-200/80 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Thời gian</th>
                    <th className="py-3 px-4">Vật phẩm</th>
                    <th className="py-3 px-4 text-center">Ngọc</th>
                    <th className="py-3 px-4 text-right">Số dư sau</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {pagedHistory.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString('vi-VN')}
                      </td>
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300 max-w-md">
                        <div className="font-medium">{log.examTitle || 'Đổi quà'}</div>
                        {log.note && <div className="text-[11px] text-slate-400 mt-0.5">{log.note}</div>}
                      </td>
                      <td className="py-3 px-4 text-center font-bold tabular-nums">
                        {log.pointsDelta < 0 ? (
                          <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                            <TrendingDown className="w-3.5 h-3.5" />
                            {log.pointsDelta}
                            <NgocIcon className="w-3.5 h-3.5" />
                          </span>
                        ) : (
                          <span className="text-slate-500">Miễn phí</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-bold tabular-nums text-slate-900 dark:text-white">
                        <span className="inline-flex items-center gap-1">
                          {log.pointsAfter}
                          <NgocIcon className="w-3.5 h-3.5" />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="px-4 border-t border-slate-100 dark:border-slate-800">
            <Pagination
              currentPage={historyPage}
              totalPages={totalHistoryPages}
              totalItems={historyItems.length}
              itemsPerPage={HISTORY_ITEMS_PER_PAGE}
              onPageChange={(p) => setHistoryPage(p)}
            />
          </div>
        </Card>
      )}

      {/* Xác nhận đổi */}
      <Dialog
        isOpen={Boolean(confirmItem)}
        onClose={() => (redeemingId ? undefined : setConfirmItem(null))}
        title={confirmItem && groupOf(confirmItem) === 'VOUCHER' ? 'Nhận voucher?' : 'Xác nhận đổi quà'}
        description={confirmItem?.name}
      >
        {confirmItem && (
          <div className="space-y-4">
            <div className="h-44 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden">
              {renderPreview(confirmItem)}
            </div>
            {confirmCost > 0 ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-slate-500">Giá</span>
                  <span className="inline-flex items-center gap-1 font-bold text-slate-900 dark:text-white tabular-nums">
                    <NgocIcon className="w-3.5 h-3.5" />
                    {confirmCost}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-slate-500">Số dư sau khi đổi</span>
                  <span className="inline-flex items-center gap-1 font-bold text-slate-900 dark:text-white tabular-nums">
                    <NgocIcon className="w-3.5 h-3.5" />
                    {Math.max(0, diamonds - confirmCost)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Voucher miễn phí, bạn đã đủ điều kiện. Mã sẽ được lưu vào Túi đồ.
              </p>
            )}
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1 justify-center rounded-xl text-xs"
                disabled={Boolean(redeemingId)}
                onClick={() => setConfirmItem(null)}
              >
                Hủy
              </Button>
              <Button
                className="flex-1 justify-center rounded-xl bg-[#00B8DD] hover:bg-[#009bbd] text-white text-xs font-semibold"
                isLoading={Boolean(redeemingId)}
                onClick={handleRedeem}
              >
                {confirmItem && groupOf(confirmItem) === 'VOUCHER' ? 'Nhận voucher' : 'Xác nhận đổi'}
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Kết quả */}
      <Dialog
        isOpen={Boolean(result)}
        onClose={() => setResult(null)}
        title={result?.item.frame ? 'Đã mở khóa khung avatar!' : 'Đổi quà thành công!'}
        description={result?.item.name}
      >
        {result && (
          <div className="space-y-4">
            {result.item.frame ? (
              <div className="rounded-xl bg-slate-100 dark:bg-slate-800 py-4 flex justify-center">
                <div className="h-44">{renderPreview(result.item)}</div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-xs space-y-2 text-center">
                <p className="font-semibold text-slate-600 dark:text-slate-300">Mã của bạn</p>
                <div className="flex items-center justify-center gap-2">
                  <span className="font-mono text-base font-bold text-[#007D99] dark:text-[#00B8DD] tracking-wider">
                    {result.code}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-xs hover:text-[#00B8DD]"
                    onClick={() => {
                      navigator.clipboard.writeText(result.code);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                  >
                    {copied ? <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
                    {copied ? 'Đã chép' : 'Sao chép'}
                  </Button>
                </div>
                <p className="text-[11px] text-slate-500">Phần thưởng đã được lưu vào Túi đồ của bạn.</p>
              </div>
            )}
            <div className="flex gap-2">
              {result.item.frame ? (
                <Button
                  className="flex-1 justify-center rounded-xl bg-[#00B8DD] hover:bg-[#009bbd] text-white text-xs font-semibold"
                  isLoading={isEquipping}
                  onClick={handleEquipFromResult}
                >
                  Trang bị ngay
                </Button>
              ) : null}
              <Link href="/student/inventory" className="flex-1">
                <Button variant="outline" className="w-full justify-center rounded-xl text-xs">
                  Mở Túi đồ
                </Button>
              </Link>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
