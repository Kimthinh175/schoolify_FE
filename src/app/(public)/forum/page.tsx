'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import {
  MessageSquare,
  Heart,
  Eye,
  Clock,
  Search,
  Flame,
  Award,
  Pin,
  HelpCircle,
  Lock,
  Flag,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  X,
  Trash2,
  Edit3,
  StickyNote,
  PenLine,
  Coffee,
  ShieldCheck,
  Sigma,
} from 'lucide-react';
import {
  AchievementBadgeIcon,
  ForumCornerAchievementBadge,
} from '@/components/achievements/AchievementBadgeIcon';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { MathRenderer } from '@/components/ui/math-renderer';
import { cn } from '@/lib/utils';
import { ReportModal } from '@/components/features/forum/ReportModal';
import { ForumAskQuestionModal } from '@/components/features/forum/ForumAskQuestionModal';
import { BookmarkNoteModal } from '@/components/features/forum/BookmarkNoteModal';
import {
  ForumActionMenu,
  ForumActionMenuItem,
} from '@/components/features/forum/ForumActionMenu';
import {
  FORUM_TOPICS,
  FORUM_TOPIC_MAP,
  type ForumTopicKey,
  stripViDiacritics,
  resolveForumPostTopic,
  isGeneralChatSubject,
  postHasLatexFormula,
} from '@/components/features/forum/forum-topics';
import { useAuthStore } from '@/store/auth.store';
import {
  ForumPost,
  ForumTabStatus,
  forumService,
  applyViewOverrides,
  canUserManagePost,
  getSavedPostsForUser,
  setSavedPostsForUser,
  getBookmarkNotesForUser,
  setBookmarkNotesForUser,
  formatForumPostTimestamp,
} from '@/services/forum.service';

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 12 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-30px' },
  transition: { duration: 0.3, delay, ease: 'easeOut' as const },
});

type ForumSortOption = 'latest' | 'most_liked' | 'most_commented' | 'most_viewed';
type ForumTopicFilter = 'ALL' | ForumTopicKey;

const SORT_OPTIONS: Array<{ value: ForumSortOption; label: string }> = [
  { value: 'latest', label: 'Sắp xếp: Mới nhất' },
  { value: 'most_liked', label: 'Nhiều lượt thích' },
  { value: 'most_commented', label: 'Sôi nổi nhất' },
  { value: 'most_viewed', label: 'Xem nhiều nhất' },
];

const POSTS_PER_PAGE = 6;
const FORUM_FILTERS_SESSION_KEY = 'schoolify_forum_filters_v2';

const VALID_SORT_VALUES: ForumSortOption[] = [
  'latest',
  'most_liked',
  'most_commented',
  'most_viewed',
];

const VALID_TOPICS: ForumTopicFilter[] = ['ALL', 'CHAT', 'STRESS', 'QA', 'SHARE'];

const FALLBACK_CONTRIBUTORS = [
  { name: 'Minh Anh', sub: 'Lớp 12A1 · Hà Nội', stat: '34 lượt góp vui', gems: '+340 💎' },
  { name: 'Hoàng Phúc', sub: 'Lớp 10 Tin · Đà Nẵng', stat: '27 lượt gỡ bài', gems: '+270 💎' },
  { name: 'Thảo Vy', sub: 'Lớp 9B · TP.HCM', stat: '21 lượt chia sẻ', gems: '+210 💎' },
];

export type { ForumPost };

export default function ForumPage() {
  const router = useRouter();

  // ── BỘ LỌC & PHÂN TRANG ──
  const [selectedTopic, setSelectedTopic] = React.useState<ForumTopicFilter>('ALL');
  const [selectedTag, setSelectedTag] = React.useState<string>('ALL');
  const [activeTab, setActiveTab] = React.useState<ForumTabStatus>('ALL');
  const [sortBy, setSortBy] = React.useState<ForumSortOption>('latest');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [currentPage, setCurrentPage] = React.useState(1);
  const [filtersReady, setFiltersReady] = React.useState(false);

  // Khôi phục bộ lọc từ URL query hoặc sessionStorage khi quay lại từ trang chi tiết
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search);
      const hasUrlFilter =
        params.has('topic') ||
        params.has('tag') ||
        params.has('sort') ||
        params.has('tab') ||
        params.has('q') ||
        params.has('page');

      let nextTopic: ForumTopicFilter = 'ALL';
      let nextTag = 'ALL';
      let nextTab: ForumTabStatus = 'ALL';
      let nextSort: ForumSortOption = 'latest';
      let nextSearch = '';
      let nextPage = 1;

      if (hasUrlFilter) {
        const t = params.get('topic') as ForumTopicFilter | null;
        if (t && VALID_TOPICS.includes(t)) nextTopic = t;
        const tg = params.get('tag');
        if (tg && tg.trim()) nextTag = tg.trim();
        const sortParam = params.get('sort') as ForumSortOption | null;
        if (sortParam && VALID_SORT_VALUES.includes(sortParam)) nextSort = sortParam;
        const tabParam = params.get('tab');
        if (tabParam === 'SAVED' || tabParam === 'ALL') nextTab = tabParam;
        const q = params.get('q');
        if (q) nextSearch = q;
        const p = Number(params.get('page'));
        if (Number.isFinite(p) && p >= 1) nextPage = Math.floor(p);
      } else {
        const rawSaved = window.sessionStorage.getItem(FORUM_FILTERS_SESSION_KEY);
        if (rawSaved) {
          const parsed = JSON.parse(rawSaved) as {
            topic?: ForumTopicFilter;
            tag?: string;
            tab?: ForumTabStatus;
            sort?: ForumSortOption;
            search?: string;
            page?: number;
          };
          if (parsed.topic && VALID_TOPICS.includes(parsed.topic)) nextTopic = parsed.topic;
          if (typeof parsed.tag === 'string' && parsed.tag.trim()) nextTag = parsed.tag;
          if (parsed.sort && VALID_SORT_VALUES.includes(parsed.sort)) nextSort = parsed.sort;
          if (parsed.tab === 'SAVED' || parsed.tab === 'ALL') nextTab = parsed.tab;
          if (typeof parsed.search === 'string') nextSearch = parsed.search;
          if (typeof parsed.page === 'number' && parsed.page >= 1) {
            nextPage = Math.floor(parsed.page);
          }
        }
      }

      setSelectedTopic(nextTopic);
      setSelectedTag(nextTag);
      setActiveTab(nextTab);
      setSortBy(nextSort);
      setSearchQuery(nextSearch);
      setCurrentPage(nextPage);
    } catch {
      // ignore storage/URL parse error
    } finally {
      setFiltersReady(true);
    }
  }, []);

  React.useEffect(() => {
    if (!filtersReady || typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem(
        FORUM_FILTERS_SESSION_KEY,
        JSON.stringify({
          topic: selectedTopic,
          tag: selectedTag,
          tab: activeTab,
          sort: sortBy,
          search: searchQuery,
          page: currentPage,
        })
      );

      const params = new URLSearchParams(window.location.search);
      if (selectedTopic !== 'ALL') params.set('topic', selectedTopic);
      else params.delete('topic');

      if (selectedTag !== 'ALL') params.set('tag', selectedTag);
      else params.delete('tag');

      if (sortBy !== 'latest') params.set('sort', sortBy);
      else params.delete('sort');

      if (activeTab !== 'ALL') params.set('tab', activeTab);
      else params.delete('tab');

      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      else params.delete('q');

      if (currentPage > 1) params.set('page', String(currentPage));
      else params.delete('page');

      const qs = params.toString();
      const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
      window.history.replaceState(null, '', nextUrl);
    } catch {
      // ignore storage/history error
    }
  }, [filtersReady, selectedTopic, selectedTag, activeTab, sortBy, searchQuery, currentPage]);

  const { user: authUser, isAuthenticated } = useAuthStore();
  const loggedInUser = isAuthenticated && authUser?.id ? authUser : null;
  const loggedInUserId = loggedInUser?.id ? String(loggedInUser.id) : null;

  // ── DỮ LIỆU TỪ FORUM.SERVICE.TS ──
  const [posts, setPosts] = React.useState<ForumPost[]>([]);
  const postsRef = React.useRef<ForumPost[]>(posts);
  postsRef.current = posts;
  const [isLoading, setIsLoading] = React.useState(true);
  const [isNewPostModalOpen, setIsNewPostModalOpen] = React.useState(false);
  const [editingPost, setEditingPost] = React.useState<ForumPost | null>(null);
  const [composerPreset, setComposerPreset] = React.useState<{
    topic: ForumTopicKey;
    title: string;
  }>({ topic: 'CHAT', title: '' });

  const isAdminUser =
    String(loggedInUser?.role || '').toUpperCase() === 'SUPER_ADMIN' ||
    String(loggedInUser?.role || '').toUpperCase() === 'ADMIN';

  const handleOpenNewPostModal = React.useCallback(
    (presetTopic: ForumTopicKey = 'CHAT', presetTitle = '') => {
      if (!loggedInUserId) {
        toast.error('Vui lòng đăng nhập tài khoản để viết bài trên Diễn đàn!');
        router.push('/login/student?redirect=/forum');
        return;
      }
      setEditingPost(null);
      setComposerPreset({ topic: presetTopic, title: presetTitle });
      setIsNewPostModalOpen(true);
    },
    [loggedInUserId, router]
  );

  const handleOpenEditPostModal = React.useCallback(
    (targetPost: ForumPost) => {
      if (!loggedInUserId) {
        toast.error('Vui lòng đăng nhập để chỉnh sửa bài viết.');
        router.push('/login/student?redirect=/forum');
        return;
      }
      if (targetPost.isLocked && !isAdminUser) {
        toast.error('Bài viết này đã bị Quản trị viên khóa, không thể chỉnh sửa.');
        return;
      }
      setEditingPost(targetPost);
      setIsNewPostModalOpen(true);
    },
    [loggedInUserId, isAdminUser, router]
  );

  // ── TƯƠNG TÁC TRÊN THẺ BÀI VIẾT ──
  const [highlightedPostId, setHighlightedPostId] = React.useState<string | null>(null);
  const [likedPosts, setLikedPosts] = React.useState<Record<string, boolean>>({});
  const [savedPostIds, setSavedPostIds] = React.useState<Record<string, boolean>>({});
  const [bookmarkNotes, setBookmarkNotes] = React.useState<Record<string, string>>({});
  const [noteModalPost, setNoteModalPost] = React.useState<{
    id: string;
    slug?: string;
    title: string;
  } | null>(null);
  const [clockNow, setClockNow] = React.useState<number>(() => Date.now());

  React.useEffect(() => {
    const timer = window.setInterval(() => setClockNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  React.useEffect(() => {
    if (!loggedInUserId) {
      setSavedPostIds({});
      setBookmarkNotes({});
      setNoteModalPost(null);
      setActiveTab((prev) => (prev === 'SAVED' ? 'ALL' : prev));
      return;
    }

    let cancelled = false;
    setSavedPostIds(getSavedPostsForUser(loggedInUserId));
    setBookmarkNotes(getBookmarkNotesForUser(loggedInUserId));

    forumService.getUserBookmarks().then((res) => {
      if (cancelled) return;
      if (res.ok) {
        setSavedPostIds(res.savedMap);
        setBookmarkNotes(res.notesMap);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [loggedInUserId]);

  const handleDeletePost = async (postId: string, postTitle?: string) => {
    if (
      !confirm(
        `Bạn có chắc chắn muốn xóa bài đăng "${postTitle || 'này'}" không? Sau khi xóa bài viết sẽ không thể khôi phục.`
      )
    ) {
      return;
    }
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    try {
      await forumService.deletePost(postId);
    } catch {}
  };

  // ── BÀI VIẾT TOP 1 THEO THÁNG ──
  const currentSysDate = React.useMemo(() => new Date(), []);
  const currentMonthNum = currentSysDate.getMonth() + 1;
  const currentYearNum = currentSysDate.getFullYear();

  const isPostInCurrentMonth = React.useCallback(
    (post: ForumPost) => {
      if (!post.createdAt) return true;
      const d = new Date(post.createdAt);
      if (isNaN(d.getTime())) return true;
      return d.getMonth() + 1 === currentMonthNum && d.getFullYear() === currentYearNum;
    },
    [currentMonthNum, currentYearNum]
  );

  const topPostOfMonth = React.useMemo(() => {
    if (!posts || posts.length === 0) return null;
    const eligiblePosts = posts.filter((p) => {
      const score = (p.likesCount || 0) * 3 + (p.repliesCount || 0) * 3 + (p.viewsCount || 0);
      return (p.likesCount || 0) >= 10 || score >= 50;
    });
    if (eligiblePosts.length === 0) return null;
    const filtered = eligiblePosts.filter(isPostInCurrentMonth);
    const pool = filtered.length > 0 ? filtered : eligiblePosts;

    const sorted = [...pool].sort((a, b) => {
      const scoreA = (a.likesCount || 0) * 3 + (a.repliesCount || 0) * 3 + (a.viewsCount || 0);
      const scoreB = (b.likesCount || 0) * 3 + (b.repliesCount || 0) * 3 + (b.viewsCount || 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
      if ((b.likesCount || 0) !== (a.likesCount || 0)) return (b.likesCount || 0) - (a.likesCount || 0);
      if ((b.repliesCount || 0) !== (a.repliesCount || 0)) return (b.repliesCount || 0) - (a.repliesCount || 0);
      return (b.viewsCount || 0) - (a.viewsCount || 0);
    });

    const best = sorted[0];
    if (!best || (best.likesCount || 0) < 5) return null;
    return best;
  }, [posts, isPostInCurrentMonth]);

  React.useEffect(() => {
    let isMounted = true;
    async function fetchPostsBySort() {
      try {
        const res = await forumService.getPosts({
          page: 1,
          limit: 100,
          sort: sortBy,
        });
        if (!isMounted) return;
        setPosts(res.items);
        if (useAuthStore.getState().isAuthenticated && useAuthStore.getState().user?.id) {
          setSavedPostIds((prev) => {
            const next = { ...prev };
            for (const item of res.items) {
              if (item.isBookmarked) next[item.id] = true;
            }
            return next;
          });
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    void fetchPostsBySort();

    const handleCommentsUpdated = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (!detail) return;
      setPosts((prev) =>
        prev.map((p) =>
          p.id === detail.postId || (detail.postSlug && p.slug === detail.postSlug)
            ? { ...p, repliesCount: detail.count }
            : p
        )
      );
    };

    const handlePostDeleted = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (!detail?.id) return;
      const clean = String(detail.id).toLowerCase();
      setPosts((prev) =>
        prev.filter((p) => p.id.toLowerCase() !== clean && p.slug?.toLowerCase() !== clean)
      );
    };

    const handlePostCreated = () => {
      void fetchPostsBySort();
    };

    window.addEventListener('schoolify:forum-comments-updated', handleCommentsUpdated);
    window.addEventListener('schoolify:forum-post-deleted', handlePostDeleted);
    window.addEventListener('schoolify:forum-post-created', handlePostCreated);

    return () => {
      isMounted = false;
      window.removeEventListener('schoolify:forum-comments-updated', handleCommentsUpdated);
      window.removeEventListener('schoolify:forum-post-deleted', handlePostDeleted);
      window.removeEventListener('schoolify:forum-post-created', handlePostCreated);
    };
  }, [sortBy]);

  const handleResetFilters = () => {
    setSelectedTopic('ALL');
    setSelectedTag('ALL');
    setActiveTab('ALL');
    setSortBy('latest');
    setSearchQuery('');
    setCurrentPage(1);
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.removeItem(FORUM_FILTERS_SESSION_KEY);
        window.history.replaceState(null, '', window.location.pathname);
      } catch {}
    }
  };

  // Focus & scroll tới bài viết khi mở từ Chuông thông báo
  const focusAndExpandPost = React.useCallback((targetSlugOrId: string) => {
    const cleanTarget = targetSlugOrId.trim().toLowerCase();
    const matched = postsRef.current.find(
      (p) =>
        p.id.toLowerCase() === cleanTarget ||
        (p.slug && p.slug.toLowerCase() === cleanTarget) ||
        (p.slug && p.slug.toLowerCase().includes(cleanTarget)) ||
        (p.slug && cleanTarget.includes(p.slug.toLowerCase()))
    );

    if (matched) {
      setHighlightedPostId(matched.id);
      setTimeout(() => {
        const el = document.getElementById(`forum-post-${matched.id}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 300);
      setTimeout(() => setHighlightedPostId(null), 3000);
    }
  }, []);

  const handledUrlPostRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const searchParams = new URLSearchParams(window.location.search);
    const postParam = searchParams.get('post');
    if (postParam && handledUrlPostRef.current !== postParam && posts.length > 0) {
      handledUrlPostRef.current = postParam;
      focusAndExpandPost(postParam);
    }
  }, [posts.length, focusAndExpandPost]);

  React.useEffect(() => {
    const handleOpenPostEvent = (e: Event) => {
      const slug = (e as CustomEvent)?.detail?.postSlug;
      if (slug) focusAndExpandPost(slug);
    };

    const handleCommentAdded = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      const pId = detail?.postId;
      const pSlug = detail?.postSlug;
      setPosts((prev) =>
        prev.map((p) =>
          p.id === pId || (pSlug && p.slug === pSlug)
            ? { ...p, repliesCount: (p.repliesCount || 0) + 1 }
            : p
        )
      );
    };

    const handleModerationUpdated = (e: Event) => {
      const { postId, patch } = (e as CustomEvent)?.detail || {};
      if (postId && patch) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId || p.slug === postId
              ? {
                  ...p,
                  ...(patch.isPinned !== undefined ? { isPinned: patch.isPinned } : {}),
                  ...(patch.isLocked !== undefined ? { isLocked: patch.isLocked } : {}),
                  ...(patch.isHidden !== undefined ? { isHidden: patch.isHidden } : {}),
                }
              : p
          )
        );
      }
    };

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'schoolify_forum_moderation_overrides') {
        try {
          const overrides = e.newValue ? JSON.parse(e.newValue) : {};
          setPosts((prev) =>
            prev.map((p) => {
              const o = overrides[p.id] || (p.slug ? overrides[p.slug] : undefined);
              if (!o) return p;
              return {
                ...p,
                ...(o.isPinned !== undefined ? { isPinned: o.isPinned } : {}),
                ...(o.isLocked !== undefined ? { isLocked: o.isLocked } : {}),
                ...(o.isHidden !== undefined ? { isHidden: o.isHidden } : {}),
              };
            })
          );
        } catch {}
      }
    };

    const handleViewUpdated = (e: Event) => {
      const { postId, viewsCount } = (e as CustomEvent)?.detail || {};
      if (postId && typeof viewsCount === 'number') {
        const clean = String(postId).trim().toLowerCase();
        setPosts((prev) =>
          prev.map((p) =>
            p.id.toLowerCase() === clean || (p.slug && p.slug.toLowerCase() === clean)
              ? { ...p, viewsCount: Math.max(p.viewsCount || 0, viewsCount) }
              : p
          )
        );
      }
    };

    const handleRefreshViews = () => {
      setPosts((prev) => prev.map(applyViewOverrides));
    };

    window.addEventListener('schoolify:open-forum-post', handleOpenPostEvent);
    window.addEventListener('schoolify:forum-comment-added', handleCommentAdded);
    window.addEventListener('schoolify:forum-moderation-updated', handleModerationUpdated);
    window.addEventListener('schoolify:forum-view-updated', handleViewUpdated);
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('pageshow', handleRefreshViews);
    window.addEventListener('focus', handleRefreshViews);
    return () => {
      window.removeEventListener('schoolify:open-forum-post', handleOpenPostEvent);
      window.removeEventListener('schoolify:forum-comment-added', handleCommentAdded);
      window.removeEventListener('schoolify:forum-moderation-updated', handleModerationUpdated);
      window.removeEventListener('schoolify:forum-view-updated', handleViewUpdated);
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('pageshow', handleRefreshViews);
      window.removeEventListener('focus', handleRefreshViews);
    };
  }, [focusAndExpandPost]);

  // Modal Báo cáo
  const [isReportModalOpen, setIsReportModalOpen] = React.useState(false);
  const [reportTarget, setReportTarget] = React.useState<{
    type: 'POST' | 'COMMENT';
    id: string;
    title?: string;
    authorId?: string;
    postSlug?: string;
  }>({ type: 'POST', id: '' });

  const handleOpenReport = (
    type: 'POST' | 'COMMENT',
    id: string,
    title?: string,
    authorId?: string,
    postSlug?: string
  ) => {
    setReportTarget({ type, id, title, authorId, postSlug });
    setIsReportModalOpen(true);
  };

  const togglePostCardLike = async (postId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const isCurrentlyLiked = Boolean(likedPosts[postId]);
    const nextState = !isCurrentlyLiked;

    setLikedPosts((prev) => ({ ...prev, [postId]: nextState }));
    setPosts((currentPosts) =>
      currentPosts.map((p) =>
        p.id === postId
          ? {
              ...p,
              likesCount: nextState ? p.likesCount + 1 : Math.max(0, p.likesCount - 1),
            }
          : p
      )
    );

    await forumService.toggleLikePost(postId);
  };

  const toggleSavePost = async (
    postId: string,
    e?: React.MouseEvent,
    postSlug?: string
  ) => {
    e?.stopPropagation();
    if (!loggedInUserId) {
      toast.error('Vui lòng đăng nhập để lưu bài viết.');
      router.push('/login/student?redirect=/forum');
      return;
    }
    const currentlySaved = Boolean(
      savedPostIds[postId] || (postSlug && savedPostIds[postSlug])
    );
    const nextSaved = !currentlySaved;
    setSavedPostIds((prev) => {
      const updated = { ...prev };
      if (nextSaved) {
        updated[postId] = true;
        if (postSlug) updated[postSlug] = true;
      } else {
        delete updated[postId];
        if (postSlug) delete updated[postSlug];
      }
      setSavedPostsForUser(loggedInUserId, updated);
      return updated;
    });
    if (!nextSaved) {
      setBookmarkNotes((prev) => {
        const updated = { ...prev };
        delete updated[postId];
        if (postSlug) delete updated[postSlug];
        setBookmarkNotesForUser(loggedInUserId, updated);
        return updated;
      });
    }
    toast.success(
      nextSaved ? 'Đã lưu bài viết vào danh sách của bạn.' : 'Đã bỏ lưu bài viết.'
    );
    await forumService.toggleBookmarkPost(postId);
  };

  const handleOpenNoteModal = (post: ForumPost) => {
    if (!loggedInUserId) {
      toast.error('Vui lòng đăng nhập để thêm ghi chú cá nhân.');
      router.push('/login/student?redirect=/forum');
      return;
    }
    setNoteModalPost({ id: post.id, slug: post.slug, title: post.title });
  };

  const handleBookmarkNoteSaved = (
    postId: string,
    note: string | null,
    postSlug?: string
  ) => {
    if (!loggedInUserId) return;
    setSavedPostIds((prev) => {
      const updated = { ...prev, [postId]: true };
      if (postSlug) updated[postSlug] = true;
      setSavedPostsForUser(loggedInUserId, updated);
      return updated;
    });
    setBookmarkNotes((prev) => {
      const updated = { ...prev };
      if (note && note.trim()) {
        updated[postId] = note.trim();
        if (postSlug) updated[postSlug] = note.trim();
      } else {
        delete updated[postId];
        if (postSlug) delete updated[postSlug];
      }
      setBookmarkNotesForUser(loggedInUserId, updated);
      return updated;
    });
  };

  const handlePostCreated = (createdPost: ForumPost) => {
    setPosts((prev) => [{ ...createdPost, viewsCount: 0 }, ...prev]);
    setCurrentPage(1);
    setSelectedTopic('ALL');
    setSelectedTag('ALL');
    setActiveTab('ALL');
  };

  const handlePostUpdated = (updatedPost: ForumPost) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === updatedPost.id || (p.slug && p.slug === updatedPost.slug)
          ? {
              ...p,
              ...updatedPost,
              likesCount: p.likesCount,
              repliesCount: p.repliesCount,
              viewsCount: p.viewsCount,
              isPinned: p.isPinned,
              isLocked: p.isLocked,
              isBookmarked: p.isBookmarked,
            }
          : p
      )
    );
  };

  // Danh sách bài viết hiển thị (không ẩn)
  const visiblePosts = React.useMemo(
    () => posts.filter((post) => !post.isHidden),
    [posts]
  );

  // Thống kê số bài theo chủ đề
  const topicCounts = React.useMemo(() => {
    const counts: Record<ForumTopicFilter, number> = {
      ALL: visiblePosts.length,
      CHAT: 0,
      STRESS: 0,
      QA: 0,
      SHARE: 0,
    };
    for (const p of visiblePosts) {
      const t = resolveForumPostTopic(p);
      counts[t] += 1;
    }
    return counts;
  }, [visiblePosts]);

  // Tổng hợp tất cả #tag kèm số lượng cho dropdown lọc Tag
  const availableTags = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const p of visiblePosts) {
      for (const raw of p.tags || []) {
        const clean = String(raw || '').trim().replace(/^#/, '');
        if (!clean) continue;
        map.set(clean, (map.get(clean) || 0) + 1);
      }
    }
    return Array.from(map.entries()).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'vi')
    );
  }, [visiblePosts]);

  // Số bài đã lưu của tài khoản đang đăng nhập
  const savedTotalCount = React.useMemo(() => {
    if (!loggedInUserId) return 0;
    return visiblePosts.filter((p) =>
      Boolean(savedPostIds[p.id] || (p.slug && savedPostIds[p.slug]))
    ).length;
  }, [visiblePosts, savedPostIds, loggedInUserId]);

  // Lọc theo Chủ đề, Tag, Đã lưu, Từ khóa không dấu & Sắp xếp
  const filteredPosts = React.useMemo(() => {
    const qRaw = searchQuery.trim().toLowerCase();
    const qFold = stripViDiacritics(searchQuery);
    const targetTagFold = selectedTag !== 'ALL' ? stripViDiacritics(selectedTag) : '';

    const list = visiblePosts.filter((post) => {
      if (activeTab === 'SAVED') {
        const isSaved = Boolean(
          loggedInUserId &&
            (savedPostIds[post.id] || (post.slug && savedPostIds[post.slug]))
        );
        if (!isSaved) return false;
      }

      if (selectedTopic !== 'ALL') {
        if (resolveForumPostTopic(post) !== selectedTopic) return false;
      }

      if (targetTagFold) {
        const hasTag = (post.tags || []).some(
          (t) => stripViDiacritics(String(t).replace(/^#/, '')) === targetTagFold
        );
        if (!hasTag) return false;
      }

      if (qRaw) {
        const haystackRaw = `${post.title} ${post.content} ${post.subject} ${post.author?.name || ''} ${(post.tags || []).join(' ')}`.toLowerCase();
        const haystackFold = stripViDiacritics(haystackRaw);
        if (!haystackRaw.includes(qRaw) && !haystackFold.includes(qFold)) return false;
      }

      return true;
    });

    const getCreatedTs = (p: ForumPost) => {
      if (!p.createdAt) return 0;
      const t = new Date(p.createdAt).getTime();
      return Number.isFinite(t) ? t : 0;
    };

    return [...list].sort((a, b) => {
      if (sortBy === 'most_liked') {
        const diff = (b.likesCount || 0) - (a.likesCount || 0);
        if (diff !== 0) return diff;
      } else if (sortBy === 'most_commented') {
        const diff = (b.repliesCount || 0) - (a.repliesCount || 0);
        if (diff !== 0) return diff;
      } else if (sortBy === 'most_viewed') {
        const diff = (b.viewsCount || 0) - (a.viewsCount || 0);
        if (diff !== 0) return diff;
      } else if (a.isPinned !== b.isPinned) {
        return a.isPinned ? -1 : 1;
      }
      return getCreatedTs(b) - getCreatedTs(a);
    });
  }, [
    visiblePosts,
    activeTab,
    selectedTopic,
    selectedTag,
    searchQuery,
    loggedInUserId,
    savedPostIds,
    sortBy,
  ]);

  // Top 4 bài viết đang rôm rả cho sidebar
  const hotPosts = React.useMemo(() => {
    return [...visiblePosts]
      .sort(
        (a, b) =>
          (b.repliesCount || 0) * 2 +
          (b.likesCount || 0) -
          ((a.repliesCount || 0) * 2 + (a.likesCount || 0))
      )
      .slice(0, 4);
  }, [visiblePosts]);

  // Phân trang
  const totalFilteredCount = filteredPosts.length;
  const totalPages = Math.max(1, Math.ceil(totalFilteredCount / POSTS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedPosts = React.useMemo(() => {
    const startIdx = (safePage - 1) * POSTS_PER_PAGE;
    return filteredPosts.slice(startIdx, startIdx + POSTS_PER_PAGE);
  }, [filteredPosts, safePage]);

  const handleToggleSavedTab = () => {
    if (!loggedInUserId) {
      toast.error('Vui lòng đăng nhập để xem danh sách bài viết đã lưu.');
      router.push('/login/student?redirect=/forum');
      return;
    }
    setActiveTab((prev) => (prev === 'SAVED' ? 'ALL' : 'SAVED'));
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F3] dark:bg-[#0E141D] text-[#1D2B3A] dark:text-[#F2EEE6] transition-colors">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-5 pt-6 sm:pt-7 pb-16 sm:pb-20">
        {/* ── 1. PURE STANDALONE BANNER (IDEA 4 — ZERO TEXT / ZERO BUTTONS / ZERO HOVER ZOOM) ── */}
        <div className="mb-6">
          <div className="w-full aspect-[2.1/1] sm:aspect-[3.1/1] sm:max-h-[390px] rounded-[18px] sm:rounded-[24px] overflow-hidden border border-[#E7E1D5] dark:border-white/10 bg-[#F3EFE6] dark:bg-[#151E2B] shadow-[0_18px_40px_-24px_rgba(29,43,58,0.28)] dark:shadow-[0_22px_48px_-20px_rgba(0,0,0,0.65)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/forum-banner.webp"
              alt="Góc cửa sổ lớp học Schoolify"
              className="block w-full h-full object-cover object-[center_46%]"
            />
          </div>
        </div>

        {/* ── 2. FORUM IDENTITY & PRIMARY ACTION STRIP ── */}
        <section className="flex flex-wrap items-end justify-between gap-4 pb-5 mb-5 border-b border-[#E7E1D5] dark:border-white/10">
          <div className="max-w-2xl space-y-2">
            <h1 className="text-[28px] sm:text-[38px] font-extrabold tracking-[-0.03em] leading-[1.12] text-[#1D2B3A] dark:text-[#F2EEE6]">
              Góc Tám Chuyện
            </h1>
            <p className="text-sm sm:text-[14.5px] leading-relaxed text-[#475569] dark:text-[#C2CBD6]">
              Cùng nhau tám chuyện, xả hơi và kết nối bạn bè khắp bốn phương sau những giờ học hành mệt mỏi.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleSavedTab}
              className={cn(
                'h-11 px-3.5 rounded-[13px] border text-[13.5px] font-bold inline-flex items-center gap-2 transition-all cursor-pointer',
                activeTab === 'SAVED'
                  ? 'border-[#C07A3A] dark:border-[#E8AE68] bg-[#FBF1E4] dark:bg-[#E8AE68]/15 text-[#C07A3A] dark:text-[#E8AE68]'
                  : 'border-[#D6CEBE] dark:border-white/15 bg-white dark:bg-[#131B27] text-[#1D2B3A] dark:text-[#F2EEE6] hover:border-[#C07A3A] hover:bg-[#FBF1E4]/70 dark:hover:bg-[#E8AE68]/10 hover:text-[#C07A3A] dark:hover:text-[#E8AE68]'
              )}
            >
              <Bookmark className={cn('w-4 h-4', activeTab === 'SAVED' && 'fill-current')} />
              <span>Đã lưu</span>
              <span
                className={cn(
                  'px-1.5 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums',
                  activeTab === 'SAVED'
                    ? 'bg-[#C07A3A] dark:bg-[#E8AE68] text-white dark:text-[#0E141D]'
                    : 'bg-[#F3EFE6] dark:bg-[#1B2637] text-[#475569] dark:text-[#C2CBD6]'
                )}
              >
                {savedTotalCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenNewPostModal('CHAT', '')}
              className="h-11 px-5 rounded-[13px] bg-gradient-to-br from-[#00B8DD] to-[#0092B3] hover:-translate-y-0.5 text-white text-sm font-bold inline-flex items-center gap-2 shadow-[0_10px_22px_-8px_rgba(0,168,204,0.52)] hover:shadow-[0_14px_26px_-8px_rgba(0,168,204,0.62)] transition-all cursor-pointer"
            >
              <PenLine className="w-4 h-4" />
              <span>Viết bài mới</span>
            </button>
          </div>
        </section>

        {/* ── 3. TOPIC PILLS + SEARCH / TAG FILTER / SORT ── */}
        <section className="space-y-3.5 mb-6">
          {/* Row 1: Topic pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {(
              [
                { key: 'ALL' as const, label: 'Tất cả' },
                ...FORUM_TOPICS.map((t) => ({ key: t.key, label: t.label })),
              ]
            ).map((item) => {
              const isActive = activeTab !== 'SAVED' && selectedTopic === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setSelectedTopic(item.key);
                    setActiveTab('ALL');
                    setCurrentPage(1);
                  }}
                  className={cn(
                    'shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-[13px] transition-all cursor-pointer select-none',
                    isActive
                      ? 'bg-[#1D2B3A] dark:bg-[#F2EEE6] border-[#1D2B3A] dark:border-[#F2EEE6] text-[#FAF8F3] dark:text-[#0E141D] font-bold shadow-[0_6px_14px_-6px_rgba(29,43,58,0.35)]'
                      : 'bg-white dark:bg-[#131B27] border-[#E7E1D5] dark:border-white/12 text-[#475569] dark:text-[#C2CBD6] font-semibold hover:border-[#D6CEBE] dark:hover:border-white/25 hover:bg-[#F7F4EC] dark:hover:bg-[#1B2637] hover:text-[#1D2B3A] dark:hover:text-[#F2EEE6]'
                  )}
                >
                  <span>{item.label}</span>
                  <span className="text-[11px] font-bold opacity-70 tabular-nums">
                    {topicCounts[item.key]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Row 2: Search + Tag filter + Sort */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex-1 min-w-[240px] relative">
              <Search className="w-4 h-4 text-[#727E8C] dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Tìm chuyện đang hot, mẹo ôn thi, hoặc từ khóa bài tập..."
                className="w-full h-[42px] pl-10 pr-9 rounded-[13px] border border-[#E7E1D5] dark:border-white/12 bg-white dark:bg-[#131B27] text-[13.5px] text-[#1D2B3A] dark:text-[#F2EEE6] placeholder:text-[#727E8C] dark:placeholder:text-slate-500 outline-none focus:border-[#00A8CC] focus:ring-3 focus:ring-[#00A8CC]/15 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCurrentPage(1);
                  }}
                  title="Xóa tìm kiếm"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#F3EFE6] dark:bg-[#1B2637] text-[#727E8C] hover:text-[#1D2B3A] dark:hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Lọc theo tag"
                value={selectedTag}
                onChange={(e) => {
                  setSelectedTag(e.target.value);
                  setCurrentPage(1);
                }}
                className={cn(
                  'h-[42px] pl-3.5 pr-8 rounded-[13px] border bg-white dark:bg-[#131B27] text-[13px] font-semibold text-[#1D2B3A] dark:text-[#F2EEE6] outline-none cursor-pointer transition-colors',
                  selectedTag !== 'ALL'
                    ? 'border-[#00A8CC] dark:border-[#22C3E6]'
                    : 'border-[#E7E1D5] dark:border-white/12 hover:border-[#00A8CC]'
                )}
              >
                <option value="ALL">Tag: Tất cả</option>
                {availableTags.map(([tag, count]) => (
                  <option key={tag} value={tag}>
                    #{tag} ({count})
                  </option>
                ))}
              </select>

              <select
                aria-label="Sắp xếp bài viết"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as ForumSortOption);
                  setCurrentPage(1);
                }}
                className="h-[42px] pl-3.5 pr-8 rounded-[13px] border border-[#E7E1D5] dark:border-white/12 hover:border-[#00A8CC] bg-white dark:bg-[#131B27] text-[13px] font-semibold text-[#1D2B3A] dark:text-[#F2EEE6] outline-none cursor-pointer transition-colors"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* ── 4. MAIN FEED + COZY SIDEBAR ── */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_336px] gap-7 items-start">
          {/* FEED COLUMN */}
          <section className="space-y-3.5">
            {isLoading ? (
              <div className="space-y-3.5">
                {[1, 2, 3].map((skeletonIdx) => (
                  <div
                    key={skeletonIdx}
                    className="p-5 sm:p-6 rounded-[20px] border border-[#E7E1D5] dark:border-white/10 bg-white dark:bg-[#131B27] animate-pulse space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#EFEAE0] dark:bg-slate-800" />
                        <div className="space-y-1.5">
                          <div className="h-3.5 w-32 bg-[#EFEAE0] dark:bg-slate-800 rounded" />
                          <div className="h-2.5 w-24 bg-[#F5F1E8] dark:bg-slate-800/70 rounded" />
                        </div>
                      </div>
                      <div className="h-5 w-20 bg-[#EFEAE0] dark:bg-slate-800 rounded-full" />
                    </div>
                    <div className="h-4 w-3/4 bg-[#EFEAE0] dark:bg-slate-800 rounded" />
                    <div className="h-3 w-full bg-[#F5F1E8] dark:bg-slate-800/80 rounded" />
                    <div className="h-3 w-2/3 bg-[#F5F1E8] dark:bg-slate-800/80 rounded" />
                  </div>
                ))}
              </div>
            ) : paginatedPosts.length === 0 ? (
              <div className="p-10 text-center rounded-[20px] border border-dashed border-[#D6CEBE] dark:border-white/15 bg-white dark:bg-[#131B27] space-y-3">
                <HelpCircle className="w-10 h-10 text-[#C07A3A]/50 mx-auto" />
                <div className="space-y-1">
                  <h4 className="text-base font-extrabold text-[#1D2B3A] dark:text-[#F2EEE6]">
                    {activeTab === 'SAVED'
                      ? 'Bạn chưa lưu bài viết nào'
                      : 'Chưa thấy câu chuyện nào khớp bộ lọc'}
                  </h4>
                  <p className="text-[13px] text-[#727E8C] dark:text-[#8492A6] max-w-md mx-auto">
                    {activeTab === 'SAVED'
                      ? 'Bấm nút "Lưu" trên những bài hay để dễ xem lại khi cần nhé!'
                      : 'Thử nới bộ lọc ra một chút hoặc mở lời trước để mọi người cùng vào góp chuyện nhé!'}
                  </p>
                </div>
                <div className="pt-2 flex items-center justify-center gap-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleResetFilters}
                    className="rounded-xl border-[#D6CEBE] dark:border-white/15 text-xs font-bold"
                  >
                    Xem tất cả
                  </Button>
                  <button
                    type="button"
                    onClick={() => handleOpenNewPostModal('CHAT', '')}
                    className="h-9 px-4 rounded-xl bg-gradient-to-br from-[#00B8DD] to-[#0092B3] text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <PenLine className="w-3.5 h-3.5" />
                    <span>Viết bài mới</span>
                  </button>
                </div>
              </div>
            ) : (
              paginatedPosts.map((post, idx) => {
                const hasLiked = Boolean(likedPosts[post.id] ?? post.isLiked);
                const isSaved = Boolean(
                  loggedInUserId &&
                    (savedPostIds[post.id] || (post.slug && savedPostIds[post.slug]))
                );
                const postNote = loggedInUserId
                  ? bookmarkNotes[post.id] || (post.slug ? bookmarkNotes[post.slug] : '') || ''
                  : '';
                const isGlobalTopPost = Boolean(topPostOfMonth && topPostOfMonth.id === post.id);
                const postTopicKey = resolveForumPostTopic(post);
                const topicMeta = FORUM_TOPIC_MAP[postTopicKey];
                const showSubjectPill =
                  postTopicKey !== 'CHAT' && !isGeneralChatSubject(post.subject);
                const containsLatex =
                  Boolean(post.hasMath) || postHasLatexFormula(post.content);
                const ts = formatForumPostTimestamp(post, clockNow);

                const canManage = canUserManagePost(post, loggedInUser);
                const canEdit = canManage && (!post.isLocked || isAdminUser);
                const menuItems: ForumActionMenuItem[] = [
                  {
                    id: 'save',
                    label: isSaved ? 'Bỏ lưu bài viết' : 'Lưu bài viết',
                    icon: <Bookmark className={cn('w-4 h-4', isSaved && 'fill-current')} />,
                    active: isSaved,
                    onClick: () => toggleSavePost(post.id, undefined, post.slug),
                  },
                  {
                    id: 'note',
                    label: postNote ? 'Sửa ghi chú cá nhân' : 'Ghi chú cá nhân',
                    icon: <StickyNote className="w-4 h-4" />,
                    active: Boolean(postNote),
                    onClick: () => handleOpenNoteModal(post),
                  },
                ];
                if (canEdit) {
                  menuItems.push({
                    id: 'edit',
                    label: 'Chỉnh sửa bài viết',
                    icon: <Edit3 className="w-4 h-4" />,
                    onClick: () => handleOpenEditPostModal(post),
                  });
                }
                if (canManage) {
                  menuItems.push({
                    id: 'delete',
                    label: 'Xóa bài viết',
                    icon: <Trash2 className="w-4 h-4" />,
                    danger: true,
                    onClick: () => handleDeletePost(post.id, post.title),
                  });
                }
                menuItems.push({
                  id: 'report',
                  label: 'Báo cáo bài viết',
                  icon: <Flag className="w-4 h-4" />,
                  dividerBefore: true,
                  onClick: () =>
                    handleOpenReport(
                      'POST',
                      post.id,
                      post.title,
                      post.author?.id,
                      post.slug || post.id
                    ),
                });

                return (
                  <motion.article
                    key={post.id}
                    id={`forum-post-${post.id}`}
                    data-slug={post.slug}
                    {...fadeUp(idx * 0.03)}
                    className={cn(
                      'relative rounded-[20px] border p-5 sm:px-[22px] sm:py-5 transition-all',
                      'shadow-[0_2px_8px_-2px_rgba(29,43,58,0.05),0_1px_2px_rgba(29,43,58,0.03)] hover:shadow-[0_12px_28px_-12px_rgba(29,43,58,0.12)]',
                      'dark:shadow-[0_2px_10px_-2px_rgba(0,0,0,0.35)] dark:hover:shadow-[0_14px_32px_-12px_rgba(0,0,0,0.55)]',
                      post.isPinned
                        ? 'bg-gradient-to-b from-[#FCFBF8] to-white dark:from-[#17202E] dark:to-[#131B27] border-[#EBD3B4] dark:border-[#E8AE68]/30'
                        : 'bg-white dark:bg-[#131B27] border-[#E7E1D5] dark:border-white/10 hover:border-[#D6CEBE] dark:hover:border-white/20',
                      highlightedPostId === post.id &&
                        'ring-4 ring-[#00A8CC] border-[#00A8CC] shadow-xl'
                    )}
                  >
                    {/* Huy hiệu thành tựu ở góc trên trái */}
                    <ForumCornerAchievementBadge badge={post.author.achievementBadge} />

                    {/* Huy hiệu Top 1 tháng */}
                    {isGlobalTopPost && (
                      <div
                        className={cn(
                          'absolute -top-2.5 z-10 w-8 h-8 rounded-2xl bg-gradient-to-br from-[#00B8DD] to-[#0C7C98] text-white flex items-center justify-center font-bold shadow-md shadow-[#00A8CC]/30 ring-2 ring-[#FAF8F3] dark:ring-[#0E141D]',
                          post.author.achievementBadge ? 'left-7' : '-left-2.5'
                        )}
                        title="Bài viết Top 1 dẫn đầu (+5 Ngọc Tri Thức)"
                      >
                        <Award className="w-4 h-4 fill-white" />
                      </div>
                    )}

                    {/* Author & Topic Row */}
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar src={post.author.avatar} alt={post.author.name} size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="text-[13.5px] font-bold text-[#1D2B3A] dark:text-[#F2EEE6] truncate">
                              {post.author.name}
                            </h4>
                            {(post.author.achievementBadge || post.author.badgeTitle) && (
                              <span className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-[#00A8CC]/10 dark:bg-[#22C3E6]/15 text-[#0C7C98] dark:text-[#67E0FA]">
                                {post.author.achievementBadge ? (
                                  <AchievementBadgeIcon
                                    code={post.author.achievementBadge.code}
                                    icon={post.author.achievementBadge.icon}
                                    size={13}
                                  />
                                ) : (
                                  '👑'
                                )}
                                <span>
                                  {post.author.achievementBadge?.badgeTitle ||
                                    post.author.badgeTitle ||
                                    post.author.achievementBadge?.title}
                                </span>
                              </span>
                            )}
                          </div>
                          <div
                            className="text-[11.5px] text-[#727E8C] dark:text-[#8492A6] flex items-center gap-1.5"
                            title={ts.exactTooltip}
                          >
                            {post.author.grade && (
                              <>
                                <span>{post.author.grade}</span>
                                <span>·</span>
                              </>
                            )}
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {ts.label}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                        {post.isPinned && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FBF1E4] dark:bg-[#E8AE68]/15 text-[#C07A3A] dark:text-[#E8AE68] border border-[#EBD3B4] dark:border-[#E8AE68]/30">
                            <Pin className="w-3 h-3 rotate-45" />
                            Ghim
                          </span>
                        )}

                        <span
                          className={cn(
                            'inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold',
                            topicMeta.pillTone === 'cyan' &&
                              'bg-[#00A8CC]/10 dark:bg-[#22C3E6]/15 text-[#0C7C98] dark:text-[#67E0FA]',
                            topicMeta.pillTone === 'sage' &&
                              'bg-[#EEF5EC] dark:bg-[#7BC474]/15 text-[#467841] dark:text-[#7BC474]',
                            topicMeta.pillTone === 'warm' &&
                              'bg-[#FBF1E4] dark:bg-[#E8AE68]/15 text-[#C07A3A] dark:text-[#E8AE68]',
                            topicMeta.pillTone === 'neutral' &&
                              'bg-[#F3EFE6] dark:bg-[#1B2637] text-[#475569] dark:text-[#C2CBD6]'
                          )}
                        >
                          {topicMeta.label}
                        </span>

                        <ForumActionMenu items={menuItems} ariaLabel="Tùy chọn bài viết" />
                      </div>
                    </div>

                    {/* Title & Body */}
                    <Link
                      href={`/forum/${encodeURIComponent(post.slug || post.id)}`}
                      className="block group space-y-2 mb-3"
                    >
                      <h2 className="text-base sm:text-[17px] font-extrabold leading-snug tracking-[-0.015em] text-[#1D2B3A] dark:text-[#F2EEE6] group-hover:text-[#0C7C98] dark:group-hover:text-[#67E0FA] transition-colors">
                        <MathRenderer text={post.title} inline />
                      </h2>

                      {containsLatex ? (
                        <div
                          className="rounded-[13px] border border-[#00A8CC]/25 dark:border-[#22C3E6]/25 bg-[#FCFBF8] dark:bg-[#17202E] px-4 py-3 text-[13.5px] text-[#475569] dark:text-[#C2CBD6] line-clamp-3 leading-relaxed"
                          style={{
                            backgroundImage:
                              'linear-gradient(to right, rgba(0,168,204,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,168,204,0.05) 1px, transparent 1px)',
                            backgroundSize: '18px 18px',
                          }}
                        >
                          <div className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#0C7C98] dark:text-[#67E0FA] mb-1">
                            <Sigma className="w-3 h-3" />
                            <span>Công thức KaTeX</span>
                          </div>
                          <div>
                            <MathRenderer text={post.content} />
                          </div>
                        </div>
                      ) : (
                        <div className="text-[13.5px] sm:text-sm text-[#475569] dark:text-[#C2CBD6] line-clamp-3 leading-relaxed">
                          <MathRenderer text={post.content} />
                        </div>
                      )}

                      {post.attachments && post.attachments.length > 0 && (
                        <div className="flex items-center gap-2.5 pt-1">
                          {post.attachments.slice(0, 3).map((imgUrl, imgIdx) => (
                            <div
                              key={imgIdx}
                              className="relative h-20 w-32 rounded-xl overflow-hidden border border-[#E7E1D5] dark:border-white/10 bg-[#F3EFE6] dark:bg-slate-900 shrink-0"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={imgUrl}
                                alt={`Ảnh đính kèm ${imgIdx + 1}`}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ))}
                          {post.attachments.length > 3 && (
                            <span className="text-[11.5px] font-bold text-[#0C7C98] dark:text-[#67E0FA] inline-flex items-center gap-1">
                              <ImageIcon className="w-3.5 h-3.5" />+
                              {post.attachments.length - 3} ảnh
                            </span>
                          )}
                        </div>
                      )}
                    </Link>

                    {/* Ghi chú riêng tư trên bài đã lưu */}
                    {Boolean(loggedInUserId && isSaved && postNote) && (
                      <div className="mb-3 flex items-start justify-between gap-2.5 rounded-[11px] bg-[#FBF1E4] dark:bg-[#E8AE68]/12 border border-[#EBD3B4] dark:border-[#E8AE68]/30 border-l-[3px] border-l-[#C07A3A] dark:border-l-[#E8AE68] px-3 py-2 text-xs text-[#475569] dark:text-[#C2CBD6]">
                        <div className="min-w-0">
                          <strong className="text-[#C07A3A] dark:text-[#E8AE68]">
                            Ghi chú riêng của bạn:{' '}
                          </strong>
                          <span className="break-words">{postNote}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenNoteModal(post)}
                          className="shrink-0 text-[11px] font-bold text-[#C07A3A] dark:text-[#E8AE68] hover:underline cursor-pointer"
                        >
                          Sửa
                        </button>
                      </div>
                    )}

                    {/* Tags (click trực tiếp để lọc theo tag) */}
                    <div className="flex flex-wrap items-center gap-1.5 mb-3.5">
                      {showSubjectPill && (
                        <span className="px-2.5 py-0.5 rounded-lg text-[11.5px] font-bold bg-[#00A8CC]/10 dark:bg-[#22C3E6]/15 text-[#0C7C98] dark:text-[#67E0FA]">
                          {post.subject}
                          {post.grade ? ` · Khối ${post.grade}` : ''}
                        </span>
                      )}
                      {post.isLocked && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-300/70 dark:border-amber-700/50">
                          <Lock className="w-3 h-3" /> Đã khóa
                        </span>
                      )}
                      {(post.tags || []).map((rawTag, i) => {
                        const cleanTag = String(rawTag).trim().replace(/^#/, '');
                        if (!cleanTag) return null;
                        const isTagSelected =
                          selectedTag !== 'ALL' &&
                          stripViDiacritics(selectedTag) === stripViDiacritics(cleanTag);
                        return (
                          <button
                            key={`${cleanTag}-${i}`}
                            type="button"
                            onClick={() => {
                              setSelectedTag((prev) =>
                                prev !== 'ALL' &&
                                stripViDiacritics(prev) === stripViDiacritics(cleanTag)
                                  ? 'ALL'
                                  : cleanTag
                              );
                              setCurrentPage(1);
                            }}
                            className={cn(
                              'px-2.5 py-0.5 rounded-lg text-[11.5px] border transition-colors cursor-pointer',
                              isTagSelected
                                ? 'bg-[#00A8CC] border-[#00A8CC] text-white font-bold'
                                : 'bg-[#F3EFE6] dark:bg-[#1B2637] border-transparent text-[#727E8C] dark:text-[#94A3B8] font-semibold hover:bg-[#00A8CC]/10 hover:text-[#0C7C98] dark:hover:text-[#67E0FA] hover:border-[#00A8CC]/25'
                            )}
                          >
                            #{cleanTag}
                          </button>
                        );
                      })}
                    </div>

                    {/* Footer Engagement Bar */}
                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-dashed border-[#E7E1D5] dark:border-white/10">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => togglePostCardLike(post.id, e)}
                          className={cn(
                            'inline-flex items-center gap-1.5 h-[33px] px-3 rounded-[10px] border text-[12.5px] font-bold transition-all cursor-pointer',
                            hasLiked
                              ? 'bg-[#FDF0F0] dark:bg-[#F28B8B]/15 text-[#C85A5A] dark:text-[#F28B8B] border-[#C85A5A]/25'
                              : 'bg-[#F3EFE6] dark:bg-[#1B2637] border-transparent text-[#475569] dark:text-[#C2CBD6] hover:bg-[#00A8CC]/10 hover:text-[#0C7C98] dark:hover:text-[#67E0FA]'
                          )}
                        >
                          <Heart className={cn('w-3.5 h-3.5', hasLiked && 'fill-current')} />
                          <span className="tabular-nums">{post.likesCount}</span>
                        </button>

                        <Link
                          href={`/forum/${encodeURIComponent(post.slug || post.id)}#forum-comments-section`}
                          className="inline-flex items-center gap-1.5 h-[33px] px-3 rounded-[10px] bg-[#F3EFE6] dark:bg-[#1B2637] text-[#475569] dark:text-[#C2CBD6] hover:bg-[#00A8CC]/10 hover:text-[#0C7C98] dark:hover:text-[#67E0FA] text-[12.5px] font-bold transition-colors"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>{post.repliesCount} bình luận</span>
                        </Link>

                        <span className="inline-flex items-center gap-1 pl-1 text-xs font-semibold text-[#727E8C] dark:text-[#8492A6] tabular-nums">
                          <Eye className="w-3.5 h-3.5" />
                          {post.viewsCount}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => toggleSavePost(post.id, e, post.slug)}
                        className={cn(
                          'inline-flex items-center gap-1.5 h-[33px] px-3 rounded-[10px] border text-[12.5px] font-bold transition-all cursor-pointer',
                          isSaved
                            ? 'bg-[#FBF1E4] dark:bg-[#E8AE68]/15 text-[#C07A3A] dark:text-[#E8AE68] border-[#EBD3B4] dark:border-[#E8AE68]/30'
                            : 'bg-[#F3EFE6] dark:bg-[#1B2637] border-transparent text-[#475569] dark:text-[#C2CBD6] hover:bg-[#FBF1E4] hover:text-[#C07A3A] dark:hover:bg-[#E8AE68]/15 dark:hover:text-[#E8AE68]'
                        )}
                      >
                        <Bookmark className={cn('w-3.5 h-3.5', isSaved && 'fill-current')} />
                        <span>{isSaved ? 'Đã lưu' : 'Lưu'}</span>
                      </button>
                    </div>
                  </motion.article>
                );
              })
            )}

            {/* Pagination */}
            {!isLoading && totalPages > 1 && (
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-[#131B27] border border-[#E7E1D5] dark:border-white/10 rounded-[18px] px-4 py-3 shadow-2xs">
                <span className="text-xs text-[#727E8C] dark:text-[#8492A6]">
                  Trang <strong className="text-[#1D2B3A] dark:text-[#F2EEE6]">{safePage}</strong> /{' '}
                  <strong className="text-[#1D2B3A] dark:text-[#F2EEE6]">{totalPages}</strong>
                </span>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
                    className="rounded-xl border-[#E7E1D5] dark:border-white/15 text-xs font-bold"
                  >
                    Trước
                  </Button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setCurrentPage(pageNum)}
                      className={cn(
                        'w-8 h-8 rounded-xl text-xs font-bold transition-all cursor-pointer',
                        pageNum === safePage
                          ? 'bg-[#00A8CC] text-white shadow-sm shadow-[#00A8CC]/30'
                          : 'bg-[#F3EFE6] dark:bg-[#1B2637] text-[#475569] dark:text-[#C2CBD6] hover:bg-[#E7E1D5] dark:hover:bg-slate-700'
                      )}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                    className="rounded-xl border-[#E7E1D5] dark:border-white/15 text-xs font-bold"
                  >
                    Tiếp
                  </Button>
                </div>
              </div>
            )}
          </section>

          {/* ── COZY RIGHT SIDEBAR ── */}
          <aside className="space-y-4 lg:sticky lg:top-20">
            {/* Widget 1: Bàn trà đầu giờ */}
            <div className="rounded-[20px] border border-[#EBD3B4] dark:border-[#E8AE68]/30 bg-gradient-to-br from-[#FBF1E4] via-white to-white dark:from-[#E8AE68]/12 dark:via-[#131B27] dark:to-[#131B27] p-5 shadow-[0_2px_8px_-2px_rgba(29,43,58,0.05)]">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#1D2B3A] dark:text-[#F2EEE6] mb-2.5">
                <Coffee className="w-4 h-4 text-[#C07A3A] dark:text-[#E8AE68]" />
                <span>Bàn trà đầu giờ</span>
              </div>
              <p className="text-[13px] leading-relaxed text-[#475569] dark:text-[#C2CBD6] mb-3">
                Hôm nay ở lớp có chuyện gì vui, hay đang đau đầu câu bài tập nào? Chọn nhanh một góc để mở lời:
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleOpenNewPostModal('CHAT', 'Chuyện vui ở lớp hôm nay: ')}
                  className="px-3 py-1.5 rounded-[10px] border border-[#D6CEBE] dark:border-white/15 bg-white dark:bg-[#131B27] text-xs font-bold text-[#1D2B3A] dark:text-[#F2EEE6] hover:border-[#00A8CC] hover:text-[#0C7C98] dark:hover:text-[#67E0FA] hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  Kể chuyện lớp
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenNewPostModal('STRESS', 'Góc xả stress mùa thi: ')}
                  className="px-3 py-1.5 rounded-[10px] border border-[#D6CEBE] dark:border-white/15 bg-white dark:bg-[#131B27] text-xs font-bold text-[#1D2B3A] dark:text-[#F2EEE6] hover:border-[#00A8CC] hover:text-[#0C7C98] dark:hover:text-[#67E0FA] hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  Xả stress
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenNewPostModal('QA', 'Nhờ mọi người gỡ giúp câu này: ')}
                  className="px-3 py-1.5 rounded-[10px] border border-[#D6CEBE] dark:border-white/15 bg-white dark:bg-[#131B27] text-xs font-bold text-[#1D2B3A] dark:text-[#F2EEE6] hover:border-[#00A8CC] hover:text-[#0C7C98] dark:hover:text-[#67E0FA] hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  Hỏi bài KaTeX
                </button>
              </div>
            </div>

            {/* Widget 2: Đang rôm rả hôm nay */}
            {hotPosts.length > 0 && (
              <div className="rounded-[20px] border border-[#E7E1D5] dark:border-white/10 bg-white dark:bg-[#131B27] p-5 shadow-[0_2px_8px_-2px_rgba(29,43,58,0.05)]">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#1D2B3A] dark:text-[#F2EEE6] mb-3.5">
                  <Flame className="w-4 h-4 text-[#0C7C98] dark:text-[#22C3E6]" />
                  <span>Đang rôm rả hôm nay</span>
                </div>
                <div className="space-y-3">
                  {hotPosts.map((hp, i) => (
                    <Link
                      key={hp.id}
                      href={`/forum/${encodeURIComponent(hp.slug || hp.id)}`}
                      className="flex items-start gap-2.5 p-1.5 -mx-1.5 rounded-xl hover:bg-[#F7F4EC] dark:hover:bg-[#1B2637] transition-colors group"
                    >
                      <span
                        className={cn(
                          'w-[22px] h-[22px] rounded-[7px] text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5',
                          i === 0
                            ? 'bg-[#FBF1E4] dark:bg-[#E8AE68]/15 text-[#C07A3A] dark:text-[#E8AE68]'
                            : 'bg-[#F3EFE6] dark:bg-[#1B2637] text-[#727E8C] dark:text-[#8492A6]'
                        )}
                      >
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13px] font-bold leading-snug text-[#1D2B3A] dark:text-[#F2EEE6] group-hover:text-[#0C7C98] dark:group-hover:text-[#67E0FA] line-clamp-2 transition-colors">
                          <MathRenderer text={hp.title} inline />
                        </div>
                        <div className="text-[11.5px] text-[#727E8C] dark:text-[#8492A6] mt-0.5">
                          {hp.repliesCount} bình luận · {hp.likesCount} lượt thích
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Widget 3: Gương mặt thân quen tuần này */}
            <div className="rounded-[20px] border border-[#E7E1D5] dark:border-white/10 bg-white dark:bg-[#131B27] p-5 shadow-[0_2px_8px_-2px_rgba(29,43,58,0.05)]">
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#1D2B3A] dark:text-[#F2EEE6]">
                  <Award className="w-4 h-4 text-[#C07A3A] dark:text-[#E8AE68]" />
                  <span>Gương mặt thân quen</span>
                </div>
                <span className="text-[11px] font-semibold text-[#727E8C] dark:text-[#8492A6]">
                  Tuần này
                </span>
              </div>
              <div className="space-y-3">
                {FALLBACK_CONTRIBUTORS.map((m, i) => (
                  <div key={m.name} className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={cn(
                          'w-6 h-6 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0',
                          i === 0 &&
                            'bg-amber-100 text-amber-800 dark:bg-amber-400/20 dark:text-amber-300',
                          i === 1 &&
                            'bg-slate-200 text-slate-700 dark:bg-slate-400/20 dark:text-slate-300',
                          i === 2 &&
                            'bg-orange-100 text-orange-800 dark:bg-orange-400/20 dark:text-orange-300'
                        )}
                      >
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13px] font-bold text-[#1D2B3A] dark:text-[#F2EEE6] truncate">
                          {m.name}
                        </div>
                        <div className="text-[11px] text-[#727E8C] dark:text-[#8492A6] truncate">
                          {m.sub}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="block text-[11.5px] font-bold text-[#467841] dark:text-[#7BC474]">
                        {m.stat}
                      </span>
                      <span className="text-[11px] font-bold text-[#C07A3A] dark:text-[#E8AE68]">
                        {m.gems}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Widget 4: Giữ góc tám dễ thương */}
            <div className="rounded-[20px] border border-[#E7E1D5] dark:border-white/10 bg-white dark:bg-[#131B27] p-5 shadow-[0_2px_8px_-2px_rgba(29,43,58,0.05)]">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#1D2B3A] dark:text-[#F2EEE6] mb-3">
                <ShieldCheck className="w-4 h-4 text-[#467841] dark:text-[#7BC474]" />
                <span>Giữ góc tám dễ thương</span>
              </div>
              <ul className="space-y-2.5 text-[12.5px] leading-relaxed text-[#475569] dark:text-[#C2CBD6]">
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00A8CC] mt-2 shrink-0" />
                  <span>Thoải mái tâm sự và trao đổi, tôn trọng nhau — không công kích hay spam.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00A8CC] mt-2 shrink-0" />
                  <span>
                    Học sinh từ Lớp 1 đến Lớp 12 đều có chỗ ngồi; gắn đúng chủ đề và #tag để bạn bè dễ tìm thấy.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00A8CC] mt-2 shrink-0" />
                  <span>
                    Khi cần hỏi bài, bấm nút <strong>∑ KaTeX</strong> trong khung soạn bài để chèn công thức đẹp hoặc đính ảnh vở nháp.
                  </span>
                </li>
              </ul>
            </div>
          </aside>
        </div>

        {/* ── MODAL VIẾT / CHỈNH SỬA BÀI VIẾT ── */}
        <ForumAskQuestionModal
          isOpen={Boolean(loggedInUserId) && isNewPostModalOpen}
          onClose={() => {
            setIsNewPostModalOpen(false);
            setEditingPost(null);
          }}
          onPostCreated={handlePostCreated}
          editingPost={editingPost}
          onPostUpdated={handlePostUpdated}
          defaultTopic={composerPreset.topic}
          defaultTitle={composerPreset.title}
        />

        {/* Modal Ghi chú cá nhân cho bài viết đã lưu */}
        <BookmarkNoteModal
          isOpen={Boolean(loggedInUserId && noteModalPost)}
          onClose={() => setNoteModalPost(null)}
          postId={noteModalPost?.id || ''}
          postTitle={noteModalPost?.title || ''}
          initialNote={
            noteModalPost
              ? bookmarkNotes[noteModalPost.id] ||
                (noteModalPost.slug ? bookmarkNotes[noteModalPost.slug] : '') ||
                ''
              : ''
          }
          onSaved={(pid, note) =>
            handleBookmarkNoteSaved(pid, note, noteModalPost?.slug)
          }
        />

        {/* Modal Báo cáo vi phạm */}
        <ReportModal
          isOpen={isReportModalOpen}
          onClose={() => setIsReportModalOpen(false)}
          targetType={reportTarget.type}
          targetId={reportTarget.id}
          targetTitle={reportTarget.title}
          targetAuthorId={reportTarget.authorId}
          postSlug={reportTarget.postSlug}
          onSuccess={() => {}}
        />
      </div>
    </div>
  );
}
