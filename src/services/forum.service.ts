import { toast } from 'sonner';
import { ForumCommentItem } from '@/components/features/forum/ForumCommentSection';
import { type AuthorAchievementBadge } from '@/components/achievements/AchievementBadgeIcon';
import { ALL_FORUM_SEED_POSTS } from '@/data/forum-seed-posts';
import { useNotificationsStore } from '@/store/notifications.store';
import { useAuthStore } from '@/store/auth.store';
import { achievementsService } from '@/services/achievements.service';

export type ForumTabStatus =
  | 'ALL'
  | 'DAY'
  | 'WEEK'
  | 'MONTH'
  | 'SAVED'
  | 'HOT'
  | 'UNSOLVED'
  | 'SOLVED';

export interface ForumAuthor {
  id?: string;
  name: string;
  avatar: string;
  role: string;
  grade: string;
  badgeTitle?: string | null;
  achievementBadge?: AuthorAchievementBadge | null;
}

export function isPostInTimeRange(
  post: { createdAt?: string; timeAgo?: string },
  range: 'DAY' | 'WEEK' | 'MONTH',
  value: number = 1
): boolean {
  const safeValue = Math.max(1, Number(value) || 1);

  if (post.createdAt) {
    const postTime = new Date(post.createdAt).getTime();
    if (!isNaN(postTime)) {
      const now = Date.now();
      const diffMs = Math.max(0, now - postTime);
      if (range === 'DAY') return diffMs <= safeValue * 24 * 3600 * 1000;
      if (range === 'WEEK') return diffMs <= safeValue * 7 * 24 * 3600 * 1000;
      if (range === 'MONTH') return diffMs <= safeValue * 30 * 24 * 3600 * 1000;
    }
  }

  const t = (post.timeAgo || '').toLowerCase().trim();
  if (!t) return false;

  // Nếu bài mới đăng hoặc ghi rõ vừa xong, hôm nay, phút, giờ
  if (
    t.includes('vừa xong') ||
    t.includes('hôm nay') ||
    t.includes('giây') ||
    t.includes('phút') ||
    t.includes('giờ')
  ) {
    return true;
  }

  const matchDay = t.match(/(\d+)\s*ngày/);
  if (matchDay) {
    const days = parseInt(matchDay[1], 10);
    if (range === 'DAY') return days <= safeValue;
    if (range === 'WEEK') return days <= safeValue * 7;
    if (range === 'MONTH') return days <= safeValue * 30;
  }

  const matchWeek = t.match(/(\d+)\s*tuần/);
  if (matchWeek) {
    const weeks = parseInt(matchWeek[1], 10);
    if (range === 'DAY') return weeks * 7 <= safeValue;
    if (range === 'WEEK') return weeks <= safeValue;
    if (range === 'MONTH') return weeks * 7 <= safeValue * 30;
  }

  const matchMonth = t.match(/(\d+)\s*tháng/);
  if (matchMonth) {
    const months = parseInt(matchMonth[1], 10);
    if (range === 'DAY') return months * 30 <= safeValue;
    if (range === 'WEEK') return months * 30 <= safeValue * 7;
    if (range === 'MONTH') return months <= safeValue;
  }

  return false;
}

export interface ForumPost {
  id: string;
  slug?: string;
  title: string;
  content: string;
  contentPlain?: string;
  hasMath?: boolean;
  attachments?: string[];
  author: ForumAuthor;
  subject: string;
  grade: number;
  chapterId?: number;
  chapterName?: string;
  repliesCount: number;
  likesCount: number;
  viewsCount: number;
  isSolved?: boolean;
  isPinned?: boolean;
  isLocked?: boolean;
  isHidden?: boolean;
  isLiked?: boolean;
  isBookmarked?: boolean;
  timeAgo: string;
  createdAt?: string;
  tags: string[];
  initialComments?: ForumCommentItem[];
}

export interface ForumQueryParams {
  subject?: string;
  grade?: number | 'ALL';
  status?: ForumTabStatus;
  sort?: 'latest' | 'most_liked' | 'most_commented' | 'most_viewed' | 'hot';
  includeHidden?: boolean;
  timeValue?: number;
  search?: string;
  tag?: string;
  page?: number;
  limit?: number;
  bookmarkedIds?: string[];
}

export interface ForumPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ForumPostsListResponse {
  items: ForumPost[];
  pagination: ForumPaginationMeta;
}

export interface CreateForumPostPayload {
  title: string;
  content: string;
  subject: string;
  grade: number;
  chapter_name?: string;
  tags?: string[];
  attachments?: string[];
}

export interface CreateForumReportPayload {
  targetType: 'POST' | 'COMMENT';
  targetId: string;
  targetTitle?: string;
  targetAuthorId?: string;
  postSlug?: string;
  reason: string;
  description?: string;
  evidenceUrls?: string[];
  userId?: string;
  reporterName?: string;
  reporterRole?: string;
}

export interface AdminForumReportItem {
  id: string;
  reporterId: string;
  reporterName: string;
  reporterRole: string;
  targetType: 'POST' | 'COMMENT';
  targetId: string;
  targetSlug?: string;
  targetTitleOrSnippet: string;
  reason: string;
  reasonLabel: string;
  reasonLabels?: string[];
  description?: string;
  evidenceUrls?: string[];
  status: 'PENDING' | 'RESOLVED' | 'REJECTED';
  moderationAction?: string;
  adminNote?: string;
  createdAt: string;
  createdAtIso?: string;
  /** Tổng số lượt người báo cáo cùng 1 bài viết / bình luận */
  reportCount?: number;
  /** Toàn bộ ID các bản ghi báo cáo gốc được gộp trong nhóm này */
  reportIds?: string[];
  /** Danh sách các người đã báo cáo */
  reporters?: Array<{ id: string; name: string; role: string }>;
}

const REPORT_REASON_LABELS: Record<string, string> = {
  SPAM: 'Spam / Quảng cáo',
  OFFENSIVE_LANGUAGE: 'Ngôn từ thiếu chuẩn mực',
  MISINFORMATION: 'Sai kiến thức nghiêm trọng',
  HARASSMENT: 'Quấy rối / Công kích cá nhân',
  OTHER: 'Lý do khác',
};

const FORUM_REPORTS_STORAGE_KEY = 'schoolify_forum_reports_v1';

function mapReportRoleToLabel(role?: string | null): string {
  const r = String(role || '').toUpperCase();
  if (r === 'SUPER_ADMIN' || r === 'ADMIN' || r.includes('QUẢN TRỊ')) return 'Quản trị viên';
  if (r === 'TEACHER' || r.includes('GIÁO VIÊN')) return 'Giáo viên';
  return 'Học sinh';
}

function readLocalReports(): AdminForumReportItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FORUM_REPORTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AdminForumReportItem[]) : [];
  } catch {
    return [];
  }
}

function writeLocalReports(items: AdminForumReportItem[], emitEvent = true): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FORUM_REPORTS_STORAGE_KEY, JSON.stringify(items.slice(0, 200)));
    if (emitEvent) {
      window.dispatchEvent(new CustomEvent('schoolify:forum-reports-updated', { detail: items }));
    }
  } catch {
    // ignore storage quota errors
  }
}

function pushReportNotificationToBell(
  report: AdminForumReportItem
): void {
  if (typeof window === 'undefined') return;
  try {
    const targetKind = report.targetType === 'POST' ? 'bài viết' : 'bình luận';
    const shortTitle =
      report.targetTitleOrSnippet.length > 70
        ? `${report.targetTitleOrSnippet.slice(0, 70)}...`
        : report.targetTitleOrSnippet;

    // Lưu vào kho thông báo riêng của Admin (schoolify_admin_notifications_v1)
    // nên chỉ hiện trên chuông tài khoản Admin, tuyệt đối không hiện trên chuông học sinh/người dùng thường.
    const store = useNotificationsStore.getState();
    store.addAdminNotification({
      id: `forum-report-${report.id}`,
      type: 'warning',
      category: 'COMMUNITY',
      title: 'Báo cáo vi phạm mới trên Diễn đàn',
      message: `${report.reporterName} vừa báo cáo ${targetKind} "${shortTitle}" (Lý do: ${report.reasonLabel}).`,
      description: `${report.reporterName} vừa báo cáo ${targetKind} "${shortTitle}" (Lý do: ${report.reasonLabel}).`,
      link: `/admin/forum?tab=REPORTS&reportId=${encodeURIComponent(report.id)}`,
    });
  } catch {
    // ignore notification sync error
  }
}

function groupReportsByTarget(items: AdminForumReportItem[]): AdminForumReportItem[] {
  const sorted = [...items].sort((a, b) => {
    const tA = a.createdAtIso ? new Date(a.createdAtIso).getTime() : 0;
    const tB = b.createdAtIso ? new Date(b.createdAtIso).getTime() : 0;
    return tB - tA;
  });

  const groups = new Map<string, AdminForumReportItem>();

  for (const item of sorted) {
    const normalizedTarget = (
      item.targetId ||
      item.targetSlug ||
      item.targetTitleOrSnippet ||
      item.id
    )
      .trim()
      .toLowerCase();
    const key = `${item.targetType}::${normalizedTarget}::${item.status}`;
    const itemCount = Math.max(1, item.reportCount ?? 1);
    const itemIds = item.reportIds && item.reportIds.length > 0 ? item.reportIds : [item.id];
    const itemReporters =
      item.reporters && item.reporters.length > 0
        ? item.reporters
        : [{ id: item.reporterId, name: item.reporterName, role: item.reporterRole }];
    const itemReasonLabels =
      item.reasonLabels && item.reasonLabels.length > 0 ? item.reasonLabels : [item.reasonLabel];

    const existing = groups.get(key);
    if (!existing) {
      groups.set(key, {
        ...item,
        reportCount: itemCount,
        reportIds: [...itemIds],
        reporters: [...itemReporters],
        reasonLabels: [...itemReasonLabels],
        evidenceUrls: item.evidenceUrls ? [...item.evidenceUrls] : [],
      });
      continue;
    }

    existing.reportCount = (existing.reportCount ?? 1) + itemCount;

    const mergedIds = new Set([...(existing.reportIds || [existing.id]), ...itemIds]);
    existing.reportIds = Array.from(mergedIds);

    const existingReporters = existing.reporters || [];
    for (const rep of itemReporters) {
      const alreadyHas = existingReporters.some(
        (r) => r.name.trim().toLowerCase() === rep.name.trim().toLowerCase() && r.id === rep.id
      );
      if (!alreadyHas) {
        existingReporters.push(rep);
      }
    }
    existing.reporters = existingReporters;

    const mergedReasons = new Set([
      ...(existing.reasonLabels || [existing.reasonLabel]),
      ...itemReasonLabels,
    ]);
    existing.reasonLabels = Array.from(mergedReasons);

    const mergedEvidence = new Set([
      ...(existing.evidenceUrls || []),
      ...(item.evidenceUrls || []),
    ]);
    existing.evidenceUrls = Array.from(mergedEvidence);

    if (!existing.description && item.description) {
      existing.description = item.description;
    }
    if (
      existing.targetTitleOrSnippet.startsWith('Bài viết #') &&
      item.targetTitleOrSnippet &&
      !item.targetTitleOrSnippet.startsWith('Bài viết #')
    ) {
      existing.targetTitleOrSnippet = item.targetTitleOrSnippet;
    }
  }

  return Array.from(groups.values()).sort((a, b) => {
    const tA = a.createdAtIso ? new Date(a.createdAtIso).getTime() : 0;
    const tB = b.createdAtIso ? new Date(b.createdAtIso).getTime() : 0;
    return tB - tA;
  });
}

function mapBackendReportToItem(raw: Record<string, unknown>): AdminForumReportItem {
  const reporter = (raw?.reporter as Record<string, unknown>) || {};
  const post = (raw?.post as Record<string, unknown>) || null;
  const comment = (raw?.comment as Record<string, unknown>) || null;

  const targetType: 'POST' | 'COMMENT' =
    String(raw?.target_type ?? raw?.targetType ?? 'POST').toUpperCase() === 'COMMENT'
      ? 'COMMENT'
      : 'POST';

  const targetId = String(
    targetType === 'POST'
      ? raw?.post_id ?? post?.id ?? raw?.targetId ?? ''
      : raw?.comment_id ?? comment?.id ?? raw?.targetId ?? ''
  );

  const reason = String(raw?.reason || 'OTHER').toUpperCase();
  const createdAtRaw = raw?.created_at ?? raw?.createdAt;
  const createdAtIso =
    typeof createdAtRaw === 'string'
      ? createdAtRaw
      : createdAtRaw instanceof Date
      ? createdAtRaw.toISOString()
      : new Date().toISOString();

  const rawEvidence = raw?.evidence_urls ?? raw?.evidenceUrls;
  const evidenceUrls = Array.isArray(rawEvidence)
    ? rawEvidence.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
    : [];

  const titleOrSnippet =
    String(
      post?.title ??
        comment?.content ??
        raw?.target_title ??
        raw?.targetTitleOrSnippet ??
        (targetType === 'POST' ? `Bài viết #${targetId}` : `Bình luận #${targetId}`)
    ).trim();

  const rawStatus = String(raw?.status || 'PENDING').toUpperCase();
  const status: 'PENDING' | 'RESOLVED' | 'REJECTED' =
    rawStatus === 'RESOLVED' || rawStatus === 'REJECTED' ? rawStatus : 'PENDING';

  return {
    id: String(raw?.id || `rep-${Date.now()}`),
    reporterId: String(raw?.reporter_id ?? reporter?.id ?? raw?.reporterId ?? 'seed-student-01'),
    reporterName: String(
      reporter?.fullname ?? reporter?.name ?? raw?.reporterName ?? 'Học sinh Schoolify'
    ),
    reporterRole: mapReportRoleToLabel(
      String(reporter?.role ?? raw?.reporterRole ?? 'STUDENT')
    ),
    targetType,
    targetId,
    targetSlug: post?.slug ? String(post.slug) : undefined,
    targetTitleOrSnippet: titleOrSnippet,
    reason,
    reasonLabel: REPORT_REASON_LABELS[reason] || 'Lý do khác',
    description: raw?.description ? String(raw.description) : undefined,
    evidenceUrls,
    status,
    moderationAction: raw?.moderation_action
      ? String(raw.moderation_action)
      : raw?.moderationAction
      ? String(raw.moderationAction)
      : undefined,
    adminNote: raw?.admin_note
      ? String(raw.admin_note)
      : raw?.adminNote
      ? String(raw.adminNote)
      : undefined,
    createdAt: formatRelativeTimeVi(createdAtIso),
    createdAtIso,
  };
}

const DEFAULT_AVATAR =
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80';

function getCurrentAuthSnapshot(): {
  token: string | null;
  user: {
    id?: string;
    fullname?: string;
    name?: string;
    avatar?: string;
    avatar_url?: string;
    role?: string;
  } | null;
} {
  if (typeof window === 'undefined') return { token: null, user: null };
  try {
    const storeState = useAuthStore.getState();
    if (storeState?.isAuthenticated && storeState?.user?.id) {
      return {
        token: storeState.token || null,
        user: storeState.user as {
          id?: string;
          fullname?: string;
          name?: string;
          avatar?: string;
          avatar_url?: string;
          role?: string;
        },
      };
    }
  } catch {
    // fallback to localStorage below
  }
  try {
    const raw = window.localStorage.getItem('schoolify-auth-storage');
    if (!raw) return { token: null, user: null };
    const parsed = JSON.parse(raw) as {
      state?: {
        isAuthenticated?: boolean;
        token?: string;
        user?: {
          id?: string;
          fullname?: string;
          name?: string;
          avatar?: string;
          avatar_url?: string;
          role?: string;
        };
      };
    };
    if (parsed?.state?.isAuthenticated === false) {
      return { token: null, user: null };
    }
    return {
      token: parsed?.state?.token || null,
      user: parsed?.state?.user || null,
    };
  } catch {
    return { token: null, user: null };
  }
}

function getAuthHeaders(includeJsonContentType = false): Record<string, string> {
  const headers: Record<string, string> = includeJsonContentType
    ? { 'Content-Type': 'application/json' }
    : {};
  if (typeof window === 'undefined') return headers;
  const { token, user } = getCurrentAuthSnapshot();
  const userId = user?.id;
  const userName = user?.fullname || user?.name;
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (userId) {
    headers['x-user-id'] = String(userId);
  }
  if (userName) {
    headers['x-user-name'] = encodeURIComponent(String(userName));
  }
  return headers;
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function extractTimestampFromId(id?: string | null): string | undefined {
  if (!id) return undefined;
  const match = /(\d{13})/.exec(String(id));
  if (!match) return undefined;
  const ms = Number(match[1]);
  if (!Number.isFinite(ms) || ms < 1577836800000) return undefined;
  const d = new Date(ms);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

export function formatExactDateTimeVi(isoOrText?: string | null): string {
  if (!isoOrText) return '';
  const date = new Date(isoOrText);
  if (Number.isNaN(date.getTime())) return '';
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())} • ${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}`;
}

export function formatRelativeTimeVi(
  isoOrText?: string | null,
  isPinned?: boolean,
  nowMs?: number
): string {
  if (isPinned && !isoOrText) return 'Đã ghim';
  if (!isoOrText) return 'Gần đây';
  const date = new Date(isoOrText);
  if (Number.isNaN(date.getTime())) return isoOrText;

  const hhmm = `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  const ddmm = `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}`;
  const ddmmyyyy = `${ddmm}/${date.getFullYear()}`;

  const now = typeof nowMs === 'number' ? nowMs : Date.now();
  const diffSeconds = Math.max(0, Math.floor((now - date.getTime()) / 1000));
  if (diffSeconds < 60) return `Vừa xong • ${hhmm}`;
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes} phút trước • ${hhmm}`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} giờ trước • ${hhmm}`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} ngày trước • ${hhmm} ${ddmm}`;
  return `${hhmm} • ${ddmmyyyy}`;
}

export function formatForumPostTimestamp(
  item: { id?: string; createdAt?: string; timeAgo?: string; isPinned?: boolean },
  nowMs?: number
): { label: string; exactTooltip: string } {
  const resolvedIso = item.createdAt || extractTimestampFromId(item.id);
  if (resolvedIso) {
    const parsed = new Date(resolvedIso);
    if (!Number.isNaN(parsed.getTime())) {
      const exactTooltip = formatExactDateTimeVi(resolvedIso);
      if (item.isPinned) {
        return {
          label: `Đã ghim • ${formatRelativeTimeVi(resolvedIso, false, nowMs)}`,
          exactTooltip,
        };
      }
      return {
        label: formatRelativeTimeVi(resolvedIso, false, nowMs),
        exactTooltip,
      };
    }
  }
  if (item.isPinned) {
    return { label: 'Đã ghim', exactTooltip: 'Bài viết được ghim bởi Ban Quản Trị' };
  }
  const fallback = item.timeAgo || 'Gần đây';
  return { label: fallback, exactTooltip: fallback };
}

export function mapBackendPostToForumPost(item: Record<string, unknown>): ForumPost {
  const rawAuthor = (item?.author as Record<string, unknown>) || {};
  const roleStr = String(rawAuthor.role || '');
  const isTeacher =
    roleStr === 'TEACHER' ||
    roleStr === 'Giáo viên';
  const isAdmin =
    roleStr === 'SUPER_ADMIN' ||
    roleStr === 'ADMIN' ||
    roleStr === 'Quản trị viên' ||
    roleStr === 'Ban Quản Trị';

  const gradeNumber = Number(item?.grade_level ?? item?.grade ?? 12);
  const rawAttachments = Array.isArray(item?.attachments)
    ? item.attachments
    : Array.isArray(item?.images)
    ? item.images
    : [];
  const attachments = rawAttachments.filter(
    (a: unknown): a is string => typeof a === 'string'
  );

  const subjectObj = item?.subject as Record<string, unknown> | string | undefined;
  const resolvedSubject =
    typeof subjectObj === 'object' && subjectObj !== null
      ? String(subjectObj.name || 'Toán Học')
      : String(item?.subject_name || subjectObj || 'Toán Học');

  const contentStr = String(item?.content || '');
  const isPinned = Boolean(item?.is_pinned ?? item?.isPinned);

  return {
    id: String(item?.id || `post-${Date.now()}`),
    slug: String(item?.slug || item?.id || ''),
    title: String(item?.title || 'Câu hỏi thảo luận'),
    content: contentStr,
    contentPlain: String(item?.content_plain || item?.contentPlain || ''),
    hasMath: Boolean(
      item?.has_math ??
        item?.hasMath ??
        /\$.*\$|\\frac|\\sqrt|\\int|\\lim/.test(contentStr)
    ),
    attachments,
    author: {
      id: rawAuthor.id ? String(rawAuthor.id) : undefined,
      name: String(rawAuthor.fullname || rawAuthor.name || 'Thành viên Schoolify'),
      avatar: String(rawAuthor.avatar_url || rawAuthor.avatar || DEFAULT_AVATAR),
      role: isAdmin
        ? 'Ban Quản Trị'
        : isTeacher
        ? 'Giáo viên'
        : roleStr || 'Học sinh',
      grade: String(
        rawAuthor.grade ||
          (isAdmin
            ? 'Hệ Thống'
            : isTeacher
            ? 'Tổ Chuyên Môn'
            : `Lớp ${gradeNumber}`)
      ),
      badgeTitle:
        (rawAuthor as any).badge_title ||
        (rawAuthor as any).badgeTitle ||
        (rawAuthor as any).student_profile?.equipped_frame ||
        null,
      achievementBadge:
        ((rawAuthor as any).achievement_badge ||
          (rawAuthor as any).achievementBadge ||
          null) as AuthorAchievementBadge | null,
    },
    subject: resolvedSubject,
    grade: [10, 11, 12].includes(gradeNumber) ? gradeNumber : 12,
    chapterId: item?.chapter_id
      ? Number(item.chapter_id)
      : item?.chapterId
      ? Number(item.chapterId)
      : undefined,
    chapterName: item?.chapter_name
      ? String(item.chapter_name)
      : item?.chapterName
      ? String(item.chapterName)
      : undefined,
    repliesCount: Number(
      item?.comments_count ?? item?.replies_count ?? item?.repliesCount ?? 0
    ),
    likesCount: Number(item?.likes_count ?? item?.likesCount ?? 0),
    viewsCount: Number(item?.views_count ?? item?.viewsCount ?? 0),
    isSolved: Boolean(item?.is_solved ?? item?.isSolved),
    isPinned,
    isLocked: Boolean(item?.is_locked ?? item?.isLocked),
    isHidden: Boolean(item?.is_hidden ?? item?.isHidden ?? item?.status === 'HIDDEN'),
    isLiked: Boolean(item?.is_liked ?? item?.isLiked ?? item?.user_reaction),
    isBookmarked: Boolean(item?.is_bookmarked ?? item?.isBookmarked),
    timeAgo: (() => {
      const createdIso =
        ((item?.created_at || item?.createdAt) as string | undefined) ||
        extractTimestampFromId(item?.id ? String(item.id) : undefined);
      if (createdIso) {
        return formatRelativeTimeVi(createdIso, isPinned);
      }
      return String(item?.timeAgo || (isPinned ? 'Đã ghim' : 'Gần đây'));
    })(),
    createdAt:
      ((item?.created_at || item?.createdAt) as string | undefined) ||
      extractTimestampFromId(item?.id ? String(item.id) : undefined),
    tags: Array.isArray(item?.tags) ? item.tags.map(String) : [],
    initialComments: Array.isArray(item?.initialComments)
      ? (item.initialComments as ForumCommentItem[])
      : undefined,
  };
}

export interface ForumModerationOverrides {
  isPinned?: boolean;
  isLocked?: boolean;
  isHidden?: boolean;
}

export const FORUM_MODERATION_STORAGE_KEY = 'schoolify_forum_moderation_overrides';

export function getForumModerationOverrides(): Record<string, ForumModerationOverrides> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(FORUM_MODERATION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveForumModerationOverride(
  postId: string,
  patch: Partial<ForumModerationOverrides>
) {
  if (typeof window === 'undefined') return;
  try {
    const current = getForumModerationOverrides();
    current[postId] = { ...(current[postId] || {}), ...patch };
    window.localStorage.setItem(FORUM_MODERATION_STORAGE_KEY, JSON.stringify(current));
    window.dispatchEvent(
      new CustomEvent('schoolify:forum-moderation-updated', {
        detail: { postId, patch, all: current },
      })
    );
  } catch {}
}

export function applyModerationOverrides<
  T extends { id: string; slug?: string; isPinned?: boolean; isLocked?: boolean; isHidden?: boolean }
>(post: T): T {
  const overrides = getForumModerationOverrides();
  const override = overrides[post.id] || (post.slug ? overrides[post.slug] : undefined);
  if (!override) return post;
  return {
    ...post,
    isPinned: override.isPinned !== undefined ? override.isPinned : post.isPinned,
    isLocked: override.isLocked !== undefined ? override.isLocked : post.isLocked,
    isHidden: override.isHidden !== undefined ? override.isHidden : post.isHidden,
  };
}

export const FORUM_VIEWS_STORAGE_KEY = 'schoolify_forum_views_overrides';

export function getForumViewsOverrides(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(FORUM_VIEWS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

const lastViewedDebounceMap = new Map<string, number>();

function resolveKnownPostForViews(postIdOrSlug: string): {
  id?: string;
  slug?: string;
  baseCount: number;
} {
  const clean = postIdOrSlug.trim().toLowerCase();
  const customPost = getCustomStoredPosts().find(
    (p) => p.id?.toLowerCase() === clean || p.slug?.toLowerCase() === clean
  );
  if (customPost) {
    return {
      id: customPost.id,
      slug: customPost.slug,
      baseCount: Number(customPost.viewsCount || 0),
    };
  }
  const seedPost = (ALL_FORUM_SEED_POSTS as any[]).find(
    (p: any) =>
      p.id?.toLowerCase() === clean ||
      p.slug?.toLowerCase() === clean ||
      (p.slug && p.slug.toLowerCase().includes(clean)) ||
      (p.slug && clean.includes(p.slug.toLowerCase()))
  );
  return {
    id: seedPost?.id,
    slug: seedPost?.slug,
    baseCount: Number(seedPost?.views_count || seedPost?.viewsCount || 0),
  };
}

export function saveForumViewOverride(postIdOrSlug: string, count?: number): number {
  if (typeof window === 'undefined') return 0;
  try {
    const current = getForumViewsOverrides();
    const clean = postIdOrSlug.trim().toLowerCase();
    const knownPost = resolveKnownPostForViews(postIdOrSlug);
    const baseCount = knownPost.baseCount;

    const now = Date.now();
    const keysToCheck = [
      clean,
      knownPost.id?.toLowerCase(),
      knownPost.slug?.toLowerCase(),
    ].filter((k): k is string => Boolean(k));
    const lastTime = Math.max(
      0,
      ...keysToCheck.map((k) => lastViewedDebounceMap.get(k) || 0)
    );
    if (count === undefined && now - lastTime < 5000) {
      return (
        current[postIdOrSlug] ??
        (knownPost.id ? current[knownPost.id] : undefined) ??
        (knownPost.slug ? current[knownPost.slug] : undefined) ??
        baseCount
      );
    }
    if (count === undefined) {
      for (const k of keysToCheck) {
        lastViewedDebounceMap.set(k, now);
      }
    }

    let nextVal: number;
    if (count !== undefined && count > baseCount) {
      nextVal = count;
    } else {
      const prevStored = Math.max(
        Number(current[postIdOrSlug] || 0),
        Number(knownPost.id ? current[knownPost.id] || 0 : 0),
        Number(knownPost.slug ? current[knownPost.slug] || 0 : 0)
      );
      const effectivePrev = prevStored > baseCount ? prevStored : baseCount;
      nextVal = effectivePrev + 1;
    }

    current[postIdOrSlug] = nextVal;
    if (knownPost.id) current[knownPost.id] = nextVal;
    if (knownPost.slug) current[knownPost.slug] = nextVal;

    window.localStorage.setItem(FORUM_VIEWS_STORAGE_KEY, JSON.stringify(current));
    window.dispatchEvent(
      new CustomEvent('schoolify:forum-view-updated', {
        detail: {
          postId: knownPost.id || postIdOrSlug,
          postSlug: knownPost.slug || postIdOrSlug,
          viewsCount: nextVal,
          all: current,
        },
      })
    );
    return nextVal;
  } catch {
    return 0;
  }
}

export function applyViewOverrides<
  T extends { id: string; slug?: string; viewsCount: number }
>(post: T): T {
  const overrides = getForumViewsOverrides();
  const override = overrides[post.id] ?? (post.slug ? overrides[post.slug] : undefined);
  if (override !== undefined) {
    return {
      ...post,
      viewsCount: Math.max(post.viewsCount || 0, override),
    };
  }
  return post;
}

export const FORUM_CUSTOM_POSTS_STORAGE_KEY = 'schoolify-forum-custom-posts';

export function getCustomStoredPosts(): ForumPost[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FORUM_CUSTOM_POSTS_STORAGE_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as ForumPost[];
    return list.map((p) => {
      const createdAt = p.createdAt || extractTimestampFromId(p.id);
      return {
        ...p,
        createdAt,
        timeAgo: createdAt
          ? formatRelativeTimeVi(createdAt, p.isPinned)
          : p.timeAgo || 'Gần đây',
      };
    });
  } catch {
    return [];
  }
}

export function saveCustomPost(post: ForumPost): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = getCustomStoredPosts();
    const updated = [
      post,
      ...existing.filter((p) => p.id !== post.id && p.slug !== post.slug),
    ];
    window.localStorage.setItem(
      FORUM_CUSTOM_POSTS_STORAGE_KEY,
      JSON.stringify(updated)
    );
    window.dispatchEvent(
      new CustomEvent('schoolify:forum-post-created', { detail: post })
    );
  } catch {}
}

export function removeCustomStoredPost(postIdOrSlug: string): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = postIdOrSlug.trim().toLowerCase();
    const existing = getCustomStoredPosts();
    const updated = existing.filter(
      (p) => p.id.toLowerCase() !== clean && p.slug?.toLowerCase() !== clean
    );
    window.localStorage.setItem(FORUM_CUSTOM_POSTS_STORAGE_KEY, JSON.stringify(updated));
  } catch {}
}

export const FORUM_DELETED_POSTS_KEY = 'schoolify_forum_deleted_post_ids';

export function getDeletedPostIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(FORUM_DELETED_POSTS_KEY);
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
  } catch {
    return new Set();
  }
}

export function markPostAsDeleted(postIdOrSlug: string): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = postIdOrSlug.trim().toLowerCase();
    const set = getDeletedPostIds();
    set.add(clean);
    window.localStorage.setItem(FORUM_DELETED_POSTS_KEY, JSON.stringify(Array.from(set)));
    removeCustomStoredPost(clean);
    window.dispatchEvent(
      new CustomEvent('schoolify:forum-post-deleted', { detail: { id: postIdOrSlug } })
    );
  } catch {}
}

export const FORUM_COMMENTS_STORAGE_PREFIX = 'schoolify_forum_comments_';
export const FORUM_REPLIES_COUNT_PREFIX = 'schoolify_forum_replies_count_';

export function getPostCommentCountOverride(postIdOrSlug: string): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const rawCount = window.localStorage.getItem(`${FORUM_REPLIES_COUNT_PREFIX}${postIdOrSlug}`);
    if (rawCount !== null && !isNaN(Number(rawCount))) {
      return Number(rawCount);
    }
    const rawComments = window.localStorage.getItem(`${FORUM_COMMENTS_STORAGE_PREFIX}${postIdOrSlug}`);
    if (rawComments) {
      const parsed = JSON.parse(rawComments);
      if (Array.isArray(parsed)) {
        return parsed.reduce((sum: number, c: any) => sum + 1 + (c?.replies?.length || 0), 0);
      }
    }
  } catch {}
  return null;
}

export function savePostCommentCountOverride(
  postId: string,
  postSlug: string | undefined,
  count: number
): void {
  if (typeof window === 'undefined') return;
  try {
    if (postId) {
      window.localStorage.setItem(`${FORUM_REPLIES_COUNT_PREFIX}${postId}`, String(count));
    }
    if (postSlug) {
      window.localStorage.setItem(`${FORUM_REPLIES_COUNT_PREFIX}${postSlug}`, String(count));
    }
    const customPosts = getCustomStoredPosts();
    let hasChanged = false;
    for (const p of customPosts) {
      if (p.id === postId || (postSlug && p.slug === postSlug)) {
        p.repliesCount = count;
        hasChanged = true;
      }
    }
    if (hasChanged) {
      window.localStorage.setItem(FORUM_CUSTOM_POSTS_STORAGE_KEY, JSON.stringify(customPosts));
    }
    window.dispatchEvent(
      new CustomEvent('schoolify:forum-comments-updated', {
        detail: { postId, postSlug, count },
      })
    );
  } catch {}
}

export function applyCommentCountOverrides<
  T extends { id: string; slug?: string; repliesCount: number }
>(post: T): T {
  if (typeof window === 'undefined') return post;
  try {
    const countById = post.id ? getPostCommentCountOverride(post.id) : null;
    const countBySlug = post.slug ? getPostCommentCountOverride(post.slug) : null;
    const resolved = countById !== null ? countById : countBySlug;
    if (resolved !== null && resolved >= 0) {
      return {
        ...post,
        repliesCount: resolved,
      };
    }
  } catch {}
  return post;
}

const SAVED_POSTS_STORAGE_PREFIX = 'schoolify-forum-saved-post-ids:';
const BOOKMARK_NOTES_STORAGE_PREFIX = 'schoolify-forum-bookmark-notes:';

export function getSavedPostsForUser(userId?: string | null): Record<string, boolean> {
  if (typeof window === 'undefined' || !userId) return {};
  try {
    const raw = window.localStorage.getItem(`${SAVED_POSTS_STORAGE_PREFIX}${userId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<string, boolean>;
    }
  } catch {
    // ignore storage read error
  }
  return {};
}

export function setSavedPostsForUser(
  userId: string | null | undefined,
  savedMap: Record<string, boolean>
): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    window.localStorage.setItem(
      `${SAVED_POSTS_STORAGE_PREFIX}${userId}`,
      JSON.stringify(savedMap)
    );
  } catch {
    // ignore storage write error
  }
}

export function getBookmarkNotesForUser(userId?: string | null): Record<string, string> {
  if (typeof window === 'undefined' || !userId) return {};
  try {
    const raw = window.localStorage.getItem(`${BOOKMARK_NOTES_STORAGE_PREFIX}${userId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<string, string>;
    }
  } catch {
    // ignore storage read error
  }
  return {};
}

export function setBookmarkNotesForUser(
  userId: string | null | undefined,
  notesMap: Record<string, string>
): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    window.localStorage.setItem(
      `${BOOKMARK_NOTES_STORAGE_PREFIX}${userId}`,
      JSON.stringify(notesMap)
    );
  } catch {
    // ignore storage write error
  }
}

export function isUserPostAuthor(post: ForumPost, authUser?: { id?: string } | null): boolean {
  if (!post || !authUser || !authUser.id) return false;
  const postAuthorId = (post.author as { id?: string } | undefined)?.id;
  if (!postAuthorId) return false;
  return String(postAuthorId).trim() === String(authUser.id).trim();
}

export function canUserManagePost(
  post: ForumPost,
  authUser?: { id?: string; role?: string } | null
): boolean {
  if (!post || !authUser || !authUser.id) return false;
  const roleUpper = String(authUser.role || '').toUpperCase();
  if (roleUpper === 'SUPER_ADMIN' || roleUpper === 'ADMIN') return true;
  return isUserPostAuthor(post, authUser);
}

export function slugifyVietnamese(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function createLocalForumPost(payload: CreateForumPostPayload): ForumPost {
  let authorId: string | undefined = undefined;
  let authorName = 'Thành viên Schoolify';
  let authorAvatar = DEFAULT_AVATAR;
  let authorRole = 'Học Sinh';
  let authorGrade = `${payload.grade}`;

  if (typeof window !== 'undefined') {
    const { user: u } = getCurrentAuthSnapshot();
    if (u) {
      authorId = u.id ? String(u.id) : undefined;
      authorName = u.fullname || u.name || authorName;
      authorAvatar = u.avatar || u.avatar_url || authorAvatar;
      if (u.role === 'TEACHER') authorRole = 'Giáo Viên';
      else if (u.role === 'SUPER_ADMIN' || u.role === 'ADMIN') authorRole = 'Ban Quản Trị';
    }
  }

  const baseSlug = slugifyVietnamese(payload.title) || 'cau-hoi-thao-luan';
  const slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
  const hasMath = Boolean(
    /\$.*\$|\\frac|\\sqrt|\\int|\\lim|\\vec|\\begin\{cases\}/.test(
      `${payload.title} ${payload.content}`
    )
  );

  return {
    id: `custom-post-${Date.now()}`,
    slug,
    title: payload.title.trim(),
    content: payload.content.trim(),
    contentPlain: payload.content.replace(/[\$#*`]/g, '').trim(),
    hasMath,
    subject: payload.subject,
    grade: payload.grade,
    chapterName: payload.chapter_name || undefined,
    tags: payload.tags && payload.tags.length > 0 ? payload.tags : [payload.subject, `Lớp ${payload.grade}`],
    attachments: payload.attachments || [],
    author: {
      id: authorId,
      name: authorName,
      avatar: authorAvatar,
      role: authorRole,
      grade: authorGrade,
    },
    repliesCount: 0,
    likesCount: 0,
    viewsCount: 0,
    isSolved: false,
    isPinned: false,
    isLocked: false,
    isLiked: false,
    isBookmarked: false,
    createdAt: new Date().toISOString(),
    timeAgo: 'Vừa xong',
  };
}

function getSeedPostsFallback(params?: ForumQueryParams): ForumPostsListResponse {
  const customPosts = getCustomStoredPosts();
  const seedList = ALL_FORUM_SEED_POSTS as unknown as ForumPost[];
  const deletedIds = getDeletedPostIds();

  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const combinedList: ForumPost[] = [];

  for (const p of [...customPosts, ...seedList]) {
    const idLower = (p.id || '').toLowerCase();
    const slugLower = (p.slug || '').toLowerCase();
    if (deletedIds.has(idLower) || deletedIds.has(slugLower)) continue;
    if (idLower && seenIds.has(idLower)) continue;
    if (slugLower && seenSlugs.has(slugLower)) continue;
    if (idLower) seenIds.add(idLower);
    if (slugLower) seenSlugs.add(slugLower);
    combinedList.push(p);
  }

  let list = combinedList
    .map(applyModerationOverrides)
    .map(applyViewOverrides)
    .map(applyCommentCountOverrides);

  if (params?.subject && params.subject !== 'Tất cả') {
    list = list.filter((p) => p.subject === params.subject);
  }
  if (params?.grade && params.grade !== 'ALL') {
    list = list.filter((p) => p.grade === Number(params.grade));
  }
  if (params?.status && params.status !== 'ALL') {
    if (params.status === 'DAY' || params.status === 'WEEK' || params.status === 'MONTH') {
      list = list.filter((p) =>
        isPostInTimeRange(p, params.status as 'DAY' | 'WEEK' | 'MONTH', params.timeValue)
      );
    } else if (params.status === 'SAVED') {
      list = list.filter((p) => Boolean(p.isBookmarked));
    } else if (params.status === 'UNSOLVED') {
      list = list.filter((p) => !p.isSolved);
    } else if (params.status === 'SOLVED') {
      list = list.filter((p) => Boolean(p.isSolved));
    } else if (params.status === 'HOT') {
      list = [...list].sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0));
    }
  }
  if (params?.search?.trim()) {
    const q = params.search.trim().toLowerCase();
    list = list.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
    );
  }
  if (params?.tag?.trim()) {
    const t = params.tag.trim().toLowerCase();
    list = list.filter((p) => p.tags.some((tag) => tag.toLowerCase() === t));
  }

  const page = Math.max(1, Number(params?.page || 1));
  const limit = Math.max(1, Number(params?.limit || 6));
  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const items = list.slice(start, start + limit);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

export function getSeedPostBySlugOrIdFallback(idOrSlug: string): ForumPost | null {
  const clean = idOrSlug.trim().toLowerCase();
  const deletedIds = getDeletedPostIds();
  if (deletedIds.has(clean)) return null;

  const customPosts = getCustomStoredPosts();
  const customFound = customPosts.find(
    (p) =>
      p.id.toLowerCase() === clean ||
      p.slug?.toLowerCase() === clean ||
      (clean.length > 5 && p.slug && (p.slug.toLowerCase().includes(clean) || clean.includes(p.slug.toLowerCase())))
  );
  if (customFound) {
    if (deletedIds.has(customFound.id.toLowerCase()) || (customFound.slug && deletedIds.has(customFound.slug.toLowerCase()))) {
      return null;
    }
    return applyCommentCountOverrides(applyViewOverrides(applyModerationOverrides(customFound)));
  }
  const found = (ALL_FORUM_SEED_POSTS as unknown as ForumPost[]).find(
    (p) =>
      p.id.toLowerCase() === clean ||
      p.slug?.toLowerCase() === clean ||
      (clean.length > 5 && p.slug && (p.slug.toLowerCase().includes(clean) || clean.includes(p.slug.toLowerCase())))
  );
  if (found && (deletedIds.has(found.id.toLowerCase()) || (found.slug && deletedIds.has(found.slug.toLowerCase())))) {
    return null;
  }
  return found ? applyCommentCountOverrides(applyViewOverrides(applyModerationOverrides(found))) : null;
}

async function enrichPostsWithLiveBadges(posts: ForumPost[]): Promise<ForumPost[]> {
  if (!posts || posts.length === 0) return posts;
  const authorIds = Array.from(
    new Set(
      posts
        .map((p) => (p.author?.id ? String(p.author.id).trim() : ''))
        .filter(Boolean)
    )
  );
  if (authorIds.length === 0) return posts;

  const badgeMap = await achievementsService.getBadgesForUsers(authorIds);
  if (!badgeMap || Object.keys(badgeMap).length === 0) return posts;

  return posts.map((p) => {
    const authorId = p.author?.id ? String(p.author.id).trim() : '';
    const liveBadge = authorId ? badgeMap[authorId] : undefined;
    if (!liveBadge) return p;
    return {
      ...p,
      author: {
        ...p.author,
        badgeTitle: liveBadge.badgeTitle || liveBadge.title || p.author.badgeTitle || null,
        achievementBadge: {
          code: liveBadge.code,
          title: liveBadge.title,
          icon: liveBadge.icon,
          badgeTitle: liveBadge.badgeTitle ?? null,
          category: liveBadge.category,
        },
      },
    };
  });
}

export const forumService = {
  /**
   * Xóa câu hỏi thảo luận (cho phép tác giả của bài viết hoặc Admin xóa)
   */
  async deletePost(idOrSlug: string): Promise<boolean> {
    markPostAsDeleted(idOrSlug);
    try {
      await fetch(`/api/v1/forum/posts/${encodeURIComponent(idOrSlug)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(false),
        credentials: 'include',
      });
    } catch {}
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('schoolify:forum-stats-dirty'));
    }
    return true;
  },

  /**
   * Lấy danh sách câu hỏi diễn đàn từ Backend API (`GET /api/v1/forum/posts`)
   */
  async getPosts(params?: ForumQueryParams): Promise<ForumPostsListResponse> {
    const page = Math.max(1, Number(params?.page || 1));
    const limit = Math.max(1, Number(params?.limit || 6));

    try {
      const qs = new URLSearchParams();
      if (params?.subject && params.subject !== 'Tất cả') {
        qs.set('subject', params.subject);
      }
      if (params?.grade && params.grade !== 'ALL') {
        qs.set('grade', String(params.grade));
      }
      if (params?.status && params.status !== 'ALL') {
        if (params.status === 'UNSOLVED') qs.set('is_solved', 'false');
        else if (params.status === 'SOLVED') qs.set('is_solved', 'true');
        else if (params.status === 'HOT') qs.set('sort', 'hot');
        else if (params.status === 'SAVED') qs.set('bookmarked', 'true');
        qs.set('status', params.status);
      }
      if (params?.sort) {
        qs.set('sort', params.sort);
      }
      if (params?.includeHidden) {
        qs.set('includeHidden', 'true');
      }
      if (params?.timeValue && params.timeValue > 0) {
        qs.set('timeValue', String(params.timeValue));
      }
      if (params?.search?.trim()) {
        qs.set('search', params.search.trim());
      }
      if (params?.tag?.trim()) {
        qs.set('tag', params.tag.trim());
      }
      qs.set('page', String(page));
      qs.set('limit', String(limit));

      const queryString = qs.toString();
      const url = `/api/v1/forum/posts${queryString ? `?${queryString}` : ''}`;

      const res = await fetch(url, {
        method: 'GET',
        headers: getAuthHeaders(false),
        credentials: 'include',
        cache: 'no-store',
      });

      if (!res.ok) {
        const fb = getSeedPostsFallback(params);
        return { ...fb, items: await enrichPostsWithLiveBadges(fb.items) };
      }

      const json = (await res.json()) as Record<string, unknown>;
      const dataField = json?.data as Record<string, unknown> | unknown[] | undefined;
      const responseSource = String(json?.source || '').toLowerCase();

      const rawArray: Record<string, unknown>[] = Array.isArray(dataField)
        ? (dataField as Record<string, unknown>[])
        : Array.isArray((dataField as Record<string, unknown>)?.items)
        ? ((dataField as Record<string, unknown>).items as Record<string, unknown>[])
        : Array.isArray(json?.items)
        ? (json.items as Record<string, unknown>[])
        : [];

      const rawModStates =
        (json?.moderation_states && typeof json.moderation_states === 'object'
          ? json.moderation_states
          : !Array.isArray(dataField) &&
              dataField?.moderation_states &&
              typeof dataField.moderation_states === 'object'
            ? dataField.moderation_states
            : {}) as Record<
          string,
          { is_pinned?: boolean; is_locked?: boolean; is_hidden?: boolean }
        >;

      const applyServerModeration = (p: ForumPost): ForumPost => {
        const st =
          rawModStates[p.id] ||
          (p.slug ? rawModStates[p.slug] : undefined);
        if (!st) return p;
        const nextPinned = st.is_pinned !== undefined ? Boolean(st.is_pinned) : p.isPinned;
        return {
          ...p,
          isPinned: nextPinned,
          isLocked: st.is_locked !== undefined ? Boolean(st.is_locked) : p.isLocked,
          isHidden: st.is_hidden !== undefined ? Boolean(st.is_hidden) : p.isHidden,
          timeAgo: p.createdAt ? formatRelativeTimeVi(p.createdAt, nextPinned) : p.timeAgo,
        };
      };

      const backendMapped = rawArray.map(mapBackendPostToForumPost);
      const isDatabaseSource = responseSource === 'database';

      let combinedAll: ForumPost[] = [];
      if (isDatabaseSource) {
        // Khi Backend chạy PostgreSQL thật (dev/prod): dùng 100% bài từ Database, tuyệt đối không trộn mảng cứng FE
        combinedAll = backendMapped;
      } else {
        const seedList = ALL_FORUM_SEED_POSTS as unknown as ForumPost[];
        const deletedIds = getDeletedPostIds();
        const seenIds = new Set<string>();
        const seenSlugs = new Set<string>();

        // Chế độ offline local: ưu tiên bài mới từ BE store -> 20 câu seed, áp dụng đầy đủ trạng thái kiểm duyệt thật từ BE
        for (const p of [...backendMapped, ...seedList]) {
          const idLower = (p.id || '').toLowerCase();
          const slugLower = (p.slug || '').toLowerCase();
          if (deletedIds.has(idLower) || deletedIds.has(slugLower)) continue;
          if (idLower && seenIds.has(idLower)) continue;
          if (slugLower && seenSlugs.has(slugLower)) continue;
          if (idLower) seenIds.add(idLower);
          if (slugLower) seenSlugs.add(slugLower);
          combinedAll.push(applyServerModeration(p));
        }
      }

      let list = combinedAll
        .filter((p) => Boolean(params?.includeHidden) || !p.isHidden)
        .map(applyViewOverrides)
        .map(applyCommentCountOverrides);

      if (params?.subject && params.subject !== 'Tất cả') {
        list = list.filter((p) => p.subject === params.subject);
      }
      if (params?.grade && params.grade !== 'ALL') {
        list = list.filter((p) => p.grade === Number(params.grade));
      }
      if (params?.status && params.status !== 'ALL') {
        if (params.status === 'DAY' || params.status === 'WEEK' || params.status === 'MONTH') {
          list = list.filter((p) =>
            isPostInTimeRange(p, params.status as 'DAY' | 'WEEK' | 'MONTH', params.timeValue)
          );
        } else if (params.status === 'SAVED') {
          list = list.filter((p) => Boolean(p.isBookmarked));
        } else if (params.status === 'UNSOLVED') {
          list = list.filter((p) => !p.isSolved);
        } else if (params.status === 'SOLVED') {
          list = list.filter((p) => Boolean(p.isSolved));
        } else if (params.status === 'HOT') {
          list = [...list].sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0));
        }
      }
      if (params?.search?.trim()) {
        const q = params.search.trim().toLowerCase();
        list = list.filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            p.content.toLowerCase().includes(q) ||
            p.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      if (params?.tag?.trim()) {
        const t = params.tag.trim().toLowerCase();
        list = list.filter((p) => p.tags.some((tag) => tag.toLowerCase() === t));
      }

      const total = list.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const start = (page - 1) * limit;
      const slicedItems = list.slice(start, start + limit);
      const items = await enrichPostsWithLiveBadges(slicedItems);

      return {
        items,
        pagination: {
          page,
          limit,
          total,
          totalPages,
        },
      };
    } catch (err) {
      console.warn('[forumService.getPosts] Failed, using seed posts fallback:', err);
      const fb = getSeedPostsFallback(params);
      return { ...fb, items: await enrichPostsWithLiveBadges(fb.items) };
    }
  },

  /**
   * Lấy chi tiết 1 bài thảo luận theo ID hoặc Slug (`GET /api/v1/forum/posts/:idOrSlug`)
   */
  async getPostBySlugOrId(idOrSlug: string): Promise<ForumPost | null> {
    const fetchLiveModerationStates = async (): Promise<
      Record<string, { is_pinned?: boolean; is_locked?: boolean; is_hidden?: boolean }>
    > => {
      try {
        const stRes = await fetch('/api/v1/forum/moderation-states', {
          method: 'GET',
          headers: getAuthHeaders(false),
          cache: 'no-store',
        });
        if (!stRes.ok) return {};
        const stJson = (await stRes.json()) as Record<string, unknown>;
        return (
          (stJson?.data as Record<
            string,
            { is_pinned?: boolean; is_locked?: boolean; is_hidden?: boolean }
          >) || {}
        );
      } catch {
        return {};
      }
    };

    const mergeServerModeration = (
      post: ForumPost,
      states: Record<string, { is_pinned?: boolean; is_locked?: boolean; is_hidden?: boolean }>
    ): ForumPost => {
      const st = states[post.id] || (post.slug ? states[post.slug] : undefined);
      if (!st) return post;
      const nextPinned = st.is_pinned !== undefined ? Boolean(st.is_pinned) : post.isPinned;
      return {
        ...post,
        isPinned: nextPinned,
        isLocked: st.is_locked !== undefined ? Boolean(st.is_locked) : post.isLocked,
        isHidden: st.is_hidden !== undefined ? Boolean(st.is_hidden) : post.isHidden,
        timeAgo: post.createdAt ? formatRelativeTimeVi(post.createdAt, nextPinned) : post.timeAgo,
      };
    };

    try {
      const [res, liveStates] = await Promise.all([
        fetch(`/api/v1/forum/posts/${encodeURIComponent(idOrSlug)}?trackView=false`, {
          method: 'GET',
          headers: getAuthHeaders(false),
          cache: 'no-store',
        }),
        fetchLiveModerationStates(),
      ]);
      if (res.ok) {
        const json = (await res.json()) as Record<string, unknown>;
        const dataObj = json?.data as Record<string, unknown> | undefined;
        const raw = (dataObj?.post || dataObj || json?.post) as
          | Record<string, unknown>
          | undefined;
        if (raw) {
          const mapped = mergeServerModeration(
            applyCommentCountOverrides(applyViewOverrides(mapBackendPostToForumPost(raw))),
            liveStates
          );
          const [enriched] = await enrichPostsWithLiveBadges([mapped]);
          return enriched || mapped;
        }
      }
      const fallback = getSeedPostBySlugOrIdFallback(idOrSlug);
      if (!fallback) return null;
      const syncedFallback = mergeServerModeration(fallback, liveStates);
      const [enrichedFallback] = await enrichPostsWithLiveBadges([syncedFallback]);
      return enrichedFallback || syncedFallback;
    } catch (err) {
      console.warn('[forumService.getPostBySlugOrId] Failed, using seed fallback:', err);
      const fallback = getSeedPostBySlugOrIdFallback(idOrSlug);
      if (!fallback) return null;
      const [enrichedFallback] = await enrichPostsWithLiveBadges([fallback]);
      return enrichedFallback || fallback;
    }
  },

  /**
   * Upload ảnh chụp đề bài / vở nháp (<= 5MB) qua Backend Cloudinary (`POST /api/v1/forum/upload`)
   */
  async uploadImage(
    file: File,
    folder?: string
  ): Promise<{
    ok: boolean;
    url?: string;
    publicId?: string;
    provider?: string;
    message?: string;
  }> {
    const MAX_BYTES = 5 * 1024 * 1024;
    if (file.size > MAX_BYTES) {
      return {
        ok: false,
        message: `Ảnh "${file.name}" vượt quá dung lượng tối đa 5MB cho phép!`,
      };
    }

    try {
      const formData = new FormData();
      formData.append('file', file);

      const uploadUrl = folder
        ? `/api/v1/forum/upload?folder=${encodeURIComponent(folder)}`
        : '/api/v1/forum/upload';

      const res = await fetch(uploadUrl, {
        method: 'POST',
        headers: getAuthHeaders(false), // Không đặt Content-Type: application/json để trình duyệt tự gắn multipart boundary
        body: formData,
      });

      const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (!res.ok) {
        return {
          ok: false,
          message: String(
            json?.message || `Không thể tải ảnh lên Cloudinary (Mã lỗi ${res.status})`
          ),
        };
      }

      const dataObj = (json?.data as Record<string, unknown>) || json || {};
      const resolvedUrl = String(
        dataObj.secure_url || dataObj.url || json?.secure_url || json?.url || ''
      );

      if (!resolvedUrl) {
        return {
          ok: false,
          message: 'Backend không trả về đường dẫn ảnh (secure_url / url).',
        };
      }

      return {
        ok: true,
        url: resolvedUrl,
        publicId: dataObj.public_id ? String(dataObj.public_id) : undefined,
      };
    } catch (err: unknown) {
      return {
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'Lỗi kết nối tới API Upload ảnh của Backend.',
      };
    }
  },

  /**
   * Tạo câu hỏi thảo luận mới (`POST /api/v1/forum/posts`)
   */
  async createPost(payload: CreateForumPostPayload): Promise<{
    ok: boolean;
    post?: ForumPost;
    message?: string;
  }> {
    const activeAuthUser = getCurrentAuthSnapshot().user;
    try {
      const res = await fetch('/api/v1/forum/posts', {
        method: 'POST',
        headers: getAuthHeaders(true),
        credentials: 'include',
        body: JSON.stringify({
          title: payload.title.trim(),
          content: payload.content.trim(),
          subject: payload.subject,
          grade: payload.grade,
          grade_level: payload.grade,
          chapter_name: payload.chapter_name,
          tags: payload.tags || [payload.subject, `Lớp ${payload.grade}`],
          attachments: payload.attachments || [],
          ...(activeAuthUser?.id ? { authorId: String(activeAuthUser.id) } : {}),
          has_math: /\$.*\$|\\frac|\\sqrt|\\int|\\lim|\\vec|\\begin\{cases\}/.test(
            `${payload.title} ${payload.content}`
          ),
        }),
      });

      const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (res.ok && json) {
        const dataObj = json?.data as Record<string, unknown> | undefined;
        const rawCreated = (dataObj?.post || dataObj || json?.post) as
          | Record<string, unknown>
          | undefined;
        if (rawCreated) {
          const mappedPost = mapBackendPostToForumPost(rawCreated);
          const resolvedAuthor =
            activeAuthUser?.id &&
            (!mappedPost.author?.id || String(mappedPost.author.id) !== String(activeAuthUser.id))
              ? {
                  ...mappedPost.author,
                  id: String(activeAuthUser.id),
                  name: activeAuthUser.fullname || activeAuthUser.name || mappedPost.author.name,
                }
              : mappedPost.author;
          const post: ForumPost = {
            ...applyViewOverrides({
              ...mappedPost,
              author: resolvedAuthor,
            }),
            viewsCount: 0,
          };
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('schoolify:forum-stats-dirty'));
            window.dispatchEvent(
              new CustomEvent('tokens-updated', { detail: { refreshFromBackend: true } })
            );
            useNotificationsStore.getState().syncFromBackend().catch(() => {});
            const unlocked = Array.isArray(dataObj?.unlockedAchievements)
              ? (dataObj.unlockedAchievements as Array<{
                  title?: string;
                  icon?: string;
                  badgeTitle?: string | null;
                  rewardLightning?: number;
                  rewardGem?: number;
                }>)
              : [];
            for (const ach of unlocked) {
              const parts: string[] = [];
              if ((ach.rewardLightning || 0) > 0) parts.push(`+${ach.rewardLightning} Tia Sáng ✨`);
              if ((ach.rewardGem || 0) > 0) parts.push(`+${ach.rewardGem} Ngọc 💎`);
              const rewardText =
                parts.length > 0 ? `Nhận thưởng ${parts.join(' & ')}` : 'Đã mở khóa thành tựu';
              const titleSuffix = ach.badgeTitle ? ` • Danh hiệu: "${ach.badgeTitle}"` : '';
              toast.success(`${ach.icon || '🏆'} Mở khóa thành tựu: ${ach.title || 'Thành tựu mới'}!`, {
                description: `${rewardText}${titleSuffix}`,
              });
            }
          }
          return {
            ok: true,
            post,
            message: String(json?.message || 'Đăng câu hỏi thành công!'),
          };
        }
      }
    } catch (err: unknown) {
      console.warn('[forumService.createPost] Backend API call failed, using local offline fallback:', err);
    }

    // Fallback: Khi backend offline hoặc trả về mã lỗi 500, lưu câu hỏi trực tiếp vào kho dữ liệu
    const localPost = createLocalForumPost(payload);
    saveCustomPost(localPost);
    return {
      ok: true,
      post: localPost,
      message: 'Đăng câu hỏi thành công!',
    };
  },

  /**
   * Chỉnh sửa câu hỏi (`PATCH /api/v1/forum/posts/:id`)
   * Chỉ tác giả hoặc Quản trị viên mới được chỉnh sửa.
   */
  async updatePost(
    postIdOrSlug: string,
    payload: Partial<CreateForumPostPayload>,
    fallbackPost?: ForumPost | null
  ): Promise<{
    ok: boolean;
    post?: ForumPost;
    message?: string;
  }> {
    const activeAuthUser = getCurrentAuthSnapshot().user;
    try {
      const res = await fetch(
        `/api/v1/forum/posts/${encodeURIComponent(postIdOrSlug)}`,
        {
          method: 'PATCH',
          headers: getAuthHeaders(true),
          credentials: 'include',
          body: JSON.stringify({
            ...(payload.title !== undefined ? { title: payload.title.trim() } : {}),
            ...(payload.content !== undefined ? { content: payload.content.trim() } : {}),
            ...(payload.subject !== undefined ? { subject: payload.subject } : {}),
            ...(payload.grade !== undefined
              ? { grade: payload.grade, grade_level: payload.grade }
              : {}),
            ...(payload.chapter_name !== undefined
              ? { chapter_name: payload.chapter_name }
              : {}),
            ...(payload.tags !== undefined ? { tags: payload.tags } : {}),
            ...(payload.attachments !== undefined
              ? { attachments: payload.attachments }
              : {}),
            ...(activeAuthUser?.id ? { userId: String(activeAuthUser.id) } : {}),
          }),
        }
      );

      const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (!res.ok) {
        return {
          ok: false,
          message: String(
            json?.message ||
              `Không thể cập nhật bài viết (Mã lỗi ${res.status}).`
          ),
        };
      }

      const dataObj = json?.data as Record<string, unknown> | undefined;
      const rawUpdated = (dataObj?.post || dataObj || json?.post) as
        | Record<string, unknown>
        | undefined;

      if (rawUpdated) {
        const mapped = applyCommentCountOverrides(
          applyViewOverrides(mapBackendPostToForumPost(rawUpdated))
        );
        const mergedPost: ForumPost = fallbackPost
          ? {
              ...fallbackPost,
              ...mapped,
              author: {
                ...fallbackPost.author,
                ...mapped.author,
                achievementBadge:
                  mapped.author.achievementBadge || fallbackPost.author.achievementBadge,
                badgeTitle: mapped.author.badgeTitle || fallbackPost.author.badgeTitle,
              },
              isBookmarked: fallbackPost.isBookmarked,
              isLiked: fallbackPost.isLiked,
            }
          : mapped;

        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('schoolify:forum-post-updated', {
              detail: { post: mergedPost },
            })
          );
        }

        return {
          ok: true,
          post: mergedPost,
          message: String(json?.message || 'Cập nhật bài viết thành công!'),
        };
      }

      return {
        ok: false,
        message: 'Máy chủ không trả về dữ liệu bài viết sau khi cập nhật.',
      };
    } catch (err: unknown) {
      return {
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'Lỗi kết nối tới máy chủ khi cập nhật bài viết.',
      };
    }
  },

  /**
   * Tăng 1 lượt xem khi người dùng bấm vào xem bài viết
   */
  async incrementPostView(postIdOrSlug: string): Promise<{ ok: boolean; viewsCount?: number }> {
    const clean = postIdOrSlug.trim().toLowerCase();
    const knownPost = resolveKnownPostForViews(postIdOrSlug);
    const keysToCheck = [
      clean,
      knownPost.id?.toLowerCase(),
      knownPost.slug?.toLowerCase(),
    ].filter((k): k is string => Boolean(k));
    const lastTime = Math.max(
      0,
      ...keysToCheck.map((k) => lastViewedDebounceMap.get(k) || 0)
    );
    if (Date.now() - lastTime < 5000) {
      return { ok: true };
    }

    const nextCount = saveForumViewOverride(postIdOrSlug);
    try {
      const res = await fetch(
        `/api/v1/forum/posts/${encodeURIComponent(postIdOrSlug)}/view`,
        {
          method: 'POST',
          headers: getAuthHeaders(true),
        }
      );
      if (res.ok) {
        const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
        const dataObj = json?.data as Record<string, unknown> | undefined;
        if (typeof dataObj?.views_count === 'number' && Number(dataObj.views_count) > nextCount) {
          saveForumViewOverride(postIdOrSlug, Number(dataObj.views_count));
          return { ok: true, viewsCount: Number(dataObj.views_count) };
        }
      }
    } catch {
      // offline fallback
    }
    return { ok: true, viewsCount: nextCount };
  },

  /**
   * Thả cảm xúc / Like câu hỏi (`POST /api/v1/forum/posts/:id/like`)
   */
  async toggleLikePost(postId: string): Promise<{
    ok: boolean;
    likesCount?: number;
    isLiked?: boolean;
  }> {
    try {
      const res = await fetch(
        `/api/v1/forum/posts/${encodeURIComponent(postId)}/like`,
        {
          method: 'POST',
          headers: getAuthHeaders(true),
          body: JSON.stringify({ type: 'LIKE' }),
        }
      );
      if (!res.ok) return { ok: false };
      const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      const dataObj = json?.data as Record<string, unknown> | undefined;
      return {
        ok: true,
        likesCount:
          dataObj?.likes_count !== undefined
            ? Number(dataObj.likes_count)
            : dataObj?.likesCount !== undefined
            ? Number(dataObj.likesCount)
            : undefined,
        isLiked: Boolean(dataObj?.is_liked ?? dataObj?.isLiked),
      };
    } catch {
      return { ok: false };
    }
  },

  /**
   * Lấy danh sách bài đã lưu & ghi chú cá nhân của ĐÚNG tài khoản đang đăng nhập (`GET /api/v1/forum/bookmarks`)
   */
  async getUserBookmarks(): Promise<{
    ok: boolean;
    savedMap: Record<string, boolean>;
    notesMap: Record<string, string>;
  }> {
    const activeUser = getCurrentAuthSnapshot().user;
    const uid = activeUser?.id ? String(activeUser.id) : null;
    if (!uid) {
      return { ok: true, savedMap: {}, notesMap: {} };
    }

    try {
      const res = await fetch('/api/v1/forum/bookmarks', {
        method: 'GET',
        headers: getAuthHeaders(false),
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) {
        return {
          ok: false,
          savedMap: getSavedPostsForUser(uid),
          notesMap: getBookmarkNotesForUser(uid),
        };
      }
      const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      const rawItems = Array.isArray(json?.data) ? (json.data as Array<Record<string, unknown>>) : [];

      const savedMap: Record<string, boolean> = {};
      const notesMap: Record<string, string> = {};

      for (const item of rawItems) {
        const postObj = (item.post as Record<string, unknown> | undefined) || undefined;
        const postId = String(item.post_id ?? postObj?.id ?? '').trim();
        const postSlug = String(item.slug ?? postObj?.slug ?? '').trim();
        const noteText = typeof item.note === 'string' ? item.note.trim() : '';

        if (postId) {
          savedMap[postId] = true;
          if (noteText) notesMap[postId] = noteText;
        }
        if (postSlug) {
          savedMap[postSlug] = true;
          if (noteText) notesMap[postSlug] = noteText;
        }
      }

      setSavedPostsForUser(uid, savedMap);
      setBookmarkNotesForUser(uid, notesMap);

      return { ok: true, savedMap, notesMap };
    } catch {
      return {
        ok: false,
        savedMap: getSavedPostsForUser(uid),
        notesMap: getBookmarkNotesForUser(uid),
      };
    }
  },

  /**
   * Lưu / Bỏ lưu câu hỏi (`POST /api/v1/forum/posts/:id/bookmark`)
   */
  async toggleBookmarkPost(
    postId: string,
    note?: string
  ): Promise<{
    ok: boolean;
    isBookmarked?: boolean;
    note?: string | null;
  }> {
    try {
      const res = await fetch(
        `/api/v1/forum/posts/${encodeURIComponent(postId)}/bookmark`,
        {
          method: 'POST',
          headers: getAuthHeaders(true),
          credentials: 'include',
          body: JSON.stringify(note !== undefined ? { note } : {}),
        }
      );
      if (!res.ok) return { ok: false };
      const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      const dataObj = json?.data as Record<string, unknown> | undefined;
      return {
        ok: true,
        isBookmarked: Boolean(dataObj?.is_bookmarked ?? dataObj?.isBookmarked ?? json?.is_bookmarked),
        note:
          typeof dataObj?.note === 'string'
            ? dataObj.note
            : typeof json?.note === 'string'
              ? json.note
              : null,
      };
    } catch {
      return { ok: false };
    }
  },

  /**
   * Cập nhật ghi chú cá nhân cho bài viết đã lưu (`PATCH /api/v1/forum/posts/:id/bookmark`)
   */
  async updateBookmarkNote(
    postId: string,
    note: string
  ): Promise<{
    ok: boolean;
    isBookmarked?: boolean;
    note?: string | null;
    message?: string;
  }> {
    try {
      const res = await fetch(
        `/api/v1/forum/posts/${encodeURIComponent(postId)}/bookmark`,
        {
          method: 'PATCH',
          headers: getAuthHeaders(true),
          credentials: 'include',
          body: JSON.stringify({ note }),
        }
      );
      const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (!res.ok) {
        return {
          ok: false,
          message: String(json?.message || 'Không thể lưu ghi chú cá nhân.'),
        };
      }
      const dataObj = json?.data as Record<string, unknown> | undefined;
      return {
        ok: true,
        isBookmarked: true,
        note: typeof dataObj?.note === 'string' ? dataObj.note : null,
        message: String(json?.message || 'Đã lưu ghi chú cá nhân!'),
      };
    } catch {
      return { ok: false, message: 'Lỗi kết nối máy chủ khi lưu ghi chú.' };
    }
  },

  /**
   * Ghim / Bỏ ghim bài viết (Admin)
   */
  async togglePinPost(postId: string, nextState: boolean, slug?: string): Promise<boolean> {
    try {
      const res = await fetch(`/api/v1/forum/moderation/posts/${encodeURIComponent(postId)}/pin`, {
        method: 'PATCH',
        headers: getAuthHeaders(true),
        credentials: 'include',
        body: JSON.stringify({ ...(slug ? { slug } : {}), nextState }),
      });
      if (!res.ok) return false;
      saveForumModerationOverride(postId, { isPinned: nextState });
      if (slug) saveForumModerationOverride(slug, { isPinned: nextState });
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Khóa / Mở khóa bài viết (Admin)
   */
  async toggleLockPost(postId: string, nextState: boolean, slug?: string): Promise<boolean> {
    try {
      const res = await fetch(`/api/v1/forum/moderation/posts/${encodeURIComponent(postId)}/lock`, {
        method: 'PATCH',
        headers: getAuthHeaders(true),
        credentials: 'include',
        body: JSON.stringify({ ...(slug ? { slug } : {}), nextState }),
      });
      if (!res.ok) return false;
      saveForumModerationOverride(postId, { isLocked: nextState });
      if (slug) saveForumModerationOverride(slug, { isLocked: nextState });
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Ẩn / Hiện bài viết (Admin)
   */
  async toggleHidePost(postId: string, nextState: boolean, slug?: string): Promise<boolean> {
    try {
      const res = await fetch(`/api/v1/forum/moderation/posts/${encodeURIComponent(postId)}/hide`, {
        method: 'PATCH',
        headers: getAuthHeaders(true),
        credentials: 'include',
        body: JSON.stringify({ ...(slug ? { slug } : {}), nextState }),
      });
      if (!res.ok) return false;
      saveForumModerationOverride(postId, { isHidden: nextState });
      if (slug) saveForumModerationOverride(slug, { isHidden: nextState });
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Gửi báo cáo vi phạm từ Diễn đàn công khai lên Backend và đồng bộ sang trang Admin
   */
  async createReport(payload: CreateForumReportPayload): Promise<{
    ok: boolean;
    message: string;
    report?: AdminForumReportItem;
  }> {
    const defaultSuccessMsg =
      'Cảm ơn bạn đã gửi báo cáo vi phạm. Quản trị viên sẽ sớm kiểm duyệt nội dung này để giữ gìn môi trường học tập lành mạnh.';

    try {
      const res = await fetch('/api/v1/forum/reports', {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify(payload),
      });

      const resJson = (await res.json().catch(() => null)) as Record<string, unknown> | null;

      if (res.ok && resJson) {
        const rawReport = (resJson.data as Record<string, unknown>) || null;
        const mappedReport = rawReport
          ? mapBackendReportToItem({
              ...rawReport,
              target_title:
                rawReport.target_title ??
                (rawReport.post as Record<string, unknown> | undefined)?.title ??
                (rawReport.comment as Record<string, unknown> | undefined)?.content ??
                payload.targetTitle,
              reporterName: payload.reporterName,
              reporterRole: payload.reporterRole,
            })
          : mapBackendReportToItem({
              id: `rep-${Date.now()}`,
              reporter_id: payload.userId || 'seed-student-01',
              reporterName: payload.reporterName,
              reporterRole: payload.reporterRole,
              target_type: payload.targetType,
              post_id: payload.targetType === 'POST' ? payload.targetId : null,
              comment_id: payload.targetType === 'COMMENT' ? payload.targetId : null,
              target_title: payload.targetTitle,
              reason: payload.reason,
              description: payload.description,
              evidence_urls: payload.evidenceUrls || [],
              status: 'PENDING',
              created_at: new Date().toISOString(),
            });

        const existing = readLocalReports().filter((r) => r.id !== mappedReport.id);
        writeLocalReports([mappedReport, ...existing]);
        pushReportNotificationToBell(mappedReport);

        return {
          ok: true,
          message: String(resJson.message || defaultSuccessMsg),
          report: mappedReport,
        };
      }
    } catch {
      // fallback to local persistence when BE unreachable
    }

    const localReport = mapBackendReportToItem({
      id: `rep-local-${Date.now()}`,
      reporter_id: payload.userId || 'seed-student-01',
      reporterName: payload.reporterName || 'Học sinh Schoolify',
      reporterRole: payload.reporterRole || 'STUDENT',
      target_type: payload.targetType,
      post_id: payload.targetType === 'POST' ? payload.targetId : null,
      comment_id: payload.targetType === 'COMMENT' ? payload.targetId : null,
      target_title: payload.targetTitle,
      reason: payload.reason,
      description: payload.description,
      evidence_urls: payload.evidenceUrls || [],
      status: 'PENDING',
      created_at: new Date().toISOString(),
    });
    const existing = readLocalReports();
    writeLocalReports([localReport, ...existing]);
    pushReportNotificationToBell(localReport);

    return {
      ok: true,
      message: defaultSuccessMsg,
      report: localReport,
    };
  },

  /**
   * Lấy danh sách báo cáo vi phạm cho trang Quản trị Diễn đàn (Admin)
   */
  async getAdminReports(params?: {
    status?: string;
    targetType?: string;
  }): Promise<AdminForumReportItem[]> {
    const qs = new URLSearchParams();
    qs.set('limit', '100');
    if (params?.status && params.status !== 'ALL') {
      qs.set('status', params.status);
    }
    if (params?.targetType && params.targetType !== 'ALL') {
      qs.set('targetType', params.targetType);
    }

    let backendItems: AdminForumReportItem[] = [];
    let fetchedFromBackend = false;
    try {
      const res = await fetch(`/api/v1/forum/moderation/reports?${qs.toString()}`, {
        method: 'GET',
        headers: getAuthHeaders(false),
        credentials: 'include',
        cache: 'no-store',
      });
      if (res.ok) {
        const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
        const arr = Array.isArray(json?.data) ? (json.data as Record<string, unknown>[]) : [];
        backendItems = arr.map(mapBackendReportToItem);
        fetchedFromBackend = true;
      }
    } catch {
      // fallback to local reports only when Backend is unreachable
    }

    // Khi Backend API trả về thành công, dùng trực tiếp dữ liệu thật từ Backend (không trộn rác localStorage)
    if (fetchedFromBackend) {
      const grouped = groupReportsByTarget(backendItems);
      writeLocalReports(grouped, false);
      return grouped;
    }

    const localItems = readLocalReports().map((item) => ({
      ...item,
      createdAt: item.createdAtIso ? formatRelativeTimeVi(item.createdAtIso) : item.createdAt,
    }));
    return groupReportsByTarget(localItems);
  },

  /**
   * Duyệt / Bác bỏ báo cáo vi phạm (Admin) & đồng bộ chế tài sang diễn đàn
   */
  async resolveAdminReport(
    reportId: string,
    payload: {
      status: 'RESOLVED' | 'REJECTED';
      moderationAction?: string;
      adminNote?: string;
      targetType?: 'POST' | 'COMMENT';
      targetId?: string;
      reportIds?: string[];
    }
  ): Promise<boolean> {
    const targetIdsSet = new Set<string>([reportId, ...(payload.reportIds || [])]);
    const normalizedTargetId = payload.targetId?.trim().toLowerCase();

    // 1. Gọi API Backend duyệt báo cáo TRƯỚC để tránh race-condition reload lại trạng thái PENDING cũ
    try {
      await fetch(`/api/v1/forum/moderation/reports/${encodeURIComponent(reportId)}/resolve`, {
        method: 'PATCH',
        headers: getAuthHeaders(true),
        credentials: 'include',
        body: JSON.stringify({
          status: payload.status,
          moderationAction: payload.moderationAction || 'NONE',
          adminNote: payload.adminNote,
        }),
      });
    } catch {
      // offline fallback
    }

    // 2. Đồng bộ trạng thái ẩn bài sang UI cùng trình duyệt (Backend resolveReport đã tự cập nhật DB + gửi 1 thông báo duy nhất cho tác giả)
    if (
      payload.status === 'RESOLVED' &&
      payload.targetType === 'POST' &&
      payload.targetId &&
      (payload.moderationAction === 'HIDE_CONTENT' ||
        payload.moderationAction === 'DELETE_CONTENT')
    ) {
      saveForumModerationOverride(payload.targetId, { isHidden: true });
    }

    // 3. Đồng bộ lại cache local im lặng (không bắn event reload ngược)
    const local = readLocalReports();
    const updatedLocal = local.map((r) => {
      const sameTarget =
        Boolean(normalizedTargetId) &&
        r.targetType === payload.targetType &&
        r.targetId.trim().toLowerCase() === normalizedTargetId &&
        r.status === 'PENDING';
      if (targetIdsSet.has(r.id) || sameTarget) {
        return {
          ...r,
          status: payload.status,
          moderationAction: payload.moderationAction || 'NONE',
          adminNote: payload.adminNote || r.adminNote,
        };
      }
      return r;
    });
    writeLocalReports(updatedLocal, false);

    return true;
  },

  /**
   * Xóa 1 lịch sử báo cáo đã xử lý (RESOLVED / REJECTED) (Admin)
   */
  async deleteAdminReport(
    reportId: string,
    reportIds?: string[]
  ): Promise<{ ok: boolean; message?: string }> {
    const allIds = Array.from(
      new Set([reportId, ...(reportIds || [])].map((x) => x.trim()).filter(Boolean))
    );
    const idSet = new Set(allIds);

    try {
      const extraIds = allIds.filter((id) => id !== reportId);
      const qs = extraIds.length > 0 ? `?ids=${encodeURIComponent(extraIds.join(','))}` : '';
      const res = await fetch(
        `/api/v1/forum/moderation/reports/${encodeURIComponent(reportId)}${qs}`,
        {
          method: 'DELETE',
          headers: getAuthHeaders(false),
          credentials: 'include',
        }
      );
      const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (!res.ok) {
        return {
          ok: false,
          message: String(json?.message || 'Không thể xóa lịch sử báo cáo này.'),
        };
      }
      const remainingLocal = readLocalReports().filter(
        (r) =>
          !idSet.has(r.id) &&
          !(r.reportIds || []).some((subId) => idSet.has(subId))
      );
      writeLocalReports(remainingLocal, false);
      return {
        ok: true,
        message: String(json?.message || 'Đã xóa lịch sử báo cáo thành công.'),
      };
    } catch {
      return { ok: false, message: 'Lỗi kết nối máy chủ khi xóa lịch sử báo cáo.' };
    }
  },

  /**
   * Dọn toàn bộ lịch sử báo cáo đã xử lý (RESOLVED / REJECTED), giữ nguyên PENDING (Admin)
   */
  async clearResolvedAdminReports(): Promise<{
    ok: boolean;
    deletedCount?: number;
    message?: string;
  }> {
    try {
      const res = await fetch('/api/v1/forum/moderation/reports/resolved/clear', {
        method: 'DELETE',
        headers: getAuthHeaders(false),
        credentials: 'include',
      });
      const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (!res.ok) {
        return {
          ok: false,
          message: String(json?.message || 'Không thể dọn lịch sử báo cáo.'),
        };
      }
      const onlyPendingLocal = readLocalReports().filter((r) => r.status === 'PENDING');
      writeLocalReports(onlyPendingLocal, false);
      const dataObj = json?.data as Record<string, unknown> | undefined;
      return {
        ok: true,
        deletedCount:
          typeof dataObj?.deleted_count === 'number' ? dataObj.deleted_count : undefined,
        message: String(json?.message || 'Đã dọn sạch lịch sử báo cáo đã xử lý.'),
      };
    } catch {
      return { ok: false, message: 'Lỗi kết nối máy chủ khi dọn lịch sử báo cáo.' };
    }
  },

  async getCommunityStats(): Promise<{
    ok: boolean;
    topContributors: ForumContributor[];
    source?: 'database' | 'offline';
  }> {
    try {
      const res = await fetch('/api/v1/forum/community-stats', {
        method: 'GET',
        cache: 'no-store',
        credentials: 'include',
      });
      if (!res.ok) {
        return { ok: false, topContributors: [] };
      }
      const json = await res.json().catch(() => null);
      const data = json?.data ?? json;
      const rawList = Array.isArray(data?.top_contributors)
        ? data.top_contributors
        : [];

      const topContributors: ForumContributor[] = rawList
        .slice(0, 3)
        .map((item: any, index: number) => {
          const postsCount = Number(item?.posts_count ?? 0);
          const commentsCount = Number(
            item?.comments_count ?? item?.answers_count ?? 0,
          );
          const totalActivity = Number(
            item?.total_activity ?? postsCount + commentsCount,
          );
          return {
            rank: Number(item?.rank ?? index + 1),
            user_id: String(item?.user_id ?? `user-${index}`),
            name: String(item?.name ?? 'Thành viên Schoolify'),
            avatar_url: item?.avatar_url ? String(item.avatar_url) : null,
            role: String(item?.role ?? 'Thành viên Diễn đàn'),
            posts_count: postsCount,
            comments_count: commentsCount,
            total_activity: totalActivity,
            posts_label: String(item?.posts_label || `${postsCount} bài đăng`),
            comments_label: String(
              item?.comments_label || `${commentsCount} bình luận`,
            ),
          };
        });

      return {
        ok: true,
        topContributors,
        source: data?.source,
      };
    } catch {
      return { ok: false, topContributors: [] };
    }
  },
};

export interface ForumContributor {
  rank: number;
  user_id: string;
  name: string;
  avatar_url?: string | null;
  role: string;
  posts_count: number;
  comments_count: number;
  total_activity: number;
  posts_label: string;
  comments_label: string;
}
