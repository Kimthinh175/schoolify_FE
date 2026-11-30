'use client';

import * as React from 'react';
import Link from 'next/link';
import { Star, CheckCircle2, Send, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/store/auth.store';
import { cn } from '@/lib/utils';

interface PostExamReviewCardProps {
  isAssessment: boolean;
  isSubmitted: boolean;
  isSyncReady: boolean;
  examTitle: string;
}

export function PostExamReviewCard({
  isAssessment,
  isSubmitted,
  isSyncReady,
  examTitle,
}: PostExamReviewCardProps) {
  const { user, token } = useAuthStore();
  const [rating, setRating] = React.useState(5);
  const [hoveredStar, setHoveredStar] = React.useState(0);
  const [content, setContent] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [savedOnce, setSavedOnce] = React.useState(false);
  const [eligible, setEligible] = React.useState(false);

  React.useEffect(() => {
    if (isAssessment || !isSubmitted || !isSyncReady || !user?.id) return;

    let cancelled = false;
    const loadEligibility = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/v1/reviews/eligibility', {
          method: 'GET',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          credentials: 'include',
        });
        const json = await res.json().catch(() => null);
        if (cancelled || !res.ok || !json?.success || !json?.data) return;
        setEligible(Boolean(json.data.eligible));
        if (json.data.existingReview) {
          setRating(Number(json.data.existingReview.rating) || 5);
          setContent(String(json.data.existingReview.content || ''));
          setSavedOnce(true);
        }
      } catch {
        // Bỏ qua khi backend chưa phản hồi để không làm gián đoạn kết quả thi
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadEligibility();
    return () => {
      cancelled = true;
    };
  }, [isAssessment, isSubmitted, isSyncReady, user?.id, token]);

  if (isAssessment || !isSubmitted || !user?.id) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (trimmed.length < 10) {
      toast.error('Vui lòng nhập nhận xét tối thiểu 10 ký tự.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({ rating, content: trimmed }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        toast.error(json?.message || 'Không thể gửi đánh giá lúc này.');
        return;
      }
      setEligible(true);
      setSavedOnce(true);
      toast.success(
        savedOnce
          ? 'Đã cập nhật đánh giá của bạn trên Trang chủ!'
          : 'Cảm ơn bạn! Đánh giá đã được đăng lên Trang chủ Schoolify.',
      );
    } catch {
      toast.error('Không thể kết nối máy chủ để lưu đánh giá.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !eligible) {
    return null;
  }

  return (
    <Card className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#0B1324] border border-slate-200 dark:border-slate-800 shadow-none space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#00B8DD]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Đã hoàn thành bài thi: {examTitle}
          </span>
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-0.5">
            {savedOnce ? 'Cập nhật đánh giá của bạn' : 'Chia sẻ cảm nhận về bài thi trên Trang chủ'}
          </h3>
        </div>
        <Link
          href="/#danh-gia"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0097B8] dark:text-[#38BDF8] hover:underline shrink-0"
        >
          Xem mục đánh giá <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {!eligible ? (
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          Bài làm vừa nộp đang được đồng bộ. Sau khi ghi nhận hoàn tất (không tính bài Đánh giá năng lực), bạn có thể gửi đánh giá ngay tại đây hoặc ở cuối{' '}
          <Link href="/#danh-gia" className="text-[#00B8DD] font-semibold hover:underline">
            Trang chủ
          </Link>
          .
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 mr-1.5">
              Mức hài lòng:
            </span>
            {[1, 2, 3, 4, 5].map((star) => {
              const active = star <= (hoveredStar || rating);
              return (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHoveredStar(star)}
                  onMouseLeave={() => setHoveredStar(0)}
                  onClick={() => setRating(star)}
                  aria-label={`${star} sao`}
                  className="p-1 rounded-md transition-transform hover:scale-110 cursor-pointer"
                >
                  <Star
                    className={cn(
                      'w-5 h-5 transition-colors',
                      active
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300 dark:text-slate-600',
                    )}
                  />
                </button>
              );
            })}
            <span className="text-xs font-bold text-amber-600 dark:text-amber-400 ml-1">
              {rating}/5
            </span>
          </div>

          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={800}
            placeholder="Đề thi có bám sát ma trận 2025, lời giải AI hoặc bấm Casio có dễ hiểu với bạn không? (tối thiểu 10 ký tự)"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/70 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#00B8DD]/40 focus:border-[#00B8DD]"
          />

          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {content.trim().length}/800 ký tự
            </span>
            <Button
              type="submit"
              disabled={submitting || content.trim().length < 10}
              leftIcon={<Send className="w-3.5 h-3.5" />}
              className="rounded-xl bg-[#00B8DD] hover:bg-[#009BBD] text-white font-semibold text-xs sm:text-sm min-h-[38px]"
            >
              {submitting ? 'Đang gửi...' : savedOnce ? 'Cập nhật đánh giá' : 'Đăng đánh giá'}
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
