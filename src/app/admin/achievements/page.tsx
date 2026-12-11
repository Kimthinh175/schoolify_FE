'use client';

import * as React from 'react';
import {
  AlertCircle,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Crown,
  Edit,
  Filter,
  Gift,
  Info,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';
import {
  achievementsService,
  AdminAchievementItem,
  AdminAchievementsStatsResponse,
  AchievementCategoryDefinition,
  AchievementConditionInput,
  AchievementRuleDefinition,
  formatAchievementRewardText,
  getAchievementRewards,
} from '@/services/achievements.service';
import { usersService, AdminUserItem } from '@/services/users.service';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { AchievementBadgeIcon } from '@/components/achievements/AchievementBadgeIcon';
import { TiaSangIcon, NgocIcon } from '@/components/ui/point-icons';

const CATEGORY_LABELS: Record<string, { label: string; isPrimary?: boolean }> = {
  TIER: { label: '5 Cấp Bậc Danh Hiệu', isPrimary: true },
  LEARNING: { label: 'Học Tập & Luyện Đề' },
  EXAM: { label: 'Luyện Đề & Khảo Thí' },
  SCORE: { label: 'Điểm Số' },
  STREAK: { label: 'Chuyên Cần (Streak)' },
  FORUM: { label: 'Cộng Đồng Diễn Đàn' },
  LEADERBOARD: { label: 'Bảng Xếp Hạng' },
  SPECIAL: { label: 'Sự Kiện Đặc Biệt' },
};

const ACHIEVEMENT_ICON_PRESETS: Array<{ icon: string; label: string }> = [
  { icon: '🏆', label: 'Cúp Vô Địch' },
  { icon: '🥇', label: 'Huy Chương Vàng' },
  { icon: '🥈', label: 'Huy Chương Bạc' },
  { icon: '🥉', label: 'Huy Chương Đồng' },
  { icon: '🏅', label: 'Huy Chương Danh Dự' },
  { icon: '🎖️', label: 'Huân Chương Xuất Sắc' },
  { icon: '👑', label: 'Vương Miện Huyền Thoại' },
  { icon: '💎', label: 'Kim Cương Bạch Kim' },
  { icon: '🛡️', label: 'Khiên Bảo Vệ' },
  { icon: '🎗️', label: 'Dải Ruy Băng' },
  { icon: '🚀', label: 'Khởi Đầu Bứt Phá' },
  { icon: '📚', label: 'Kho Tàng Tri Thức' },
  { icon: '📖', label: 'Chăm Chỉ Đọc Sách' },
  { icon: '🎓', label: 'Mũ Cử Nhân' },
  { icon: '✏️', label: 'Ghi Chép Chăm Chỉ' },
  { icon: '🧠', label: 'Tư Duy Đỉnh Cao' },
  { icon: '📝', label: 'Chinh Phục Đề Thi' },
  { icon: '🔬', label: 'Khoa Học Tự Nhiên' },
  { icon: '🧮', label: 'Thần Đồng Toán Học' },
  { icon: '🎯', label: 'Chuẩn Xác Tuyệt Đối' },
  { icon: '🔥', label: 'Chuỗi Ngày Rực Cháy' },
  { icon: '⚡', label: 'Tốc Độ Tia Chớp' },
  { icon: '✨', label: 'Ngôi Sao Tỏa Sáng' },
  { icon: '🌟', label: 'Ngôi Sao Sáng Giá' },
  { icon: '💬', label: 'Tích Cực Thảo Luận' },
  { icon: '💡', label: 'Ý Tưởng Sáng Tạo' },
  { icon: '🙌', label: 'Hỗ Trợ Cộng Đồng' },
  { icon: '🦾', label: 'Ý Chí Bền Bỉ' },
  { icon: '🦁', label: 'Bản Lĩnh Dẫn Đầu' },
  { icon: '🦉', label: 'Cú Đêm Ôn Thi' },
];

export default function AdminAchievementsPage() {
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);
  const [stats, setStats] = React.useState<AdminAchievementsStatsResponse | null>(null);
  const [ruleCatalog, setRuleCatalog] = React.useState<AchievementRuleDefinition[]>([]);
  const [categoryCatalog, setCategoryCatalog] = React.useState<AchievementCategoryDefinition[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [apiError, setApiError] = React.useState<string | null>(null);
  const [activeTab, setActiveTab] = React.useState<'achievements' | 'showcase' | 'audit'>('achievements');

  // Filters & Search
  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedCategory, setSelectedCategory] = React.useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = React.useState<string>('ALL');
  const [isIconPickerOpen, setIsIconPickerOpen] = React.useState(false);
  const iconPickerRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!isIconPickerOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (iconPickerRef.current && !iconPickerRef.current.contains(e.target as Node)) {
        setIsIconPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [isIconPickerOpen]);

  // Students list for manual award
  const [students, setStudents] = React.useState<AdminUserItem[]>([]);
  const [loadingStudents, setLoadingStudents] = React.useState(false);

  // Manual Award Modal State
  const [isAwardModalOpen, setIsAwardModalOpen] = React.useState(false);
  const [selectedAwardAchievement, setSelectedAwardAchievement] = React.useState<string>('');
  const [selectedAwardUser, setSelectedAwardUser] = React.useState<string>('');
  const [awardUserSearch, setAwardUserSearch] = React.useState<string>('');
  const [isAwarding, setIsAwarding] = React.useState(false);

  // Edit/Create Modal State
  const [isEditModalOpen, setIsEditModalOpen] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<Partial<AdminAchievementItem> | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  // Seed loading state
  const [isSeeding, setIsSeeding] = React.useState(false);

  const handleReloginAdmin = React.useCallback(() => {
    if (typeof document !== 'undefined') {
      document.cookie = 'access_token=; path=/; max-age=0; SameSite=Lax';
    }
    logout();
    router.replace('/admin');
  }, [logout, router]);

  // Load stats strictly from API
  const fetchStats = React.useCallback(async () => {
    setLoading(true);
    setApiError(null);
    try {
      const data = await achievementsService.getAdminStats();
      setStats(data);
    } catch (err) {
      const rawMsg =
        err instanceof Error ? err.message : 'Không thể tải dữ liệu thành tựu từ máy chủ';
      const isAuthErr =
        rawMsg.toLowerCase().includes('unauthorized') ||
        rawMsg.includes('401') ||
        rawMsg.toLowerCase().includes('phiên đăng nhập');
      setApiError(
        isAuthErr
          ? 'Phiên đăng nhập Quản trị chưa có JWT hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại tài khoản Admin để tải dữ liệu từ API.'
          : rawMsg
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [data, catalog] = await Promise.all([
          achievementsService.getAdminStats(),
          achievementsService.getRuleCatalog().catch(() => null),
        ]);
        if (!cancelled) {
          setStats(data);
          if (catalog?.rules?.length) setRuleCatalog(catalog.rules);
          if (catalog?.categories?.length) setCategoryCatalog(catalog.categories);
          setApiError(null);
        }
      } catch (err) {
        if (!cancelled) {
          const rawMsg =
            err instanceof Error ? err.message : 'Không thể tải dữ liệu thành tựu từ máy chủ';
          const isAuthErr =
            rawMsg.toLowerCase().includes('unauthorized') ||
            rawMsg.includes('401') ||
            rawMsg.toLowerCase().includes('phiên đăng nhập');
          setApiError(
            isAuthErr
              ? 'Phiên đăng nhập Quản trị chưa có JWT hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại tài khoản Admin để tải dữ liệu từ API.'
              : rawMsg
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load students for award selector
  const loadStudents = React.useCallback(async () => {
    if (students.length > 0) return;
    setLoadingStudents(true);
    try {
      const res = await usersService.getUsers({ limit: 100 });
      setStudents(res.items || []);
    } catch {
      toast.error('Không thể tải danh sách học sinh từ API');
    } finally {
      setLoadingStudents(false);
    }
  }, [students.length]);

  // Handle Toggle Active
  const handleToggle = async (id: string, currentStatus: boolean, title: string) => {
    // Optimistic update
    setStats((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        activeAchievements: currentStatus
          ? Math.max(0, prev.activeAchievements - 1)
          : prev.activeAchievements + 1,
        achievements: prev.achievements.map((item) =>
          item.id === id ? { ...item, isActive: !currentStatus } : item
        ),
      };
    });

    try {
      await achievementsService.toggleAchievement(id);
      toast.success(`Đã ${currentStatus ? 'tạm dừng' : 'kích hoạt'} "${title}"`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi đổi trạng thái kích hoạt');
      await fetchStats();
    }
  };

  // Handle Seed 5 Tiers
  const handleSeedDefaults = async () => {
    if (
      !confirm(
        'Khôi phục hoặc đồng bộ 5 cấp bậc thành tựu chuẩn (Đồng, Bạc, Vàng, Bạch Kim, Huyền Thoại) với quy tắc hoàn thành đủ 3/3 điều kiện?'
      )
    ) {
      return;
    }
    setIsSeeding(true);
    try {
      await achievementsService.seedDefaultAchievements();
      toast.success('Đã đồng bộ thành công danh mục 5 cấp bậc Thành Tựu chuẩn!');
      await fetchStats();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi khôi phục dữ liệu mặc định');
    } finally {
      setIsSeeding(false);
    }
  };

  // Open Award Modal
  const openAwardModal = (achievementId?: string) => {
    loadStudents();
    setSelectedAwardAchievement(achievementId || (stats?.achievements[0]?.id ?? ''));
    setSelectedAwardUser('');
    setAwardUserSearch('');
    setIsAwardModalOpen(true);
  };

  // Submit Award
  const handleAwardSubmit = async () => {
    if (!selectedAwardAchievement) {
      toast.error('Vui lòng chọn thành tựu cần trao');
      return;
    }
    if (!selectedAwardUser) {
      toast.error('Vui lòng chọn học sinh nhận');
      return;
    }

    setIsAwarding(true);
    try {
      await achievementsService.awardAchievement(selectedAwardUser, selectedAwardAchievement);
      const ach = stats?.achievements.find((a) => a.id === selectedAwardAchievement);
      const stu = students.find((s) => s.id === selectedAwardUser);
      toast.success(
        `Đã trao danh hiệu "${ach?.title || 'Thành tựu'}" cho ${stu?.name || 'học sinh'}!`
      );
      setIsAwardModalOpen(false);
      await fetchStats();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể trao thành tựu cho học sinh');
    } finally {
      setIsAwarding(false);
    }
  };

  // Open Edit / Create Modal
  const openCreateModal = () => {
    setEditingItem({
      id: '',
      code: '',
      title: '',
      description: '',
      icon: '🏆',
      category: 'LEARNING',
      ruleType: 'EXAM_COUNT',
      threshold: 1,
      conditions: [{ ruleType: 'EXAM_COUNT', threshold: 1 }],
      rewardType: 'GEM',
      rewardValue: 2,
      rewardAmount: 2,
      rewardLightning: 0,
      rewardGem: 2,
      badgeTitle: '',
      isActive: true,
      unlocksCount: 0,
    });
    setIsEditModalOpen(true);
  };

  const openEditModal = (item: AdminAchievementItem) => {
    const { lightning, gem } = getAchievementRewards(item);
    const initialConditions: AchievementConditionInput[] =
      item.category === 'TIER'
        ? []
        : item.conditions && item.conditions.length > 0
          ? item.conditions.map((c) => ({
              ruleType: c.ruleType,
              threshold: Math.max(1, Number(c.threshold) || 1),
              label: c.label,
            }))
          : [
              {
                ruleType:
                  item.ruleType && !item.ruleType.startsWith('MULTI:')
                    ? item.ruleType
                    : item.effectiveRuleType || 'EXAM_COUNT',
                threshold: Math.max(1, Number(item.threshold) || 1),
              },
            ];
    setEditingItem({
      ...item,
      conditions: initialConditions,
      rewardLightning: lightning,
      rewardGem: gem,
    });
    setIsEditModalOpen(true);
  };

  // Submit Edit / Create
  const handleSaveAchievement = async () => {
    if (!editingItem?.title?.trim() || !editingItem?.code?.trim()) {
      toast.error('Vui lòng điền đủ Tiêu đề và Mã định danh');
      return;
    }

    const isTier = editingItem.category === 'TIER';
    const normalizedConditions: AchievementConditionInput[] | undefined = isTier
      ? undefined
      : (editingItem.conditions && editingItem.conditions.length > 0
          ? editingItem.conditions
          : [{ ruleType: editingItem.ruleType || 'EXAM_COUNT', threshold: editingItem.threshold || 1 }]
        ).map((c) => ({
          ruleType: c.ruleType || 'EXAM_COUNT',
          threshold: Math.max(1, Math.floor(Number(c.threshold) || 1)),
        }));

    const payload = {
      ...editingItem,
      conditions: normalizedConditions,
      ruleType: isTier
        ? editingItem.ruleType
        : normalizedConditions && normalizedConditions.length === 1
          ? normalizedConditions[0].ruleType
          : editingItem.ruleType,
      threshold: isTier
        ? Math.max(1, Number(editingItem.threshold) || 1)
        : normalizedConditions && normalizedConditions.length > 1
          ? normalizedConditions.length
          : normalizedConditions?.[0]?.threshold || 1,
    };

    setIsSaving(true);
    try {
      if (editingItem.id) {
        await achievementsService.updateAchievement(editingItem.id, payload);
        toast.success(`Đã cập nhật danh hiệu "${editingItem.title}"`);
      } else {
        await achievementsService.createAchievement(payload);
        toast.success(`Đã tạo mới danh hiệu "${editingItem.title}"`);
      }
      setIsEditModalOpen(false);
      await fetchStats();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi lưu thành tựu');
    } finally {
      setIsSaving(false);
    }
  };

  // Delete Achievement
  const handleDeleteAchievement = async (id: string, title: string) => {
    if (
      !confirm(`Bạn có chắc chắn muốn xóa danh hiệu "${title}"? Thao tác này không thể hoàn tác.`)
    ) {
      return;
    }

    try {
      await achievementsService.deleteAchievement(id);
      toast.success(`Đã xóa danh hiệu "${title}"`);
      await fetchStats();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi xóa thành tựu');
    }
  };

  const allAchievements = stats?.achievements;

  // Filtered achievements
  const filteredAchievements = React.useMemo(() => {
    if (!allAchievements) return [];
    return allAchievements.filter((item) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchCode = item.code.toLowerCase().includes(q);
        const matchDesc = item.description?.toLowerCase().includes(q);
        if (!matchTitle && !matchCode && !matchDesc) return false;
      }
      if (selectedCategory !== 'ALL' && item.category !== selectedCategory) {
        return false;
      }
      if (selectedStatus === 'ACTIVE' && !item.isActive) return false;
      if (selectedStatus === 'INACTIVE' && item.isActive) return false;

      return true;
    });
  }, [allAchievements, searchQuery, selectedCategory, selectedStatus]);

  // 5 Tier achievements dynamically from API
  const tierAchievements = React.useMemo(() => {
    return (allAchievements || [])
      .filter((item) => item.category === 'TIER')
      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  }, [allAchievements]);

  // Filtered students for award modal
  const filteredStudents = React.useMemo(() => {
    if (!awardUserSearch.trim()) return students.slice(0, 30);
    const q = awardUserSearch.toLowerCase();
    return students
      .filter((s) => s.name?.toLowerCase().includes(q) || s.email?.toLowerCase().includes(q))
      .slice(0, 30);
  }, [students, awardUserSearch]);

  return (
    <div className="w-full max-w-full space-y-5 pb-12">
      {/* 1. Header đồng nhất với giao diện Admin Schoolify */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <Award className="w-6 h-6 text-[#00B8DD] shrink-0" />
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
              Quản Lý Thành Tựu &amp; Danh Hiệu
            </h1>
            <Badge className="bg-[#00B8DD]/10 text-[#0089A7] dark:text-[#5CE1FF] border border-[#00B8DD]/25 font-semibold text-xs">
              Chuẩn 5 Cấp Bậc
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
            Cấu hình danh mục 5 Cấp Bậc (Đồng, Bạc, Vàng, Bạch Kim, Huyền Thoại), quy tắc{' '}
            <strong className="text-slate-700 dark:text-slate-200 font-semibold">
              hoàn thành đủ 3/3 điều kiện
            </strong>{' '}
            mở khóa, phần thưởng Tia Sáng / Ngọc và huy hiệu hiển thị trên Diễn đàn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchStats}
            disabled={loading}
            className="h-9 rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-[#00B8DD] hover:text-[#00B8DD]"
          >
            <RotateCcw className={cn('w-3.5 h-3.5 mr-1.5', loading && 'animate-spin')} />
            Làm mới
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleSeedDefaults}
            disabled={isSeeding}
            className="h-9 rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-[#00B8DD] hover:text-[#00B8DD]"
            title="Khôi phục hoặc đồng bộ 5 cấp chuẩn vào hệ thống"
          >
            <Sparkles className="w-3.5 h-3.5 mr-1.5 text-[#00B8DD]" />
            {isSeeding ? 'Đang nạp...' : 'Khôi phục 5 Cấp Chuẩn'}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => openAwardModal()}
            className="h-9 rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-[#00B8DD] hover:text-[#00B8DD]"
          >
            <Gift className="w-3.5 h-3.5 mr-1.5 text-[#00B8DD]" />
            Trao Tặng Học Sinh
          </Button>

          <Button
            size="sm"
            onClick={openCreateModal}
            className="h-9 rounded-xl bg-[#00B8DD] hover:bg-[#009FC0] text-white font-semibold shadow-xs"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Thêm Thành Tựu
          </Button>
        </div>
      </div>

      {/* API Error Banner */}
      {apiError && (
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
            <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">
                Không thể đồng bộ dữ liệu từ API Thành Tựu
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{apiError}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {apiError.toLowerCase().includes('đăng nhập') && (
              <Button
                size="sm"
                onClick={handleReloginAdmin}
                className="rounded-xl bg-[#00B8DD] hover:bg-[#009FC0] text-white"
              >
                Đăng nhập lại Admin
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={fetchStats}
              className="rounded-xl border-slate-200 dark:border-slate-700 hover:border-[#00B8DD] hover:text-[#00B8DD]"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
              Thử lại
            </Button>
          </div>
        </div>
      )}

      {/* 2. KPI Stats Cards — đồng nhất bảng màu Slate + #00B8DD */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 sm:p-5 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Tổng Thành Tựu
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#00B8DD]/10 text-[#009BBD] dark:text-[#5CE1FF] flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900 dark:text-white tabular-nums">
              {stats?.totalAchievements ?? 0}
            </span>
            <span className="text-xs text-slate-500">danh hiệu hệ thống</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Bao gồm 5 cấp danh hiệu cốt lõi &amp; các huy hiệu phụ
          </p>
        </Card>

        <Card className="p-4 sm:p-5 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Đang Kích Hoạt
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#00B8DD]/10 text-[#009BBD] dark:text-[#5CE1FF] flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-[#009BBD] dark:text-[#5CE1FF] tabular-nums">
              {stats?.activeAchievements ?? 0}
            </span>
            <span className="text-xs text-slate-500">
              / {stats?.totalAchievements ?? 0} khả dụng
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Học sinh có thể đạt và nhận thưởng tự động
          </p>
        </Card>

        <Card className="p-4 sm:p-5 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Tổng Lượt Mở Khóa
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#00B8DD]/10 text-[#009BBD] dark:text-[#5CE1FF] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900 dark:text-white tabular-nums">
              {stats?.totalUnlocks ?? 0}
            </span>
            <span className="text-xs text-slate-500">lượt mở khóa</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Tổng lượt học sinh toàn trường đã sở hữu
          </p>
        </Card>

        <Card className="p-4 sm:p-5 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Cơ Chế Đạt Chuẩn
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#00B8DD]/10 text-[#009BBD] dark:text-[#5CE1FF] flex items-center justify-center">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <Badge className="bg-[#00B8DD] text-white font-semibold text-[11px] px-2.5 py-0.5">
              ĐỦ 3/3 ĐIỀU KIỆN
            </Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">
            Học sinh cần hoàn thành{' '}
            <strong className="text-slate-700 dark:text-slate-200">
              đủ cả 3 nhiệm vụ
            </strong>{' '}
            của từng cấp mới nhận thưởng và mở khóa huy hiệu.
          </p>
        </Card>
      </div>

      {/* 3. Main Tabs Navigation — đồng nhất style với Admin Forum */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 w-fit max-w-full overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('achievements')}
          className={cn(
            'px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap',
            activeTab === 'achievements'
              ? 'bg-white dark:bg-slate-900 text-[#00B8DD] shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          )}
        >
          <Award className="w-4 h-4" />
          <span>Danh Mục Thành Tựu ({filteredAchievements.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('showcase')}
          className={cn(
            'px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap',
            activeTab === 'showcase'
              ? 'bg-white dark:bg-slate-900 text-[#00B8DD] shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          )}
        >
          <Crown className="w-4 h-4" />
          <span>Tổng Quan 5 Cấp Bậc Chuẩn ({tierAchievements.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('audit')}
          className={cn(
            'px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap',
            activeTab === 'audit'
              ? 'bg-white dark:bg-slate-900 text-[#00B8DD] shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          )}
        >
          <Clock className="w-4 h-4" />
          <span>Nhật Ký Mở Khóa ({stats?.recentUnlocks?.length ?? 0})</span>
        </button>
      </div>

      {/* TAB 1: Danh Sách Thành Tựu & Quản Trị */}
      {activeTab === 'achievements' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <Card className="p-3.5 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl shadow-xs">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Tìm theo tên, mã code, mô tả..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9 rounded-xl bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Filter className="w-3.5 h-3.5" />
                  <span>Danh mục:</span>
                </div>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="h-9 px-3 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00B8DD] cursor-pointer"
                >
                  <option value="ALL">Tất Cả Danh Mục</option>
                  <option value="TIER">5 Cấp Bậc Danh Hiệu</option>
                  <option value="LEARNING">Học Tập &amp; Luyện Đề</option>
                  <option value="EXAM">Luyện Đề &amp; Khảo Thí</option>
                  <option value="SCORE">Điểm Số</option>
                  <option value="STREAK">Chuyên Cần</option>
                  <option value="FORUM">Diễn Đàn</option>
                  <option value="LEADERBOARD">Bảng Xếp Hạng</option>
                  <option value="SPECIAL">Đặc Biệt</option>
                </select>

                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="h-9 px-3 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#00B8DD] cursor-pointer"
                >
                  <option value="ALL">Tất Cả Trạng Thái</option>
                  <option value="ACTIVE">Đang Kích Hoạt</option>
                  <option value="INACTIVE">Đã Tạm Dừng</option>
                </select>
              </div>
            </div>
          </Card>

          {/* Achievements Table */}
          <Card className="border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600 dark:text-slate-300">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th scope="col" className="pl-4 pr-2 py-3.5 w-14 text-center whitespace-nowrap">
                      Huy Hiệu
                    </th>
                    <th scope="col" className="px-3 py-3.5 whitespace-nowrap">
                      Tên Danh Hiệu &amp; Mã
                    </th>
                    <th scope="col" className="px-3 py-3.5 whitespace-nowrap">
                      Phân Loại
                    </th>
                    <th scope="col" className="px-3 py-3.5 whitespace-nowrap">
                      Điều Kiện Mở Khóa
                    </th>
                    <th scope="col" className="px-3 py-3.5 text-center whitespace-nowrap">
                      Phần Thưởng
                    </th>
                    <th scope="col" className="px-3 py-3.5 text-center whitespace-nowrap">
                      Lượt Mở
                    </th>
                    <th scope="col" className="px-3 py-3.5 text-center whitespace-nowrap">
                      Trạng Thái
                    </th>
                    <th scope="col" className="pl-2 pr-4 py-3.5 text-right whitespace-nowrap">
                      Thao Tác
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {loading && !stats ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-12 text-center text-slate-400">
                        <Loader2 className="w-6 h-6 mx-auto text-[#00B8DD] animate-spin mb-2" />
                        <p className="text-xs font-medium">Đang tải dữ liệu thành tựu từ API...</p>
                      </td>
                    </tr>
                  ) : filteredAchievements.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-12 text-center text-slate-400">
                        <Award className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                        <p className="font-medium text-slate-600 dark:text-slate-300">
                          Không tìm thấy thành tựu nào
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          Thử đổi bộ lọc hoặc bấm &ldquo;Khôi phục 5 Cấp Chuẩn&rdquo; để đồng bộ lại dữ liệu từ máy chủ.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredAchievements.map((item) => {
                      const catMeta = CATEGORY_LABELS[item.category] || {
                        label: item.category,
                        isPrimary: false,
                      };
                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          {/* Badge / Icon */}
                          <td className="pl-4 pr-2 py-4 text-center">
                            <div className="w-10 h-10 mx-auto rounded-xl flex items-center justify-center text-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                              <AchievementBadgeIcon
                                code={item.code}
                                icon={item.icon}
                                size={26}
                              />
                            </div>
                          </td>

                          {/* Title & Code */}
                          <td className="px-3 py-4 max-w-[180px]">
                            <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                              <span>{item.title}</span>
                              {item.category === 'TIER' && (
                                <span
                                  className="inline-block w-1.5 h-1.5 rounded-full bg-[#00B8DD]"
                                  title="Cấp bậc chính"
                                />
                              )}
                            </div>
                            <div className="text-xs font-mono text-slate-400 mt-0.5 truncate">
                              {item.code}
                            </div>
                            {item.badgeTitle && (
                              <div className="text-xs text-[#0089A7] dark:text-[#5CE1FF] mt-0.5 font-medium truncate">
                                Danh xưng: {item.badgeTitle}
                              </div>
                            )}
                          </td>

                          {/* Category — đồng nhất 2 sắc thái (Primary Cyan cho 5 cấp bậc, Neutral Slate cho nhóm phụ) */}
                          <td className="px-3 py-4">
                            <span
                              className={cn(
                                'inline-block px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap',
                                catMeta.isPrimary
                                  ? 'bg-[#00B8DD]/10 text-[#0089A7] border-[#00B8DD]/25 dark:text-[#5CE1FF]'
                                  : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                              )}
                            >
                              {catMeta.label}
                            </span>
                          </td>

                          {/* Requirements */}
                          <td className="px-3 py-4 min-w-[200px] max-w-[290px] align-top">
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                              {item.description}
                            </p>
                            {item.category === 'TIER' ? (
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0089A7] dark:text-[#5CE1FF] mt-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#00B8DD] shrink-0" />
                                <span>Đủ 3/3 điều kiện mở khóa &amp; huy hiệu</span>
                              </span>
                            ) : item.conditions && item.conditions.length > 1 ? (
                              <div className="mt-2 space-y-1">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#00B8DD]/10 text-[#0089A7] dark:text-[#5CE1FF] border border-[#00B8DD]/20 whitespace-nowrap">
                                  <CheckCircle2 className="w-3 h-3 text-[#00B8DD] shrink-0" />
                                  Đủ {item.conditions.length}/{item.conditions.length} điều kiện
                                </span>
                                <ul className="space-y-0.5 pl-0.5">
                                  {item.conditions.map((cond, idx) => (
                                    <li
                                      key={`${cond.ruleType}-${idx}`}
                                      className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 leading-snug"
                                    >
                                      <span className="w-1.5 h-1.5 rounded-full bg-[#00B8DD]/70 shrink-0" />
                                      <span className="truncate">
                                        {cond.label || `${cond.ruleType} (${cond.threshold})`}
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0089A7] dark:text-[#5CE1FF] mt-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#00B8DD] shrink-0" />
                                <span>
                                  {item.conditions?.[0]?.label ||
                                    `${item.ruleLabel || item.effectiveRuleType || item.ruleType} • Mốc: ${item.threshold}`}
                                </span>
                              </span>
                            )}
                          </td>

                          {/* Reward */}
                          <td className="px-3 py-4 text-center">
                            {(() => {
                              const { lightning, gem } = getAchievementRewards(item);
                              return (
                                <div className="flex flex-wrap items-center justify-center gap-1.5">
                                  {lightning > 0 && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 whitespace-nowrap">
                                      <TiaSangIcon className="w-3.5 h-3.5" flat />
                                      +{lightning} Tia Sáng
                                    </span>
                                  )}
                                  {(gem > 0 || lightning === 0) && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-[#00B8DD]/10 text-[#0089A7] dark:text-[#5CE1FF] border border-[#00B8DD]/25 whitespace-nowrap">
                                      <NgocIcon className="w-3.5 h-3.5" flat />
                                      +{gem} Ngọc
                                    </span>
                                  )}
                                </div>
                              );
                            })()}
                          </td>

                          {/* Unlocks Count */}
                          <td className="px-3 py-4 text-center">
                            <span className="inline-block px-2 py-1 rounded-lg text-xs font-semibold bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 tabular-nums whitespace-nowrap">
                              {item.unlocksCount} học sinh
                            </span>
                          </td>

                          {/* Active Status Toggle */}
                          <td className="px-3 py-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggle(item.id, item.isActive, item.title)}
                              className={cn(
                                'relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#00B8DD] focus:ring-offset-2',
                                item.isActive ? 'bg-[#00B8DD]' : 'bg-slate-300 dark:bg-slate-700'
                              )}
                              title={item.isActive ? 'Nhấn để tạm dừng' : 'Nhấn để kích hoạt'}
                            >
                              <span
                                className={cn(
                                  'inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow',
                                  item.isActive ? 'translate-x-6' : 'translate-x-1'
                                )}
                              />
                            </button>
                          </td>

                          {/* Actions */}
                          <td className="pl-2 pr-4 py-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-0.5">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openAwardModal(item.id)}
                                className="h-8 w-8 p-0 text-slate-500 hover:text-[#00B8DD] hover:bg-[#00B8DD]/10 cursor-pointer"
                                title="Trao tặng trực tiếp cho học sinh"
                              >
                                <Gift className="w-4 h-4" />
                              </Button>

                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openEditModal(item)}
                                className="h-8 w-8 p-0 text-slate-500 hover:text-[#00B8DD] hover:bg-[#00B8DD]/10 cursor-pointer"
                                title="Chỉnh sửa cấu hình"
                              >
                                <Edit className="w-4 h-4" />
                              </Button>

                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteAchievement(item.id, item.title)}
                                className="h-8 w-8 p-0 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                                title="Xóa thành tựu"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 2: Tổng Quan 5 Cấp Bậc Chuẩn (Dữ liệu trực tiếp từ API + Màu đồng nhất) */}
      {activeTab === 'showcase' && (
        <div className="space-y-5">
          <div className="bg-[#00B8DD]/5 border border-[#00B8DD]/25 p-4 rounded-2xl flex items-start gap-3">
            <Info className="w-5 h-5 text-[#00B8DD] mt-0.5 shrink-0" />
            <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <p className="font-bold text-sm text-slate-900 dark:text-white">
                Quy Tắc Đạt Chuẩn 5 Cấp Bậc (Hoàn Thành Đủ 3/3 Điều Kiện)
              </p>
              <p className="leading-relaxed">
                Hệ thống tự động kiểm tra mỗi khi học sinh đăng nhập, hoàn thành bài luyện thi, đăng
                bài diễn đàn hoặc duy trì chuỗi học tập. Học sinh phải hoàn thành{' '}
                <strong className="text-slate-900 dark:text-white">đủ cả 3 điều kiện</strong> của
                từng cấp mới được mở khóa thưởng và hiển thị huy hiệu trên Diễn đàn.
              </p>
            </div>
          </div>

          {loading && tierAchievements.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <Loader2 className="w-6 h-6 mx-auto text-[#00B8DD] animate-spin mb-2" />
              <p className="text-xs">Đang tải cấu hình 5 cấp bậc từ API...</p>
            </div>
          ) : tierAchievements.length === 0 ? (
            <Card className="p-8 text-center border-slate-200 dark:border-slate-800 rounded-2xl">
              <p className="text-sm text-slate-500">
                Chưa có dữ liệu 5 cấp bậc. Nhấn &ldquo;Khôi phục 5 Cấp Chuẩn&rdquo; để đồng bộ từ API.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tierAchievements.map((tier, idx) => (
                <Card
                  key={tier.id}
                  className="p-5 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl shadow-xs hover:border-[#00B8DD]/50 transition-all flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0">
                        <AchievementBadgeIcon
                          code={tier.code}
                          icon={tier.icon}
                          size={30}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#009BBD] dark:text-[#5CE1FF] whitespace-nowrap">
                            Cấp {tier.order || idx + 1}
                          </span>
                          <span className="text-[11px] text-slate-400">•</span>
                          <span className="text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                            {tier.unlocksCount} học sinh đã đạt
                          </span>
                        </div>
                        <h3 className="font-bold text-base text-slate-900 dark:text-white leading-snug mt-0.5">
                          {tier.title}
                        </h3>
                        {tier.badgeTitle && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-snug">
                            Danh xưng: {tier.badgeTitle}
                          </p>
                        )}
                      </div>
                    </div>

                    {(() => {
                      const { lightning, gem } = getAchievementRewards(tier);
                      return (
                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          {lightning > 0 && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 whitespace-nowrap">
                              <TiaSangIcon className="w-3.5 h-3.5" flat />
                              +{lightning} Tia Sáng
                            </span>
                          )}
                          {gem > 0 && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#00B8DD]/10 text-[#0089A7] dark:text-[#5CE1FF] border border-[#00B8DD]/25 whitespace-nowrap">
                              <NgocIcon className="w-3.5 h-3.5" flat />
                              +{gem} Ngọc
                            </span>
                          )}
                          {lightning === 0 && gem === 0 && (
                            <span className="text-xs text-slate-400">Huy hiệu</span>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      Điều kiện mở khóa (hoàn thành đủ 3/3):
                    </p>
                    {tier.tasks && tier.tasks.length > 0 ? (
                      <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                        {tier.tasks.map((task) => (
                          <div
                            key={task.id}
                            className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70"
                          >
                            <Check className="w-3.5 h-3.5 text-[#00B8DD] shrink-0" />
                            <span>{task.label}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70">
                        {tier.description}
                      </p>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Audit Logs / Lượt Mở Khóa Gần Đây */}
      {activeTab === 'audit' && (
        <Card className="border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Nhật Ký Học Sinh Mở Khóa Gần Đây
              </h3>
              <p className="text-xs text-slate-500">
                Ghi nhận thời gian và danh hiệu học sinh đã đạt được từ hệ thống
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchStats}
              disabled={loading}
              className="h-8 text-xs rounded-xl border-slate-200 dark:border-slate-700 hover:border-[#00B8DD] hover:text-[#00B8DD]"
            >
              <RotateCcw className={cn('w-3.5 h-3.5 mr-1', loading && 'animate-spin')} />
              Làm mới
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600 dark:text-slate-300">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th scope="col" className="px-5 py-3.5">
                    Học Sinh
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    Danh Hiệu Đạt Được
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    Mã Thành Tựu
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-right">
                    Thời Gian Mở Khóa
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {!stats?.recentUnlocks || stats.recentUnlocks.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-12 text-center text-slate-400">
                      Chưa có dữ liệu mở khóa mới
                    </td>
                  </tr>
                ) : (
                  stats.recentUnlocks.map((log) => (
                    <tr
                      key={log.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#00B8DD]/10 text-[#0089A7] dark:text-[#5CE1FF] flex items-center justify-center font-bold text-xs shrink-0">
                            {log.userName ? log.userName.charAt(0).toUpperCase() : 'H'}
                          </div>
                          <div>
                            <div className="font-medium text-slate-900 dark:text-white">
                              {log.userName}
                            </div>
                            <div className="text-xs text-slate-400">{log.userEmail}</div>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span className="text-xl inline-flex items-center justify-center">
                            <AchievementBadgeIcon
                              code={log.achievementCode}
                              icon={log.achievementIcon}
                              size={22}
                            />
                          </span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {log.achievementTitle}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4 font-mono text-xs text-slate-500">
                        {log.achievementCode}
                      </td>

                      <td className="px-5 py-4 text-right text-xs text-slate-500">
                        {log.unlockedAt
                          ? new Date(log.unlockedAt).toLocaleString('vi-VN')
                          : 'Vừa xong'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* MODAL 1: Trao Tặng Danh Hiệu Thủ Công Cho Học Sinh */}
      <Dialog
        open={isAwardModalOpen}
        onClose={() => setIsAwardModalOpen(false)}
        title={
          <div className="flex items-center gap-2 text-slate-900 dark:text-white">
            <Gift className="w-5 h-5 text-[#00B8DD]" />
            <span>Trao Tặng Danh Hiệu Cho Học Sinh</span>
          </div>
        }
        description="Chọn học sinh và danh hiệu muốn cấp trực tiếp kèm theo phần thưởng Tia Sáng / Ngọc tương ứng."
        maxWidth="lg"
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAwardModalOpen(false)}
              disabled={isAwarding}
            >
              Hủy
            </Button>
            <Button
              size="sm"
              onClick={handleAwardSubmit}
              disabled={isAwarding || !selectedAwardUser || !selectedAwardAchievement}
              className="bg-[#00B8DD] hover:bg-[#009FC0] text-white"
            >
              {isAwarding ? 'Đang trao...' : 'Xác Nhận Trao Tặng'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Chọn Thành Tựu / Cấp Bậc:
            </label>
            <select
              value={selectedAwardAchievement}
              onChange={(e) => setSelectedAwardAchievement(e.target.value)}
              className="w-full h-10 px-3 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#00B8DD]"
            >
              {stats?.achievements.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.icon} {item.title} ({item.code}) - Thưởng{' '}
                  {formatAchievementRewardText(item)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Chọn Học Sinh Nhận Danh Hiệu:
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Nhập tên hoặc email học sinh để tìm kiếm..."
                value={awardUserSearch}
                onChange={(e) => setAwardUserSearch(e.target.value)}
                className="pl-9 h-9"
              />
            </div>

            {loadingStudents ? (
              <p className="text-xs text-slate-400 py-3 text-center">
                Đang tải danh sách học sinh...
              </p>
            ) : (
              <div className="max-h-48 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 mt-2">
                {filteredStudents.length === 0 ? (
                  <p className="text-xs text-slate-400 p-4 text-center">
                    Không tìm thấy học sinh phù hợp
                  </p>
                ) : (
                  filteredStudents.map((u) => {
                    const isSelected = selectedAwardUser === u.id;
                    return (
                      <div
                        key={u.id}
                        onClick={() => setSelectedAwardUser(u.id)}
                        className={cn(
                          'p-2.5 flex items-center justify-between cursor-pointer transition-colors text-xs',
                          isSelected
                            ? 'bg-[#00B8DD]/10 border-l-4 border-[#00B8DD]'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        )}
                      >
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {u.name}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {u.email} • {u.schoolName || 'Trường THPT'}
                          </div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-[#00B8DD]" />}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      </Dialog>

      {/* MODAL 2: Tạo Mới / Chỉnh Sửa Thành Tựu */}
      <Dialog
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={
          <div className="flex items-center gap-2 text-slate-900 dark:text-white">
            <Edit className="w-5 h-5 text-[#00B8DD]" />
            <span>{editingItem?.id ? 'Chỉnh Sửa Thành Tựu' : 'Thêm Mới Thành Tựu'}</span>
          </div>
        }
        description="Điều chỉnh tên, mô tả quy tắc mở khóa, phần thưởng và nhóm danh mục."
        maxWidth="lg"
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditModalOpen(false)}
              disabled={isSaving}
            >
              Hủy
            </Button>
            <Button
              size="sm"
              onClick={handleSaveAchievement}
              disabled={isSaving}
              className="bg-[#00B8DD] hover:bg-[#009FC0] text-white"
            >
              {isSaving ? 'Đang lưu...' : 'Lưu Thay Đổi'}
            </Button>
          </div>
        }
      >
        {editingItem && (
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Mã Code (Định Danh):
                </label>
                <Input
                  value={editingItem.code || ''}
                  onChange={(e) =>
                    setEditingItem((prev) =>
                      prev ? { ...prev, code: e.target.value.toUpperCase() } : prev
                    )
                  }
                  placeholder="VD: TIER_BRONZE, QUIZ_MASTER"
                  className="h-9 font-mono text-xs uppercase"
                  disabled={Boolean(editingItem.id && editingItem.category === 'TIER')}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Tên Hiển Thị:
                </label>
                <Input
                  value={editingItem.title || ''}
                  onChange={(e) =>
                    setEditingItem((prev) => (prev ? { ...prev, title: e.target.value } : prev))
                  }
                  placeholder="VD: Thành Tựu Đồng"
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div ref={iconPickerRef} className="space-y-1 relative">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Icon (Emoji / Ký hiệu):
                </label>
                <button
                  type="button"
                  onClick={() => setIsIconPickerOpen((prev) => !prev)}
                  title="Bấm để chọn icon thành tựu"
                  aria-label="Chọn icon thành tựu"
                  aria-expanded={isIconPickerOpen}
                  className={cn(
                    'w-full h-9 px-3 rounded-lg border inline-flex items-center justify-between gap-2 transition-all cursor-pointer',
                    isIconPickerOpen
                      ? 'bg-sky-50/70 dark:bg-[#00B8DD]/15 border-[#00B8DD] ring-2 ring-[#00B8DD]/25 text-slate-900 dark:text-slate-100'
                      : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 hover:border-[#00B8DD] hover:bg-sky-50/40 dark:hover:bg-slate-700'
                  )}
                >
                  <span className="flex-1 text-center text-lg leading-none select-none">
                    {editingItem.icon || '🏆'}
                  </span>
                  <ChevronDown
                    className={cn(
                      'w-4 h-4 text-slate-500 shrink-0 transition-transform duration-150',
                      isIconPickerOpen && 'rotate-180 text-[#00B8DD]'
                    )}
                  />
                </button>

                {isIconPickerOpen && (
                  <div className="absolute left-0 top-full mt-1.5 z-50 w-[300px] sm:w-[340px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 shadow-xl ring-1 ring-slate-900/5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        Chọn icon ({ACHIEVEMENT_ICON_PRESETS.length} mẫu)
                      </span>
                      <span className="text-[10.5px] text-slate-400">
                        Bấm vào để chọn
                      </span>
                    </div>
                    <div className="grid grid-cols-6 gap-1.5 max-h-[152px] overflow-y-scroll overscroll-contain p-1 pr-1.5 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-slate-100 dark:[&::-webkit-scrollbar-track]:bg-slate-800 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300 dark:[&::-webkit-scrollbar-thumb]:bg-slate-600 hover:[&::-webkit-scrollbar-thumb]:bg-[#00B8DD]">
                      {ACHIEVEMENT_ICON_PRESETS.map((preset) => {
                        const isSelected = (editingItem.icon || '').trim() === preset.icon;
                        return (
                          <button
                            key={preset.icon}
                            type="button"
                            title={preset.label}
                            aria-label={preset.label}
                            onClick={() => {
                              setEditingItem((prev) =>
                                prev ? { ...prev, icon: preset.icon } : prev
                              );
                              setIsIconPickerOpen(false);
                            }}
                            className={cn(
                              'h-9 rounded-lg border text-lg flex items-center justify-center transition-all cursor-pointer select-none',
                              isSelected
                                ? 'bg-[#00B8DD]/15 border-[#00B8DD] ring-1 ring-[#00B8DD] scale-105 shadow-2xs'
                                : 'bg-slate-50/70 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-[#00B8DD] hover:bg-sky-50 dark:hover:bg-slate-700'
                            )}
                          >
                            {preset.icon}
                          </button>
                        );
                      })}
                    </div>
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                        Hoặc nhập:
                      </span>
                      <Input
                        value={editingItem.icon || ''}
                        onChange={(e) =>
                          setEditingItem((prev) =>
                            prev ? { ...prev, icon: e.target.value } : prev
                          )
                        }
                        placeholder="Dán emoji khác..."
                        className="h-7 text-center text-sm flex-1"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Danh Mục:
                </label>
                <select
                  value={editingItem.category || 'LEARNING'}
                  onChange={(e) => {
                    const nextCat = e.target.value;
                    const defaultRuleByCategory: Record<string, string> = {
                      LEARNING: 'EXAM_COUNT',
                      EXAM: 'EXAM_COUNT',
                      SCORE: 'HIGH_SCORE_8_COUNT',
                      STREAK: 'STREAK_DAYS',
                      FORUM: 'FORUM_POST_COUNT',
                      LEADERBOARD: 'TOP1_LEADERBOARD',
                    };
                    setEditingItem((prev) =>
                      prev
                        ? {
                            ...prev,
                            category: nextCat,
                            ...(prev.category !== 'TIER' &&
                            (!prev.ruleType || prev.ruleType === 'CUSTOM') &&
                            defaultRuleByCategory[nextCat]
                              ? { ruleType: defaultRuleByCategory[nextCat] }
                              : {}),
                          }
                        : prev
                    );
                  }}
                  className="w-full h-9 px-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#00B8DD]"
                >
                  {(categoryCatalog.length > 0
                    ? categoryCatalog
                    : Object.entries(CATEGORY_LABELS).map(([code, meta]) => ({
                        code,
                        label: meta.label,
                      }))
                  ).map((cat) => (
                    <option key={cat.code} value={cat.code}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Danh Xưng Học Sinh:
                </label>
                <Input
                  value={editingItem.badgeTitle || ''}
                  onChange={(e) =>
                    setEditingItem((prev) =>
                      prev ? { ...prev, badgeTitle: e.target.value } : prev
                    )
                  }
                  placeholder="VD: Tân Binh Học Đường"
                  className="h-9 text-xs"
                />
              </div>
            </div>

            {editingItem.category !== 'TIER' && (() => {
              const FALLBACK_RULES = [
                { code: 'EXAM_COUNT', label: 'Hoàn thành bài luyện thi (Toán / Tin)' },
                { code: 'HIGH_SCORE_8_COUNT', label: 'Đạt điểm ≥ 8 bài luyện thi' },
                { code: 'HIGH_SCORE_COUNT', label: 'Đạt điểm ≥ 8.5 bài luyện thi' },
                { code: 'PERFECT_SCORE', label: 'Đạt điểm 10 tuyệt đối' },
                { code: 'FORUM_POST_COUNT', label: 'Đăng bài viết trên Diễn đàn' },
                { code: 'FORUM_COMMENT_COUNT', label: 'Bình luận / trả lời trên Diễn đàn' },
                { code: 'DAILY_CLAIM', label: 'Điểm danh nhận Tia Sáng' },
                { code: 'STREAK_DAYS', label: 'Học liên tục N ngày' },
                { code: 'LOGIN_COUNT', label: 'Đăng nhập hệ thống' },
                { code: 'TOP1_LEADERBOARD', label: 'Đạt Top 1 Bảng Xếp Hạng' },
                { code: 'CUSTOM', label: 'Tự động nhận diện theo mô tả / Trao tay' },
              ];
              const ruleOptions =
                ruleCatalog.length > 0
                  ? ruleCatalog.map((r) => ({ code: r.code, label: r.label }))
                  : FALLBACK_RULES;
              const currentConditions: AchievementConditionInput[] =
                editingItem.conditions && editingItem.conditions.length > 0
                  ? editingItem.conditions
                  : [
                      {
                        ruleType: editingItem.ruleType || 'EXAM_COUNT',
                        threshold: Math.max(1, Number(editingItem.threshold) || 1),
                      },
                    ];

              const updateConditionAt = (
                idx: number,
                patch: Partial<AchievementConditionInput>
              ) => {
                setEditingItem((prev) => {
                  if (!prev) return prev;
                  const base =
                    prev.conditions && prev.conditions.length > 0
                      ? [...prev.conditions]
                      : [
                          {
                            ruleType: prev.ruleType || 'EXAM_COUNT',
                            threshold: Math.max(1, Number(prev.threshold) || 1),
                          },
                        ];
                  base[idx] = { ...base[idx], ...patch };
                  return {
                    ...prev,
                    conditions: base,
                    ruleType: base[0]?.ruleType || prev.ruleType,
                    threshold:
                      base.length > 1
                        ? base.length
                        : Math.max(1, Number(base[0]?.threshold) || 1),
                  };
                });
              };

              const addConditionRow = () => {
                const usedCodes = new Set(currentConditions.map((c) => c.ruleType));
                const nextRule =
                  ruleOptions.find((r) => !usedCodes.has(r.code) && r.code !== 'CUSTOM') ||
                  ruleOptions[0];
                const nextList = [
                  ...currentConditions,
                  { ruleType: nextRule.code, threshold: 1 },
                ];
                setEditingItem((prev) =>
                  prev
                    ? {
                        ...prev,
                        conditions: nextList,
                        threshold: nextList.length,
                      }
                    : prev
                );
              };

              const removeConditionRow = (idx: number) => {
                if (currentConditions.length <= 1) return;
                const nextList = currentConditions.filter((_, i) => i !== idx);
                setEditingItem((prev) =>
                  prev
                    ? {
                        ...prev,
                        conditions: nextList,
                        ruleType: nextList[0]?.ruleType || prev.ruleType,
                        threshold:
                          nextList.length > 1
                            ? nextList.length
                            : Math.max(1, Number(nextList[0]?.threshold) || 1),
                      }
                    : prev
                );
              };

              return (
                <div className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Loại Điều Kiện ({currentConditions.length}):
                    </label>
                    <button
                      type="button"
                      onClick={addConditionRow}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0089A7] dark:text-[#5CE1FF] hover:text-[#00B8DD] px-2 py-1 rounded-lg bg-[#00B8DD]/10 hover:bg-[#00B8DD]/15 border border-[#00B8DD]/25 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      Thêm điều kiện
                    </button>
                  </div>

                  <div className="space-y-2">
                    {currentConditions.map((cond, idx) => (
                      <div
                        key={`cond-${idx}`}
                        className="flex items-center gap-2"
                      >
                        <span className="w-5 h-5 rounded-full bg-[#00B8DD]/15 text-[#0089A7] dark:text-[#5CE1FF] text-[10px] font-extrabold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <select
                          value={cond.ruleType || 'EXAM_COUNT'}
                          onChange={(e) =>
                            updateConditionAt(idx, { ruleType: e.target.value })
                          }
                          className="flex-1 min-w-0 h-9 px-2.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#00B8DD]"
                        >
                          {ruleOptions.map((rule) => (
                            <option key={rule.code} value={rule.code}>
                              {rule.label}
                            </option>
                          ))}
                        </select>
                        <div className="relative w-20 shrink-0">
                          <Input
                            type="number"
                            min={1}
                            value={cond.threshold ?? 1}
                            onChange={(e) =>
                              updateConditionAt(idx, {
                                threshold: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            title="Mốc cần đạt"
                            className="h-9 text-xs text-center font-semibold"
                          />
                        </div>
                        {currentConditions.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeConditionRow(idx)}
                            title="Xóa điều kiện này"
                            className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-400 hover:text-rose-500 hover:border-rose-300 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {currentConditions.length > 1 && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Học sinh cần hoàn thành đủ{' '}
                      <strong className="text-slate-700 dark:text-slate-200">
                        {currentConditions.length}/{currentConditions.length} điều kiện
                      </strong>{' '}
                      trên mới mở khóa &amp; nhận thưởng.
                    </p>
                  )}
                </div>
              );
            })()}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Mô Tả &amp; Điều Kiện Mở Khóa:
              </label>
              <textarea
                value={editingItem.description || ''}
                onChange={(e) =>
                  setEditingItem((prev) =>
                    prev ? { ...prev, description: e.target.value } : prev
                  )
                }
                rows={3}
                placeholder="VD: Hoàn thành 1 bài luyện thi Toán hoặc Tin học trên Schoolify."
                className="w-full p-2.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#00B8DD]"
              />
            </div>

            <div
              className={cn(
                'grid grid-cols-1 gap-3 items-end',
                editingItem.category === 'TIER' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
              )}
            >
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 whitespace-nowrap">
                  <TiaSangIcon className="w-3.5 h-3.5 shrink-0" flat />
                  <span>Thưởng Tia Sáng:</span>
                </label>
                <div className="relative">
                  <Input
                    type="number"
                    min={0}
                    value={editingItem.rewardLightning ?? 0}
                    onChange={(e) => {
                      const nextLightning = Math.max(0, Number(e.target.value) || 0);
                      setEditingItem((prev) => {
                        if (!prev) return prev;
                        const nextGem = Math.max(0, Number(prev.rewardGem) || 0);
                        return {
                          ...prev,
                          rewardLightning: nextLightning,
                          rewardType:
                            nextLightning > 0 && nextGem > 0
                              ? 'BOTH'
                              : nextLightning > 0
                                ? 'LIGHTNING'
                                : 'GEM',
                          rewardValue: nextLightning + nextGem,
                          rewardAmount: nextLightning + nextGem,
                        };
                      });
                    }}
                    className="h-9 text-xs pr-16"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-amber-600/80 dark:text-amber-400/80 pointer-events-none">
                    Tia Sáng
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 whitespace-nowrap">
                  <NgocIcon className="w-3.5 h-3.5 shrink-0" flat />
                  <span>Thưởng Ngọc:</span>
                </label>
                <div className="relative">
                  <Input
                    type="number"
                    min={0}
                    value={editingItem.rewardGem ?? 0}
                    onChange={(e) => {
                      const nextGem = Math.max(0, Number(e.target.value) || 0);
                      setEditingItem((prev) => {
                        if (!prev) return prev;
                        const nextLightning = Math.max(0, Number(prev.rewardLightning) || 0);
                        return {
                          ...prev,
                          rewardGem: nextGem,
                          rewardType:
                            nextLightning > 0 && nextGem > 0
                              ? 'BOTH'
                              : nextLightning > 0
                                ? 'LIGHTNING'
                                : 'GEM',
                          rewardValue: nextLightning + nextGem,
                          rewardAmount: nextLightning + nextGem,
                        };
                      });
                    }}
                    className="h-9 text-xs pr-12"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-[#0089A7]/80 dark:text-[#5CE1FF]/80 pointer-events-none">
                    Ngọc
                  </span>
                </div>
              </div>

              {editingItem.category === 'TIER' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 whitespace-nowrap">
                    <span>Ngưỡng Tiêu Chí:</span>
                  </label>
                  <Input
                    type="number"
                    min={1}
                    value={editingItem.threshold ?? 1}
                    onChange={(e) =>
                      setEditingItem((prev) =>
                        prev ? { ...prev, threshold: Number(e.target.value) } : prev
                      )
                    }
                    className="h-9 text-xs"
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
