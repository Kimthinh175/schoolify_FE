export interface AchievementTask {
  id: string;
  label: string;
  current: number;
  target: number;
  completed: boolean;
}

export interface AchievementItem {
  id: string;
  code: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  ruleType: string;
  threshold: number;
  badgeTitle?: string | null;
  rewardType: 'LIGHTNING' | 'GEM';
  rewardAmount: number;
  rewardDiamonds: number;
  progress: number;
  completedTasksCount?: number;
  totalTasksCount?: number;
  tasks?: AchievementTask[];
  unlocked: boolean;
  unlockedAt: string | null;
  order?: number;
}

export interface AchievementSummary {
  total: number;
  unlockedCount: number;
  totalRewardDiamonds: number;
  totalRewardLightning: number;
  highestTitle?: string | null;
}

export interface AchievementsResponse {
  items: AchievementItem[];
  summary: AchievementSummary;
}

export const FALLBACK_FIVE_TIERS: AchievementItem[] = [
  {
    id: 'tier-bronze',
    code: 'TIER_BRONZE',
    title: 'Thành Tựu Đồng',
    description: 'Hoàn thành 1 trong các điều kiện: Đăng nhập lần đầu, hoặc Hoàn thành bài học đầu tiên, hoặc Đăng bài viết diễn đàn đầu tiên.',
    icon: '🥉',
    category: 'TIER',
    ruleType: 'TIER_BRONZE',
    threshold: 1,
    badgeTitle: 'Tân Binh Học Đường',
    rewardType: 'LIGHTNING',
    rewardAmount: 2,
    rewardDiamonds: 0,
    progress: 100,
    completedTasksCount: 1,
    totalTasksCount: 1,
    unlocked: true,
    unlockedAt: new Date().toISOString(),
    tasks: [
      { id: 'LOGIN', label: 'Đăng nhập lần đầu', current: 1, target: 1, completed: true },
      { id: 'LESSON', label: 'Hoàn thành bài học đầu tiên', current: 1, target: 1, completed: true },
      { id: 'FORUM_POST', label: 'Đăng bài trên diễn đàn đầu tiên', current: 1, target: 1, completed: true },
    ],
  },
  {
    id: 'tier-silver',
    code: 'TIER_SILVER',
    title: 'Thành Tựu Bạc',
    description: 'Hoàn thành 1 trong các điều kiện: Hoàn thành 7 bài giải, hoặc Đăng 2 bài viết diễn đàn, hoặc Học liên tục 3 ngày.',
    icon: '🥈',
    category: 'TIER',
    ruleType: 'TIER_SILVER',
    threshold: 1,
    badgeTitle: 'Học Sinh Chuyên Cần',
    rewardType: 'LIGHTNING',
    rewardAmount: 5,
    rewardDiamonds: 0,
    progress: 100,
    completedTasksCount: 2,
    totalTasksCount: 1,
    unlocked: true,
    unlockedAt: new Date().toISOString(),
    tasks: [
      { id: 'SOLUTIONS', label: 'Hoàn thành 7 bài giải', current: 7, target: 7, completed: true },
      { id: 'FORUM_POSTS', label: 'Đăng 2 bài viết diễn đàn', current: 2, target: 2, completed: true },
      { id: 'STREAK', label: 'Học liên tục 3 ngày', current: 2, target: 3, completed: false },
    ],
  },
  {
    id: 'tier-gold',
    code: 'TIER_GOLD',
    title: 'Thành Tựu Vàng',
    description: 'Hoàn thành 1 trong các điều kiện: Hoàn thành 15 bài giải, hoặc Đạt điểm ≥ 8 bài kiểm tra, hoặc Học liên tục 7 ngày.',
    icon: '🥇',
    category: 'TIER',
    ruleType: 'TIER_GOLD',
    threshold: 1,
    badgeTitle: 'Chiến Binh Xuất Sắc',
    rewardType: 'GEM',
    rewardAmount: 2,
    rewardDiamonds: 2,
    progress: 100,
    completedTasksCount: 1,
    totalTasksCount: 1,
    unlocked: true,
    unlockedAt: new Date().toISOString(),
    tasks: [
      { id: 'SOLUTIONS', label: 'Hoàn thành 15 bài giải', current: 8, target: 15, completed: false },
      { id: 'HIGH_SCORE_8', label: 'Đạt điểm ≥ 8 bài kiểm tra', current: 1, target: 1, completed: true },
      { id: 'STREAK', label: 'Học liên tục 7 ngày', current: 2, target: 7, completed: false },
    ],
  },
  {
    id: 'tier-platinum',
    code: 'TIER_PLATINUM',
    title: 'Thành Tựu Bạch Kim',
    description: 'Hoàn thành 1 trong các điều kiện: Hoàn thành 20 bài giải, hoặc Đăng 7 bài viết diễn đàn, hoặc Học liên tục 20 ngày.',
    icon: '💠',
    category: 'TIER',
    ruleType: 'TIER_PLATINUM',
    threshold: 1,
    badgeTitle: 'Bậc Thầy Tri Thức',
    rewardType: 'GEM',
    rewardAmount: 2,
    rewardDiamonds: 2,
    progress: 40,
    completedTasksCount: 0,
    totalTasksCount: 1,
    unlocked: false,
    unlockedAt: null,
    tasks: [
      { id: 'SOLUTIONS', label: 'Hoàn thành 20 bài giải', current: 8, target: 20, completed: false },
      { id: 'FORUM_POSTS', label: 'Đăng 7 bài viết diễn đàn', current: 2, target: 7, completed: false },
      { id: 'STREAK', label: 'Học liên tục 20 ngày', current: 2, target: 20, completed: false },
    ],
  },
  {
    id: 'tier-legendary',
    code: 'TIER_LEGENDARY',
    title: 'Thành Tựu Huyền Thoại',
    description: 'Hoàn thành 1 trong các điều kiện: Hoàn thành 30 bài giải, hoặc Học liên tục 30 ngày, hoặc Đạt Top 1 bảng xếp hạng đầu tiên.',
    icon: '👑',
    category: 'TIER',
    ruleType: 'TIER_LEGENDARY',
    threshold: 1,
    badgeTitle: 'Huyền Thoại Schoolify',
    rewardType: 'GEM',
    rewardAmount: 3,
    rewardDiamonds: 3,
    progress: 27,
    completedTasksCount: 0,
    totalTasksCount: 1,
    unlocked: false,
    unlockedAt: null,
    tasks: [
      { id: 'SOLUTIONS', label: 'Hoàn thành 30 bài giải', current: 8, target: 30, completed: false },
      { id: 'STREAK', label: 'Học liên tục 30 ngày', current: 2, target: 30, completed: false },
      { id: 'TOP1_LEADERBOARD', label: 'Đạt Top 1 bảng xếp hạng đầu tiên', current: 0, target: 1, completed: false },
    ],
  },
];

export const achievementsService = {
  async getMyAchievements(): Promise<AchievementsResponse> {
    try {
      const res = await fetch('/api/v1/achievements/me', {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.data?.items?.length) return json.data;
      }
    } catch {
      // fallback to public catalog
    }

    try {
      const res = await fetch('/api/v1/achievements', {
        method: 'GET',
        cache: 'no-store',
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.data?.items?.length) return json.data;
      }
    } catch {
      // ignore
    }

    return {
      items: FALLBACK_FIVE_TIERS,
      summary: {
        total: FALLBACK_FIVE_TIERS.length,
        unlockedCount: FALLBACK_FIVE_TIERS.filter((i) => i.unlocked).length,
        totalRewardDiamonds: 0,
        totalRewardLightning: 2,
        highestTitle: 'Tân Binh Học Đường',
      },
    };
  },
};
