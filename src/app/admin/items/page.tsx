'use client';

import * as React from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  RefreshCw,
  ShoppingBag,
  Search,
  PackageCheck,
  AlertCircle,
  Boxes,
  Image as ImageIcon,
  Tag,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { NgocIcon } from '@/components/ui/point-icons';
import { catalogService } from '@/services/catalog.service';
import { StoreItem, StoreItemType, StoreItemGroup, ItemStatus } from '@/types/store';
import { toast } from 'sonner';

const ITEM_TYPE_LABELS: Record<StoreItemType, string> = {
  VOUCHER: 'Voucher',
  FRAME: 'Khung Avatar',
  BADGE: 'Huy hiệu',
  THEME: 'Giao diện',
  OTHER: 'Quà tặng khác',
};

const ITEM_GROUP_LABELS: Record<StoreItemGroup, string> = {
  REAL: 'Quà vật lý',
  VOUCHER: 'Mã ưu đãi',
  VIRTUAL: 'Vật phẩm ảo',
};

export default function AdminItemsPage() {
  const [items, setItems] = React.useState<StoreItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = React.useState('');
  const [typeFilter, setTypeFilter] = React.useState<StoreItemType | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = React.useState<ItemStatus | 'ALL'>('ALL');

  // Modal state
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<StoreItem | null>(null);

  // Form states
  const [name, setName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [type, setType] = React.useState<StoreItemType>('OTHER');
  const [group, setGroup] = React.useState<StoreItemGroup>('REAL');
  const [points, setPoints] = React.useState('100');
  const [stock, setStock] = React.useState('50');
  const [status, setStatus] = React.useState<ItemStatus>('ACTIVE');
  const [imageUrl, setImageUrl] = React.useState('');
  const [frame, setFrame] = React.useState('');
  const [discountPct, setDiscountPct] = React.useState('');
  const [expired, setExpired] = React.useState('');

  const loadItems = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await catalogService.getStoreItems(false);
      setItems(Array.isArray(data) ? data : []);
    } catch {
      toast.error('Không thể tải danh sách vật phẩm');
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadItems();
  }, [loadItems]);

  const filteredItems = React.useMemo(() => {
    return items.filter((item) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.name?.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q);
      const matchesType = typeFilter === 'ALL' || item.type === typeFilter;
      const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
      return matchesSearch && matchesType && matchesStatus;
    });
  }, [items, searchQuery, typeFilter, statusFilter]);

  const stats = React.useMemo(() => {
    const total = items.length;
    const active = items.filter((i) => i.status === 'ACTIVE').length;
    const soldout = items.filter((i) => i.status === 'SOLDOUT' || i.stock <= 0).length;
    const totalStock = items.reduce((sum, i) => sum + (Number(i.stock) || 0), 0);
    return { total, active, soldout, totalStock };
  }, [items]);

  const openCreateModal = () => {
    setEditingItem(null);
    setName('');
    setDescription('');
    setType('OTHER');
    setGroup('REAL');
    setPoints('100');
    setStock('50');
    setStatus('ACTIVE');
    setImageUrl('');
    setFrame('');
    setDiscountPct('');
    setExpired('');
    setIsModalOpen(true);
  };

  const openEditModal = (item: StoreItem) => {
    setEditingItem(item);
    setName(item.name || '');
    setDescription(item.description || '');
    setType(item.type || 'OTHER');
    setGroup(item.group || 'REAL');
    setPoints(String(item.points ?? 0));
    setStock(String(item.stock ?? 0));
    setStatus(item.status || 'ACTIVE');
    setImageUrl(item.image_url || '');
    setFrame(item.frame || '');
    setDiscountPct(item.discount_value_pct != null ? String(item.discount_value_pct) : '');
    setExpired(item.expired ? item.expired.slice(0, 10) : '');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Vui lòng nhập tên vật phẩm');
      return;
    }

    const parsedPoints = Math.max(0, Number(points) || 0);
    const parsedStock = Math.max(0, Number(stock) || 0);

    const payload: Record<string, any> = {
      name: name.trim(),
      description: description.trim(),
      type,
      group,
      points: parsedPoints,
      stock: parsedStock,
      status: parsedStock === 0 ? 'SOLDOUT' : status,
      image_url: imageUrl.trim() || undefined,
      frame: type === 'FRAME' ? frame.trim() || null : null,
      discount_value_pct:
        type === 'VOUCHER' && discountPct.trim() !== ''
          ? Math.min(100, Math.max(0, Number(discountPct) || 0))
          : undefined,
      expired: expired ? new Date(expired).toISOString() : null,
    };

    setIsSaving(true);
    try {
      if (editingItem) {
        await catalogService.updateStoreItem(editingItem.id, payload);
        toast.success('Đã cập nhật vật phẩm thành công');
      } else {
        await catalogService.createStoreItem(payload);
        toast.success('Đã thêm vật phẩm mới thành công');
      }
      setIsModalOpen(false);
      await loadItems();
    } catch (err: any) {
      toast.error(err?.message || 'Có lỗi xảy ra khi lưu vật phẩm');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (item: StoreItem) => {
    if (!window.confirm(`Bạn có chắc muốn xóa vật phẩm "${item.name}"?`)) return;
    try {
      await catalogService.deleteStoreItem(item.id);
      toast.success('Đã xóa vật phẩm');
      await loadItems();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể xóa vật phẩm');
    }
  };

  const handleToggleStatus = async (item: StoreItem) => {
    const nextStatus: ItemStatus = item.status === 'ACTIVE' ? 'SOLDOUT' : 'ACTIVE';
    try {
      await catalogService.updateStoreItem(item.id, { status: nextStatus });
      toast.success(
        nextStatus === 'ACTIVE' ? 'Đã mở bán lại vật phẩm' : 'Đã chuyển vật phẩm sang Hết hàng'
      );
      await loadItems();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể cập nhật trạng thái');
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <ShoppingBag className="w-7 h-7 text-[#00B8DD]" />
            Quản Lý Vật Phẩm
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Quản lý quà tặng, voucher, khung avatar và vật phẩm đổi thưởng bằng Ngọc Tri Thức.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            onClick={loadItems}
            disabled={isLoading}
            className="gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Làm mới</span>
          </Button>
          <Button
            onClick={openCreateModal}
            className="bg-[#00B8DD] hover:bg-[#009ec0] text-white gap-2"
          >
            <Plus className="w-4 h-4" />
            Thêm vật phẩm
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-4 flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 text-[#00B8DD]">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Tổng vật phẩm</p>
            <p className="text-xl font-bold text-slate-900 dark:text-white">{stats.total}</p>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600">
            <PackageCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Đang mở bán</p>
            <p className="text-xl font-bold text-slate-900 dark:text-white">{stats.active}</p>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Hết hàng / Tạm ngưng</p>
            <p className="text-xl font-bold text-slate-900 dark:text-white">{stats.soldout}</p>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600">
            <Boxes className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Tổng tồn kho</p>
            <p className="text-xl font-bold text-slate-900 dark:text-white">{stats.totalStock}</p>
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên hoặc mô tả vật phẩm..."
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap gap-2.5">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as StoreItemType | 'ALL')}
              className="h-10 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00B8DD]"
            >
              <option value="ALL">Tất cả loại</option>
              {(Object.keys(ITEM_TYPE_LABELS) as StoreItemType[]).map((t) => (
                <option key={t} value={t}>
                  {ITEM_TYPE_LABELS[t]}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as ItemStatus | 'ALL')}
              className="h-10 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00B8DD]"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang mở bán</option>
              <option value="SOLDOUT">Hết hàng</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Items Grid */}
      {isLoading && items.length === 0 ? (
        <div className="py-16 flex flex-col items-center justify-center text-slate-500 gap-3">
          <RefreshCw className="w-7 h-7 animate-spin text-[#00B8DD]" />
          <p className="text-sm">Đang tải danh sách vật phẩm...</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <Card className="p-12 text-center space-y-3">
          <ShoppingBag className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600" />
          <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200">
            Chưa có vật phẩm nào phù hợp
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Thử thay đổi bộ lọc tìm kiếm hoặc nhấn &ldquo;Thêm vật phẩm&rdquo; để tạo vật phẩm mới cho cửa hàng.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredItems.map((item) => {
            const isSoldOut = item.status === 'SOLDOUT' || item.stock <= 0;
            return (
              <Card
                key={item.id}
                className="overflow-hidden flex flex-col justify-between border-slate-200 dark:border-slate-800 hover:shadow-md transition-shadow"
              >
                <div>
                  {/* Image / Preview */}
                  <div className="relative h-40 bg-slate-100 dark:bg-slate-800/70 flex items-center justify-center overflow-hidden">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center text-slate-400 gap-1.5">
                        <ImageIcon className="w-8 h-8" />
                        <span className="text-xs">Không có ảnh</span>
                      </div>
                    )}

                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      <Badge
                        variant={isSoldOut ? 'destructive' : 'default'}
                        className={
                          isSoldOut
                            ? 'bg-rose-500 text-white'
                            : 'bg-emerald-500 text-white'
                        }
                      >
                        {isSoldOut ? 'Hết hàng' : 'Đang bán'}
                      </Badge>
                    </div>

                    <div className="absolute top-2.5 right-2.5">
                      <Badge variant="secondary" className="bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200">
                        {ITEM_TYPE_LABELS[item.type] || item.type}
                      </Badge>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-slate-900 dark:text-white line-clamp-1">
                        {item.name}
                      </h3>
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 min-h-[2rem]">
                      {item.description || 'Không có mô tả'}
                    </p>

                    <div className="pt-2 flex items-center justify-between text-sm">
                      <span className="inline-flex items-center gap-1 font-bold text-[#00B8DD]">
                        <NgocIcon className="w-4 h-4" />
                        {Number(item.points || 0).toLocaleString('vi-VN')}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Kho: <strong className="text-slate-700 dark:text-slate-200">{item.stock}</strong>
                      </span>
                    </div>

                    {item.group && (
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Tag className="w-3.5 h-3.5" />
                        <span>{ITEM_GROUP_LABELS[item.group] || item.group}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="px-4 py-3 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleToggleStatus(item)}
                    className="text-xs h-8"
                  >
                    {item.status === 'ACTIVE' ? 'Tạm ngưng' : 'Mở bán'}
                  </Button>

                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditModal(item)}
                      className="h-8 w-8 p-0 text-slate-600 hover:text-[#00B8DD]"
                      title="Chỉnh sửa"
                    >
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(item)}
                      className="h-8 w-8 p-0 text-slate-600 hover:text-rose-600"
                      title="Xóa"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Dialog
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        title={editingItem ? 'Chỉnh sửa vật phẩm' : 'Thêm vật phẩm mới'}
      >
        <form onSubmit={handleSave} className="space-y-4 mt-2">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Tên vật phẩm <span className="text-rose-500">*</span>
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Khung Avatar Kim Cương"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Mô tả
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Mô tả chi tiết vật phẩm hoặc điều kiện sử dụng..."
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#00B8DD]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Loại vật phẩm
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as StoreItemType)}
                className="w-full h-10 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
              >
                {(Object.keys(ITEM_TYPE_LABELS) as StoreItemType[]).map((t) => (
                  <option key={t} value={t}>
                    {ITEM_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Nhóm vật phẩm
              </label>
              <select
                value={group}
                onChange={(e) => setGroup(e.target.value as StoreItemGroup)}
                className="w-full h-10 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
              >
                {(Object.keys(ITEM_GROUP_LABELS) as StoreItemGroup[]).map((g) => (
                  <option key={g} value={g}>
                    {ITEM_GROUP_LABELS[g]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Giá (Ngọc)
              </label>
              <Input
                type="number"
                min={0}
                value={points}
                onChange={(e) => setPoints(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Tồn kho
              </label>
              <Input
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Trạng thái
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ItemStatus)}
                className="w-full h-10 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"
              >
                <option value="ACTIVE">Đang mở bán</option>
                <option value="SOLDOUT">Hết hàng</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              URL hình ảnh
            </label>
            <Input
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>

          {type === 'FRAME' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#00B8DD]" />
                Slug khung Avatar
              </label>
              <Input
                value={frame}
                onChange={(e) => setFrame(e.target.value)}
                placeholder="Ví dụ: gold-champion, neon-cyber..."
              />
            </div>
          )}

          {type === 'VOUCHER' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Giảm giá (%)
                </label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={discountPct}
                  onChange={(e) => setDiscountPct(e.target.value)}
                  placeholder="Ví dụ: 20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Ngày hết hạn
                </label>
                <Input
                  type="date"
                  value={expired}
                  onChange={(e) => setExpired(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsModalOpen(false)}
              disabled={isSaving}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="bg-[#00B8DD] hover:bg-[#009ec0] text-white"
            >
              {isSaving ? 'Đang lưu...' : editingItem ? 'Cập nhật' : 'Tạo vật phẩm'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
