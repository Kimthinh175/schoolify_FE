'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
  CheckCircle2,
  Copy,
<<<<<<< Updated upstream
  Gift,
  History,
  RotateCcw,
  Search,
  ShoppingBag,
  TrendingDown,
=======
  ExternalLink,
  Palette,
  QrCode,
>>>>>>> Stashed changes
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Dialog } from '@/components/ui/dialog';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
<<<<<<< Updated upstream
import { StoreFramePreview } from '@/components/ui/store-frame-preview';
import { NgocIcon } from '@/components/ui/point-icons';
import { StoreItem } from '@/types';
=======
import { MOCK_STORE_ITEMS } from '@/services/mock/data';
import { StoreItem, StudentInventory } from '@/types';
>>>>>>> Stashed changes
import { useAuthStore } from '@/store/auth.store';
import {
  useRewardEffects,
  toggleEquippedBadge,
  setGalaxyProfileEffect,
  setCyberNeonEffect,
  activateAiProPass,
} from '@/lib/reward-effects';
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
<<<<<<< Updated upstream
  const { user, updateUser } = useAuthStore();
  const [activeTab, setActiveTab] = React.useState<'STORE' | 'HISTORY'>('STORE');
=======
  const router = useRouter();
  const { user } = useAuthStore();
  const { effects: rewardEffects } = useRewardEffects(user?.id);
  const [activeTab, setActiveTab] = React.useState<'STORE' | 'HISTORY' | 'QUOTA' | 'INVENTORY'>('STORE');
>>>>>>> Stashed changes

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

<<<<<<< Updated upstream
  const avatarUrl =
    user?.avatar_url || (user as unknown as { avatarUrl?: string | null } | null)?.avatarUrl || null;
  const initials = (user?.fullname || 'HS')
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
=======
  // Túi Đồ & Phần Thưởng (inventory)
  const [inventoryItems, setInventoryItems] = React.useState<any[]>([]);
  const [isInventoryLoading, setIsInventoryLoading] = React.useState(false);
  const [inventoryCopiedId, setInventoryCopiedId] = React.useState<string | null>(null);
  const [inventoryFilter, setInventoryFilter] = React.useState<'ALL' | 'UNUSED' | 'USED'>('ALL');
  const [pickupMethod, setPickupMethod] = React.useState<'CAMPUS' | 'DELIVERY'>('CAMPUS');
  const [pickupLocation, setPickupLocation] = React.useState('Cơ sở 1 - Quầy Giáo Vụ Schoolify');
  const [pickupPhone, setPickupPhone] = React.useState('');
  const [pickupSize, setPickupSize] = React.useState('M');
  const [pickupNote, setPickupNote] = React.useState('');

  const switchTab = React.useCallback((tab: 'STORE' | 'HISTORY' | 'QUOTA' | 'INVENTORY') => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (tab === 'STORE') {
        url.searchParams.delete('tab');
      } else {
        url.searchParams.set('tab', tab);
      }
      window.history.replaceState(null, '', url.pathname + url.search);
    }
  }, []);

  // Đọc query param ?tab=... khi mount
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab');
    if (tab === 'INVENTORY' || tab === 'STORE' || tab === 'HISTORY' || tab === 'QUOTA') {
      setActiveTab(tab);
    }
  }, []);
>>>>>>> Stashed changes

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

<<<<<<< Updated upstream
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
=======
  const persistInventoryUpdate = React.useCallback(
    (updatedItem: StudentInventory) => {
      setInventoryItems((prev) => {
        const next = prev.map((i) => (i.id === updatedItem.id ? updatedItem : i));
        try {
          const key = `schoolify_local_inventory_${user?.id || 'guest'}`;
          localStorage.setItem(key, JSON.stringify(next));
        } catch {}
        return next;
      });
      setSelectedInventoryItem((prev) => (prev?.id === updatedItem.id ? updatedItem : prev));
    },
    [user?.id]
  );

  // Kiểm tra vật phẩm trong Túi đồ đã hết hạn chưa (khi chưa sử dụng)
  const isInventoryExpired = (invItem: StudentInventory) => {
    if (!invItem.active || !invItem.item?.expired) return false;
    return new Date(invItem.item.expired).getTime() < Date.now();
  };

  // Sử dụng / Kích hoạt trực tiếp vật phẩm trong website
  const handleUseInventoryItem = (invItem: StudentInventory) => {
    if (isInventoryExpired(invItem)) {
      toast.error('Vật phẩm này đã hết hạn sử dụng.');
      return;
    }

    const nowIso = new Date().toISOString();
    const itemName = invItem.item?.name || 'vật phẩm';

    // 1. HUY HIỆU (BADGE): Gắn / Gỡ trực tiếp trên Hồ sơ học sinh
    if (invItem.type === 'BADGE') {
      const { equipped } = toggleEquippedBadge(
        {
          itemId: invItem.item_id,
          name: itemName,
          imageUrl: invItem.item?.image_url,
        },
        user?.id
      );
      if (invItem.active) {
        persistInventoryUpdate({ ...invItem, used_at: invItem.used_at || nowIso });
      }
      toast.success(
        equipped
          ? `Đã gắn huy hiệu "${itemName}" lên Hồ sơ cá nhân!`
          : `Đã gỡ huy hiệu "${itemName}" khỏi Hồ sơ.`
      );
      return;
    }

    // 2. GIAO DIỆN (THEME): Dải Ngân Hà Tri Thức (item-04) hoặc Cyber Neon (item-08)
    if (invItem.type === 'THEME') {
      const isCyber =
        invItem.item_id === 'item-08' || itemName.toLowerCase().includes('cyber');
      if (isCyber) {
        const next = !rewardEffects.cyberNeonEnabled;
        setCyberNeonEffect(next, user?.id);
        if (invItem.active) {
          persistInventoryUpdate({ ...invItem, used_at: invItem.used_at || nowIso });
        }
        toast.success(
          next
            ? 'Đã bật giao diện Cyber Neon trên toàn trang web!'
            : 'Đã tắt giao diện Cyber Neon.'
        );
      } else {
        const next = !rewardEffects.galaxyProfileEnabled;
        setGalaxyProfileEffect(next, user?.id);
        if (invItem.active) {
          persistInventoryUpdate({ ...invItem, used_at: invItem.used_at || nowIso });
        }
        toast.success(
          next
            ? 'Đã áp dụng khung & nền Hồ sơ "Dải Ngân Hà Tri Thức"!'
            : 'Đã tắt giao diện Dải Ngân Hà.'
        );
      }
      return;
    }

    // 3. VOUCHER:
    // - item-05 (AI Pro 7 ngày): kích hoạt ngay gói AI Pro 7 ngày trong web
    // - Voucher giảm giá khóa học (item-01...): chuyển sang /pricing để áp dụng giảm giá
    if (invItem.type === 'VOUCHER') {
      if (!invItem.active) {
        toast.info('Voucher này đã được sử dụng trước đó.');
        return;
      }
      if (invItem.item_id === 'item-05' || itemName.toLowerCase().includes('ai pro')) {
        activateAiProPass(7, user?.id);
        persistInventoryUpdate({
          ...invItem,
          active: false,
          used_at: nowIso,
        });
        toast.success('🎉 Đã kích hoạt 7 ngày Luyện Đề AI Pro miễn phí!');
        return;
      }
      if (invItem.code) {
        navigator.clipboard?.writeText(invItem.code).catch(() => {});
      }
      toast.success(`Đã sao chép mã ${invItem.code || ''}! Đang mở trang Gói Học Tập để áp dụng.`);
      setSelectedInventoryItem(null);
      router.push('/pricing');
      return;
    }

    // 4. QUÀ TẶNG HIỆN VẬT (OTHER): Tạo phiếu nhận quà kèm QR
    if (invItem.type === 'OTHER') {
      if (!invItem.active && invItem.pickup_info) {
        toast.info('Phiếu nhận quà đã được tạo.');
        return;
      }
      if (pickupMethod === 'DELIVERY' && (!pickupLocation.trim() || !pickupPhone.trim())) {
        toast.error('Vui lòng nhập đầy đủ địa chỉ và số điện thoại nhận quà.');
        return;
      }
      const ticketCode =
        invItem.code ||
        `SCH-GIFT-${Date.now().toString().slice(-6)}`;
      const updated: StudentInventory = {
        ...invItem,
        active: false,
        used_at: nowIso,
        code: ticketCode,
        pickup_info: {
          method: pickupMethod,
          location: pickupLocation.trim() || 'Cơ sở 1 - Quầy Giáo Vụ Schoolify',
          phone: pickupPhone.trim() || user?.phone || 'Đang cập nhật',
          size: invItem.item_id === 'item-07' ? pickupSize : undefined,
          note: pickupNote.trim() || undefined,
          ticketCode,
          submittedAt: nowIso,
        },
      };
      persistInventoryUpdate(updated);
      toast.success(`Đã tạo Phiếu nhận quà "${ticketCode}" thành công!`);
    }
>>>>>>> Stashed changes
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
<<<<<<< Updated upstream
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
=======
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredInventoryItems.map((item: any) => {
                const itemName = item.name || item.item?.name || 'Phần thưởng';
                const itemImage = item.image || item.item?.image_url || item.item?.image || '';
                const itemCode = item.code || '';
                return (
                  <Card
                    key={item.id}
                    onClick={() => setSelectedInventoryItem(item)}
                    className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-[#00B8DD]/60 shadow-xs flex items-start gap-4 cursor-pointer transition-colors"
                  >
                    <div className="h-20 w-20 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0 border border-slate-200/60 dark:border-slate-700 flex items-center justify-center">
                      {itemImage ? (
                        <img
                          src={itemImage}
                          alt={itemName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Gift className="w-7 h-7 text-slate-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Badge
                            variant={
                              isInventoryExpired(item)
                                ? 'destructive'
                                : item.active
                                ? 'success'
                                : 'secondary'
                            }
                            className="text-[10px]"
                          >
                            {isInventoryExpired(item)
                              ? 'ĐÃ HẾT HẠN'
                              : item.active
                              ? 'SẴN SÀNG DÙNG'
                              : 'ĐÃ SỬ DỤNG'}
                          </Badge>
                          {item.type && (
                            <Badge variant="outline" className="text-[10px]">
                              {({ VOUCHER: 'Voucher Ưu Đãi', BADGE: 'Huy Hiệu Vinh Danh', THEME: 'Giao Diện', OTHER: 'Quà Tặng Hiện Vật' } as Record<string, string>)[item.type] || item.type}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-slate-400">
                          {typeof item.points === 'number' && item.points > 0 && (
                            <span className="font-semibold text-amber-600 dark:text-amber-400">
                              -{item.points} 💎
                            </span>
                          )}
                          <span>
                            {item.buy_at
                              ? new Date(item.buy_at).toLocaleDateString('vi-VN')
                              : ''}
                          </span>
                        </div>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {itemName}
                      </h4>
                      {item.item?.description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                          {item.item.description}
                        </p>
                      )}
                      {itemCode && (
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <span className="font-mono text-xs font-bold text-[#007D99] dark:text-[#00B8DD] bg-[#00B8DD]/10 px-2.5 py-1 rounded-lg border border-[#00B8DD]/25">
                            {itemCode}
                          </span>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-xs hover:text-[#00B8DD]"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigator.clipboard.writeText(itemCode);
                              setInventoryCopiedId(item.id);
                              toast.success(`Đã sao chép mã: ${itemCode}`);
                              setTimeout(() => setInventoryCopiedId(null), 2000);
                            }}
                            leftIcon={
                              inventoryCopiedId === item.id ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )
                            }
                          >
                            {inventoryCopiedId === item.id ? 'Đã chép' : 'Sao chép'}
                          </Button>
                        </div>
                      )}
                      {/* Nút thao tác nhanh ngay trên thẻ Túi đồ */}
                      <div className="pt-1 flex flex-wrap items-center gap-2">
                        {item.type === 'BADGE' && (() => {
                          const isEquipped = rewardEffects.equippedBadges.some((b) => b.itemId === item.item_id);
                          return (
                            <Button
                              size="sm"
                              variant={isEquipped ? 'outline' : 'primary'}
                              className={cn(
                                'h-7 px-2.5 text-[11px] rounded-lg cursor-pointer',
                                !isEquipped && 'bg-[#00B8DD] hover:bg-[#009bbd] text-white'
                              )}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleUseInventoryItem(item);
                              }}
                            >
                              <Award className="w-3 h-3 mr-1" />
                              {isEquipped ? 'Đang đeo (Gỡ)' : 'Đeo lên Hồ sơ'}
                            </Button>
                          );
                        })()}
                        {item.type === 'THEME' && (() => {
                          const isCyber = item.item_id === 'item-08' || itemName.toLowerCase().includes('cyber');
                          const isOn = isCyber ? rewardEffects.cyberNeonEnabled : rewardEffects.galaxyProfileEnabled;
                          return (
                            <Button
                              size="sm"
                              variant={isOn ? 'outline' : 'primary'}
                              className={cn(
                                'h-7 px-2.5 text-[11px] rounded-lg cursor-pointer',
                                !isOn && 'bg-[#00B8DD] hover:bg-[#009bbd] text-white'
                              )}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleUseInventoryItem(item);
                              }}
                            >
                              <Palette className="w-3 h-3 mr-1" />
                              {isOn ? 'Đang bật (Tắt)' : 'Áp dụng giao diện'}
                            </Button>
                          );
                        })()}
                        {item.type === 'VOUCHER' && item.active && !isInventoryExpired(item) && (
                          <Button
                            size="sm"
                            className="h-7 px-2.5 text-[11px] rounded-lg bg-[#00B8DD] hover:bg-[#009bbd] text-white cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUseInventoryItem(item);
                            }}
                          >
                            {item.item_id === 'item-05' || itemName.toLowerCase().includes('ai pro')
                              ? 'Kích hoạt 7 ngày AI Pro'
                              : 'Dùng ngay tại Trang Gói'}
                          </Button>
                        )}
                        {item.type === 'OTHER' && (
                          <Button
                            size="sm"
                            variant={item.pickup_info ? 'outline' : 'primary'}
                            className={cn(
                              'h-7 px-2.5 text-[11px] rounded-lg cursor-pointer',
                              !item.pickup_info && 'bg-[#00B8DD] hover:bg-[#009bbd] text-white'
                            )}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedInventoryItem(item);
                            }}
                          >
                            <QrCode className="w-3 h-3 mr-1" />
                            {item.pickup_info ? 'Xem phiếu nhận quà' : 'Tạo phiếu nhận quà'}
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
>>>>>>> Stashed changes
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
<<<<<<< Updated upstream
        isOpen={Boolean(confirmItem)}
        onClose={() => (redeemingId ? undefined : setConfirmItem(null))}
        title={confirmItem && groupOf(confirmItem) === 'VOUCHER' ? 'Nhận voucher?' : 'Xác nhận đổi quà'}
        description={confirmItem?.name}
=======
        isOpen={Boolean(selectedInventoryItem)}
        onClose={() => setSelectedInventoryItem(null)}
        title={selectedInventoryItem?.item?.name || 'Chi tiết vật phẩm'}
        maxWidth="md"
>>>>>>> Stashed changes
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
<<<<<<< Updated upstream
            <div className="flex gap-2">
=======

            {/* Quà tặng hiện vật (OTHER): Form đặt nhận quà hoặc Phiếu QR đã tạo */}
            {selectedInventoryItem.type === 'OTHER' && (
              selectedInventoryItem.pickup_info ? (
                <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                      <QrCode className="w-4 h-4" />
                      Phiếu Nhận Quà Đã Xác Nhận
                    </span>
                    <Badge variant="success" className="text-[10px]">
                      {selectedInventoryItem.pickup_info.method === 'CAMPUS' ? 'Nhận tại cơ sở' : 'Giao tận nhà'}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(
                        `SCHOOLIFY-GIFT:${selectedInventoryItem.pickup_info.ticketCode}:${selectedInventoryItem.item?.name || ''}`
                      )}`}
                      alt="QR Nhận Quà"
                      className="w-20 h-20 rounded-lg bg-white p-1 border border-slate-200 shrink-0"
                    />
                    <div className="text-xs space-y-1 text-slate-600 dark:text-slate-300 min-w-0">
                      <p><strong>Mã phiếu:</strong> <span className="font-mono text-[#007D99] dark:text-[#00B8DD]">{selectedInventoryItem.pickup_info.ticketCode}</span></p>
                      <p className="truncate"><strong>Địa điểm:</strong> {selectedInventoryItem.pickup_info.location}</p>
                      <p><strong>SĐT:</strong> {selectedInventoryItem.pickup_info.phone}</p>
                      {selectedInventoryItem.pickup_info.size && (
                        <p><strong>Size áo:</strong> {selectedInventoryItem.pickup_info.size}</p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 space-y-2.5 text-xs">
                  <p className="font-bold text-slate-800 dark:text-slate-200">
                    Thông tin nhận quà hiện vật
                  </p>
                  <div className="flex gap-2">
                    {[
                      { key: 'CAMPUS' as const, label: 'Nhận tại quầy giáo vụ' },
                      { key: 'DELIVERY' as const, label: 'Giao tận nhà' },
                    ].map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setPickupMethod(opt.key);
                          if (opt.key === 'CAMPUS') {
                            setPickupLocation('Cơ sở 1 - Quầy Giáo Vụ Schoolify');
                          } else {
                            setPickupLocation('');
                          }
                        }}
                        className={cn(
                          'flex-1 py-1.5 px-2.5 rounded-lg border font-semibold cursor-pointer transition-all',
                          pickupMethod === opt.key
                            ? 'bg-[#00B8DD]/10 border-[#00B8DD] text-[#007D99] dark:text-[#00B8DD]'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <Input
                    value={pickupLocation}
                    onChange={(e) => setPickupLocation(e.target.value)}
                    placeholder={pickupMethod === 'CAMPUS' ? 'Chọn cơ sở nhận quà' : 'Nhập địa chỉ giao hàng chi tiết'}
                    className="h-8 text-xs"
                  />
                  <div className="flex gap-2">
                    <Input
                      value={pickupPhone}
                      onChange={(e) => setPickupPhone(e.target.value)}
                      placeholder="Số điện thoại liên hệ"
                      className="h-8 text-xs flex-1"
                    />
                    {selectedInventoryItem.item_id === 'item-07' && (
                      <select
                        value={pickupSize}
                        onChange={(e) => setPickupSize(e.target.value)}
                        className="h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                      >
                        {['S', 'M', 'L', 'XL', 'XXL'].map((s) => (
                          <option key={s} value={s}>Size {s}</option>
                        ))}
                      </select>
                    )}
                  </div>
                  <Input
                    value={pickupNote}
                    onChange={(e) => setPickupNote(e.target.value)}
                    placeholder="Ghi chú thêm (tùy chọn)"
                    className="h-8 text-xs"
                  />
                </div>
              )
            )}

            <div className="flex items-center gap-2 pt-2">
>>>>>>> Stashed changes
              <Button
                variant="outline"
                className="flex-1 justify-center rounded-xl text-xs"
                disabled={Boolean(redeemingId)}
                onClick={() => setConfirmItem(null)}
              >
                Hủy
              </Button>
<<<<<<< Updated upstream
              <Button
                className="flex-1 justify-center rounded-xl bg-[#00B8DD] hover:bg-[#009bbd] text-white text-xs font-semibold"
                isLoading={Boolean(redeemingId)}
                onClick={handleRedeem}
              >
                {confirmItem && groupOf(confirmItem) === 'VOUCHER' ? 'Nhận voucher' : 'Xác nhận đổi'}
              </Button>
=======
              {(() => {
                const expired = isInventoryExpired(selectedInventoryItem);
                const isBadge = selectedInventoryItem.type === 'BADGE';
                const isTheme = selectedInventoryItem.type === 'THEME';
                const isOther = selectedInventoryItem.type === 'OTHER';
                const isEquipped = isBadge && rewardEffects.equippedBadges.some((b) => b.itemId === selectedInventoryItem.item_id);
                const isCyber = selectedInventoryItem.item_id === 'item-08' || (selectedInventoryItem.item?.name || '').toLowerCase().includes('cyber');
                const isThemeOn = isTheme && (isCyber ? rewardEffects.cyberNeonEnabled : rewardEffects.galaxyProfileEnabled);
                const isDisabled = expired || (!isBadge && !isTheme && (!selectedInventoryItem.active || (isOther && Boolean(selectedInventoryItem.pickup_info))));
                const actionText = expired
                  ? 'Đã hết hạn'
                  : isBadge
                  ? isEquipped ? 'Gỡ khỏi Hồ sơ' : 'Đeo lên Hồ sơ ngay'
                  : isTheme
                  ? isThemeOn ? 'Tắt giao diện' : 'Áp dụng giao diện ngay'
                  : isOther
                  ? selectedInventoryItem.pickup_info ? 'Đã tạo phiếu nhận quà' : 'Xác nhận & Tạo phiếu QR'
                  : !selectedInventoryItem.active
                  ? 'Đã sử dụng'
                  : selectedInventoryItem.item_id === 'item-05' || (selectedInventoryItem.item?.name || '').toLowerCase().includes('ai pro')
                  ? 'Kích hoạt 7 ngày AI Pro'
                  : 'Dùng ngay tại Trang Gói';

                return (
                  <Button
                    disabled={isDisabled}
                    className="flex-1 justify-center rounded-xl bg-[#00B8DD] hover:bg-[#009bbd] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    onClick={() => handleUseInventoryItem(selectedInventoryItem)}
                  >
                    {actionText}
                  </Button>
                );
              })()}
>>>>>>> Stashed changes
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
