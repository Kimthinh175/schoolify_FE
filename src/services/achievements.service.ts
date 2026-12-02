import { toast } from 'sonner';
import { useAuthStore } from '@/store/auth.store';
import { useNotificationsStore } from '@/store/notifications.store';

export interface AchievementTask {
  id: string;
  label: string;
  current?: number;
  target: number;
  completed?: boolean;
}

export interface AchievementRuleDefinition {
  code: string;
  label: string;
  descriptionTemplate: string;
  unit: string;
  defaultCategory: string;
  triggerEvent: string;
  triggerEndpoint: string;
  isManualOnly?: boolean;
}

export interface AchievementCategoryDefinition {
  code: string;
  label: string;
  isPrimary?: boolean;
}

export interface AchievementRuleCatalogResponse {
  rules: AchievementRuleDefinition[];
  categories: AchievementCategoryDefinition[];
  rewardTypes: Array<{ code: string; label: string }>;
}

export interface UnlockedAchievementPayload {
  id?: string;
  code?: string;
  title?: string;
  icon?: string;
  badgeTitle?: string | null;
  rewardLightning?: number;
  rewardGem?: number;
}

export type AchievementRewardType = 'LIGHTNING' | 'GEM' | 'BOTH';

export interface AchievementConditionInput {
  ruleType: string;
  threshold: number;
  label?: string;
}

export interface AchievementItem {
  id: string;
  code: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  ruleType: string;
  effectiveRuleType?: string;
  ruleLabel?: string;
  conditions?: AchievementConditionInput[];
  threshold: number;
  currentProgress?: number;
  badgeTitle?: string | null;
  rewardType: AchievementRewardType;
  rewardValue: number;
  rewardAmount: number;
  rewardLightning?: number;
  rewardGem?: number;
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
  newlyUnlocked?: UnlockedAchievementPayload[];
}

export interface AdminAchievementItem {
  id: string;
  code: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  ruleType: string;
  effectiveRuleType?: string;
  ruleLabel?: string;
  conditions?: AchievementConditionInput[];
  threshold: number;
  rewardType: AchievementRewardType;
  rewardValue: number;
  rewardAmount: number;
  rewardLightning?: number;
  rewardGem?: number;
  badgeTitle?: string | null;
  tasks?: AchievementTask[];
  isActive: boolean;
  unlocksCount: number;
  createdAt: string;
  order?: number;
}

export interface AdminRecentUnlock {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userAvatar?: string | null;
  achievementId: string;
  achievementTitle: string;
  achievementIcon: string;
  achievementCode: string;
  unlockedAt: string;
}

export interface AdminAchievementsStatsResponse {
  achievements: AdminAchievementItem[];
  totalAchievements: number;
  activeAchievements: number;
  totalUnlocks: number;
  recentUnlocks: AdminRecentUnlock[];
}

export interface SaveAchievementPayload {
  code?: string;
  title?: string;
  description?: string;
  icon?: string;
  category?: string;
  ruleType?: string;
  threshold?: number;
  conditions?: AchievementConditionInput[];
  rewardType?: AchievementRewardType;
  rewardValue?: number;
  rewardAmount?: number;
  rewardLightning?: number;
  rewardGem?: number;
  badgeTitle?: string | null;
  isActive?: boolean;
}

export function getAchievementRewards(item: {
  rewardType?: string;
  rewardValue?: number;
  rewardAmount?: number;
  rewardLightning?: number;
  rewardGem?: number;
}): { lightning: number; gem: number } {
  if (typeof item.rewardLightning === 'number' || typeof item.rewardGem === 'number') {
    return {
      lightning: Math.max(0, Number(item.rewardLightning) || 0),
      gem: Math.max(0, Number(item.rewardGem) || 0),
    };
  }
  const type = String(item.rewardType || 'GEM').toUpperCase();
  const bothMatch = /^BOTH:L(\d+):G(\d+)$/.exec(type);
  if (bothMatch) {
    return {
      lightning: Math.max(0, Number(bothMatch[1]) || 0),
      gem: Math.max(0, Number(bothMatch[2]) || 0),
    };
  }
  const val = Math.max(0, Number(item.rewardValue ?? item.rewardAmount ?? 0) || 0);
  if (type === 'LIGHTNING') {
    return { lightning: val, gem: 0 };
  }
  return { lightning: 0, gem: val };
}

export function formatAchievementRewardText(item: {
  rewardType?: string;
  rewardValue?: number;
  rewardAmount?: number;
  rewardLightning?: number;
  rewardGem?: number;
}): string {
  const { lightning, gem } = getAchievementRewards(item);
  const parts: string[] = [];
  if (lightning > 0) parts.push(`+${lightning} Tia Sáng`);
  if (gem > 0) parts.push(`+${gem} Ngọc`);
  return parts.length > 0 ? parts.join(' & ') : '0 thưởng';
}

function getAuthHeaders(includeJson = false): Record<string, string> {
  const headers: Record<string, string> = {};
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }

  let token = '';
  let userId = '';

  try {
    const authState = useAuthStore.getState();
    token = authState?.token || '';
    userId = authState?.user?.id || '';
  } catch {
    // fallback to localStorage below
  }

  if ((!token || !userId) && typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem('schoolify-auth-storage');
      if (raw) {
        const parsed = JSON.parse(raw);
        const state = parsed?.state || {};
        if (!token && state.token) token = String(state.token);
        if (!userId && state.user?.id) userId = String(state.user.id);
      }
    } catch {
      // ignore storage error
    }
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (userId) {
    headers['x-user-id'] = userId;
  }

  return headers;
}

async function parseErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const json = await res.json();
    if (typeof json?.message === 'string' && json.message.trim()) {
      return json.message;
    }
    if (Array.isArray(json?.message) && json.message.length > 0) {
      return String(json.message[0]);
    }
  } catch {
    // ignore json parse error
  }
  return fallback;
}

export function notifyUnlockedAchievements(
  unlocked?: UnlockedAchievementPayload[] | null
) {
  if (typeof window === 'undefined' || !Array.isArray(unlocked) || unlocked.length === 0) {
    return;
  }
  window.dispatchEvent(
    new CustomEvent('tokens-updated', { detail: { refreshFromBackend: true } })
  );
  useNotificationsStore.getState().syncFromBackend().catch(() => {});

  for (const ach of unlocked) {
    const parts: string[] = [];
    if ((ach.rewardLightning || 0) > 0) parts.push(`+${ach.rewardLightning} Tia Sáng ✨`);
    if ((ach.rewardGem || 0) > 0) parts.push(`+${ach.rewardGem} Ngọc 💎`);
    const rewardText = parts.length > 0 ? `Nhận thưởng ${parts.join(' & ')}` : 'Đã mở khóa thành tựu';
    const titleSuffix = ach.badgeTitle ? ` • Danh hiệu: "${ach.badgeTitle}"` : '';
    toast.success(`${ach.icon || '🏆'} Mở khóa thành tựu: ${ach.title || 'Thành tựu mới'}!`, {
      description: `${rewardText}${titleSuffix}`,
    });
  }
}

export interface UserAchievementBadgePayload {
  code: string;
  title: string;
  icon: string;
  badgeTitle?: string | null;
  category?: string;
}

export const achievementsService = {
  async getBadgesForUsers(
    userIds: string[]
  ): Promise<Record<string, UserAchievementBadgePayload>> {
    const unique = Array.from(new Set(userIds.map((id) => String(id || '').trim()).filter(Boolean)));
    if (unique.length === 0) return {};
    try {
      const res = await fetch(
        `/api/v1/achievements/badges?userIds=${encodeURIComponent(unique.join(','))}`,
        {
          method: 'GET',
          headers: getAuthHeaders(false),
          credentials: 'include',
          cache: 'no-store',
        }
      );
      if (!res.ok) return {};
      const json = await res.json();
      return (json?.data as Record<string, UserAchievementBadgePayload>) || {};
    } catch {
      return {};
    }
  },

  async getRuleCatalog(): Promise<AchievementRuleCatalogResponse> {
    const res = await fetch('/api/v1/achievements/rules', {
      method: 'GET',
      headers: getAuthHeaders(false),
      credentials: 'include',
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Không thể tải danh mục quy tắc thành tựu'));
    }
    const json = await res.json();
    return (
      (json?.data as AchievementRuleCatalogResponse) || {
        rules: [],
        categories: [],
        rewardTypes: [],
      }
    );
  },

  async evaluateMyAchievements(): Promise<{
    newlyUnlocked: UnlockedAchievementPayload[];
    summary: AchievementSummary;
  }> {
    const res = await fetch('/api/v1/achievements/evaluate', {
      method: 'POST',
      headers: getAuthHeaders(true),
      credentials: 'include',
    });
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Không thể đánh giá tiến độ thành tựu'));
    }
    const json = await res.json();
    const data = json?.data as {
      newlyUnlocked: UnlockedAchievementPayload[];
      summary: AchievementSummary;
    };
    if (data?.newlyUnlocked?.length) {
      notifyUnlockedAchievements(data.newlyUnlocked);
    }
    return data;
  },

  async getMyAchievements(
    overrideUserId?: string | null,
    overrideToken?: string | null
  ): Promise<AchievementsResponse> {
    const headers = getAuthHeaders(false);
    if (overrideToken) {
      headers.Authorization = `Bearer ${overrideToken}`;
    } else if (overrideToken === null) {
      delete headers.Authorization;
    }
    if (overrideUserId) {
      headers['x-user-id'] = String(overrideUserId);
    } else if (overrideUserId === null) {
      delete headers['x-user-id'];
    }

    // Ưu tiên gọi /me khi người dùng có phiên đăng nhập
    if (headers.Authorization || headers['x-user-id']) {
      const meRes = await fetch('/api/v1/achievements/me', {
        method: 'GET',
        headers,
        credentials: 'include',
        cache: 'no-store',
      });
      if (meRes.ok) {
        const json = await meRes.json();
        if (json?.data) return json.data as AchievementsResponse;
      }
    }

    // Gọi danh mục công khai (BE vẫn tự tính tiến độ nếu nhận diện được cookie/x-user-id)
    const res = await fetch('/api/v1/achievements', {
      method: 'GET',
      headers,
      credentials: 'include',
      cache: 'no-store',
    });

    if (!res.ok) {
      const msg = await parseErrorMessage(res, 'Không thể tải danh sách thành tựu từ máy chủ');
      throw new Error(msg);
    }

    const json = await res.json();
    return (
      (json?.data as AchievementsResponse) || {
        items: [],
        summary: {
          total: 0,
          unlockedCount: 0,
          totalRewardDiamonds: 0,
          totalRewardLightning: 0,
          highestTitle: null,
        },
      }
    );
  },

  async getAdminStats(): Promise<AdminAchievementsStatsResponse> {
    const res = await fetch('/api/v1/achievements/admin/stats', {
      method: 'GET',
      headers: getAuthHeaders(false),
      credentials: 'include',
      cache: 'no-store',
    });

    if (!res.ok) {
      const msg = await parseErrorMessage(
        res,
        res.status === 401 || res.status === 403
          ? 'Phiên đăng nhập quản trị đã hết hạn hoặc không đủ quyền.'
          : 'Không thể tải thống kê thành tựu từ API.'
      );
      throw new Error(msg);
    }

    const json = await res.json();
    if (!json?.data) {
      throw new Error('Dữ liệu phản hồi từ API thành tựu không hợp lệ.');
    }

    return json.data as AdminAchievementsStatsResponse;
  },

  async updateAchievement(id: string, body: SaveAchievementPayload): Promise<boolean> {
    const { lightning, gem } = getAchievementRewards(body);
    const derivedType: AchievementRewardType =
      lightning > 0 && gem > 0 ? 'BOTH' : lightning > 0 ? 'LIGHTNING' : 'GEM';
    const derivedValue = lightning + gem;

    const res = await fetch(`/api/v1/achievements/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getAuthHeaders(true),
      credentials: 'include',
      body: JSON.stringify({
        title: body.title,
        description: body.description,
        icon: body.icon,
        category: body.category,
        rule_type: body.ruleType,
        ruleType: body.ruleType,
        threshold: body.threshold,
        conditions: body.conditions,
        reward_type: derivedType,
        rewardType: derivedType,
        reward_value: derivedValue,
        rewardValue: derivedValue,
        rewardAmount: derivedValue,
        rewardLightning: lightning,
        reward_lightning: lightning,
        rewardGem: gem,
        reward_gem: gem,
        badgeTitle: body.badgeTitle,
        is_active: body.isActive,
        isActive: body.isActive,
      }),
    });
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Không thể cập nhật thành tựu'));
    }
    return true;
  },

  async toggleAchievement(id: string): Promise<boolean> {
    const res = await fetch(`/api/v1/achievements/${encodeURIComponent(id)}/toggle`, {
      method: 'PATCH',
      headers: getAuthHeaders(false),
      credentials: 'include',
    });
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Không thể đổi trạng thái kích hoạt'));
    }
    return true;
  },

  async createAchievement(body: SaveAchievementPayload): Promise<boolean> {
    const { lightning, gem } = getAchievementRewards(body);
    const derivedType: AchievementRewardType =
      lightning > 0 && gem > 0 ? 'BOTH' : lightning > 0 ? 'LIGHTNING' : 'GEM';
    const derivedValue = lightning + gem;

    const res = await fetch('/api/v1/achievements', {
      method: 'POST',
      headers: getAuthHeaders(true),
      credentials: 'include',
      body: JSON.stringify({
        code: body.code,
        title: body.title,
        description: body.description,
        icon: body.icon,
        category: body.category,
        rule_type: body.ruleType,
        ruleType: body.ruleType,
        threshold: body.threshold,
        conditions: body.conditions,
        reward_type: derivedType,
        rewardType: derivedType,
        reward_value: derivedValue,
        rewardValue: derivedValue,
        rewardAmount: derivedValue,
        rewardLightning: lightning,
        reward_lightning: lightning,
        rewardGem: gem,
        reward_gem: gem,
        badgeTitle: body.badgeTitle,
        is_active: body.isActive,
        isActive: body.isActive,
      }),
    });
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Không thể tạo thành tựu mới'));
    }
    return true;
  },

  async deleteAchievement(id: string): Promise<boolean> {
    const res = await fetch(`/api/v1/achievements/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(false),
      credentials: 'include',
    });
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Không thể xóa thành tựu'));
    }
    return true;
  },

  async awardAchievement(userId: string, achievementId: string): Promise<boolean> {
    const res = await fetch('/api/v1/achievements/admin/award', {
      method: 'POST',
      headers: getAuthHeaders(true),
      credentials: 'include',
      body: JSON.stringify({ userId, achievementId }),
    });
    if (!res.ok) {
      throw new Error(
        await parseErrorMessage(res, 'Không thể trao thành tựu cho học sinh này')
      );
    }
    return true;
  },

  async seedDefaultAchievements(): Promise<boolean> {
    const res = await fetch('/api/v1/achievements/admin/seed-defaults', {
      method: 'POST',
      headers: getAuthHeaders(false),
      credentials: 'include',
    });
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Không thể khôi phục 5 cấp danh hiệu chuẩn'));
    }
    return true;
  },
};
