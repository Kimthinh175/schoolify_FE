'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, Coffee, Flame, ShieldCheck } from 'lucide-react';
import { MathRenderer } from '@/components/ui/math-renderer';
import { cn } from '@/lib/utils';
import {
  forumService,
  type ForumContributor,
  type ForumPost,
} from '@/services/forum.service';
import type { ForumTopicKey } from '@/components/features/forum/forum-topics';

export interface ForumSidebarWidgetsProps {
  hotPosts: ForumPost[];
  onQuickCompose: (topic: ForumTopicKey, presetTitle: string) => void;
}

/**
 * 4 widget cột phải đồng bộ giữa trang danh sách Diễn đàn (/forum) và trang chi tiết (/forum/[slug]).
 */
export function ForumSidebarWidgets({
  hotPosts,
  onQuickCompose,
}: ForumSidebarWidgetsProps) {
  const [contributors, setContributors] = useState<ForumContributor[]>([]);
  const [loadingContributors, setLoadingContributors] = useState(true);

  const loadContributors = useCallback(async () => {
    const res = await forumService.getCommunityStats();
    if (res.ok) {
      setContributors(res.topContributors);
    }
    setLoadingContributors(false);
  }, []);

  useEffect(() => {
    let active = true;
    forumService.getCommunityStats().then((res) => {
      if (!active) return;
      if (res.ok) {
        setContributors(res.topContributors);
      }
      setLoadingContributors(false);
    });

    const handleRefresh = () => {
      void loadContributors();
    };
    window.addEventListener('schoolify:forum-comment-added', handleRefresh);
    window.addEventListener('schoolify:forum-comments-updated', handleRefresh);
    window.addEventListener('schoolify:forum-post-created', handleRefresh);
    window.addEventListener('schoolify:forum-post-deleted', handleRefresh);
    window.addEventListener('schoolify:forum-stats-dirty', handleRefresh);

    return () => {
      active = false;
      window.removeEventListener('schoolify:forum-comment-added', handleRefresh);
      window.removeEventListener('schoolify:forum-comments-updated', handleRefresh);
      window.removeEventListener('schoolify:forum-post-created', handleRefresh);
      window.removeEventListener('schoolify:forum-post-deleted', handleRefresh);
      window.removeEventListener('schoolify:forum-stats-dirty', handleRefresh);
    };
  }, [loadContributors]);
  return (
    <aside className="space-y-4 lg:sticky lg:top-20">
      {/* Widget 1: Bàn trà đầu giờ */}
      <div className="rounded-[20px] border border-[#00B8DD]/25 dark:border-[#22C3E6]/25 bg-gradient-to-br from-sky-50/80 via-white to-white dark:from-[#00B8DD]/12 dark:via-[#131B27] dark:to-[#131B27] p-5 shadow-[0_2px_8px_-2px_rgba(29,43,58,0.05)]">
        <div className="flex items-center gap-2 text-sm font-extrabold text-[#1D2B3A] dark:text-[#F2EEE6] mb-2.5">
          <Coffee className="w-4 h-4 text-[#0C7C98] dark:text-[#22C3E6]" />
          <span>Bàn trà đầu giờ</span>
        </div>
        <p className="text-[13px] leading-relaxed text-[#475569] dark:text-[#C2CBD6] mb-3">
          Hôm nay ở lớp có chuyện gì vui, hay đang đau đầu câu bài tập nào? Chọn nhanh một góc để mở lời:
        </p>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onQuickCompose('CHAT', 'Chuyện vui ở lớp hôm nay: ')}
            className="px-3 py-1.5 rounded-[10px] border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131B27] text-xs font-bold text-[#1D2B3A] dark:text-[#F2EEE6] hover:border-[#00A8CC] hover:text-[#0C7C98] dark:hover:text-[#67E0FA] hover:-translate-y-0.5 transition-all cursor-pointer"
          >
            Kể chuyện lớp
          </button>
          <button
            type="button"
            onClick={() => onQuickCompose('STRESS', 'Góc xả stress mùa thi: ')}
            className="px-3 py-1.5 rounded-[10px] border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131B27] text-xs font-bold text-[#1D2B3A] dark:text-[#F2EEE6] hover:border-[#00A8CC] hover:text-[#0C7C98] dark:hover:text-[#67E0FA] hover:-translate-y-0.5 transition-all cursor-pointer"
          >
            Xả stress
          </button>
          <button
            type="button"
            onClick={() => onQuickCompose('QA', 'Nhờ mọi người gỡ giúp câu này: ')}
            className="px-3 py-1.5 rounded-[10px] border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131B27] text-xs font-bold text-[#1D2B3A] dark:text-[#F2EEE6] hover:border-[#00A8CC] hover:text-[#0C7C98] dark:hover:text-[#67E0FA] hover:-translate-y-0.5 transition-all cursor-pointer"
          >
            Hỏi bài KaTeX
          </button>
        </div>
      </div>

      {/* Widget 2: Đang rôm rả hôm nay */}
      {hotPosts.length > 0 && (
        <div className="rounded-[20px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#131B27] p-5 shadow-[0_2px_8px_-2px_rgba(29,43,58,0.05)]">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#1D2B3A] dark:text-[#F2EEE6] mb-3.5">
            <Flame className="w-4 h-4 text-[#0C7C98] dark:text-[#22C3E6]" />
            <span>Đang rôm rả hôm nay</span>
          </div>
          <div className="space-y-3">
            {hotPosts.map((hp, i) => (
              <Link
                key={hp.id}
                href={`/forum/${encodeURIComponent(hp.slug || hp.id)}`}
                className="flex items-start gap-2.5 p-1.5 -mx-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-[#1B2637] transition-colors group"
              >
                <span
                  className={cn(
                    'w-[22px] h-[22px] rounded-[7px] text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5',
                    i === 0
                      ? 'bg-amber-100 dark:bg-amber-400/20 text-amber-800 dark:text-amber-300'
                      : 'bg-slate-100 dark:bg-[#1B2637] text-[#727E8C] dark:text-[#8492A6]'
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
      <div className="rounded-[20px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#131B27] p-5 shadow-[0_2px_8px_-2px_rgba(29,43,58,0.05)]">
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#1D2B3A] dark:text-[#F2EEE6]">
            <Award className="w-4 h-4 text-[#0C7C98] dark:text-[#22C3E6]" />
            <span>Gương mặt thân quen</span>
          </div>
          <span className="text-[11px] font-semibold text-[#727E8C] dark:text-[#8492A6]">
            Tuần này
          </span>
        </div>
        <div className="space-y-3">
          {loadingContributors ? (
            <div className="space-y-2.5 animate-pulse">
              {[1, 2, 3].map((slot) => (
                <div key={slot} className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-[#1B2637]" />
                    <div className="space-y-1.5">
                      <div className="h-3 w-24 rounded bg-slate-200 dark:bg-[#1B2637]" />
                      <div className="h-2.5 w-20 rounded bg-slate-100 dark:bg-[#161F2D]" />
                    </div>
                  </div>
                  <div className="h-3 w-14 rounded bg-slate-200 dark:bg-[#1B2637]" />
                </div>
              ))}
            </div>
          ) : contributors.length === 0 ? (
            <p className="text-[12px] leading-relaxed text-[#727E8C] dark:text-[#8492A6]">
              Chưa có hoạt động nào tuần này — hãy đăng bài hoặc bình luận đầu tiên!
            </p>
          ) : (
            contributors.slice(0, 3).map((m, i) => {
              const rankIdx = m.rank > 0 ? m.rank - 1 : i;
              return (
                <div key={m.user_id} className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={cn(
                        'w-6 h-6 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0',
                        rankIdx === 0 &&
                          'bg-amber-100 text-amber-800 dark:bg-amber-400/20 dark:text-amber-300',
                        rankIdx === 1 &&
                          'bg-slate-200 text-slate-700 dark:bg-slate-400/20 dark:text-slate-300',
                        rankIdx === 2 &&
                          'bg-orange-100 text-orange-800 dark:bg-orange-400/20 dark:text-orange-300',
                        rankIdx > 2 &&
                          'bg-slate-100 text-[#727E8C] dark:bg-[#1B2637] dark:text-[#8492A6]'
                      )}
                    >
                      {m.rank || i + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold text-[#1D2B3A] dark:text-[#F2EEE6] truncate">
                        {m.name}
                      </div>
                      <div className="text-[11px] text-[#727E8C] dark:text-[#8492A6] truncate">
                        {m.role}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="block text-[11.5px] font-bold text-[#0C7C98] dark:text-[#67E0FA]">
                      {m.posts_label}
                    </span>
                    <span className="block text-[11px] font-semibold text-[#467841] dark:text-[#7BC474]">
                      {m.comments_label}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Widget 4: Giữ góc tám dễ thương */}
      <div className="rounded-[20px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#131B27] p-5 shadow-[0_2px_8px_-2px_rgba(29,43,58,0.05)]">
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
  );
}
