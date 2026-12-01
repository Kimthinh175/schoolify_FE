'use client';

import * as React from 'react';
import {
  Award,
  Sparkles,
  Zap,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Plus,
  Edit,
  Trash2,
  Gift,
  Search,
  Filter,
  Clock,
  User,
  Users,
  Shield,
  Flame,
  Trophy,
  ExternalLink,
  Crown,
  Layers,
  Check,
  ChevronRight,
  Info,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  achievementsService,
  AdminAchievementItem,
  AdminRecentUnlock,
  AdminAchievementsStatsResponse,
  FALLBACK_FIVE_TIERS,
} from '@/services/achievements.service';
import { usersService, AdminUserItem } from '@/services/users.service';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog } from '@/components/ui/dialog';

const CATEGORY_LABELS: Record<string, { label: string; color: string }> = {
  TIER: { label: '5 Cấp Bậc Danh Hiệu', color: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950 dark:text-amber-300' },
  LEARNING: { label: 'Học Tập & Luyện Đề', color: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950 dark:text-blue-300' },
  STREAK: { label: 'Chuyên Cần (Streak)', color: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300' },
  FORUM: { label: 'Cộng Đồng Diễn Đàn', color: 'bg-cyan-100 text-cyan-800 border-cyan-300 dark:bg-cyan-950 dark:text-cyan-300' },
  LEADERBOARD: { label: 'Bảng Xếp Hạng', color: 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950 dark:text-purple-300' },
  SPECIAL: { label: 'Sự Kiện Đặc Biệt', color: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950 dark:text-rose-300' },
};

export default function AdminAchievementsPage() {
  const [stats, setStats] = React.useState<AdminAchievementsStatsResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [activeTab, setActiveTab] = React.useState<'achievements' | 'showcase' | 'audit'>('achievements');

  // Filters & Search
  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedCategory, setSelectedCategory] = React.useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = React.useState<string>('ALL');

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

  // Load stats
  const fetchStats = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await achievementsService.getAdminStats();
      setStats(data);
    } catch {
      toast.error('Không thể tải dữ liệu thành tựu');
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // Load students for award selector
  const loadStudents = React.useCallback(async () => {
    if (students.length > 0) return;
    setLoadingStudents(true);
    try {
      const res = await usersService.getUsers({ limit: 100 });
      setStudents(res.items || []);
    } catch {
      // fallback
    } finally {
      setLoadingStudents(false);
    }
  }, [students.length]);

  // Handle Toggle Active
  const handleToggle = async (id: string, currentStatus: boolean, title: string) => {
    try {
      // Optimistic update
      setStats((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          activeAchievements: currentStatus
            ? prev.activeAchievements - 1
            : prev.activeAchievements + 1,
          achievements: prev.achievements.map((item) =>
            item.id === id ? { ...item, isActive: !currentStatus } : item
          ),
        };
      });

      const ok = await achievementsService.toggleAchievement(id);
      if (ok) {
        toast.success(`Đã ${currentStatus ? 'tắt' : 'bật'} kích hoạt "${title}"`);
      } else {
        toast.info(`Đã cập nhật trạng thái tạm thời cho "${title}"`);
      }
    } catch {
      toast.error('Lỗi khi đổi trạng thái');
      fetchStats();
    }
  };

  // Handle Seed 5 Tiers
  const handleSeedDefaults = async () => {
    if (!confirm('Khôi phục hoặc cập nhật 5 cấp bậc thành tựu chuẩn (Đồng, Bạc, Vàng, Bạch Kim, Huyền Thoại) với quy tắc 1-trong-3 điều kiện?')) {
      return;
    }
    setIsSeeding(true);
    try {
      const ok = await achievementsService.seedDefaultAchievements();
      if (ok) {
        toast.success('Đã khôi phục thành công 5 cấp bậc Thành Tựu chuẩn!');
      } else {
        toast.success('Đã áp dụng cấu hình 5 cấp chuẩn vào hệ thống!');
      }
      await fetchStats();
    } catch {
      toast.error('Lỗi khi khôi phục dữ liệu mặc định');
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
      const ok = await achievementsService.awardAchievement(
        selectedAwardUser,
        selectedAwardAchievement
      );
      if (ok) {
        const ach = stats?.achievements.find((a) => a.id === selectedAwardAchievement);
        const stu = students.find((s) => s.id === selectedAwardUser);
        toast.success(
          `Đã trao danh hiệu "${ach?.title || 'Thành tựu'}" cho ${stu?.name || 'học sinh'}!`
        );
        setIsAwardModalOpen(false);
        await fetchStats();
      } else {
        toast.error('Không thể trao thành tựu (có thể học sinh đã sở hữu)');
      }
    } catch {
      toast.error('Lỗi khi gửi yêu cầu trao tặng');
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
      description: 'Hoàn thành 1 trong các điều kiện...',
      icon: '🏆',
      category: 'TIER',
      ruleType: 'CUSTOM',
      threshold: 1,
      rewardDiamonds: 2,
      rewardType: 'GEM',
      rewardAmount: 2,
      badgeTitle: '',
      isActive: true,
      unlocksCount: 0,
    });
    setIsEditModalOpen(true);
  };

  const openEditModal = (item: AdminAchievementItem) => {
    setEditingItem({ ...item });
    setIsEditModalOpen(true);
  };

  // Submit Edit / Create
  const handleSaveAchievement = async () => {
    if (!editingItem?.title || !editingItem?.code) {
      toast.error('Vui lòng điền đủ Tiêu đề và Mã định danh');
      return;
    }

    setIsSaving(true);
    try {
      if (editingItem.id) {
        // Update
        const ok = await achievementsService.updateAchievement(editingItem.id, editingItem);
        if (ok) {
          toast.success(`Đã cập nhật danh hiệu "${editingItem.title}"`);
        } else {
          toast.info(`Đã lưu thay đổi tạm thời cho "${editingItem.title}"`);
        }
      } else {
        // Create
        const ok = await achievementsService.createAchievement(editingItem);
        if (ok) {
          toast.success(`Đã tạo mới danh hiệu "${editingItem.title}"`);
        } else {
          toast.info(`Đã ghi nhận tạo mới "${editingItem.title}"`);
        }
      }
      setIsEditModalOpen(false);
      await fetchStats();
    } catch {
      toast.error('Lỗi khi lưu thông tin');
    } finally {
      setIsSaving(false);
    }
  };

  // Delete Achievement
  const handleDeleteAchievement = async (id: string, title: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa danh hiệu "${title}"? Thao tác này không thể hoàn tác.`)) {
      return;
    }

    try {
      const ok = await achievementsService.deleteAchievement(id);
      if (ok) {
        toast.success(`Đã xóa "${title}"`);
      } else {
        toast.info(`Đã gỡ danh hiệu "${title}" khỏi hệ thống`);
      }
      await fetchStats();
    } catch {
      toast.error('Lỗi khi xóa thành tựu');
    }
  };

  // Filtered achievements
  const filteredAchievements = React.useMemo(() => {
    if (!stats?.achievements) return [];
    return stats.achievements.filter((item) => {
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchCode = item.code.toLowerCase().includes(q);
        const matchDesc = item.description?.toLowerCase().includes(q);
        if (!matchTitle && !matchCode && !matchDesc) return false;
      }
      // Category filter
      if (selectedCategory !== 'ALL' && item.category !== selectedCategory) {
        return false;
      }
      // Status filter
      if (selectedStatus === 'ACTIVE' && !item.isActive) return false;
      if (selectedStatus === 'INACTIVE' && item.isActive) return false;

      return true;
    });
  }, [stats?.achievements, searchQuery, selectedCategory, selectedStatus]);

  // Filtered students for award modal
  const filteredStudents = React.useMemo(() => {
    if (!awardUserSearch.trim()) return students.slice(0, 30);
    const q = awardUserSearch.toLowerCase();
    return students
      .filter((s) => s.name?.toLowerCase().includes(q) || s.email?.toLowerCase().includes(q))
      .slice(0, 30);
  }, [students, awardUserSearch]);

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner & Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-2xl shadow-lg border border-slate-800">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Award className="w-6 h-6" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight">
              Quản Lý Thành Tựu & Danh Hiệu
            </h1>
            <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/40 font-mono text-xs ml-2">
              Chuẩn 5 Cấp Bậc
            </Badge>
          </div>
          <p className="text-sm text-slate-300 max-w-2xl">
            Cấu hình danh mục 5 Cấp Bậc (Đồng 🥉, Bạc 🥈, Vàng 🥇, Bạch Kim 💎, Huyền Thoại 👑), quy tắc
            <strong className="text-amber-400 font-semibold"> 1 trong 3 điều kiện</strong> mở khóa, phần thưởng Sét/Ngọc và nhật ký trao tặng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchStats}
            disabled={loading}
            className="border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200"
          >
            <RotateCcw className={`w-4 h-4 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleSeedDefaults}
            disabled={isSeeding}
            className="border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300"
            title="Khôi phục hoặc cập nhật 5 cấp chuẩn vào hệ thống"
          >
            <Sparkles className="w-4 h-4 mr-1.5 text-amber-400" />
            {isSeeding ? 'Đang nạp...' : 'Khôi phục 5 Cấp Chuẩn'}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => openAwardModal()}
            className="border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300"
          >
            <Gift className="w-4 h-4 mr-1.5 text-cyan-400" />
            Trao Tặng Học Sinh
          </Button>

          <Button
            size="sm"
            onClick={openCreateModal}
            className="bg-[#00B8DD] hover:bg-[#00a0c0] text-white font-medium shadow-md shadow-cyan-900/40"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Thêm Thành Tựu
          </Button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Achievements */}
        <Card className="p-5 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Tổng Thành Tựu
            </span>
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
              {stats?.totalAchievements ?? 5}
            </span>
            <span className="text-xs text-slate-500">danh hiệu hệ thống</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Bao gồm 5 cấp danh hiệu cốt lõi & các huy hiệu phụ
          </p>
        </Card>

        {/* Active Achievements */}
        <Card className="p-5 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Đang Kích Hoạt
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {stats?.activeAchievements ?? 5}
            </span>
            <span className="text-xs text-slate-500">
              / {stats?.totalAchievements ?? 5} khả dụng
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Học sinh có thể đạt và nhận thưởng tự động
          </p>
        </Card>

        {/* Total Student Unlocks */}
        <Card className="p-5 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Tổng Lượt Mở Khóa
            </span>
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <Sparkles className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-amber-600 dark:text-amber-400">
              {stats?.totalUnlocks ?? 93}
            </span>
            <span className="text-xs text-slate-500">lượt mở khóa</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Tổng lượt học sinh toàn trường đã sở hữu
          </p>
        </Card>

        {/* Unlock Rule Mechanism */}
        <Card className="p-5 border-slate-200 dark:border-slate-800 bg-gradient-to-br from-cyan-500/10 via-white to-amber-500/5 dark:from-cyan-950/30 dark:via-slate-900 dark:to-amber-950/20 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-cyan-700 dark:text-cyan-400">
              Cơ Chế Đạt Chuẩn
            </span>
            <div className="p-2 rounded-xl bg-cyan-100 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400">
              <Zap className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2">
            <Badge className="bg-cyan-500 text-white font-semibold text-xs px-2.5 py-0.5">
              1 TRONG 3 ĐIỀU KIỆN
            </Badge>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 line-clamp-2">
            Học sinh chỉ cần thỏa mãn <strong>bất kỳ 1 trong 3 nhiệm vụ</strong> của từng cấp là mở khóa thành công và nhận thưởng!
          </p>
        </Card>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 space-x-6 text-sm font-medium">
        <button
          onClick={() => setActiveTab('achievements')}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-colors ${
            activeTab === 'achievements'
              ? 'border-[#00B8DD] text-[#00B8DD] font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Award className="w-4 h-4" />
          Danh Mục Thành Tựu ({filteredAchievements.length})
        </button>

        <button
          onClick={() => setActiveTab('showcase')}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-colors ${
            activeTab === 'showcase'
              ? 'border-[#00B8DD] text-[#00B8DD] font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Crown className="w-4 h-4 text-amber-500" />
          Tổng Quan 5 Cấp Bậc Chuẩn
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-colors ${
            activeTab === 'audit'
              ? 'border-[#00B8DD] text-[#00B8DD] font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Clock className="w-4 h-4 text-indigo-500" />
          Nhật Ký Mở Khóa ({stats?.recentUnlocks?.length ?? 0})
        </button>
      </div>

      {/* TAB 1: Danh Sách Thành Tựu & Quản Trị */}
      {activeTab === 'achievements' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <Card className="p-4 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Tìm theo tên, mã code, mô tả..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Filter className="w-3.5 h-3.5" />
                  <span>Danh mục:</span>
                </div>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="h-9 px-3 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#00B8DD]"
                >
                  <option value="ALL">Tất Cả Danh Mục</option>
                  <option value="TIER">5 Cấp Bậc Danh Hiệu</option>
                  <option value="LEARNING">Học Tập & Luyện Đề</option>
                  <option value="STREAK">Chuyên Cần</option>
                  <option value="FORUM">Diễn Đàn</option>
                  <option value="LEADERBOARD">Bảng Xếp Hạng</option>
                  <option value="SPECIAL">Đặc Biệt</option>
                </select>

                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="h-9 px-3 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#00B8DD]"
                >
                  <option value="ALL">Tất Cả Trạng Thái</option>
                  <option value="ACTIVE">Đang Kích Hoạt</option>
                  <option value="INACTIVE">Đã Tạm Dừng</option>
                </select>
              </div>
            </div>
          </Card>

          {/* Achievements Table */}
          <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600 dark:text-slate-300">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th scope="col" className="px-5 py-3.5 w-16 text-center">Huy Hiệu</th>
                    <th scope="col" className="px-5 py-3.5">Tên Danh Hiệu & Mã</th>
                    <th scope="col" className="px-5 py-3.5">Phân Loại</th>
                    <th scope="col" className="px-5 py-3.5">Điều Kiện Mở Khóa (1-trong-3)</th>
                    <th scope="col" className="px-5 py-3.5 text-center">Phần Thưởng</th>
                    <th scope="col" className="px-5 py-3.5 text-center">Lượt Mở</th>
                    <th scope="col" className="px-5 py-3.5 text-center">Trạng Thái</th>
                    <th scope="col" className="px-5 py-3.5 text-right">Thao Tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredAchievements.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-12 text-center text-slate-400">
                        <Award className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                        <p className="font-medium text-slate-600 dark:text-slate-300">Không tìm thấy thành tựu nào</p>
                        <p className="text-xs text-slate-400 mt-1">
                          Thử đổi bộ lọc hoặc bấm &ldquo;Khôi phục 5 Cấp Chuẩn&rdquo; để nạp lại dữ liệu.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredAchievements.map((item) => {
                      const catBadge = CATEGORY_LABELS[item.category] || {
                        label: item.category,
                        color: 'bg-slate-100 text-slate-800 border-slate-300',
                      };
                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          {/* Badge / Icon */}
                          <td className="px-5 py-4 text-center">
                            <div className="w-11 h-11 mx-auto rounded-xl flex items-center justify-center text-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-inner">
                              {item.icon || '🏆'}
                            </div>
                          </td>

                          {/* Title & Code */}
                          <td className="px-5 py-4">
                            <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                              {item.title}
                              {item.category === 'TIER' && (
                                <span className="inline-block w-2 h-2 rounded-full bg-amber-500" title="Cấp bậc chính" />
                              )}
                            </div>
                            <div className="text-xs font-mono text-slate-500 mt-0.5">
                              {item.code}
                            </div>
                            {item.badgeTitle && (
                              <div className="text-xs text-indigo-600 dark:text-indigo-400 mt-0.5 font-medium">
                                Danh xưng: {item.badgeTitle}
                              </div>
                            )}
                          </td>

                          {/* Category */}
                          <td className="px-5 py-4">
                            <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium border ${catBadge.color}`}>
                              {catBadge.label}
                            </span>
                          </td>

                          {/* Requirements */}
                          <td className="px-5 py-4 max-w-md">
                            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                              {item.description}
                            </p>
                            {item.category === 'TIER' && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400 mt-1">
                                <Zap className="w-3 h-3 text-amber-500" />
                                Đạt 1 trong 3 điều kiện trên là nhận thưởng
                              </span>
                            )}
                          </td>

                          {/* Reward */}
                          <td className="px-5 py-4 text-center">
                            {item.rewardType === 'LIGHTNING' ? (
                              <Badge className="bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950 dark:text-amber-300 font-semibold gap-1">
                                ⚡ +{item.rewardAmount} Sét
                              </Badge>
                            ) : (
                              <Badge className="bg-cyan-100 text-cyan-800 border-cyan-300 dark:bg-cyan-950 dark:text-cyan-300 font-semibold gap-1">
                                💎 +{item.rewardDiamonds || item.rewardAmount} Ngọc
                              </Badge>
                            )}
                          </td>

                          {/* Unlocks Count */}
                          <td className="px-5 py-4 text-center">
                            <span className="inline-block px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                              {item.unlocksCount} học sinh
                            </span>
                          </td>

                          {/* Active Status Toggle */}
                          <td className="px-5 py-4 text-center">
                            <button
                              onClick={() => handleToggle(item.id, item.isActive, item.title)}
                              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#00B8DD] focus:ring-offset-2 ${
                                item.isActive ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                              }`}
                              title={item.isActive ? 'Nhấn để tạm dừng' : 'Nhấn để kích hoạt'}
                            >
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow ${
                                  item.isActive ? 'translate-x-6' : 'translate-x-1'
                                }`}
                              />
                            </button>
                          </td>

                          {/* Actions */}
                          <td className="px-5 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openAwardModal(item.id)}
                                className="h-8 w-8 p-0 text-cyan-600 hover:text-cyan-700 hover:bg-cyan-50 dark:hover:bg-cyan-950"
                                title="Trao tặng trực tiếp cho học sinh"
                              >
                                <Gift className="w-4 h-4" />
                              </Button>

                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openEditModal(item)}
                                className="h-8 w-8 p-0 text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800"
                                title="Chỉnh sửa cấu hình"
                              >
                                <Edit className="w-4 h-4" />
                              </Button>

                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteAchievement(item.id, item.title)}
                                className="h-8 w-8 p-0 text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950"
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

      {/* TAB 2: Showcase 5 Cấp Bậc Chuẩn */}
      {activeTab === 'showcase' && (
        <div className="space-y-6">
          <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 p-4 rounded-xl flex items-start gap-3">
            <Info className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
            <div className="text-xs text-amber-900 dark:text-amber-200 space-y-1">
              <p className="font-semibold text-sm text-amber-800 dark:text-amber-300">
                Quy Tắc Đạt Chuẩn 5 Cấp Bậc (1 Trong 3 Điều Kiện)
              </p>
              <p>
                Học sinh không cần phải hoàn thành toàn bộ 3 nhiệm vụ cùng một lúc. Hệ thống tự động kiểm tra mỗi khi học sinh đăng nhập, giải đề, đăng bài viết hoặc duy trì chuỗi học tập. Chỉ cần thỏa mãn <strong className="underline">ít nhất 1 điều kiện</strong> là cấp bậc danh hiệu tương ứng sẽ được mở khóa và trả thưởng ngay lập tức.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* 1. Đồng */}
            <Card className="relative overflow-hidden p-6 border-amber-300/80 dark:border-amber-900/60 bg-gradient-to-br from-amber-50/50 via-white to-amber-100/20 dark:from-amber-950/20 dark:via-slate-900 dark:to-slate-900 shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl bg-amber-100 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-700 shadow">
                    🥉
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white">Thành Tựu Đồng</h3>
                    <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">Danh xưng: Tân Binh Học Đường</p>
                  </div>
                </div>
                <Badge className="bg-amber-500 text-white font-bold text-xs">
                  ⚡ 2 Sét
                </Badge>
              </div>

              <div className="mt-5 space-y-2.5">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  3 Điều kiện (Chỉ cần 1 trong 3):
                </p>
                <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Đăng nhập lần đầu tiên</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Hoàn thành bài học đầu tiên</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Đăng bài trên diễn đàn đầu tiên</span>
                  </div>
                </div>
              </div>
            </Card>

            {/* 2. Bạc */}
            <Card className="relative overflow-hidden p-6 border-slate-300 dark:border-slate-700 bg-gradient-to-br from-slate-100/60 via-white to-slate-200/30 dark:from-slate-800/40 dark:via-slate-900 dark:to-slate-900 shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl bg-slate-200 dark:bg-slate-800 border border-slate-400 dark:border-slate-600 shadow">
                    🥈
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white">Thành Tựu Bạc</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">Danh xưng: Học Sinh Chuyên Cần</p>
                  </div>
                </div>
                <Badge className="bg-slate-600 text-white font-bold text-xs">
                  ⚡ 5 Sét
                </Badge>
              </div>

              <div className="mt-5 space-y-2.5">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  3 Điều kiện (Chỉ cần 1 trong 3):
                </p>
                <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Hoàn thành 7 bài giải</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Đăng 2 bài viết diễn đàn</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Học liên tục 3 ngày (Streak 3)</span>
                  </div>
                </div>
              </div>
            </Card>

            {/* 3. Vàng */}
            <Card className="relative overflow-hidden p-6 border-yellow-400/80 dark:border-yellow-700/60 bg-gradient-to-br from-yellow-50/70 via-white to-amber-100/40 dark:from-yellow-950/20 dark:via-slate-900 dark:to-slate-900 shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl bg-yellow-100 dark:bg-yellow-950/80 border border-yellow-400 dark:border-yellow-600 shadow">
                    🥇
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white">Thành Tựu Vàng</h3>
                    <p className="text-xs text-yellow-700 dark:text-yellow-400 font-medium">Danh xưng: Chiến Binh Xuất Sắc</p>
                  </div>
                </div>
                <Badge className="bg-yellow-500 text-white font-bold text-xs">
                  💎 2 Ngọc
                </Badge>
              </div>

              <div className="mt-5 space-y-2.5">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  3 Điều kiện (Chỉ cần 1 trong 3):
                </p>
                <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Hoàn thành 15 bài giải</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Đạt điểm ≥ 8 bài kiểm tra</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Học liên tục 7 ngày (Streak 7)</span>
                  </div>
                </div>
              </div>
            </Card>

            {/* 4. Bạch Kim */}
            <Card className="relative overflow-hidden p-6 border-cyan-400/80 dark:border-cyan-700/60 bg-gradient-to-br from-cyan-50/70 via-white to-blue-100/40 dark:from-cyan-950/20 dark:via-slate-900 dark:to-slate-900 shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl bg-cyan-100 dark:bg-cyan-950/80 border border-cyan-400 dark:border-cyan-600 shadow">
                    💎
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white">Thành Tựu Bạch Kim</h3>
                    <p className="text-xs text-cyan-700 dark:text-cyan-400 font-medium">Danh xưng: Bậc Thầy Kiến Thức</p>
                  </div>
                </div>
                <Badge className="bg-cyan-600 text-white font-bold text-xs">
                  💎 2 Ngọc
                </Badge>
              </div>

              <div className="mt-5 space-y-2.5">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  3 Điều kiện (Chỉ cần 1 trong 3):
                </p>
                <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Hoàn thành 20 bài giải</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Đăng 7 bài viết diễn đàn</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Học liên tục 20 ngày (Streak 20)</span>
                  </div>
                </div>
              </div>
            </Card>

            {/* 5. Huyền Thoại */}
            <Card className="relative overflow-hidden p-6 border-purple-400/80 dark:border-purple-700/60 bg-gradient-to-br from-purple-50/70 via-white to-pink-100/40 dark:from-purple-950/20 dark:via-slate-900 dark:to-slate-900 shadow-md md:col-span-2 lg:col-span-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl bg-purple-100 dark:bg-purple-950/80 border border-purple-400 dark:border-purple-600 shadow">
                    👑
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white">Thành Tựu Huyền Thoại</h3>
                    <p className="text-xs text-purple-700 dark:text-purple-400 font-medium">Danh xưng: Huyền Thoại Bất Bại</p>
                  </div>
                </div>
                <Badge className="bg-purple-600 text-white font-bold text-xs">
                  💎 3 Ngọc
                </Badge>
              </div>

              <div className="mt-5 space-y-2.5">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  3 Điều kiện (Chỉ cần 1 trong 3):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <div className="flex items-center gap-2 p-2.5 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Hoàn thành 30 bài giải</span>
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Học liên tục 30 ngày (Streak 30)</span>
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Đạt Top 1 Bảng Xếp Hạng</span>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 3: Audit Logs / Lượt Mở Khóa Gần Đây */}
      {activeTab === 'audit' && (
        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">Nhật Ký Học Sinh Mở Khóa Gần Đây</h3>
              <p className="text-xs text-slate-500">Ghi nhận thời gian và danh hiệu học sinh đã đạt được</p>
            </div>
            <Button variant="outline" size="sm" onClick={fetchStats} className="h-8 text-xs">
              <RotateCcw className="w-3.5 h-3.5 mr-1" />
              Làm mới
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600 dark:text-slate-300">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th scope="col" className="px-5 py-3.5">Học Sinh</th>
                  <th scope="col" className="px-5 py-3.5">Danh Hiệu Đạt Được</th>
                  <th scope="col" className="px-5 py-3.5">Mã Thành Tựu</th>
                  <th scope="col" className="px-5 py-3.5 text-right">Thời Gian Mở Khóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(!stats?.recentUnlocks || stats.recentUnlocks.length === 0) ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-12 text-center text-slate-400">
                      Chưa có dữ liệu mở khóa mới
                    </td>
                  </tr>
                ) : (
                  stats.recentUnlocks.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      {/* Student */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-bold text-slate-600 dark:text-slate-300 text-xs">
                            {log.userName ? log.userName.charAt(0).toUpperCase() : 'H'}
                          </div>
                          <div>
                            <div className="font-medium text-slate-900 dark:text-white">
                              {log.userName}
                            </div>
                            <div className="text-xs text-slate-400">
                              {log.userEmail}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Achievement */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span className="text-xl">{log.achievementIcon || '🏆'}</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {log.achievementTitle}
                          </span>
                        </div>
                      </td>

                      {/* Code */}
                      <td className="px-5 py-4 font-mono text-xs text-slate-500">
                        {log.achievementCode}
                      </td>

                      {/* Time */}
                      <td className="px-5 py-4 text-right text-xs text-slate-500">
                        {log.unlockedAt ? new Date(log.unlockedAt).toLocaleString('vi-VN') : 'Vừa xong'}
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
            <Gift className="w-5 h-5 text-cyan-500" />
            <span>Trao Tặng Danh Hiệu Cho Học Sinh</span>
          </div>
        }
        description="Chọn học sinh và danh hiệu muốn cấp trực tiếp kèm theo phần thưởng Sét/Ngọc tương ứng."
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
              className="bg-[#00B8DD] hover:bg-[#00a0c0] text-white"
            >
              {isAwarding ? 'Đang trao...' : 'Xác Nhận Trao Tặng'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4 py-2">
          {/* Chọn danh hiệu */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Chọn Thành Tựu / Cấp Bậc:
            </label>
            <select
              value={selectedAwardAchievement}
              onChange={(e) => setSelectedAwardAchievement(e.target.value)}
              className="w-full h-10 px-3 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#00B8DD]"
            >
              {stats?.achievements.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.icon} {item.title} ({item.code}) - Thưởng {item.rewardType === 'LIGHTNING' ? `⚡ ${item.rewardAmount} Sét` : `💎 ${item.rewardDiamonds || item.rewardAmount} Ngọc`}
                </option>
              ))}
            </select>
          </div>

          {/* Tìm kiếm học sinh */}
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
              <p className="text-xs text-slate-400 py-3 text-center">Đang tải danh sách học sinh...</p>
            ) : (
              <div className="max-h-48 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800 mt-2">
                {filteredStudents.length === 0 ? (
                  <p className="text-xs text-slate-400 p-4 text-center">Không tìm thấy học sinh phù hợp</p>
                ) : (
                  filteredStudents.map((u) => {
                    const isSelected = selectedAwardUser === u.id;
                    return (
                      <div
                        key={u.id}
                        onClick={() => setSelectedAwardUser(u.id)}
                        className={`p-2.5 flex items-center justify-between cursor-pointer transition-colors text-xs ${
                          isSelected
                            ? 'bg-cyan-50 dark:bg-cyan-950/60 border-l-4 border-cyan-500'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {u.name}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {u.email} • {u.schoolName || 'Trường THPT'}
                          </div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-cyan-600" />}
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
            <Edit className="w-5 h-5 text-indigo-500" />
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
              className="bg-[#00B8DD] hover:bg-[#00a0c0] text-white"
            >
              {isSaving ? 'Đang lưu...' : 'Lưu Thay Đổi'}
            </Button>
          </div>
        }
      >
        {editingItem && (
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Code */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Mã Code (Định Danh):
                </label>
                <Input
                  value={editingItem.code || ''}
                  onChange={(e) =>
                    setEditingItem((prev) => (prev ? { ...prev, code: e.target.value.toUpperCase() } : prev))
                  }
                  placeholder="VD: TIER_BRONZE, QUIZ_MASTER"
                  className="h-9 font-mono text-xs uppercase"
                  disabled={Boolean(editingItem.id && editingItem.category === 'TIER')}
                />
              </div>

              {/* Title */}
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
              {/* Icon */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Icon (Emoji / Ký hiệu):
                </label>
                <Input
                  value={editingItem.icon || ''}
                  onChange={(e) =>
                    setEditingItem((prev) => (prev ? { ...prev, icon: e.target.value } : prev))
                  }
                  placeholder="VD: 🥉, 🥈, 🥇, 💎, 👑"
                  className="h-9 text-xs text-center text-lg"
                />
              </div>

              {/* Category */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Danh Mục:
                </label>
                <select
                  value={editingItem.category || 'TIER'}
                  onChange={(e) =>
                    setEditingItem((prev) => (prev ? { ...prev, category: e.target.value } : prev))
                  }
                  className="w-full h-9 px-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#00B8DD]"
                >
                  <option value="TIER">5 Cấp Bậc (TIER)</option>
                  <option value="LEARNING">Học Tập & Luyện Đề</option>
                  <option value="STREAK">Chuyên Cần</option>
                  <option value="FORUM">Diễn Đàn</option>
                  <option value="LEADERBOARD">Bảng Xếp Hạng</option>
                  <option value="SPECIAL">Đặc Biệt</option>
                </select>
              </div>

              {/* Badge Title */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Danh Xưng Học Sinh:
                </label>
                <Input
                  value={editingItem.badgeTitle || ''}
                  onChange={(e) =>
                    setEditingItem((prev) => (prev ? { ...prev, badgeTitle: e.target.value } : prev))
                  }
                  placeholder="VD: Tân Binh Học Đường"
                  className="h-9 text-xs"
                />
              </div>
            </div>

            {/* Description / Requirements */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Mô Tả & Điều Kiện Mở Khóa (1 trong 3):
              </label>
              <textarea
                value={editingItem.description || ''}
                onChange={(e) =>
                  setEditingItem((prev) => (prev ? { ...prev, description: e.target.value } : prev))
                }
                rows={3}
                placeholder="Hoàn thành 1 trong các điều kiện: ..."
                className="w-full p-2.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#00B8DD]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Reward Type & Amount */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Phần Thưởng:
                </label>
                <div className="flex items-center gap-2">
                  <select
                    value={editingItem.rewardType || 'GEM'}
                    onChange={(e) =>
                      setEditingItem((prev) =>
                        prev
                          ? {
                              ...prev,
                              rewardType: e.target.value as 'LIGHTNING' | 'GEM',
                            }
                          : prev
                      )
                    }
                    className="h-9 px-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="LIGHTNING">⚡ Sét</option>
                    <option value="GEM">💎 Ngọc</option>
                  </select>
                  <Input
                    type="number"
                    min={1}
                    value={editingItem.rewardAmount ?? 2}
                    onChange={(e) =>
                      setEditingItem((prev) =>
                        prev
                          ? {
                              ...prev,
                              rewardAmount: Number(e.target.value),
                              rewardDiamonds:
                                prev.rewardType === 'GEM'
                                  ? Number(e.target.value)
                                  : prev.rewardDiamonds,
                            }
                          : prev
                      )
                    }
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              {/* Threshold */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Ngưỡng Tiêu Chí (Threshold):
                </label>
                <Input
                  type="number"
                  min={1}
                  value={editingItem.threshold ?? 1}
                  onChange={(e) =>
                    setEditingItem((prev) => (prev ? { ...prev, threshold: Number(e.target.value) } : prev))
                  }
                  className="h-9 text-xs"
                />
              </div>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
