'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Clock,
  Heart,
  MessageSquare,
  Lock,
  Pin,
  Bookmark,
  Sparkles,
  Award,
  ChevronRight,
  HelpCircle,
  Eye,
  Trash2,
  Edit3,
  Flag,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  X,
  StickyNote,
  Sigma,
} from 'lucide-react';
import {
  FORUM_TOPIC_MAP,
  resolveForumPostTopic,
  isGeneralChatSubject,
  postHasLatexFormula,
} from '@/components/features/forum/forum-topics';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { MathRenderer } from '@/components/ui/math-renderer';
import { ForumCommentSection } from '@/components/features/forum/ForumCommentSection';
import {
  ForumActionMenu,
  ForumActionMenuItem,
} from '@/components/features/forum/ForumActionMenu';
import { ForumAskQuestionModal } from '@/components/features/forum/ForumAskQuestionModal';
import { BookmarkNoteModal } from '@/components/features/forum/BookmarkNoteModal';
import { ReportModal } from '@/components/features/forum/ReportModal';
import {
  AchievementBadgeIcon,
  ForumCornerAchievementBadge,
} from '@/components/achievements/AchievementBadgeIcon';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import {
  ForumPost,
  forumService,
  applyModerationOverrides,
  applyViewOverrides,
  getSeedPostBySlugOrIdFallback,
  canUserManagePost,
  getSavedPostsForUser,
  setSavedPostsForUser,
  getBookmarkNotesForUser,
  setBookmarkNotesForUser,
  formatForumPostTimestamp,
} from '@/services/forum.service';
import { ALL_FORUM_SEED_POSTS } from '@/data/forum-seed-posts';

export default function ForumDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { user: authUser, isAuthenticated } = useAuthStore();
  const loggedInUser = isAuthenticated && authUser?.id ? authUser : null;
  const loggedInUserId = loggedInUser?.id ? String(loggedInUser.id) : null;
  const rawSlug = (params?.slug as string) || '';
  const decodedSlug = decodeURIComponent(rawSlug);

  const seedFallback = React.useMemo(() => {
    return getSeedPostBySlugOrIdFallback(decodedSlug);
  }, [decodedSlug]);

  const [post, setPost] = React.useState<ForumPost | null>(seedFallback);
  const [isLoading, setIsLoading] = React.useState(!seedFallback);
  const [postLikes, setPostLikes] = React.useState(seedFallback?.likesCount || 0);
  const [hasLikedPost, setHasLikedPost] = React.useState(Boolean(seedFallback?.isLiked));
  const [isBookmarked, setIsBookmarked] = React.useState(false);
  const [bookmarkNote, setBookmarkNote] = React.useState('');
  const [isNoteModalOpen, setIsNoteModalOpen] = React.useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = React.useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = React.useState(false);
  const [clockNow, setClockNow] = React.useState<number>(() => Date.now());

  const isAdminUser =
    String(loggedInUser?.role || '').toUpperCase() === 'SUPER_ADMIN' ||
    String(loggedInUser?.role || '').toUpperCase() === 'ADMIN';

  React.useEffect(() => {
    const timer = window.setInterval(() => setClockNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const [allPostsList, setAllPostsList] = React.useState<ForumPost[]>(
    (ALL_FORUM_SEED_POSTS as any[]) || []
  );

  // Phóng to ảnh đính kèm toàn màn hình (Lightbox)
  const [selectedZoomImage, setSelectedZoomImage] = React.useState<string | null>(null);
  const [zoomScale, setZoomScale] = React.useState<number>(1);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedZoomImage(null);
        setZoomScale(1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Xác định xem bài viết này có phải là bài viết Top 1 tháng toàn diễn đàn hay không (nhiều Like, Xem & Bình luận nhất -> Thưởng 5 Ngọc)
  const isTopPostOfMonth = React.useMemo(() => {
    if (!post) return false;
    const postScore = (post.likesCount || 0) * 3 + (post.repliesCount || 0) * 3 + (post.viewsCount || 0);
    if ((post.likesCount || 0) < 10 && postScore < 50) return false;

    const pool = allPostsList.length > 0 ? allPostsList : (ALL_FORUM_SEED_POSTS as any[]) || [];
    const eligiblePool = pool.filter((p) => {
      const s = (p.likesCount || 0) * 3 + (p.repliesCount || 0) * 3 + (p.viewsCount || 0);
      return (p.likesCount || 0) >= 10 || s >= 50;
    });
    if (eligiblePool.length === 0) return false;

    const sorted = [...eligiblePool].sort((a, b) => {
      const scoreA = (a.likesCount || 0) * 3 + (a.repliesCount || 0) * 3 + (a.viewsCount || 0);
      const scoreB = (b.likesCount || 0) * 3 + (b.repliesCount || 0) * 3 + (b.viewsCount || 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
      if ((b.likesCount || 0) !== (a.likesCount || 0)) return (b.likesCount || 0) - (a.likesCount || 0);
      if ((b.repliesCount || 0) !== (a.repliesCount || 0)) return (b.repliesCount || 0) - (a.repliesCount || 0);
      return (b.viewsCount || 0) - (a.viewsCount || 0);
    });
    const top = sorted[0];
    return Boolean(top && (top.id === post.id || (top.slug && top.slug === post.slug)));
  }, [post, allPostsList]);

  React.useEffect(() => {
    let isMounted = true;
    async function loadDetail() {
      try {
        // Tăng 1 lượt xem khi người dùng bấm vào xem bài viết
        void forumService.incrementPostView(decodedSlug);

        const data = await forumService.getPostBySlugOrId(decodedSlug);
        if (!isMounted) return;
        if (data) {
          const withViews = applyViewOverrides(data);
          setPost(withViews);
          setPostLikes(withViews.likesCount || 0);
          setHasLikedPost(Boolean(withViews.isLiked));
          setIsBookmarked(Boolean(withViews.isBookmarked));
        } else if (seedFallback) {
          const withViews = applyViewOverrides(seedFallback);
          setPost(withViews);
        }

        try {
          const listRes = await forumService.getPosts({ page: 1, limit: 100 });
          if (listRes?.items?.length) {
            setAllPostsList(listRes.items);
          }
        } catch {}
      } catch {
        // use seedFallback
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    if (decodedSlug) {
      void loadDetail();
    }
    return () => {
      isMounted = false;
    };
  }, [decodedSlug, seedFallback]);

  // Lắng nghe cập nhật lượt xem thời gian thực
  React.useEffect(() => {
    const handleViewUpdated = (e: any) => {
      const { postId, viewsCount } = e?.detail || {};
      if (postId && typeof viewsCount === 'number') {
        const clean = String(postId).trim().toLowerCase();
        setPost((prev) => {
          if (!prev) return null;
          if (prev.id.toLowerCase() === clean || (prev.slug && prev.slug.toLowerCase() === clean)) {
            return { ...prev, viewsCount: Math.max(prev.viewsCount || 0, viewsCount) };
          }
          return prev;
        });
      }
    };
    window.addEventListener('schoolify:forum-view-updated', handleViewUpdated);
    return () => {
      window.removeEventListener('schoolify:forum-view-updated', handleViewUpdated);
    };
  }, []);

  // Lắng nghe cập nhật trạng thái kiểm duyệt (Ghim / Khóa / Ẩn) từ Admin thời gian thực
  React.useEffect(() => {
    const handleModerationUpdated = (e: any) => {
      const { postId, patch } = e?.detail || {};
      if (postId && patch && post) {
        if (post.id === postId || post.slug === postId) {
          setPost((prev) =>
            prev
              ? {
                  ...prev,
                  ...(patch.isPinned !== undefined ? { isPinned: patch.isPinned } : {}),
                  ...(patch.isLocked !== undefined ? { isLocked: patch.isLocked } : {}),
                  ...(patch.isHidden !== undefined ? { isHidden: patch.isHidden } : {}),
                }
              : null
          );
        }
      }
    };
    window.addEventListener('schoolify:forum-moderation-updated', handleModerationUpdated);
    return () => {
      window.removeEventListener('schoolify:forum-moderation-updated', handleModerationUpdated);
    };
  }, [post]);

  // Tự động cuộn mượt xuống phần bình luận nếu truy cập theo link thảo luận #forum-comments-section
  React.useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#forum-comments-section') {
      const timer = setTimeout(() => {
        const cmtSection = document.getElementById('forum-comments-section');
        if (cmtSection) {
          cmtSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [post]);

  const togglePostLike = async () => {
    if (!post) return;
    const next = !hasLikedPost;
    setHasLikedPost(next);
    setPostLikes((cnt: number) => (next ? cnt + 1 : Math.max(0, cnt - 1)));
    try {
      await forumService.toggleLikePost(post.id);
    } catch {}
  };

  React.useEffect(() => {
    if (!post?.id || !loggedInUserId) {
      setIsBookmarked(false);
      setBookmarkNote('');
      setIsNoteModalOpen(false);
      return;
    }

    let cancelled = false;
    const localSaved = getSavedPostsForUser(loggedInUserId);
    const localNotes = getBookmarkNotesForUser(loggedInUserId);
    setIsBookmarked(
      Boolean(localSaved[post.id] || (post.slug && localSaved[post.slug]))
    );
    setBookmarkNote(
      localNotes[post.id] || (post.slug ? localNotes[post.slug] : '') || ''
    );

    forumService.getUserBookmarks().then((res) => {
      if (cancelled) return;
      if (res.ok) {
        const saved = Boolean(
          res.savedMap[post.id] || (post.slug && res.savedMap[post.slug])
        );
        const note =
          res.notesMap[post.id] || (post.slug ? res.notesMap[post.slug] : '') || '';
        setIsBookmarked(saved);
        setBookmarkNote(saved ? note : '');
      }
    });

    return () => {
      cancelled = true;
    };
  }, [post?.id, post?.slug, loggedInUserId]);

  const toggleBookmark = async () => {
    if (!post) return;
    if (!loggedInUserId) {
      toast.error('Vui lòng đăng nhập để lưu bài viết.');
      router.push(`/login/student?redirect=/forum/${encodeURIComponent(post.slug || post.id)}`);
      return;
    }
    const next = !isBookmarked;
    setIsBookmarked(next);
    const savedMap = getSavedPostsForUser(loggedInUserId);
    if (next) {
      savedMap[post.id] = true;
      if (post.slug) savedMap[post.slug] = true;
    } else {
      delete savedMap[post.id];
      if (post.slug) delete savedMap[post.slug];
      setBookmarkNote('');
      const notesMap = getBookmarkNotesForUser(loggedInUserId);
      delete notesMap[post.id];
      if (post.slug) delete notesMap[post.slug];
      setBookmarkNotesForUser(loggedInUserId, notesMap);
    }
    setSavedPostsForUser(loggedInUserId, savedMap);
    toast.success(next ? 'Đã lưu bài viết vào danh sách của bạn.' : 'Đã bỏ lưu bài viết.');
    await forumService.toggleBookmarkPost(post.id);
  };

  const handleOpenNoteModal = () => {
    if (!post) return;
    if (!loggedInUserId) {
      toast.error('Vui lòng đăng nhập để thêm ghi chú cá nhân.');
      router.push(`/login/student?redirect=/forum/${encodeURIComponent(post.slug || post.id)}`);
      return;
    }
    setIsNoteModalOpen(true);
  };

  const handleBookmarkNoteSaved = (postId: string, note: string | null) => {
    if (!loggedInUserId || !post) return;
    const trimmed = note ? note.trim() : '';
    setIsBookmarked(true);
    setBookmarkNote(trimmed);

    const savedMap = getSavedPostsForUser(loggedInUserId);
    savedMap[postId] = true;
    if (post.slug) savedMap[post.slug] = true;
    setSavedPostsForUser(loggedInUserId, savedMap);

    const notesMap = getBookmarkNotesForUser(loggedInUserId);
    if (trimmed) {
      notesMap[postId] = trimmed;
      if (post.slug) notesMap[post.slug] = trimmed;
    } else {
      delete notesMap[postId];
      if (post.slug) delete notesMap[post.slug];
    }
    setBookmarkNotesForUser(loggedInUserId, notesMap);
  };

  const handleOpenEditPost = () => {
    if (!post) return;
    if (post.isLocked && !isAdminUser) {
      toast.error('Bài viết này đã bị Quản trị viên khóa, không thể chỉnh sửa.');
      return;
    }
    setIsEditModalOpen(true);
  };

  const handlePostUpdated = (updatedPost: ForumPost) => {
    setPost((prev) =>
      prev
        ? {
            ...prev,
            ...updatedPost,
            likesCount: prev.likesCount,
            repliesCount: prev.repliesCount,
            viewsCount: prev.viewsCount,
            isPinned: prev.isPinned,
            isLocked: prev.isLocked,
            isBookmarked: prev.isBookmarked,
          }
        : updatedPost
    );
  };

  const handleDeletePost = async () => {
    if (!post) return;
    if (
      !confirm(
        `Bạn có chắc chắn muốn xóa bài đăng "${post.title}" không? Sau khi xóa bài viết sẽ không thể khôi phục.`
      )
    ) {
      return;
    }
    await forumService.deletePost(post.id);
    router.push('/forum');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] dark:bg-[#0E141D] text-[#1D2B3A] dark:text-[#F2EEE6]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-5 pt-6 sm:pt-8 pb-16 space-y-6">
          <div className="h-4 w-48 bg-[#EFEAE0] dark:bg-slate-800 rounded animate-pulse" />
          <div className="p-6 sm:p-7 rounded-[20px] border border-[#E7E1D5] dark:border-white/10 bg-white dark:bg-[#131B27] space-y-4 animate-pulse">
            <div className="h-6 w-2/3 bg-[#EFEAE0] dark:bg-slate-800 rounded" />
            <div className="h-4 w-full bg-[#F5F1E8] dark:bg-slate-800/70 rounded" />
            <div className="h-4 w-4/5 bg-[#F5F1E8] dark:bg-slate-800/70 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] dark:bg-[#0E141D] text-[#1D2B3A] dark:text-[#F2EEE6] py-16 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <div className="p-10 rounded-[20px] border border-dashed border-[#D6CEBE] dark:border-white/15 bg-white dark:bg-[#131B27] space-y-3 shadow-[0_2px_8px_-2px_rgba(29,43,58,0.05)]">
            <HelpCircle className="w-12 h-12 text-[#C07A3A]/50 mx-auto" />
            <h2 className="text-lg font-extrabold text-[#1D2B3A] dark:text-[#F2EEE6]">
              Không tìm thấy bài thảo luận
            </h2>
            <p className="text-xs text-[#727E8C] dark:text-[#8492A6]">
              Bài thảo luận này không tồn tại hoặc máy chủ API chưa phản hồi dữ liệu.
            </p>
            <div className="pt-2">
              <Link href="/forum">
                <Button className="bg-gradient-to-br from-[#00B8DD] to-[#0092B3] text-white font-bold rounded-[13px] text-xs shadow-[0_10px_22px_-8px_rgba(0,168,204,0.45)]">
                  Quay lại Góc Tám Chuyện
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const postTopicKey = resolveForumPostTopic(post);
  const topicMeta = FORUM_TOPIC_MAP[postTopicKey];
  const showSubjectPill =
    postTopicKey !== 'CHAT' && !isGeneralChatSubject(post.subject);
  const containsLatex = Boolean(post.hasMath) || postHasLatexFormula(post.content);

  return (
    <div className="min-h-screen bg-[#FAF8F3] dark:bg-[#0E141D] text-[#1D2B3A] dark:text-[#F2EEE6] transition-colors">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-5 pt-6 sm:pt-8 pb-16 sm:pb-20 space-y-6">
        {/* ── BREADCRUMB ── */}
        <nav className="flex items-center gap-2 text-[13px] font-semibold text-[#727E8C] dark:text-[#8492A6]">
          <Link
            href="/forum"
            className="hover:text-[#0C7C98] dark:hover:text-[#67E0FA] flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Góc Tám Chuyện
          </Link>
          <ChevronRight className="w-3.5 h-3.5 opacity-60" />
          <span className="text-[#727E8C] dark:text-[#8492A6]">
            {showSubjectPill ? post.subject : topicMeta.label}
          </span>
          <ChevronRight className="w-3.5 h-3.5 opacity-60" />
          <span className="text-[#1D2B3A] dark:text-[#F2EEE6] font-bold truncate max-w-[200px] sm:max-w-md">
            <MathRenderer text={post.title} inline />
          </span>
        </nav>

        {/* ── NỘI DUNG CHÍNH + SIDEBAR 336PX ĐỒNG BỘ BÊN NGOÀI ── */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_336px] gap-7 items-start">
          {/* Main Content */}
          <div className="space-y-6 min-w-0">
            {/* Card Đề Bài / Câu Hỏi */}
            <article
              className={cn(
                'relative rounded-[20px] border p-5 sm:p-7 space-y-5 transition-all',
                'shadow-[0_2px_8px_-2px_rgba(29,43,58,0.05),0_1px_2px_rgba(29,43,58,0.03)] dark:shadow-[0_2px_10px_-2px_rgba(0,0,0,0.35)]',
                post.isPinned
                  ? 'bg-gradient-to-b from-[#FCFBF8] to-white dark:from-[#17202E] dark:to-[#131B27] border-[#EBD3B4] dark:border-[#E8AE68]/30'
                  : 'bg-white dark:bg-[#131B27] border-[#E7E1D5] dark:border-white/10'
              )}
            >
              {/* Huy hiệu thành tựu người đăng bài sở hữu ở góc trên cùng bên trái */}
              <ForumCornerAchievementBadge badge={post.author.achievementBadge} />

              {/* Huy hiệu Top 1 ở góc trái trên */}
              {isTopPostOfMonth && (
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

              {/* Header: Author info & Badges */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-dashed border-[#E7E1D5] dark:border-white/10 pb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar src={post.author.avatar} alt={post.author.name} size="md" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className="text-sm font-bold text-[#1D2B3A] dark:text-[#F2EEE6]">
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
                    <span className="text-[11.5px] text-[#727E8C] dark:text-[#8492A6] flex items-center gap-1.5 flex-wrap mt-0.5">
                      {post.author.grade && (
                        <>
                          <span>{post.author.grade}</span>
                          <span>·</span>
                        </>
                      )}
                      {(() => {
                        const ts = formatForumPostTimestamp(post, clockNow);
                        return (
                          <span className="inline-flex items-center gap-1" title={ts.exactTooltip}>
                            <Clock className="w-3 h-3" /> {ts.label}
                          </span>
                        );
                      })()}
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Eye className="w-3 h-3" />
                        {post.viewsCount || 0} lượt xem
                      </span>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap justify-end shrink-0">
                  {post.isPinned && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FBF1E4] dark:bg-[#E8AE68]/15 text-[#C07A3A] dark:text-[#E8AE68] border border-[#EBD3B4] dark:border-[#E8AE68]/30">
                      <Pin className="w-3 h-3 rotate-45" /> Ghim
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

                  {(() => {
                    const canManage = canUserManagePost(post, loggedInUser);
                    const canEdit = canManage && (!post.isLocked || isAdminUser);
                    const menuItems: ForumActionMenuItem[] = [
                      {
                        id: 'save',
                        label: isBookmarked ? 'Bỏ lưu bài viết' : 'Lưu bài viết',
                        icon: (
                          <Bookmark
                            className={cn('w-4 h-4', isBookmarked && 'fill-current')}
                          />
                        ),
                        active: isBookmarked,
                        onClick: toggleBookmark,
                      },
                      {
                        id: 'note',
                        label: bookmarkNote ? 'Sửa ghi chú cá nhân' : 'Ghi chú cá nhân',
                        icon: <StickyNote className="w-4 h-4" />,
                        active: Boolean(bookmarkNote),
                        onClick: handleOpenNoteModal,
                      },
                    ];
                    if (canEdit) {
                      menuItems.push({
                        id: 'edit',
                        label: 'Chỉnh sửa bài viết',
                        icon: <Edit3 className="w-4 h-4" />,
                        onClick: handleOpenEditPost,
                      });
                    }
                    if (canManage) {
                      menuItems.push({
                        id: 'delete',
                        label: 'Xóa bài viết',
                        icon: <Trash2 className="w-4 h-4" />,
                        danger: true,
                        onClick: handleDeletePost,
                      });
                    }
                    menuItems.push({
                      id: 'report',
                      label: 'Báo cáo bài viết',
                      icon: <Flag className="w-4 h-4" />,
                      dividerBefore: true,
                      onClick: () => setIsReportModalOpen(true),
                    });
                    return (
                      <ForumActionMenu
                        items={menuItems}
                        ariaLabel="Tùy chọn bài viết"
                      />
                    );
                  })()}
                </div>
              </div>

              {/* Tiêu đề câu hỏi (render KaTeX) */}
              <h1 className="text-xl sm:text-[23px] font-extrabold text-[#1D2B3A] dark:text-[#F2EEE6] leading-snug tracking-[-0.02em]">
                <MathRenderer text={post.title} inline />
              </h1>

              {/* Nội dung chi tiết (khung giấy kẻ ô khi có công thức KaTeX như bên ngoài) */}
              {containsLatex ? (
                <div
                  className="rounded-[14px] border border-[#00A8CC]/25 dark:border-[#22C3E6]/25 bg-[#FCFBF8] dark:bg-[#17202E] px-4 py-3.5 sm:px-5 sm:py-4 text-[13.5px] sm:text-[14.5px] text-[#475569] dark:text-[#C2CBD6] leading-relaxed space-y-3"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(0,168,204,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,168,204,0.05) 1px, transparent 1px)',
                    backgroundSize: '18px 18px',
                  }}
                >
                  <div className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#0C7C98] dark:text-[#67E0FA]">
                    <Sigma className="w-3 h-3" />
                    <span>Công thức KaTeX</span>
                  </div>
                  <div className="text-[#1D2B3A] dark:text-[#F2EEE6] space-y-2.5">
                    <MathRenderer text={post.content} />
                  </div>
                </div>
              ) : (
                <div className="text-sm sm:text-[15px] text-[#475569] dark:text-[#C2CBD6] leading-relaxed font-sans space-y-3">
                  <MathRenderer text={post.content} />
                </div>
              )}

              {/* Hiển thị ảnh chụp đề bài đính kèm (To rõ nét, hỗ trợ phóng to toàn màn hình) */}
              {post.attachments && post.attachments.length > 0 && (() => {
                const attachments = post.attachments;
                const isSingle = attachments.length === 1;
                return (
                  <div
                    className={cn(
                      'pt-1',
                      isSingle ? 'w-full' : 'grid grid-cols-1 sm:grid-cols-2 gap-4'
                    )}
                  >
                    {attachments.map((imgUrl, idx) => (
                      <div
                        key={idx}
                        onClick={() => {
                          setSelectedZoomImage(imgUrl);
                          setZoomScale(1);
                        }}
                        title="Bấm vào để phóng to xem toàn màn hình"
                        className="group relative rounded-[16px] overflow-hidden border border-[#E7E1D5] dark:border-white/10 bg-[#FCFBF8] dark:bg-[#17202E] shadow-2xs hover:shadow-md hover:border-[#00A8CC]/60 transition-all cursor-zoom-in flex items-center justify-center p-1.5 sm:p-2.5"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={imgUrl}
                          alt={`Ảnh chụp đề bài ${idx + 1}`}
                          className={cn(
                            'w-full object-contain transition-transform duration-300 group-hover:scale-[1.01] rounded-xl',
                            isSingle
                              ? 'max-h-[650px] sm:max-h-[800px] min-h-[280px]'
                              : 'max-h-[480px]'
                          )}
                        />

                        {/* Nút gợi ý phóng to ảnh */}
                        <div className="absolute bottom-3 right-3 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity bg-[#1D2B3A]/85 hover:bg-[#1D2B3A] text-white backdrop-blur-md px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-lg pointer-events-none">
                          <ZoomIn className="w-3.5 h-3.5 text-[#22C3E6]" />
                          <span>Bấm để phóng to</span>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}

              {/* Ghi chú cá nhân riêng tư — CHỈ tài khoản đã lưu bài & tạo ghi chú mới nhìn thấy */}
              {Boolean(loggedInUserId && isBookmarked && bookmarkNote) && (
                <div className="flex items-start justify-between gap-3 rounded-[11px] bg-[#FBF1E4] dark:bg-[#E8AE68]/12 border border-[#EBD3B4] dark:border-[#E8AE68]/30 border-l-[3px] border-l-[#C07A3A] dark:border-l-[#E8AE68] px-3.5 py-2.5 text-xs sm:text-[13px] text-[#475569] dark:text-[#C2CBD6]">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <StickyNote className="w-4 h-4 text-[#C07A3A] dark:text-[#E8AE68] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <strong className="text-[#C07A3A] dark:text-[#E8AE68]">
                        Ghi chú riêng của bạn:{' '}
                      </strong>
                      <span className="break-words">{bookmarkNote}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenNoteModal}
                    className="shrink-0 text-xs font-bold text-[#C07A3A] dark:text-[#E8AE68] hover:underline cursor-pointer"
                  >
                    Sửa
                  </button>
                </div>
              )}

              {/* Tags & Action Buttons */}
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {showSubjectPill && (
                    <span className="px-2.5 py-0.5 rounded-lg text-[11.5px] font-bold bg-[#00A8CC]/10 dark:bg-[#22C3E6]/15 text-[#0C7C98] dark:text-[#67E0FA]">
                      {post.subject}
                      {post.grade ? ` · Khối ${post.grade}` : ''}
                    </span>
                  )}
                  {post.isLocked && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-300/70 dark:border-amber-700/50">
                      <Lock className="w-3 h-3" /> Đã khóa
                    </span>
                  )}
                  {post.tags.map((rawTag, idx) => {
                    const cleanTag = String(rawTag).trim().replace(/^#/, '');
                    if (!cleanTag) return null;
                    return (
                      <Link
                        key={idx}
                        href={`/forum?tag=${encodeURIComponent(cleanTag)}`}
                        className="px-2.5 py-0.5 rounded-lg text-[11.5px] font-semibold bg-[#F3EFE6] dark:bg-[#1B2637] text-[#727E8C] dark:text-[#94A3B8] hover:bg-[#00A8CC]/10 hover:text-[#0C7C98] dark:hover:text-[#67E0FA] transition-colors"
                      >
                        #{cleanTag}
                      </Link>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-2 pt-3.5 border-t border-dashed border-[#E7E1D5] dark:border-white/10">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={togglePostLike}
                      className={cn(
                        'inline-flex items-center gap-1.5 h-[34px] px-3.5 rounded-[10px] border text-[12.5px] font-bold transition-all cursor-pointer',
                        hasLikedPost
                          ? 'bg-[#FDF0F0] dark:bg-[#F28B8B]/15 text-[#C85A5A] dark:text-[#F28B8B] border-[#C85A5A]/25'
                          : 'bg-[#F3EFE6] dark:bg-[#1B2637] border-transparent text-[#475569] dark:text-[#C2CBD6] hover:bg-[#00A8CC]/10 hover:text-[#0C7C98] dark:hover:text-[#67E0FA]'
                      )}
                    >
                      <Heart className={cn('w-3.5 h-3.5', hasLikedPost && 'fill-current')} />
                      <span className="tabular-nums">Thích ({postLikes})</span>
                    </button>

                    <a
                      href="#forum-comments-section"
                      className="inline-flex items-center gap-1.5 h-[34px] px-3.5 rounded-[10px] bg-[#F3EFE6] dark:bg-[#1B2637] text-[#475569] dark:text-[#C2CBD6] hover:bg-[#00A8CC]/10 hover:text-[#0C7C98] dark:hover:text-[#67E0FA] text-[12.5px] font-bold transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span className="tabular-nums">{post.repliesCount || 0} bình luận</span>
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={toggleBookmark}
                    className={cn(
                      'inline-flex items-center gap-1.5 h-[34px] px-3.5 rounded-[10px] border text-[12.5px] font-bold transition-all cursor-pointer',
                      isBookmarked
                        ? 'bg-[#FBF1E4] dark:bg-[#E8AE68]/15 text-[#C07A3A] dark:text-[#E8AE68] border-[#EBD3B4] dark:border-[#E8AE68]/30'
                        : 'bg-[#F3EFE6] dark:bg-[#1B2637] border-transparent text-[#475569] dark:text-[#C2CBD6] hover:bg-[#FBF1E4] hover:text-[#C07A3A] dark:hover:bg-[#E8AE68]/15 dark:hover:text-[#E8AE68]'
                    )}
                  >
                    <Bookmark className={cn('w-3.5 h-3.5', isBookmarked && 'fill-current')} />
                    <span>{isBookmarked ? 'Đã lưu' : 'Lưu'}</span>
                  </button>
                </div>
              </div>
            </article>

            {/* ── COMPONENT FORUM COMMENT SECTION ── */}
            <div id="forum-comments-section">
              <ForumCommentSection
                postId={post.id}
                postSlug={post.slug}
                postTitle={post.title}
                postAuthorId={(post as any).author?.id || (post as any).author_id || 'seed-student-01'}
                initialComments={(post as any).initialComments}
                isLocked={Boolean((post as any).isLocked || (post as any).is_locked)}
                isGlobalTopPostOfMonth={isTopPostOfMonth}
              />
            </div>
          </div>

          {/* Cozy Right Sidebar (336px — đồng bộ trang ngoài) */}
          <aside className="space-y-4 lg:sticky lg:top-20">
            {/* Thông tin hỗ trợ */}
            <div className="rounded-[20px] border border-[#E7E1D5] dark:border-white/10 bg-white dark:bg-[#131B27] p-5 space-y-3 shadow-[0_2px_8px_-2px_rgba(29,43,58,0.05)]">
              <div className="flex items-center gap-2 text-[#0C7C98] dark:text-[#67E0FA] font-extrabold text-sm">
                <Sparkles className="w-4 h-4" />
                <span>Gợi Ý Viết Lời Giải Hay</span>
              </div>
              <ul className="space-y-2.5 text-[12.5px] leading-relaxed text-[#475569] dark:text-[#C2CBD6]">
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00A8CC] mt-2 shrink-0" />
                  <span>
                    Trình bày rõ từng bước biến đổi và nêu phương pháp (cô lập $m$, đạo hàm, bảo toàn).
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00A8CC] mt-2 shrink-0" />
                  <span>
                    Gõ công thức Toán đẹp bằng KaTeX: dùng <code className="text-[#0C7C98] dark:text-[#67E0FA] font-bold">$...$</code> hoặc bấm phím tắt chèn nhanh.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00A8CC] mt-2 shrink-0" />
                  <span>
                    Chụp ảnh rõ nét vở giải bài (dung lượng &lt;= 5MB) nếu bạn đã trình bày sẵn ra giấy.
                  </span>
                </li>
              </ul>
            </div>

            {/* Quy chế thưởng ngọc */}
            <div className="rounded-[20px] border border-[#EBD3B4] dark:border-[#E8AE68]/30 bg-gradient-to-br from-[#FBF1E4] via-white to-white dark:from-[#E8AE68]/12 dark:via-[#131B27] dark:to-[#131B27] p-5 space-y-2.5 shadow-[0_2px_8px_-2px_rgba(29,43,58,0.05)]">
              <div className="flex items-center gap-2 text-[#1D2B3A] dark:text-[#F2EEE6] font-extrabold text-sm">
                <Award className="w-4 h-4 text-[#C07A3A] dark:text-[#E8AE68]" />
                <span>Quy Chế Thưởng Ngọc Diễn Đàn</span>
              </div>
              <p className="text-[12.5px] text-[#475569] dark:text-[#C2CBD6] leading-relaxed">
                Trong mỗi tháng, bài viết có nhiều lượt thích, xem và bình luận nhất toàn diễn đàn được trao thưởng <strong className="text-[#1D2B3A] dark:text-[#F2EEE6]">+5 Ngọc Tri Thức (💎)</strong> và gắn huy hiệu. Bình luận có nhiều lượt thích và phản hồi nhất trong bài viết đó được trao thưởng <strong className="text-[#1D2B3A] dark:text-[#F2EEE6]">+2 Ngọc Tri Thức (💎)</strong> và gắn huy hiệu!
              </p>
            </div>
          </aside>
        </div>
      </div>

      {/* ── LIGHTBOX MODAL: PHÓNG TO ẢNH ĐỀ BÀI TOÀN MÀN HÌNH ── */}
      {selectedZoomImage && (
        <div
          className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-6 select-none animate-in fade-in duration-200"
          onClick={() => {
            setSelectedZoomImage(null);
            setZoomScale(1);
          }}
        >
          {/* Thanh công cụ điều khiển Lightbox */}
          <div
            className="absolute top-4 right-4 sm:top-6 sm:right-6 flex items-center gap-2 z-10"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomScale((s) => Math.min(s + 0.25, 3))}
              title="Phóng to"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center backdrop-blur-sm transition-all"
            >
              <ZoomIn className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomScale((s) => Math.max(s - 0.25, 0.5))}
              title="Thu nhỏ"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center backdrop-blur-sm transition-all"
            >
              <ZoomOut className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomScale(1)}
              title="Đặt lại kích thước"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center backdrop-blur-sm transition-all"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedZoomImage(null);
                setZoomScale(1);
              }}
              title="Đóng (ESC)"
              className="w-10 h-10 rounded-full bg-rose-500/80 hover:bg-rose-600 text-white flex items-center justify-center backdrop-blur-sm transition-all shadow-lg ml-2"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            className="relative max-w-[95vw] max-h-[92vh] overflow-auto flex items-center justify-center p-2"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selectedZoomImage}
              alt="Ảnh phóng to chi tiết"
              style={{ transform: `scale(${zoomScale})` }}
              className="max-w-full max-h-[88vh] object-contain rounded-xl shadow-2xl transition-transform duration-200 cursor-grab active:cursor-grabbing"
            />
          </div>
        </div>
      )}

      {/* Modal Chỉnh sửa bài viết */}
      <ForumAskQuestionModal
        isOpen={Boolean(loggedInUserId) && isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        editingPost={post}
        onPostUpdated={handlePostUpdated}
      />

      {/* Modal Ghi chú cá nhân cho bài viết đã lưu */}
      <BookmarkNoteModal
        isOpen={Boolean(loggedInUserId && isNoteModalOpen)}
        onClose={() => setIsNoteModalOpen(false)}
        postId={post.id}
        postTitle={post.title}
        initialNote={bookmarkNote}
        onSaved={handleBookmarkNoteSaved}
      />

      {/* Modal Báo cáo vi phạm bài viết */}
      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        targetType="POST"
        targetId={post.id}
        targetTitle={post.title}
        targetAuthorId={post.author?.id}
        postSlug={post.slug || post.id}
        onSuccess={(msg) => {
          toast.success(msg);
        }}
      />
    </div>
  );
}
