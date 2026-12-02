'use client';

import * as React from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  ThumbsUp,
  MessageSquare,
  CornerDownRight,
  CheckCircle2,
  Image as ImageIcon,
  X,
  Send,
  Sparkles,
  Eye,
  Edit3,
  Award,
  ShieldCheck,
  Clock,
  HelpCircle,
  Lock,
  LogIn,
  Trash2,
  Flag,
  Loader2,
  AlertCircle,
  Calendar,
  ZoomIn,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { MathRenderer } from '@/components/ui/math-renderer';
import { cn } from '@/lib/utils';
import { useNotificationsStore } from '@/store/notifications.store';
import { useAuthStore } from '@/store/auth.store';
import {
  notifyUnlockedAchievements,
  UnlockedAchievementPayload,
} from '@/services/achievements.service';
import { formatForumPostTimestamp } from '@/services/forum.service';
import { ReportModal } from './ReportModal';
import { savePostCommentCountOverride } from '@/services/forum.service';
import {
  AchievementBadgeIcon,
  ForumCornerAchievementBadge,
  type AuthorAchievementBadge,
} from '@/components/achievements/AchievementBadgeIcon';

export type ForumReactionType = 'LIKE' | 'HELPFUL' | 'LOVE' | 'HAHA';

export interface ForumCommentAuthor {
  id?: string;
  name: string;
  avatar?: string;
  role: string;
  grade?: string;
  badgeTitle?: string | null;
  achievementBadge?: AuthorAchievementBadge | null;
}

export interface ForumReplyItem {
  id: string;
  postId: string;
  parentId: string;
  depth: 2;
  replyToUserName?: string;
  author: ForumCommentAuthor;
  content: string;
  attachments?: string[] | null;
  timeAgo: string;
  createdAt?: string;
  likesCount: number;
  viewsCount?: number;
  isLiked?: boolean;
}

export interface ForumCommentItem {
  id: string;
  postId: string;
  parentId: null | string;
  depth: 1 | 2;
  author: ForumCommentAuthor;
  content: string;
  attachments?: string[] | null;
  timeAgo: string;
  createdAt?: string;
  likesCount: number;
  viewsCount?: number;
  isLiked?: boolean;
  isAccepted?: boolean;
  replies?: ForumReplyItem[];
}

export interface ForumCommentSectionProps {
  postId: string;
  postSlug?: string;
  postTitle?: string;
  postAuthorId?: string;
  className?: string;
  initialComments?: ForumCommentItem[];
  isLocked?: boolean;
  isLoggedIn?: boolean;
  currentUser?: { id?: string; name?: string; role?: string } | null;
  isGlobalTopPostOfMonth?: boolean;
}

// Các mẫu công thức toán học nhanh để học sinh chèn vào lời giải KaTeX
const QUICK_MATH_SNIPPETS = [
  { label: 'x²', insert: '$x^2$', desc: 'Bình phương' },
  { label: 'a/b', insert: '$\\frac{a}{b}$', desc: 'Phân số' },
  { label: '√x', insert: '$\\sqrt{x}$', desc: 'Căn bậc hai' },
  { label: '∫ f(x)', insert: '$\\int_{a}^{b} f(x) dx$', desc: 'Tích phân' },
  { label: 'lim', insert: '$\\lim_{x \\to +\\infty}$', desc: 'Giới hạn' },
  { label: 'f\'(x)', insert: '$f\'(x) \\ge 0$', desc: 'Đạo hàm' },
  { label: 'v⃗', insert: '$\\vec{v}$', desc: 'Vectơ' },
  { label: 'Δ', insert: '$\\Delta = b^2 - 4ac$', desc: 'Delta' },
  { label: 'Hệ pt', insert: '$$\\begin{cases} x + y = 1 \\\\ x - y = 3 \\end{cases}$$', desc: 'Hệ phương trình' },
];

export function ForumCommentSection({
  postId,
  postSlug,
  postTitle,
  postAuthorId,
  className,
  initialComments,
  isLocked = false,
  currentUser,
  isGlobalTopPostOfMonth = false,
}: ForumCommentSectionProps) {
  const { user: authUser, token: authToken, currentRole, isAuthenticated } = useAuthStore();
  const isLoggedIn = Boolean(isAuthenticated && authUser?.id);
  const currentUserId = currentUser?.id || authUser?.id || 'seed-student-01';
  const currentUserName = currentUser?.name || authUser?.fullname || 'Bạn (Học Sinh)';

  const buildAuthHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }
    if (isAuthenticated && authUser?.id) {
      headers['x-user-id'] = authUser.id;
    }
    return headers;
  };

  const [postAuthorIdState, setPostAuthorIdState] = React.useState<string | undefined>(postAuthorId);
  const [commentError, setCommentError] = React.useState<string | null>(null);
  const [clockNow, setClockNow] = React.useState<number>(() => Date.now());

  React.useEffect(() => {
    const timer = window.setInterval(() => setClockNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  React.useEffect(() => {
    if (postAuthorId) {
      setPostAuthorIdState(postAuthorId);
    }
  }, [postAuthorId]);

  const isPrivileged =
    (currentRole as string) === 'SUPER_ADMIN' ||
    (currentRole as string) === 'TEACHER' ||
    (currentRole as string) === 'PRINCIPAL' ||
    (currentRole as string) === 'HEAD_OF_DEPARTMENT' ||
    (authUser as any)?.role === 'SUPER_ADMIN' ||
    (authUser as any)?.role === 'ADMIN' ||
    (authUser as any)?.role === 'TEACHER';

  // Cấu hình tháng và bộ lọc thời gian để xét Top Lời Giải (+10 Ngọc)
  const currentSysDate = React.useMemo(() => new Date(), []);
  const currentMonthNum = currentSysDate.getMonth() + 1;
  const currentYearNum = currentSysDate.getFullYear();
  const currentMonthLabel = `Tháng ${currentMonthNum}/${currentYearNum}`;

  // Bộ lọc tháng để xét Top 1: 'CURRENT' (Tháng này), 'PREVIOUS' (Tháng trước), 'ALL' (Tất cả)
  const [rankingMonth, setRankingMonth] = React.useState<'CURRENT' | 'PREVIOUS' | 'ALL'>('CURRENT');

  const activeMonthLabel = React.useMemo(() => {
    if (rankingMonth === 'CURRENT') return currentMonthLabel;
    if (rankingMonth === 'PREVIOUS') {
      const prevM = currentMonthNum === 1 ? 12 : currentMonthNum - 1;
      const prevY = currentMonthNum === 1 ? currentYearNum - 1 : currentYearNum;
      return `Tháng ${prevM}/${prevY}`;
    }
    return 'Tất cả các tháng';
  }, [rankingMonth, currentMonthLabel, currentMonthNum, currentYearNum]);

  // Kiểm tra một bình luận có thuộc tháng đang xét không
  const isCommentInSelectedMonth = React.useCallback(
    (c: ForumCommentItem, filter: 'CURRENT' | 'PREVIOUS' | 'ALL') => {
      if (filter === 'ALL') return true;
      if (!c.createdAt) return true; // Mặc định là tháng hiện tại nếu chưa gắn mốc
      const d = new Date(c.createdAt);
      if (isNaN(d.getTime())) return true;
      const m = d.getMonth() + 1;
      const y = d.getFullYear();
      if (filter === 'CURRENT') {
        return m === currentMonthNum && y === currentYearNum;
      }
      if (filter === 'PREVIOUS') {
        const prevM = currentMonthNum === 1 ? 12 : currentMonthNum - 1;
        const prevY = currentMonthNum === 1 ? currentYearNum - 1 : currentYearNum;
        return m === prevM && y === prevY;
      }
      return true;
    },
    [currentMonthNum, currentYearNum]
  );

  // Tính điểm tương tác: Tổng lượt like và lượt comment (phản hồi)
  const getCommentInteractions = React.useCallback((c: ForumCommentItem) => {
    const likes = c.likesCount || 0;
    const commentsCount = c.replies?.length || 0;
    const totalScore = likes * 2 + commentsCount * 3;
    return { likes, commentsCount, totalScore };
  }, []);

  const [highlightedCommentId, setHighlightedCommentId] = React.useState<string | null>(null);

  const [comments, setComments] = React.useState<ForumCommentItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const rawKey =
          (postSlug && localStorage.getItem(`schoolify_forum_comments_${postSlug}`)) ||
          (postId && localStorage.getItem(`schoolify_forum_comments_${postId}`));
        if (rawKey) {
          const parsed = JSON.parse(rawKey);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      } catch {}
    }
    return initialComments && initialComments.length > 0 ? initialComments : [];
  });

  // Luôn đồng bộ khi initialComments thay đổi (khi mở bất kỳ câu nào trong 20 câu seed)
  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const rawKey =
          (postSlug && localStorage.getItem(`schoolify_forum_comments_${postSlug}`)) ||
          (postId && localStorage.getItem(`schoolify_forum_comments_${postId}`));
        if (rawKey) {
          const parsed = JSON.parse(rawKey);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setComments(parsed);
            return;
          }
        }
      } catch {}
    }
    if (initialComments && initialComments.length > 0) {
      setComments(initialComments);
    }
  }, [initialComments, postId, postSlug]);

  const updateAndPersistComments = React.useCallback(
    (updater: (prev: ForumCommentItem[]) => ForumCommentItem[]) => {
      setComments((prev) => {
        const next = updater(prev);
        if (typeof window !== 'undefined') {
          try {
            const raw = JSON.stringify(next);
            if (postSlug) {
              localStorage.setItem(`schoolify_forum_comments_${postSlug}`, raw);
            }
            if (postId) {
              localStorage.setItem(`schoolify_forum_comments_${postId}`, raw);
            }
            const totalCount = next.reduce((sum, c) => sum + 1 + (c.replies?.length || 0), 0);
            savePostCommentCountOverride(postId, postSlug, totalCount);
          } catch {}
        }
        return next;
      });
    },
    [postId, postSlug]
  );

  const hasScrolledHashRef = React.useRef(false);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;

    const checkHashAndScroll = () => {
      if (hasScrolledHashRef.current) return;
      const hash = window.location.hash;
      if (hash && hash.length > 1) {
        const rawTarget = hash.replace(/^#/, '');
        const targetCommentId = rawTarget.replace(/^comment-/, '');

        const candidates = [
          rawTarget,
          `comment-${rawTarget}`,
          targetCommentId,
          `comment-${targetCommentId}`,
        ];

        let foundEl: HTMLElement | null = null;
        for (const cid of candidates) {
          const el = document.getElementById(cid);
          if (el) {
            foundEl = el;
            setHighlightedCommentId(targetCommentId);
            break;
          }
        }

        if (foundEl) {
          hasScrolledHashRef.current = true;
          setTimeout(() => {
            foundEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }, 300);
          setTimeout(() => setHighlightedCommentId(null), 3000);
        }
      }
    };

    checkHashAndScroll();
    window.addEventListener('hashchange', checkHashAndScroll);
    window.addEventListener('schoolify:open-forum-post', checkHashAndScroll);
    return () => {
      window.removeEventListener('hashchange', checkHashAndScroll);
      window.removeEventListener('schoolify:open-forum-post', checkHashAndScroll);
    };
  }, [postId, postSlug]);

  const [lockedByApi, setLockedByApi] = React.useState(false);
  const isLockedState = isLocked || lockedByApi;
  const [apiSuccessMessage, setApiSuccessMessage] = React.useState<string | null>(null);
  const [content, setContent] = React.useState('');
  const [activeTab, setActiveTab] = React.useState<'write' | 'preview'>('write');
  const [attachedImages, setAttachedImages] = React.useState<string[]>([]);
  const [replyingToId, setReplyingToId] = React.useState<string | null>(null);
  const [replyContent, setReplyContent] = React.useState('');
  const [replyImages, setReplyImages] = React.useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [replyActiveTab, setReplyActiveTab] = React.useState<'write' | 'preview'>('write');
  const [isUploadingImage, setIsUploadingImage] = React.useState(false);
  const [isUploadingReplyImage, setIsUploadingReplyImage] = React.useState(false);
  const [uploadProgressText, setUploadProgressText] = React.useState<string | null>(null);

  const addNotification = useNotificationsStore((s) => s.addNotification);

  // Modal báo cáo vi phạm
  const [isReportModalOpen, setIsReportModalOpen] = React.useState(false);
  const [reportTarget, setReportTarget] = React.useState<{
    type: 'POST' | 'COMMENT';
    id: string;
    title?: string;
  }>({ type: 'COMMENT', id: '' });

  const handleOpenReport = (type: 'POST' | 'COMMENT', id: string, title?: string) => {
    setReportTarget({ type, id, title });
    setIsReportModalOpen(true);
  };

  const [selectedCommentZoomImage, setSelectedCommentZoomImage] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const replyFileInputRef = React.useRef<HTMLInputElement | null>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);

  // Thử tải dữ liệu bình luận từ API Backend
  React.useEffect(() => {
    let isMounted = true;
    async function fetchComments() {
      let savedLocalComments: ForumCommentItem[] = [];
      if (typeof window !== 'undefined') {
        try {
          const rawKey =
            (postSlug && localStorage.getItem(`schoolify_forum_comments_${postSlug}`)) ||
            (postId && localStorage.getItem(`schoolify_forum_comments_${postId}`));
          if (rawKey) {
            const parsed = JSON.parse(rawKey);
            if (Array.isArray(parsed) && parsed.length > 0) {
              savedLocalComments = parsed;
              if (isMounted) setComments(savedLocalComments);
            }
          }
        } catch {}
      }

      try {
        const idOrSlug = postSlug || postId;
        const res = await fetch(
          `/api/v1/forum/posts/${encodeURIComponent(idOrSlug)}/comments?sort=best`
        );
        if (!res.ok) {
          return;
        }
        const json = await res.json();
        if (json?.data?.post?.is_locked !== undefined && isMounted) {
          setLockedByApi(Boolean(json.data.post.is_locked));
        }
        if (json?.data?.post?.author_id) {
          setPostAuthorIdState(json.data.post.author_id);
        }
        if (json?.data?.items && Array.isArray(json.data.items)) {
          if (!isMounted) return;
          if (json.data.items.length === 0) {
            if (savedLocalComments.length > 0) {
              setComments(savedLocalComments);
            } else if (!initialComments || initialComments.length === 0) {
              setComments([]);
            }
            return;
          }

          const mapped: ForumCommentItem[] = json.data.items.map((item: Record<string, unknown>) => {
            const rawAuthor = (item.author as Record<string, unknown>) || {};
            const rawReaction = (item.reaction_summary as Record<string, unknown>) || {};
            const rawReplies = Array.isArray(item.replies)
              ? (item.replies as Record<string, unknown>[])
              : [];

            return {
              id: String(item.id || ''),
              postId: String(item.post_id || item.postId || postId),
              parentId: item.parent_id ? String(item.parent_id) : null,
              depth: (item.depth === 2 ? 2 : 1) as 1 | 2,
              author: {
                id: rawAuthor.id ? String(rawAuthor.id) : undefined,
                name: String(rawAuthor.fullname || rawAuthor.name || 'Thành viên Schoolify'),
                avatar: (rawAuthor.avatar_url || rawAuthor.avatar) as string | undefined,
                role:
                  rawAuthor.role === 'TEACHER' || rawAuthor.role === 'Giáo viên'
                    ? 'Giáo viên'
                    : String(rawAuthor.role || 'Học sinh'),
                grade:
                  rawAuthor.role === 'TEACHER'
                    ? 'Tổ Chuyên Môn'
                    : String(rawAuthor.grade || 'Lớp 12'),
                badgeTitle:
                  ((rawAuthor.student_profile as Record<string, unknown>)?.equipped_frame as string | undefined) ||
                  ((rawAuthor.badge_title || rawAuthor.badgeTitle) as string | undefined) ||
                  null,
                achievementBadge:
                  ((rawAuthor.achievement_badge ||
                    rawAuthor.achievementBadge ||
                    null) as AuthorAchievementBadge | null),
              },
              content: String(item.content || ''),
              attachments: Array.isArray(item.attachments)
                ? (item.attachments as string[])
                : null,
              createdAt: (item.created_at || item.createdAt) as string | undefined,
              timeAgo: String(item.timeAgo || 'Gần đây'),
              likesCount: Number(
                item.likes_count ?? item.likesCount ?? rawReaction.total ?? 0
              ),
              isLiked: Boolean(item.isLiked ?? rawReaction.user_reaction),
              isAccepted: Boolean(
                item.is_accepted ?? item.isAccepted ?? item.is_pinned_best_answer
              ),
              replies: rawReplies.map((r: Record<string, unknown>) => {
                const rAuthor = (r.author as Record<string, unknown>) || {};
                const rReplyTo = (r.reply_to_user as Record<string, unknown>) || {};
                return {
                  id: String(r.id || ''),
                  postId: String(r.post_id || r.postId || postId),
                  parentId: String(r.parent_id || r.parentId || item.id || ''),
                  depth: 2 as const,
                  replyToUserName: (r.replyToUserName || rReplyTo.fullname) as
                    | string
                    | undefined,
                  author: {
                    id: rAuthor.id ? String(rAuthor.id) : undefined,
                    name: String(rAuthor.fullname || rAuthor.name || 'Học sinh'),
                    avatar: (rAuthor.avatar_url || rAuthor.avatar) as string | undefined,
                    role:
                      rAuthor.role === 'TEACHER' || rAuthor.role === 'Giáo viên'
                        ? 'Giáo viên'
                        : String(rAuthor.role || 'Học sinh'),
                    grade: String(rAuthor.grade || 'Lớp 12'),
                    badgeTitle:
                      ((rAuthor.student_profile as Record<string, unknown>)?.equipped_frame as string | undefined) ||
                      ((rAuthor.badge_title || rAuthor.badgeTitle) as string | undefined) ||
                      null,
                    achievementBadge:
                      ((rAuthor.achievement_badge ||
                        rAuthor.achievementBadge ||
                        null) as AuthorAchievementBadge | null),
                  },
                  content: String(r.content || ''),
                  attachments: Array.isArray(r.attachments)
                    ? (r.attachments as string[])
                    : null,
                  createdAt: (r.created_at || r.createdAt) as string | undefined,
                  timeAgo: String(r.timeAgo || 'Gần đây'),
                  likesCount: Number(r.likes_count ?? r.likesCount ?? 0),
                  isLiked: Boolean(r.isLiked),
                };
              }),
            };
          });
          setComments((prev) => {
            const base = savedLocalComments.length > 0 ? savedLocalComments : prev;
            const merged = [...base];
            for (const m of mapped) {
              const idx = merged.findIndex((c) => c.id === m.id);
              if (idx >= 0) {
                merged[idx] = { ...m, ...merged[idx] };
              } else {
                merged.push(m);
              }
            }
            return merged;
          });
        }
      } catch {
        // Fallback giữ nguyên savedLocalComments
      }
    }

    void fetchComments();
    return () => {
      isMounted = false;
    };
  }, [postId, postSlug]);

  // Xử lý chèn cú pháp toán nhanh tại vị trí con trỏ
  const handleInsertSnippet = (snippet: string, isReply = false) => {
    if (isReply) {
      setReplyContent((prev) => `${prev} ${snippet} `);
    } else {
      setContent((prev) => `${prev} ${snippet} `);
      if (textareaRef.current) {
        textareaRef.current.focus();
      }
    }
  };

  // Xử lý chọn ảnh từ máy (chụp vở bài giải <= 5MB) và tải lên lưu trữ
  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    isReply = false
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const MAX_BYTES = 5 * 1024 * 1024; // 5MB
    const fileList = Array.from(files).filter((file) => {
      if (file.size > MAX_BYTES) {
        alert(`Ảnh "${file.name}" vượt quá dung lượng tối đa 5MB cho phép!`);
        return false;
      }
      return true;
    });

    e.target.value = '';
    if (fileList.length === 0) return;

    if (isReply) {
      setIsUploadingReplyImage(true);
    } else {
      setIsUploadingImage(true);
      setUploadProgressText(`Đang tải ${fileList.length} ảnh lên...`);
    }

    try {
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        if (!isReply) {
          setUploadProgressText(`Đang tải ảnh ${i + 1}/${fileList.length}...`);
        }

        const formData = new FormData();
        formData.append('file', file);

        const res = await fetch('/api/v1/upload/cloudinary', {
          method: 'POST',
          body: formData,
        });

        const json = await res.json().catch(() => null);

        if (json?.success && json?.url) {
          const cloudinaryUrl = json.url;
          if (isReply) {
            setReplyImages((prev) => [...prev, cloudinaryUrl]);
          } else {
            setAttachedImages((prev) => [...prev, cloudinaryUrl]);
          }
        } else {
          // Fallback FileReader an toàn nếu gặp sự cố mạng
          const fallbackData = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = (ev) => resolve(ev.target?.result as string);
            reader.readAsDataURL(file);
          });
          if (fallbackData) {
            if (isReply) {
              setReplyImages((prev) => [...prev, fallbackData]);
            } else {
              setAttachedImages((prev) => [...prev, fallbackData]);
            }
          }
        }
      }

      if (!isReply) {
        setApiSuccessMessage('Đã đính kèm ảnh bài giải thành công!');
        setTimeout(() => setApiSuccessMessage(null), 3500);
      }
    } catch {
      // offline fallback
    } finally {
      setIsUploadingImage(false);
      setIsUploadingReplyImage(false);
      setUploadProgressText(null);
    }
  };

  const handleRemoveImage = (index: number, isReply = false) => {
    if (isReply) {
      setReplyImages((prev) => prev.filter((_, i) => i !== index));
    } else {
      setAttachedImages((prev) => prev.filter((_, i) => i !== index));
    }
  };

  // Toggle Hữu ích (ThumbsUp) cho lời giải cấp 1 (Atomic update không race condition)
  const handleToggleLike = async (commentId: string) => {
    updateAndPersistComments((prev) => {
      const targetCmt = prev.find((c) => c.id === commentId);
      const isLiking = targetCmt ? !targetCmt.isLiked : false;
      const updated = prev.map((c) => {
        if (c.id === commentId) {
          const nextIsLiked = !c.isLiked;
          return {
            ...c,
            isLiked: nextIsLiked,
            likesCount: nextIsLiked ? c.likesCount + 1 : Math.max(0, c.likesCount - 1),
          };
        }
        return c;
      });

      if (isLiking && targetCmt && isGlobalTopPostOfMonth) {
        const nextLikes = (targetCmt.likesCount || 0) + 1;
        const currentReplies = targetCmt.replies?.length || 0;
        const newScore = nextLikes * 2 + currentReplies * 3;

        const otherMaxScore = Math.max(
          0,
          ...prev
            .filter((c) => c.id !== commentId && isCommentInSelectedMonth(c, rankingMonth))
            .map((c) => (c.likesCount || 0) * 2 + (c.replies?.length || 0) * 3)
        );

        if (newScore > otherMaxScore) {
          setApiSuccessMessage(
            `🎉 Lời giải của "${targetCmt.author.name}" đạt Top 1 nhiều Like & Bình luận nhất của bài viết (+2 Ngọc Tri Thức)!`
          );
          setTimeout(() => setApiSuccessMessage(null), 4500);

          const targetSlugOrId = postSlug || postId;
          addNotification({
            id: `notif-top-${Date.now()}`,
            type: 'success',
            title: `🎉 Nhận thưởng +2 Ngọc Tri Thức (Bình luận Top 1)`,
            description: `Lời giải của ${targetCmt.author.name} trong bài viết Top 1 "${postTitle || 'Hỏi đáp diễn đàn'}" (+2 Ngọc)!`,
            link: `/forum/${targetSlugOrId}#comment-${targetCmt.id}`,
            category: 'REWARD',
          });
        }
      }
      return updated;
    });

    try {
      await fetch('http://localhost:3005/api/v1/forum/reactions/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetType: 'COMMENT',
          targetId: commentId,
          userId: 'seed-student-01',
        }),
      });
    } catch {
      // offline fallback
    }
  };

  // Toggle Hữu ích cho phản hồi cấp 2
  const handleToggleReplyLike = async (rootCommentId: string, replyId: string) => {
    updateAndPersistComments((prev) =>
      prev.map((c) => {
        if (c.id === rootCommentId && c.replies) {
          return {
            ...c,
            replies: c.replies.map((r) => {
              if (r.id === replyId) {
                const nextIsLiked = !r.isLiked;
                return {
                  ...r,
                  isLiked: nextIsLiked,
                  likesCount: nextIsLiked ? r.likesCount + 1 : Math.max(0, r.likesCount - 1),
                };
              }
              return r;
            }),
          };
        }
        return c;
      })
    );

    try {
      await fetch('http://localhost:3005/api/v1/forum/reactions/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetType: 'COMMENT',
          targetId: replyId,
          userId: 'seed-student-01',
        }),
      });
    } catch {
      // offline fallback
    }
  };

  // Xóa bình luận / phản hồi an toàn
  const handleDeleteComment = async (commentId: string, parentId?: string | null) => {
    if (!confirm('Bạn có chắc chắn muốn xóa bình luận / lời giải này không?')) return;
    try {
      await fetch(`/api/v1/forum/comments/${commentId}`, {
        method: 'DELETE',
      });
    } catch {
      // offline fallback
    }

    if (parentId) {
      updateAndPersistComments((prev) =>
        prev.map((c) => {
          if (c.id === parentId && c.replies) {
            return {
              ...c,
              replies: c.replies.filter((r) => r.id !== commentId),
            };
          }
          return c;
        })
      );
    } else {
      updateAndPersistComments((prev) => prev.filter((c) => c.id !== commentId));
    }
  };

  // Gửi lời giải mới (Cấp 1): Gửi API kèm cập nhật comments_count & bắn Notification
  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isLoggedIn) {
      toast.error('Vui lòng đăng nhập tài khoản để gửi lời giải hoặc bình luận!');
      return;
    }

    if (isLockedState) {
      alert('Bài viết này đã bị Quản trị viên khóa bình luận (is_locked = true).');
      return;
    }

    const trimmed = content.trim();
    const hasAttachments = attachedImages.length > 0;

    // Bộ lọc kiểm tra chất lượng lời giải & chống bình luận tào lao / spam
    if (!hasAttachments) {
      if (!trimmed) {
        setCommentError('Vui lòng nhập nội dung lời giải chi tiết hoặc đính kèm ảnh bài giải.');
        return;
      }
      if (trimmed.length < 15) {
        setCommentError(
          'Lời giải quá ngắn hoặc chưa rõ ràng (tối thiểu 15 ký tự). Vui lòng trình bày chi tiết các bước biến đổi hoặc giải thích cụ thể để hỗ trợ bạn học nhé!'
        );
        return;
      }
      if (/(.)\1{5,}/.test(trimmed)) {
        setCommentError('Nội dung chứa chuỗi ký tự lặp vô nghĩa (spam). Vui lòng nhập lời giải nghiêm túc!');
        return;
      }
      const spamPatterns = ['asdfgh', 'qwerty', '123456', 'aaaaaa', 'bbbbbb', 'test test'];
      if (spamPatterns.some((p) => trimmed.toLowerCase().includes(p))) {
        setCommentError('Nội dung chứa ký tự gõ phím vô nghĩa (spam). Vui lòng nhập lời giải chi tiết!');
        return;
      }
    }
    setCommentError(null);

    setIsSubmitting(true);
    let createdCommentId = `user-cmt-${Date.now()}`;

    try {
      const idOrSlug = postSlug || postId;
      const res = await fetch(
        `/api/v1/forum/posts/${idOrSlug}/comments`,
        {
          method: 'POST',
          headers: buildAuthHeaders(),
          credentials: 'include',
          body: JSON.stringify({
            content: trimmed,
            attachments: attachedImages.length > 0 ? attachedImages : undefined,
          }),
        }
      );

      const json = await res.json().catch(() => null);

      let createdAuthorBadge: AuthorAchievementBadge | null = null;
      let createdAuthorBadgeTitle: string | null = null;

      if (!res.ok) {
        if (res.status === 403) {
          alert(
            json?.message ||
              'Bài viết này đã bị Admin khóa bình luận (is_locked = true).'
          );
          setLockedByApi(true);
          setIsSubmitting(false);
          return;
        } else if (res.status === 400 && json?.message) {
          setCommentError(json.message);
          setIsSubmitting(false);
          return;
        }
      } else if (json?.data?.comment?.id) {
        createdCommentId = json.data.comment.id;
        createdAuthorBadge =
          (json.data.comment.author?.achievement_badge as AuthorAchievementBadge | null) ||
          null;
        createdAuthorBadgeTitle =
          (json.data.comment.author?.badge_title as string | null) ||
          createdAuthorBadge?.badgeTitle ||
          null;
        setApiSuccessMessage(
          'Đã thêm lời giải thành công & tự động cập nhật số lượng thảo luận!'
        );
        setTimeout(() => setApiSuccessMessage(null), 4000);
        if (Array.isArray(json?.data?.unlockedAchievements) && json.data.unlockedAchievements.length > 0) {
          notifyUnlockedAchievements(json.data.unlockedAchievements as UnlockedAchievementPayload[]);
        }
      }

      const newComment: ForumCommentItem = {
        id: createdCommentId,
        postId,
        parentId: null,
        depth: 1,
        author: {
          id: currentUserId,
          name: currentUserName,
          avatar:
            authUser?.avatar_url ||
            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80',
          role: (currentRole as string) === 'TEACHER' ? 'Giáo viên' : 'Học sinh',
          grade: 'Lớp 12',
          badgeTitle: createdAuthorBadgeTitle,
          achievementBadge: createdAuthorBadge,
        },
        content: trimmed,
        attachments: attachedImages.length > 0 ? [...attachedImages] : null,
        timeAgo: 'Vừa xong',
        createdAt: new Date().toISOString(),
        likesCount: 1,
        isLiked: true,
        isAccepted: false,
        replies: [],
      };
      updateAndPersistComments((prev) => [newComment, ...prev]);
    } catch {
      const newComment: ForumCommentItem = {
        id: createdCommentId,
        postId,
        parentId: null,
        depth: 1,
        author: {
          id: currentUserId,
          name: currentUserName,
          avatar:
            authUser?.avatar_url ||
            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80',
          role: (currentRole as string) === 'TEACHER' ? 'Giáo viên' : 'Học sinh',
          grade: 'Lớp 12',
        },
        content: trimmed,
        attachments: attachedImages.length > 0 ? [...attachedImages] : null,
        timeAgo: 'Vừa xong',
        createdAt: new Date().toISOString(),
        likesCount: 1,
        isLiked: true,
        isAccepted: false,
        replies: [],
      };
      updateAndPersistComments((prev) => [newComment, ...prev]);
    }
    setContent('');
    setAttachedImages([]);
    setActiveTab('write');
    setIsSubmitting(false);

    // Kích hoạt viền sáng nổi bật và tự động cuộn tới lời giải vừa đăng
    setHighlightedCommentId(createdCommentId);
    setTimeout(() => {
      const el =
        document.getElementById(`comment-${createdCommentId}`) ||
        document.getElementById(createdCommentId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 250);
    setTimeout(() => setHighlightedCommentId(null), 5000);

    const targetSlugOrId = postSlug || postId;
    addNotification({
      id: `notif-cmt-${Date.now()}`,
      type: 'info',
      title: '💬 Bạn vừa gửi lời giải mới',
      description: `Đã gửi lời giải cho bài viết "${postTitle || 'Hỏi đáp diễn đàn'}".`,
      link: `/forum?post=${targetSlugOrId}#comment-${createdCommentId}`,
      category: 'COMMUNITY',
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('schoolify:forum-comment-added', {
          detail: { postId, postSlug, commentId: createdCommentId },
        })
      );
    }
  };

  // Gửi phản hồi lồng cấp 2: Gửi API kèm cập nhật replies_count & bắn Notification
  const handleSubmitReply = async (rootCommentId: string, replyToName: string) => {
    if (!isLoggedIn) {
      toast.error('Vui lòng đăng nhập tài khoản để trả lời bình luận!');
      return;
    }

    if (isLockedState) {
      alert('Bài viết này đã bị Quản trị viên khóa bình luận (is_locked = true).');
      return;
    }

    const trimmedReply = replyContent.trim();
    const hasReplyImages = replyImages.length > 0;
    if (!hasReplyImages) {
      if (!trimmedReply) {
        alert('Vui lòng nhập nội dung phản hồi thảo luận.');
        return;
      }
      if (trimmedReply.length < 3) {
        alert('Nội dung phản hồi quá ngắn (tối thiểu 3 ký tự).');
        return;
      }
      if (/(.)\1{5,}/.test(trimmedReply)) {
        alert('Nội dung chứa ký tự lặp vô nghĩa (spam). Vui lòng nhập thảo luận nghiêm túc!');
        return;
      }
    }

    let createdReplyId = `reply-${Date.now()}`;

    try {
      const idOrSlug = postSlug || postId;
      const res = await fetch(
        `/api/v1/forum/posts/${idOrSlug}/comments`,
        {
          method: 'POST',
          headers: buildAuthHeaders(),
          credentials: 'include',
          body: JSON.stringify({
            content: trimmedReply,
            parentId: rootCommentId,
            attachments: replyImages.length > 0 ? replyImages : undefined,
          }),
        }
      );

      const json = await res.json().catch(() => null);

      let replyAuthorBadge: AuthorAchievementBadge | null = null;
      let replyAuthorBadgeTitle: string | null = null;

      if (!res.ok) {
        if (res.status === 403) {
          alert(
            json?.message ||
              'Bài viết này đã bị Admin khóa bình luận (is_locked = true).'
          );
          setLockedByApi(true);
          return;
        } else if (json?.message) {
          alert(json.message);
          return;
        }
      } else if (json?.data?.comment?.id) {
        createdReplyId = json.data.comment.id;
        replyAuthorBadge =
          (json.data.comment.author?.achievement_badge as AuthorAchievementBadge | null) ||
          null;
        replyAuthorBadgeTitle =
          (json.data.comment.author?.badge_title as string | null) ||
          replyAuthorBadge?.badgeTitle ||
          null;
        setApiSuccessMessage(
          'Đã gửi phản hồi cấp 2 & bắn Notification tới người nhận!'
        );
        setTimeout(() => setApiSuccessMessage(null), 4000);
        if (Array.isArray(json?.data?.unlockedAchievements) && json.data.unlockedAchievements.length > 0) {
          notifyUnlockedAchievements(json.data.unlockedAchievements as UnlockedAchievementPayload[]);
        }
      }

      const newReply: ForumReplyItem = {
        id: createdReplyId,
        postId,
        parentId: rootCommentId,
        depth: 2,
        replyToUserName: replyToName,
        author: {
          id: currentUserId,
          name: currentUserName,
          avatar:
            authUser?.avatar_url ||
            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80',
          role: (currentRole as string) === 'TEACHER' ? 'Giáo viên' : 'Học sinh',
          grade: 'Lớp 12',
          badgeTitle: replyAuthorBadgeTitle,
          achievementBadge: replyAuthorBadge,
        },
        content: replyContent.trim(),
        attachments: replyImages.length > 0 ? [...replyImages] : null,
        timeAgo: 'Vừa xong',
        createdAt: new Date().toISOString(),
        likesCount: 0,
        isLiked: false,
      };
      updateAndPersistComments((prev) =>
        prev.map((c) =>
          c.id === rootCommentId ? { ...c, replies: [...(c.replies || []), newReply] } : c
        )
      );
    } catch {
      const newReply: ForumReplyItem = {
        id: createdReplyId,
        postId,
        parentId: rootCommentId,
        depth: 2,
        replyToUserName: replyToName,
        author: {
          id: currentUserId,
          name: currentUserName,
          avatar:
            authUser?.avatar_url ||
            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80',
          role: (currentRole as string) === 'TEACHER' ? 'Giáo viên' : 'Học sinh',
          grade: 'Lớp 12',
        },
        content: replyContent.trim(),
        attachments: replyImages.length > 0 ? [...replyImages] : null,
        timeAgo: 'Vừa xong',
        createdAt: new Date().toISOString(),
        likesCount: 0,
        isLiked: false,
      };
      updateAndPersistComments((prev) =>
        prev.map((c) =>
          c.id === rootCommentId ? { ...c, replies: [...(c.replies || []), newReply] } : c
        )
      );
    }

    setReplyingToId(null);
    setReplyContent('');
    setReplyImages([]);
    setReplyActiveTab('write');

    // Kích hoạt viền sáng nổi bật và tự động cuộn tới phản hồi vừa gửi
    setHighlightedCommentId(createdReplyId);
    setTimeout(() => {
      const el =
        document.getElementById(`comment-${createdReplyId}`) ||
        document.getElementById(createdReplyId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 250);
    setTimeout(() => setHighlightedCommentId(null), 5000);

    const targetSlugOrId = postSlug || postId;
    addNotification({
      id: `notif-reply-${Date.now()}`,
      type: 'info',
      title: `💬 Có phản hồi mới cho ${replyToName}`,
      description: `Đã gửi câu trả lời cấp 2 trong bài "${postTitle || 'Hỏi đáp diễn đàn'}".`,
      link: `/forum?post=${targetSlugOrId}#comment-${createdReplyId}`,
      category: 'COMMUNITY',
    });

    // Kiểm tra xem phản hồi mới có giúp lời giải gốc vươn lên Top 1 tháng hay không (chỉ xét khi bài này là bài Top 1 tháng)
    const targetRoot = comments.find((c) => c.id === rootCommentId);
    if (targetRoot && isGlobalTopPostOfMonth) {
      const nextReplies = (targetRoot.replies?.length || 0) + 1;
      const newScore = (targetRoot.likesCount || 0) * 2 + nextReplies * 3;
      const otherMaxScore = Math.max(
        0,
        ...comments
          .filter((c) => c.id !== rootCommentId && isCommentInSelectedMonth(c, rankingMonth))
          .map((c) => (c.likesCount || 0) * 2 + (c.replies?.length || 0) * 3)
      );
      if (newScore > otherMaxScore) {
        setApiSuccessMessage(
          `🎉 Thảo luận sôi nổi! Lời giải của "${targetRoot.author.name}" đạt Top 1 nhiều Like & Bình luận nhất của bài viết (+2 Ngọc Tri Thức)!`
        );
        setTimeout(() => setApiSuccessMessage(null), 4500);

        const targetSlugOrId = postSlug || postId;
        addNotification({
          id: `notif-top-reply-${Date.now()}`,
          type: 'success',
          title: `🎉 Nhận thưởng +2 Ngọc Tri Thức (Bình luận Top 1)`,
          description: `Lời giải của ${targetRoot.author.name} vừa nhận thêm phản hồi và vươn lên dẫn đầu bình luận của bài viết (+2 Ngọc)!`,
          link: `/forum/${targetSlugOrId}#comment-${targetRoot.id}`,
          category: 'REWARD',
        });
      }
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('schoolify:forum-comment-added', {
          detail: { postId, postSlug, commentId: createdReplyId },
        })
      );
    }
  };

  // Xác định Lời giải / Bình luận Top 1 trong tháng (nhiều lượt like và lượt comment nhất) để tặng 10 Ngọc
  const topComment = React.useMemo(() => {
    if (!comments || comments.length === 0) return null;
    const monthPool = comments.filter((c) => isCommentInSelectedMonth(c, rankingMonth));
    if (monthPool.length === 0) return null;

    const candidates = monthPool.filter(
      (c) => (c.likesCount || 0) >= 2 || (c.replies?.length || 0) >= 1
    );
    if (candidates.length === 0) return null;
    const pool = candidates;

    return [...pool].sort((a, b) => {
      const scoreA = getCommentInteractions(a);
      const scoreB = getCommentInteractions(b);
      if (scoreB.totalScore !== scoreA.totalScore) {
        return scoreB.totalScore - scoreA.totalScore;
      }
      if (scoreB.likes !== scoreA.likes) {
        return scoreB.likes - scoreA.likes;
      }
      return scoreB.commentsCount - scoreA.commentsCount;
    })[0];
  }, [comments, rankingMonth, isCommentInSelectedMonth, getCommentInteractions]);

  // Sắp xếp: Luôn đưa Bình luận Top 1 lên trên cùng nếu là bài viết Top 1
  const sortedComments = React.useMemo(() => {
    return [...comments].sort((a, b) => {
      if (isGlobalTopPostOfMonth) {
        const isTopA = topComment?.id === a.id;
        const isTopB = topComment?.id === b.id;
        if (isTopA !== isTopB) {
          return isTopA ? -1 : 1;
        }
      }
      const scoreA = getCommentInteractions(a).totalScore;
      const scoreB = getCommentInteractions(b).totalScore;
      if (scoreB !== scoreA) {
        return scoreB - scoreA;
      }
      return (b.likesCount || 0) - (a.likesCount || 0);
    });
  }, [comments, topComment, getCommentInteractions, isGlobalTopPostOfMonth]);

  const totalCommentsCount = comments.reduce(
    (acc, curr) => acc + 1 + (curr.replies?.length || 0),
    0
  );

  return (
    <div className={cn('space-y-8', className)}>
      {/* ── TIÊU ĐỀ KHU VỰC THẢO LUẬN ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#00B8DD]/10 text-[#007D99] dark:text-[#00B8DD] flex items-center justify-center font-bold">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Lời Giải &amp; Thảo Luận
            </h3>
            <p className="text-xs text-slate-500">
              Cộng đồng K-12 hỗ trợ giải bài tập chi tiết bằng công thức Toán KaTeX
            </p>
          </div>
        </div>
      </div>



      {/* Thông báo thao tác thành công */}
      {apiSuccessMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-xs sm:text-sm font-semibold flex items-center gap-2.5 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{apiSuccessMessage}</span>
        </div>
      )}

      {/* ── XỬ LÝ KHÓA BÌNH LUẬN AN TOÀN HOẶC KHUNG VIẾT LỜI GIẢI ── */}
      {isLockedState ? (
        <Card className="p-4 sm:p-5 rounded-2xl border-2 border-amber-300/80 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/30 shadow-sm flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
            <Lock className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-bold text-amber-950 dark:text-amber-200">
                Bài thảo luận đã bị Admin khóa bình luận (is_locked = true)
              </h4>
              <Badge variant="outline" className="border-amber-400 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                Đã khóa an toàn
              </Badge>
            </div>
            <p className="text-xs text-amber-900/80 dark:text-amber-300/80 leading-relaxed">
              Quản trị viên đã đóng bài đăng này. Mọi thao tác gửi lời giải mới hoặc trả lời bình luận tạm thời bị chặn để đảm bảo an toàn nội dung.
            </p>
          </div>
        </Card>
      ) : !isLoggedIn ? (
        <Card className="p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#00B8DD]/10 text-[#007D99] dark:text-[#00B8DD] flex items-center justify-center shrink-0">
              <LogIn className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Đăng nhập để gửi lời giải &amp; tham gia thảo luận
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Bạn vẫn có thể đọc toàn bộ lời giải bên dưới. Hãy đăng nhập tài khoản để bình luận, trả lời và tích điểm mở khóa thành tựu nhé!
              </p>
            </div>
          </div>
          <Link
            href={`/login/student?redirect=${encodeURIComponent(`/forum/${postSlug || postId}`)}`}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#00B8DD] hover:bg-[#009bbd] text-white text-xs font-bold shadow-sm transition-colors shrink-0"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Đăng nhập ngay</span>
          </Link>
        </Card>
      ) : (
        <Card className="p-4 sm:p-5 rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Edit3 className="w-4 h-4 text-[#007D99] dark:text-[#00B8DD]" />
            <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
              Gửi Lời Giải / Bình Luận Của Bạn
            </h4>
          </div>

          {/* Tab Soạn thảo / Xem trước KaTeX */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('write')}
              className={cn(
                'px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer flex items-center gap-1',
                activeTab === 'write'
                  ? 'bg-white dark:bg-slate-700 text-[#007D99] dark:text-[#00B8DD] shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              )}
            >
              <Edit3 className="w-3 h-3" /> Soạn thảo
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('preview')}
              className={cn(
                'px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer flex items-center gap-1',
                activeTab === 'preview'
                  ? 'bg-white dark:bg-slate-700 text-[#007D99] dark:text-[#00B8DD] shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              )}
            >
              <Eye className="w-3 h-3" /> Xem trước KaTeX
            </button>
          </div>
        </div>

        {/* Thanh phím tắt chèn nhanh công thức Toán KaTeX */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-bold text-slate-400 mr-1 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-500" /> Chèn nhanh:
          </span>
          {QUICK_MATH_SNIPPETS.map((snip, i) => (
            <button
              key={i}
              type="button"
              title={snip.desc}
              onClick={() => handleInsertSnippet(snip.insert)}
              className="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-[#00B8DD]/15 hover:text-[#007D99] dark:hover:text-[#00B8DD] border border-slate-200 dark:border-slate-700/60 transition-colors cursor-pointer"
            >
              {snip.label}
            </button>
          ))}
        </div>

        {/* Khung nhập nội dung hoặc Xem trước KaTeX */}
        <form onSubmit={handleSubmitComment} className="space-y-3">
          {activeTab === 'write' ? (
            <div className="space-y-2">
              <textarea
                ref={textareaRef}
                rows={4}
                value={content}
                onChange={(e) => {
                  setContent(e.target.value);
                  if (commentError) setCommentError(null);
                }}
                placeholder="Nhập lời giải chi tiết của bạn tại đây... Dùng $...$ cho công thức toán inline hoặc $$...$$ cho khối công thức riêng..."
                className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00B8DD] transition-all font-sans leading-relaxed"
              />
            </div>
          ) : (
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 min-h-[100px] text-xs sm:text-sm leading-relaxed">
              {content.trim() ? (
                <MathRenderer text={content} />
              ) : (
                <span className="text-slate-400 italic">
                  Chưa có nội dung. Chuyển sang tab &quot;Soạn thảo&quot; để gõ lời giải và công thức KaTeX...
                </span>
              )}
            </div>
          )}

          {/* Trạng thái đang tải ảnh lên */}
          {isUploadingImage && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-[#00B8DD]/30 text-xs text-[#007D99] dark:text-[#00B8DD] font-semibold animate-pulse">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>{uploadProgressText || 'Đang tải ảnh lên...'}</span>
            </div>
          )}

          {/* Khu vực đính kèm ảnh chụp bài giải / vở ghi */}
          {attachedImages.length > 0 && (
            <div className="flex flex-wrap gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              {attachedImages.map((imgUrl, idx) => (
                <div
                  key={idx}
                  className="relative group w-20 h-20 rounded-xl overflow-hidden border-2 border-slate-200 dark:border-slate-700 bg-slate-100"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imgUrl}
                    alt={`Ảnh bài giải ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(idx)}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center opacity-90 hover:opacity-100 shadow-sm cursor-pointer"
                    title="Xóa ảnh này"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Cảnh báo lỗi nội dung nếu chưa đạt chất lượng / spam */}
          {commentError && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-xs text-amber-800 dark:text-amber-300 font-medium animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{commentError}</span>
            </div>
          )}

          {/* Footer nút hành động: Tải ảnh & Gửi lời giải */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleImageUpload(e)}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isUploadingImage}
                isLoading={isUploadingImage}
                onClick={() => fileInputRef.current?.click()}
                leftIcon={<ImageIcon className="w-3.5 h-3.5 text-[#007D99] dark:text-[#00B8DD]" />}
                className="rounded-xl text-xs font-semibold border-slate-200 dark:border-slate-700 hover:border-[#00B8DD]"
              >
                {isUploadingImage
                  ? 'Đang tải ảnh lên...'
                  : `Đính kèm ảnh (${attachedImages.length})`}
              </Button>
            </div>

            <Button
              type="submit"
              size="sm"
              isLoading={isSubmitting}
              leftIcon={<Send className="w-3.5 h-3.5" />}
              className="bg-[#00B8DD] hover:bg-[#009bbd] text-white font-bold rounded-xl text-xs px-4 shadow-md shadow-[#00B8DD]/20"
            >
              Đăng Lời Giải
            </Button>
          </div>
        </form>
      </Card>
      )}

      {/* ── DANH SÁCH LỜI GIẢI PHÂN CẤP 2 CẤP & KHUNG NỔI BẬT LỜI GIẢI ĐƯỢC CÔNG NHẬN (#10B981) ── */}
      <div className="space-y-5">
        {sortedComments.length === 0 ? (
          <div className="p-8 text-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
            <HelpCircle className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            <p className="text-xs text-slate-500 font-medium">
              Chưa có lời giải nào. Hãy là người đầu tiên chia sẻ đáp án chuẩn cho bài tập này!
            </p>
          </div>
        ) : (
          sortedComments.map((rootCmt) => {
            const isTopComment = Boolean(topComment && topComment.id === rootCmt.id);
            const isCommentAuthor = Boolean(
              (rootCmt.author.id && rootCmt.author.id === currentUserId) ||
              rootCmt.author.name === currentUserName ||
              (currentUserName === 'Bạn (Học Sinh)' && rootCmt.author.name === 'Bạn (Học Sinh)')
            );
            const domId = rootCmt.id.startsWith('comment-') ? rootCmt.id : `comment-${rootCmt.id}`;
            const isHighlighted =
              highlightedCommentId === rootCmt.id ||
              highlightedCommentId === domId ||
              (rootCmt.id.startsWith('comment-') && highlightedCommentId === rootCmt.id.replace('comment-', ''));

            return (
              <div key={rootCmt.id} className="space-y-3">
                {/* ── THẺ LỜI GIẢI CẤP 1 (GỐC) ── */}
                <Card
                  id={domId}
                  className={cn(
                    'p-5 sm:p-6 rounded-2xl transition-all relative border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700',
                    isHighlighted &&
                      'ring-4 ring-[#00B8DD] border-[#00B8DD] shadow-xl animate-pulse scale-[1.005]'
                  )}
                >
                  {/* Huy hiệu thành tựu người bình luận sở hữu ở góc trên cùng bên trái */}
                  <ForumCornerAchievementBadge badge={rootCmt.author.achievementBadge} />

                  {/* Huy hiệu xác thực Bình luận Top 1 ở góc trái trên (màu xanh) - CHỈ hiển thị trong bài viết Top 1 */}
                  {isGlobalTopPostOfMonth && isTopComment && (
                    <div
                      className={cn(
                        'absolute -top-2.5 z-10 w-8 h-8 rounded-2xl bg-gradient-to-br from-[#00B8DD] to-[#007D99] text-white flex items-center justify-center font-bold shadow-md shadow-[#00B8DD]/35 ring-2 ring-white dark:ring-slate-900',
                        rootCmt.author.achievementBadge ? 'left-7' : '-left-2.5'
                      )}
                      title="Bình luận Top 1 nhiều Like & Bình luận nhất của bài viết (+2 Ngọc Tri Thức)"
                    >
                      <Award className="w-4 h-4 fill-white" />
                    </div>
                  )}

                  {/* Header tác giả */}
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <Avatar
                        src={rootCmt.author.avatar}
                        alt={rootCmt.author.name}
                        size="md"
                      />
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                            {rootCmt.author.name}
                          </h4>
                          {(rootCmt.author.achievementBadge || rootCmt.author.badgeTitle) && (
                            <span className="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#00B8DD]/10 text-[#007D99] dark:text-[#5CE1FF] border border-[#00B8DD]/30 shadow-xs">
                              {rootCmt.author.achievementBadge ? (
                                <AchievementBadgeIcon
                                  code={rootCmt.author.achievementBadge.code}
                                  icon={rootCmt.author.achievementBadge.icon}
                                  size={13}
                                />
                              ) : (
                                '👑'
                              )}
                              <span>
                                {rootCmt.author.achievementBadge?.badgeTitle ||
                                  rootCmt.author.badgeTitle ||
                                  rootCmt.author.achievementBadge?.title}
                              </span>
                            </span>
                          )}
                        </div>
                        {(() => {
                          const ts = formatForumPostTimestamp(rootCmt, clockNow);
                          return (
                            <span
                              className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5"
                              title={ts.exactTooltip}
                            >
                              <Clock className="w-3 h-3" />
                              {ts.label}
                            </span>
                          );
                        })()}
                      </div>
                    </div>
                  </div>

                  {/* Nội dung lời giải (hỗ trợ KaTeX bằng MathRenderer) */}
                  <div className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-sans space-y-2">
                    <MathRenderer text={rootCmt.content} />
                  </div>

                  {/* Ảnh đính kèm (nếu có) */}
                  {rootCmt.attachments && rootCmt.attachments.length > 0 && (
                    <div className="flex flex-wrap gap-3 pt-3">
                      {rootCmt.attachments.map((img, i) => (
                        <div
                          key={i}
                          onClick={() => setSelectedCommentZoomImage(img)}
                          className="group relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 cursor-zoom-in hover:border-[#00B8DD]/60 shadow-xs transition-all"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={img}
                            alt="Ảnh bài giải đính kèm"
                            className="max-h-72 sm:max-h-80 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                          />
                          <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/75 text-white p-1 rounded-md">
                            <ZoomIn className="w-3.5 h-3.5" />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Footer tương tác: Nút Hữu ích (Like), Số bình luận & Lượt xem */}
                  <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800/80 mt-4">
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Nút Hữu ích (Like/ThumbsUp) với bộ đếm */}
                      <button
                        type="button"
                        onClick={() => handleToggleLike(rootCmt.id)}
                        className={cn(
                          'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border',
                          rootCmt.isLiked
                            ? 'bg-[#00B8DD] text-white border-[#00B8DD] shadow-sm'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-[#00B8DD]/15 hover:text-[#007D99] hover:border-[#00B8DD]/30 dark:hover:text-[#00B8DD]'
                        )}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>Hữu ích ({rootCmt.likesCount})</span>
                      </button>

                      {/* Số lượng bình luận phản hồi */}
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
                        <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                        <span>{rootCmt.replies?.length || 0} bình luận</span>
                      </div>

                      {/* Nút phản hồi mở form Cấp 2 (chỉ hiện khi đã đăng nhập và bài chưa khóa) */}
                      {isLoggedIn && !isLockedState && (
                        <button
                          type="button"
                          onClick={() =>
                            setReplyingToId(
                              replyingToId === rootCmt.id ? null : rootCmt.id
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <CornerDownRight className="w-3.5 h-3.5 text-slate-400" />
                          <span>Trả lời</span>
                        </button>
                      )}

                      {/* Nút Báo cáo vi phạm lời giải */}
                      <button
                        type="button"
                        onClick={() => handleOpenReport('COMMENT', rootCmt.id, rootCmt.content)}
                        title="Báo cáo vi phạm lời giải này"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Báo cáo</span>
                      </button>

                      {/* Nút Xóa bình luận cấp 1 (chỉ hiện khi đã đăng nhập và đúng chủ bình luận hoặc Admin) */}
                      {Boolean(
                        isAuthenticated &&
                          authUser?.id &&
                          (authUser.role === 'SUPER_ADMIN' ||
                            (authUser.role as string) === 'ADMIN' ||
                            (rootCmt.author.id &&
                              String(rootCmt.author.id) === String(authUser.id)))
                      ) && (
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(rootCmt.id)}
                          title="Xóa bình luận này"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Xóa</span>
                        </button>
                      )}
                    </div>
                  </div>
                </Card>

                {/* ── FORM TRẢ LỜI LỒNG CẤP 2 (KHI BẤM NÚT TRẢ LỜI) ── */}
                {replyingToId === rootCmt.id && (
                  <Card className="ml-2.5 sm:ml-10 p-3 sm:p-4 rounded-xl border border-[#00B8DD]/40 bg-slate-50/80 dark:bg-slate-850/80 space-y-3 shadow-xs max-w-full overflow-hidden">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-200/60 dark:border-slate-700/60 pb-2">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                        <CornerDownRight className="w-3.5 h-3.5 text-[#007D99] dark:text-[#00B8DD]" />
                        Trả lời thảo luận cho {rootCmt.author.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => setReplyingToId(null)}
                        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Phím tắt công thức cho phản hồi cấp 2 */}
                    <div className="flex flex-wrap items-center gap-1">
                      {QUICK_MATH_SNIPPETS.slice(0, 6).map((snip, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => handleInsertSnippet(snip.insert, true)}
                          className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 cursor-pointer"
                        >
                          {snip.label}
                        </button>
                      ))}
                    </div>

                    <textarea
                      rows={2}
                      value={replyContent}
                      onChange={(e) => setReplyContent(e.target.value)}
                      placeholder={`@${rootCmt.author.name} Nhập phản hồi hoặc thắc mắc thêm về lời giải này...`}
                      className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00B8DD]"
                    />

                    {/* Trạng thái tải ảnh phản hồi */}
                    {isUploadingReplyImage && (
                      <div className="flex items-center gap-2 p-2 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-[#00B8DD]/30 text-[11px] text-[#007D99] dark:text-[#00B8DD] font-semibold animate-pulse">
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        <span>Đang tải ảnh lên...</span>
                      </div>
                    )}

                    {replyImages.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {replyImages.map((img, i) => (
                          <div key={i} className="relative w-14 h-14 rounded-lg overflow-hidden border">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={img} alt="Ảnh phản hồi" className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => handleRemoveImage(i, true)}
                              className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-rose-600 text-white flex items-center justify-center text-[10px]"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <input
                        ref={replyFileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e, true)}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isUploadingReplyImage}
                        isLoading={isUploadingReplyImage}
                        onClick={() => replyFileInputRef.current?.click()}
                        leftIcon={<ImageIcon className="w-3.5 h-3.5 text-slate-500" />}
                        className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white"
                      >
                        {isUploadingReplyImage ? 'Đang tải lên...' : 'Đính kèm ảnh'}
                      </Button>

                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setReplyingToId(null)}
                          className="rounded-lg text-xs"
                        >
                          Hủy
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleSubmitReply(rootCmt.id, rootCmt.author.name)}
                          className="bg-[#00B8DD] hover:bg-[#009bbd] text-white font-bold rounded-lg text-xs px-3"
                        >
                          Gửi phản hồi
                        </Button>
                      </div>
                    </div>
                  </Card>
                )}

                {/* ── DANH SÁCH BÌNH LUẬN PHẢN HỒI LỒNG CẤP 2 (NESTED REPLIES) ── */}
                {rootCmt.replies && rootCmt.replies.length > 0 && (
                  <div className="ml-2.5 sm:ml-10 pl-2 sm:pl-4 border-l-2 border-[#00B8DD]/30 dark:border-[#00B8DD]/20 space-y-3 pt-1 max-w-full overflow-hidden">
                    {rootCmt.replies.map((reply) => {
                      const replyDomId = reply.id.startsWith('comment-') ? reply.id : `comment-${reply.id}`;
                      const isReplyHighlighted =
                        highlightedCommentId === reply.id ||
                        highlightedCommentId === replyDomId ||
                        (reply.id.startsWith('comment-') && highlightedCommentId === reply.id.replace('comment-', ''));

                      return (
                        <Card
                          id={replyDomId}
                          key={reply.id}
                          className={cn(
                            'p-3.5 sm:p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 space-y-2 hover:border-slate-300 dark:hover:border-slate-700 transition-all relative',
                            isReplyHighlighted &&
                              'ring-4 ring-[#00B8DD] border-[#00B8DD] shadow-xl animate-pulse scale-[1.005]'
                          )}
                        >
                        {/* Huy hiệu thành tựu người trả lời sở hữu ở góc trên cùng bên trái */}
                        <ForumCornerAchievementBadge
                          badge={reply.author.achievementBadge}
                          compact
                        />
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <Avatar
                              src={reply.author.avatar}
                              alt={reply.author.name}
                              size="sm"
                            />
                            <div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h5 className="text-xs font-bold text-slate-900 dark:text-white">
                                  {reply.author.name}
                                </h5>
                                {(reply.author.achievementBadge || reply.author.badgeTitle) && (
                                  <span className="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#00B8DD]/10 text-[#007D99] dark:text-[#5CE1FF] border border-[#00B8DD]/30 shadow-xs">
                                    {reply.author.achievementBadge ? (
                                      <AchievementBadgeIcon
                                        code={reply.author.achievementBadge.code}
                                        icon={reply.author.achievementBadge.icon}
                                        size={12}
                                      />
                                    ) : (
                                      '👑'
                                    )}
                                    <span>
                                      {reply.author.achievementBadge?.badgeTitle ||
                                        reply.author.badgeTitle ||
                                        reply.author.achievementBadge?.title}
                                    </span>
                                  </span>
                                )}
                              </div>
                              {(() => {
                                const ts = formatForumPostTimestamp(reply, clockNow);
                                return (
                                  <span
                                    className="text-[10px] text-slate-400 flex items-center gap-1"
                                    title={ts.exactTooltip}
                                  >
                                    <Clock className="w-3 h-3" />
                                    {ts.label}
                                  </span>
                                );
                              })()}
                            </div>
                          </div>
                        </div>

                        {/* Nội dung phản hồi có @mention và MathRenderer */}
                        <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-sans pl-1">
                          {reply.replyToUserName && (
                            <span className="font-bold text-[#007D99] dark:text-[#00B8DD] mr-1.5 inline-flex items-center gap-0.5">
                              @{reply.replyToUserName}:
                            </span>
                          )}
                          <MathRenderer text={reply.content} inline />
                        </div>

                        {/* Ảnh đính kèm cấp 2 */}
                        {reply.attachments && reply.attachments.length > 0 && (
                          <div className="flex flex-wrap gap-2.5 pt-1 pl-1">
                            {reply.attachments.map((img, i) => (
                              <div
                                key={i}
                                onClick={() => setSelectedCommentZoomImage(img)}
                                className="group relative rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 cursor-zoom-in hover:border-[#00B8DD]/60 shadow-xs transition-all"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={img}
                                  alt="Ảnh đính kèm thảo luận"
                                  className="max-h-56 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                                />
                                <div className="absolute bottom-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity bg-black/75 text-white p-0.5 rounded">
                                  <ZoomIn className="w-3 h-3" />
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Nút Hữu ích cấp 2 & Lượt xem */}
                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/50 dark:border-slate-800/50">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleReplyLike(rootCmt.id, reply.id)}
                              className={cn(
                                'inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer',
                                reply.isLiked
                                  ? 'bg-[#00B8DD]/15 text-[#007D99] dark:text-[#00B8DD] font-bold'
                                  : 'text-slate-500 hover:bg-[#00B8DD]/15 hover:text-[#007D99] dark:hover:text-[#00B8DD]'
                              )}
                            >
                              <ThumbsUp className="w-3 h-3" />
                              <span>Hữu ích ({reply.likesCount})</span>
                            </button>
                          </div>

                          <div className="flex items-center gap-2.5">
                            {Boolean(
                              isAuthenticated &&
                                authUser?.id &&
                                (authUser.role === 'SUPER_ADMIN' ||
                                  (authUser.role as string) === 'ADMIN' ||
                                  (reply.author.id &&
                                    String(reply.author.id) === String(authUser.id)))
                            ) && (
                              <button
                                type="button"
                                onClick={() => handleDeleteComment(reply.id, rootCmt.id)}
                                title="Xóa phản hồi này"
                                className="inline-flex items-center gap-1 text-[11px] text-rose-500 hover:text-rose-700 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Xóa</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleOpenReport('COMMENT', reply.id, reply.content)}
                              title="Báo cáo vi phạm phản hồi này"
                              className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                            >
                              <Flag className="w-3 h-3" />
                              <span>Báo cáo</span>
                            </button>

                            {!isLockedState && (
                              <button
                                type="button"
                                onClick={() => {
                                  setReplyingToId(rootCmt.id);
                                  setReplyContent(`@${reply.author.name} `);
                                }}
                                className="text-[11px] text-[#007D99] dark:text-[#00B8DD] hover:underline font-semibold cursor-pointer"
                              >
                                Phản hồi lại
                              </button>
                            )}
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Modal Báo cáo vi phạm quy tắc cộng đồng */}
      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        targetType={reportTarget.type}
        targetId={reportTarget.id}
        targetTitle={reportTarget.title}
        onSuccess={(msg) => {
          setApiSuccessMessage(msg);
          setTimeout(() => setApiSuccessMessage(null), 4000);
        }}
      />

      {/* Lightbox xem ảnh đính kèm của bình luận */}
      {selectedCommentZoomImage && (
        <div
          className="fixed inset-0 z-[110] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none animate-in fade-in duration-200"
          onClick={() => setSelectedCommentZoomImage(null)}
        >
          <button
            type="button"
            onClick={() => setSelectedCommentZoomImage(null)}
            title="Đóng (ESC)"
            className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full bg-rose-500/80 hover:bg-rose-600 text-white flex items-center justify-center backdrop-blur-sm transition-all shadow-lg"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            className="relative max-w-[95vw] max-h-[92vh] overflow-auto flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selectedCommentZoomImage}
              alt="Ảnh bài giải phóng to"
              className="max-w-full max-h-[88vh] object-contain rounded-xl shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}

