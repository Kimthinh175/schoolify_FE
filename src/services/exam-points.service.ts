import { useNotificationsStore } from '@/store/notifications.store';
import {
  notifyUnlockedAchievements,
  UnlockedAchievementPayload,
} from '@/services/achievements.service';

export interface ExamPointsQuotaItem {
  code: 'BASIC' | 'MEDIUM' | 'ADVANCED';
  label: string;
  costPoints: number;
  canStart: boolean;
  maxExamsAvailable: number;
}

export interface SettleSubmissionData {
  currentPoints?: number;
  diamonds?: number;
  scorePointDelta?: number;
  rewardXinPoints?: number;
  message?: string;
  unlockedAchievements?: UnlockedAchievementPayload[];
}

export type ExamPointsLevelCode = 'BASIC' | 'MEDIUM' | 'ADVANCED' | 'ASSESSMENT';

export interface ExamPointLogItem {
  id: string;
  actionType: string;
  examLevel?: string | null;
  examTitle?: string | null;
  submissionId?: string | null;
  examScore?: number | null;
  pointsBefore: number;
  pointsDelta: number;
  pointsAfter: number;
  note?: string | null;
  createdAt: string;
}

export interface AdminPointAdjustmentItem {
  id: string;
  actionType: string;
  currency: 'TIA_SANG' | 'NGOC_TRI_THUC';
  pointsBefore: number;
  pointsDelta: number;
  pointsAfter: number;
  adminActor: string;
  reason: string;
  rawNote: string;
  createdAt: string;
  student: {
    userId: string;
    studentProfileId: string;
    fullname: string;
    email: string;
    phone?: string | null;
    avatarUrl?: string | null;
    gradeLevel?: string | null;
    activePackage?: string | null;
    currentExamPoints: number;
    currentDiamonds: number;
  };
}

export interface AdminPointAdjustmentsSummary {
  totalAdjustments: number;
  todayAdjustments: number;
  uniqueStudentsHelped: number;
  totalTiaSangAdded: number;
  totalTiaSangDeducted: number;
  netTiaSang: number;
  totalNgocAdded: number;
  totalNgocDeducted: number;
  netNgoc: number;
}

export interface AdminPointAdjustmentsResponse {
  summary: AdminPointAdjustmentsSummary;
  items: AdminPointAdjustmentItem[];
  pagination: {
    totalItems: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface DiagnosticPromptInfo {
  shouldPrompt: boolean;
  reason: 'FIRST_TIME' | 'INACTIVE_30_DAYS' | null;
  daysSinceLastPractice: number | null;
  thresholdDays: number;
}

export interface ExamPointsBalanceResponse {
  studentProfileId: string;
  currentPoints: number;
  diamonds?: number;
  activePackage?: string;
  dailyAllowance: number;
  dailyXinAllowance?: number;
  dailyXinCap?: number;
  hasAi50PercentDiscount?: boolean;
  lastDailyGrantDate: string;
  alreadyClaimedToday?: boolean;
  totalSubmissionsCount?: number;
  lastSubmittedAt?: string | null;
  daysSinceLastPractice?: number | null;
  diagnosticPrompt?: DiagnosticPromptInfo;
  quotaByLevel: {
    BASIC: ExamPointsQuotaItem;
    MEDIUM: ExamPointsQuotaItem;
    ADVANCED: ExamPointsQuotaItem;
  };
  todaySummary: {
    date: string;
    examsStartedToday: number;
    pointsSpentToday: number;
    pointsRewardedToday: number;
    pointsPenalizedToday: number;
  };
  recentLogs: ExamPointLogItem[];
  rules: any;
}

function getAuthHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem('schoolify-auth-storage');
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const state = parsed?.state || {};
    const token = state.token || '';
    const userId = state.user?.id || '';
    const role = state.currentRole || state.user?.role || 'STUDENT';
    return {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(userId ? { 'x-user-id': String(userId) } : {}),
      ...(role ? { 'x-user-role': String(role) } : {}),
    };
  } catch {
    return {};
  }
}

export function notifyExamPointsUpdated(points?: number, diamonds?: number) {
  if (typeof window === 'undefined') return;
  if (typeof points === 'number') {
    try {
      window.localStorage.setItem('schoolify_user_tokens', String(points));
    } catch {}
  }
  if (typeof diamonds === 'number') {
    try {
      window.localStorage.setItem('schoolify_user_diamonds', String(diamonds));
    } catch {}
  }
  window.dispatchEvent(new CustomEvent('tokens-updated', { detail: { points, diamonds } }));
}

export function getCachedPointsBalance(): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem('schoolify_user_tokens');
    if (raw === null || raw === '') return null;
    const num = Number(raw);
    return Number.isFinite(num) ? num : null;
  } catch {
    return null;
  }
}

export function getCachedDiamondsBalance(): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem('schoolify_user_diamonds');
    if (raw === null || raw === '') return null;
    const num = Number(raw);
    return Number.isFinite(num) ? num : null;
  } catch {
    return null;
  }
}

export function isDiagnosticPromptSkipped(
  userId?: string | null,
  reason?: 'FIRST_TIME' | 'INACTIVE_30_DAYS' | null,
): boolean {
  if (typeof window === 'undefined' || !reason) return false;
  try {
    const uid = userId || 'guest';
    if (reason === 'FIRST_TIME') {
      return window.localStorage.getItem(`schoolify_diag_skip_first_${uid}`) === '1';
    }
    const monthKey = new Date().toISOString().slice(0, 7);
    return window.localStorage.getItem(`schoolify_diag_skip_inactive_${uid}_${monthKey}`) === '1';
  } catch {
    return false;
  }
}

export function markDiagnosticPromptSkipped(
  userId?: string | null,
  reason?: 'FIRST_TIME' | 'INACTIVE_30_DAYS' | null,
) {
  if (typeof window === 'undefined' || !reason) return;
  try {
    const uid = userId || 'guest';
    if (reason === 'FIRST_TIME') {
      window.localStorage.setItem(`schoolify_diag_skip_first_${uid}`, '1');
    } else {
      const monthKey = new Date().toISOString().slice(0, 7);
      window.localStorage.setItem(`schoolify_diag_skip_inactive_${uid}_${monthKey}`, '1');
    }
  } catch {}
}

export function normalizeExamPointsLevel(rawLevel?: string): ExamPointsLevelCode {
  const norm = String(rawLevel || 'BASIC')
    .trim()
    .toUpperCase();
  if (
    norm.includes('ASSESSMENT') ||
    norm.includes('DIAGNOSTIC') ||
    norm.includes('DANH_GIA') ||
    norm.includes('ĐÁNH GIÁ')
  ) {
    return 'ASSESSMENT';
  }
  return getExamLevelCost(rawLevel).code;
}

export function getExamLevelCost(rawLevel?: string): {
  code: 'BASIC' | 'MEDIUM' | 'ADVANCED';
  label: string;
  costPoints: number;
} {
  const norm = String(rawLevel || 'BASIC')
    .trim()
    .toUpperCase();

  if (norm === 'DGNL_PRACTICE') {
    return {
      code: 'BASIC',
      label: 'Ôn luyện ĐGNL 12',
      costPoints: 3,
    };
  }

  if (norm === 'DGNL_TEST') {
    return {
      code: 'MEDIUM',
      label: 'Bài test ĐGNL 12',
      costPoints: 4,
    };
  }

  if (norm === 'GRADUATION_REVIEW') {
    return {
      code: 'BASIC',
      label: 'Ôn tập Tốt nghiệp 12',
      costPoints: 3,
    };
  }

  if (norm === 'GRADUATION_EXAM') {
    return {
      code: 'MEDIUM',
      label: 'Luyện thi Tốt nghiệp THPT',
      costPoints: 4,
    };
  }

  if (
    norm.includes('ASSESSMENT') ||
    norm.includes('DIAGNOSTIC') ||
    norm.includes('DANH_GIA') ||
    norm.includes('ĐÁNH GIÁ')
  ) {
    return {
      code: 'BASIC',
      label: 'Đánh giá năng lực',
      costPoints: 0,
    };
  }

  if (
    norm.includes('NATIONAL') ||
    norm.includes('QUOC_GIA') ||
    norm.includes('OLYMPIAD') ||
    norm.includes('HSG') ||
    norm.includes('PROVINCIAL') ||
    norm.includes('TINH') ||
    norm.includes('DGNL') ||
    norm.includes('DGTD') ||
    norm.includes('ADVANCED') ||
    norm.includes('HARD') ||
    norm.includes('VERY_HARD') ||
    norm.includes('GIOI') ||
    norm.includes('EXCELLENT') ||
    norm.includes('VAN_DUNG')
  ) {
    return {
      code: 'ADVANCED',
      label: 'Nâng cao / HSG',
      costPoints: 9,
    };
  }

  if (
    norm.includes('MEDIUM') ||
    norm.includes('INTERMEDIATE') ||
    norm.includes('TRUNG_BINH') ||
    norm.includes('THONG_HIEU') ||
    norm.includes('MOCK')
  ) {
    return {
      code: 'MEDIUM',
      label: 'Trung bình / Thi thử',
      costPoints: 4,
    };
  }

  return {
    code: 'BASIC',
    label: 'Cơ bản',
    costPoints: 3,
  };
}

export const examPointsService = {
  async getBalance(userId?: string): Promise<ExamPointsBalanceResponse | null> {
    try {
      const headers = getAuthHeaders();
      const effectiveUserId = userId || headers['x-user-id'] || '';
      const query = effectiveUserId ? `?userId=${encodeURIComponent(effectiveUserId)}` : '';
      const res = await fetch(`/api/v1/exams/points/balance${query}`, {
        method: 'GET',
        headers,
        credentials: 'include',
        cache: 'no-store',
      });
      const json = await res.json();
      if (json?.success && json?.data) {
        if (typeof window !== 'undefined') {
          try {
            if (typeof json.data.currentPoints === 'number') {
              window.localStorage.setItem('schoolify_user_tokens', String(json.data.currentPoints));
            }
            if (typeof json.data.diamonds === 'number') {
              window.localStorage.setItem('schoolify_user_diamonds', String(json.data.diamonds));
            }
          } catch {}
        }
        return json.data as ExamPointsBalanceResponse;
      }
      return null;
    } catch (err) {
      console.warn('[examPointsService.getBalance] Failed:', err);
      return null;
    }
  },

  async claimDailyPoints(params?: { userId?: string; forceReset?: boolean }) {
    const headers = getAuthHeaders();
    const effectiveUserId = params?.userId || headers['x-user-id'] || undefined;
    const res = await fetch('/api/v1/exams/points/daily-claim', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      credentials: 'include',
      body: JSON.stringify({
        userId: effectiveUserId,
        forceReset: params?.forceReset ?? false,
      }),
    });
    const json = await res.json();
    if (json?.data?.currentPoints !== undefined || json?.data?.diamonds !== undefined) {
      notifyExamPointsUpdated(json.data.currentPoints, json.data.diamonds);
    }
    if (res.ok && typeof window !== 'undefined') {
      useNotificationsStore.getState().syncFromBackend({ silent: true }).catch(() => {});
      if (Array.isArray(json?.data?.unlockedAchievements) && json.data.unlockedAchievements.length > 0) {
        notifyUnlockedAchievements(json.data.unlockedAchievements as UnlockedAchievementPayload[]);
      }
    }
    return json;
  },

  async startExamWithPoints(payload: {
    userId?: string;
    level: string;
    examTitle?: string;
    subjectSlug?: string;
    grade?: number;
    chapterId?: number;
    useDiamonds?: boolean;
  }) {
    const headers = getAuthHeaders();
    const effectiveUserId = payload.userId || headers['x-user-id'] || undefined;
    const normalizedLevel = normalizeExamPointsLevel(payload.level);
    const res = await fetch('/api/v1/exams/points/start-exam', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      credentials: 'include',
      body: JSON.stringify({
        userId: effectiveUserId,
        level: normalizedLevel,
        examTitle: payload.examTitle,
        subjectSlug: payload.subjectSlug,
        grade: payload.grade,
        chapterId: payload.chapterId,
        useDiamonds: payload.useDiamonds,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (json?.data?.currentPoints !== undefined || json?.data?.diamonds !== undefined) {
      notifyExamPointsUpdated(json.data.currentPoints, json.data.diamonds);
    }
    return { ok: res.ok, status: res.status, ...json };
  },

  async settleSubmissionPoints(payload: {
    userId?: string;
    score: number;
    level?: string;
    examTitle?: string;
    submissionId?: string;
    deductEntryCost?: boolean;
    isRemediation?: boolean;
  }): Promise<{
    ok: boolean;
    status: number;
    success?: boolean;
    message?: string;
    data?: SettleSubmissionData;
  }> {
    const headers = getAuthHeaders();
    const effectiveUserId = payload.userId || headers['x-user-id'] || undefined;
    const normalizedLevel = normalizeExamPointsLevel(payload.level);
    const res = await fetch('/api/v1/exams/points/settle-submission', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      credentials: 'include',
      body: JSON.stringify({
        ...payload,
        level: normalizedLevel,
        userId: effectiveUserId,
      }),
    });
    const json = await res.json().catch(() => ({}));
    const data = (json?.data || undefined) as SettleSubmissionData | undefined;
    if (res.ok) {
      if (data?.currentPoints !== undefined || data?.diamonds !== undefined) {
        notifyExamPointsUpdated(data.currentPoints, data.diamonds);
      }
      if (data?.currentPoints === undefined || data?.diamonds === undefined) {
        const refreshed = await this.getBalance(effectiveUserId);
        if (refreshed) {
          notifyExamPointsUpdated(refreshed.currentPoints, refreshed.diamonds);
        }
      }
      if (typeof window !== 'undefined') {
        useNotificationsStore.getState().syncFromBackend().catch(() => {});
        if (Array.isArray(data?.unlockedAchievements) && data.unlockedAchievements.length > 0) {
          notifyUnlockedAchievements(data.unlockedAchievements);
        }
      }
    }
    const resolvedMessage =
      typeof data?.message === 'string' && data.message.trim()
        ? data.message
        : typeof json?.message === 'string' && json.message.trim()
          ? json.message
          : undefined;
    return {
      ok: res.ok,
      status: res.status,
      success: json?.success,
      message: resolvedMessage,
      data: data ? { ...data, message: resolvedMessage } : undefined,
    };
  },

  async getHistory(params?: {
    userId?: string;
    page?: number;
    limit?: number;
    actionType?: string;
  }): Promise<{
    currentPoints: number;
    dailyAllowance: number;
    items: ExamPointLogItem[];
    pagination: { totalItems: number; page: number; limit: number; totalPages: number };
  } | null> {
    try {
      const headers = getAuthHeaders();
      const effectiveUserId = params?.userId || headers['x-user-id'] || '';
      const searchParams = new URLSearchParams();
      if (effectiveUserId) searchParams.set('userId', effectiveUserId);
      if (params?.page) searchParams.set('page', String(params.page));
      if (params?.limit) searchParams.set('limit', String(params.limit));
      if (params?.actionType) searchParams.set('actionType', params.actionType);

      const res = await fetch(`/api/v1/exams/points/history?${searchParams.toString()}`, {
        method: 'GET',
        headers,
        credentials: 'include',
        cache: 'no-store',
      });
      const json = await res.json();
      if (json?.success && json?.data) {
        return json.data;
      }
      return null;
    } catch (err) {
      console.warn('[examPointsService.getHistory] Failed:', err);
      return null;
    }
  },

  /**
   * Dành cho ADMIN: Điều chỉnh trực tiếp số điểm Tia Sáng & Ngọc Tri Thức
   */
  async adminAdjustPoints(payload: {
    userId?: string;
    examPoints?: number;
    diamonds?: number;
    note?: string;
  }): Promise<{ ok: boolean; message?: string; data?: any }> {
    const headers = getAuthHeaders();
    const effectiveUserId = payload.userId || headers['x-user-id'] || undefined;
    const res = await fetch('/api/v1/exams/points/admin-adjust', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      credentials: 'include',
      body: JSON.stringify({
        ...payload,
        userId: effectiveUserId,
      }),
    });
    const json = await res.json().catch(() => ({}));
    const currentAuthUserId = headers['x-user-id'];
    const isAdjustingSelf = !payload.userId || payload.userId === currentAuthUserId;
    if (
      isAdjustingSelf &&
      (json?.data?.currentPoints !== undefined || json?.data?.diamonds !== undefined)
    ) {
      notifyExamPointsUpdated(json?.data?.currentPoints, json?.data?.diamonds);
    }
    return {
      ok: res.ok,
      ...json,
      message: Array.isArray(json?.message) ? json.message.join(', ') : json?.message,
    };
  },

  /**
   * Dành cho SUPER_ADMIN: Tra cứu toàn bộ nhật ký bù / hoàn Tia Sáng & Ngọc Tri Thức (CSKH)
   */
  async getAdminAdjustments(params?: {
    page?: number;
    limit?: number;
    search?: string;
    userId?: string;
    currency?: 'ALL' | 'TIA_SANG' | 'NGOC_TRI_THUC';
    direction?: 'ALL' | 'CREDIT' | 'DEBIT';
  }): Promise<AdminPointAdjustmentsResponse | null> {
    try {
      const headers = getAuthHeaders();
      const qs = new URLSearchParams();
      if (params?.page) qs.set('page', String(params.page));
      if (params?.limit) qs.set('limit', String(params.limit));
      if (params?.search?.trim()) qs.set('search', params.search.trim());
      if (params?.userId?.trim()) qs.set('userId', params.userId.trim());
      if (params?.currency && params.currency !== 'ALL') qs.set('currency', params.currency);
      if (params?.direction && params.direction !== 'ALL') qs.set('direction', params.direction);

      const res = await fetch(`/api/v1/exams/points/admin-adjustments?${qs.toString()}`, {
        method: 'GET',
        headers,
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const json = await res.json().catch(() => null);
      if (json?.success && json?.data) {
        return json.data as AdminPointAdjustmentsResponse;
      }
      return null;
    } catch (err) {
      console.warn('[examPointsService.getAdminAdjustments] Failed:', err);
      return null;
    }
  },
};
