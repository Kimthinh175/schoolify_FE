'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  BrainCircuit,
  Calculator,
  CheckCircle2,
  Clock,
  Compass,
  Cpu,
  FileCheck2,
  GraduationCap,
  Layers,
  Loader2,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { TiaSangIcon, NgocIcon } from '@/components/ui/point-icons';
import { OutOfPointsModal } from '@/components/features/student/practice/OutOfPointsModal';
import { RequireLoginModal } from '@/components/features/auth/RequireLoginModal';
import { K12_SUBJECTS } from '@/services/mock/subject-data';
import { getChaptersBySubject } from '@/services/mock/practice-flow-data';
import {
  examPointsService,
  getCachedDiamondsBalance,
  getCachedPointsBalance,
  getExamLevelCost,
  notifyExamPointsUpdated,
} from '@/services/exam-points.service';
import { getGuestOnboarding } from '@/lib/semester-utils';
import { useAuthStore } from '@/store/auth.store';
import { ExamTrackType } from '@/types/subject';
import { cn } from '@/lib/utils';

type ActiveHubType = 'DGNL' | 'GRADUATION';
type SubModeTab = 'practice' | 'exam';
type SubjectSlug = 'toan-hoc' | 'tin-hoc';
type FormatFilterValue = 'ALL' | 'SINGLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER';

interface Grade12TrackHubProps {
  hubType: ActiveHubType;
  initialTab?: SubModeTab;
}

const HUB_CONFIG = {
  DGNL: {
    badge: 'Mục Độc Lập 1 · Đánh Giá Năng Lực 12',
    title: 'Đánh Giá Năng Lực 12 (ĐGNL)',
    subtitle:
      'Phân hệ luyện tập & kiểm tra năng lực tư duy lớp 12 độc lập hoàn toàn với lộ trình SGK và mục Thi Tốt nghiệp. Không cần làm test đầu vào để bắt đầu.',
    otherHref: '/luyen-thi/tot-nghiep-thpt',
    otherLabel: 'Sang mục Thi Tốt Nghiệp 12',
    accentBorder: 'border-cyan-200 dark:border-cyan-900/60',
    accentBg: 'bg-cyan-50/70 dark:bg-cyan-950/25',
    practiceTab: {
      track: 'DGNL_PRACTICE' as ExamTrackType,
      title: 'Bài ôn luyện Đánh giá năng lực 12',
      shortTitle: 'Ôn luyện ĐGNL 12',
      badge: 'Luyện kỹ năng & tư duy',
      desc: 'Ôn sâu từng mảng năng lực Lớp 12, có Gia sư AI gợi ý cách giải từng bước (không tiết lộ đáp án) và xem lời giải chi tiết sau khi nộp bài.',
      cost: 3,
      reward: 2,
    },
    examTab: {
      track: 'DGNL_TEST' as ExamTrackType,
      title: 'Bài test Đánh giá năng lực',
      shortTitle: 'Bài test ĐGNL',
      badge: 'Thi thử sát hạch 12',
      desc: 'Đề tổng hợp đa mảng chuẩn phân hóa Bloom (30% NB · 40% TH · 20% VD · 10% VDC), chấm điểm & phân tích biểu đồ năng lực theo chuyên đề.',
      cost: 4,
      reward: 5,
    },
  },
  GRADUATION: {
    badge: 'Mục Độc Lập 2 · Kỳ Thi Tốt Nghiệp THPT 2025',
    title: 'Ôn & Luyện Thi Tốt Nghiệp THPT 12',
    subtitle:
      'Phân hệ độc lập bám sát cấu trúc đề minh họa Bộ GD&ĐT áp dụng từ 2025 (3 phần: Trắc nghiệm 4 chọn 1, Đúng/Sai 4 ý, Trả lời ngắn).',
    otherHref: '/luyen-thi/danh-gia-nang-luc',
    otherLabel: 'Sang mục Đánh Giá Năng Lực 12',
    accentBorder: 'border-amber-200 dark:border-amber-900/60',
    accentBg: 'bg-amber-50/70 dark:bg-amber-950/25',
    practiceTab: {
      track: 'GRADUATION_REVIEW' as ExamTrackType,
      title: 'Bài ôn tập thi tốt nghiệp 12',
      shortTitle: 'Ôn tập Tốt nghiệp 12',
      badge: 'Ôn chuyên đề & từng dạng 2025',
      desc: 'Hệ thống lại toàn bộ trọng tâm Lớp 12 hoặc luyện riêng Phần I, Phần II Đúng/Sai, Phần III Trả lời ngắn cùng Gia sư AI gợi mở cách giải và xem lời giải chi tiết sau khi nộp bài.',
      cost: 3,
      reward: 2,
    },
    examTab: {
      track: 'GRADUATION_EXAM' as ExamTrackType,
      title: 'Luyện thi tốt nghiệp',
      shortTitle: 'Luyện thi Tốt nghiệp',
      badge: 'Đề chuẩn 2025 (3 phần)',
      desc: 'Phòng thi thử chuẩn cấu trúc & áp lực thời gian thật Bộ GD&ĐT (Toán 90p · 22 câu, Tin 50p · 28 câu). Đủ điều kiện mở khóa viết đánh giá.',
      cost: 4,
      reward: 5,
    },
  },
} as const;

const ACTIVE_SUBJECT_OPTIONS: Array<{
  slug: SubjectSlug;
  name: string;
  tagline: string;
  gradSpec: string;
  dgnlSpec: string;
}> = [
  {
    slug: 'toan-hoc',
    name: 'Toán Học 12',
    tagline: 'Giải tích (Hàm số, Tích phân, Xác suất Bayes, Mẫu ghép nhóm) & Hình học Oxyz',
    gradSpec: '90 phút · 22 câu (12 TN + 4 Đúng/Sai + 6 Trả lời ngắn)',
    dgnlSpec: '60 phút · 35 câu (25 Định lượng + 8 Điền số + 2 Đúng/Sai)',
  },
  {
    slug: 'tin-hoc',
    name: 'Tin Học 12',
    tagline: 'AI & Mạng máy tính, HTML/CSS, CSDL SQL & Thuật toán Python',
    gradSpec: '50 phút · 28 câu (24 TN + 4 Đúng/Sai Phần chung & CS/ICT)',
    dgnlSpec: '45 phút · 30 câu (24 Tư duy logic + 6 Tình huống CS/ICT)',
  },
];

export function Grade12TrackHub({ hubType, initialTab = 'practice' }: Grade12TrackHubProps) {
  const router = useRouter();
  const { user, isAuthenticated, currentRole } = useAuthStore();
  const isLoggedIn = Boolean(isAuthenticated && user?.id);
  const isAdmin =
    (currentRole as string) === 'ADMIN' ||
    currentRole === 'SUPER_ADMIN' ||
    (user?.role as string) === 'ADMIN' ||
    user?.role === 'SUPER_ADMIN';

  const cfg = HUB_CONFIG[hubType];

  const [subMode, setSubMode] = React.useState<SubModeTab>(initialTab);
  const [subjectSlug, setSubjectSlug] = React.useState<SubjectSlug>('toan-hoc');
  const [selectedChapterId, setSelectedChapterId] = React.useState<number>(0); // 0 = Tổng hợp tất cả chương 12
  const [questionFormatFilter, setQuestionFormatFilter] = React.useState<FormatFilterValue>('ALL');
  const [practiceCount, setPracticeCount] = React.useState<number>(15);
  const [practiceDuration, setPracticeDuration] = React.useState<number>(0); // 0 = Không giới hạn
  const [isLaunching, setIsLaunching] = React.useState(false);

  // Sync URL query (?mode=test|exam|practice|review) on mount
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
    const m = (sp.get('mode') || '').toLowerCase();
    const subj = (sp.get('subject') || '').toLowerCase();
    if (m === 'test' || m === 'exam') setSubMode('exam');
    else if (m === 'practice' || m === 'review') setSubMode('practice');
    if (subj === 'tin-hoc' || subj === 'toan-hoc') setSubjectSlug(subj);
  }, []);

  React.useEffect(() => {
    // Reset format filter & chapter cleanly when switching subject
    setSelectedChapterId(0);
    if (subjectSlug === 'tin-hoc' && questionFormatFilter === 'SHORT_ANSWER') {
      setQuestionFormatFilter('ALL');
    }
  }, [subjectSlug, questionFormatFilter]);

  const grade12Chapters = React.useMemo(
    () => getChaptersBySubject(subjectSlug, 12),
    [subjectSlug]
  );

  const upcomingSubjects = React.useMemo(
    () => K12_SUBJECTS.filter((s) => s.status !== 'ACTIVE').slice(0, 6),
    []
  );

  const [currentPoints, setCurrentPoints] = React.useState<number>(() => {
    const c = getCachedPointsBalance();
    return c !== null ? c : 9;
  });
  const [currentDiamonds, setCurrentDiamonds] = React.useState<number>(() => {
    const d = getCachedDiamondsBalance();
    return d !== null ? d : Number(user?.student_profile?.points ?? 0);
  });

  const [outOfPointsModal, setOutOfPointsModal] = React.useState<{
    isOpen: boolean;
    requiredPoints: number;
    levelLabel: string;
    targetUrl: string;
  }>({
    isOpen: false,
    requiredPoints: 3,
    levelLabel: '',
    targetUrl: '',
  });
  const [requireLoginOpen, setRequireLoginOpen] = React.useState(false);
  const [pendingReturnUrl, setPendingReturnUrl] = React.useState('');
  const [pendingLoginLabel, setPendingLoginLabel] = React.useState('');

  React.useEffect(() => {
    if (!isLoggedIn || !user?.id) return;
    examPointsService
      .getBalance(user.id)
      .then((bal) => {
        if (bal && typeof bal.currentPoints === 'number') {
          setCurrentPoints(bal.currentPoints);
          setCurrentDiamonds(Math.max(0, Number(bal.diamonds ?? 0)));
          notifyExamPointsUpdated(bal.currentPoints, bal.diamonds);
        }
      })
      .catch(() => {});
  }, [isLoggedIn, user?.id]);

  const activeSubjectInfo =
    ACTIVE_SUBJECT_OPTIONS.find((s) => s.slug === subjectSlug) || ACTIVE_SUBJECT_OPTIONS[0];

  const activeTabInfo = subMode === 'practice' ? cfg.practiceTab : cfg.examTab;

  const buildTargetExamUrl = (): string => {
    const track = activeTabInfo.track;
    const isPracticeSub = subMode === 'practice';
    const practiceMode = isPracticeSub ? 'TOPIC' : 'MOCK_EXAM';
    const levelParam = isPracticeSub ? 'basic' : 'medium';

    const examQuestionCount =
      hubType === 'GRADUATION'
        ? subMode === 'exam'
          ? subjectSlug === 'tin-hoc'
            ? 28
            : 22
          : practiceCount
        : subMode === 'exam'
          ? subjectSlug === 'tin-hoc'
            ? 30
            : 35
          : practiceCount;

    const examDuration =
      hubType === 'GRADUATION'
        ? subMode === 'exam'
          ? subjectSlug === 'tin-hoc'
            ? 50
            : 90
          : practiceDuration
        : subMode === 'exam'
          ? subjectSlug === 'tin-hoc'
            ? 45
            : 60
          : practiceDuration;

    const params = new URLSearchParams({
      subject: subjectSlug,
      grade: '12',
      chapter: String(isPracticeSub ? selectedChapterId : 0),
      level: levelParam,
      format: 'quiz',
      practiceMode,
      examTrack: track,
      duration: String(examDuration),
      quizCount: String(examQuestionCount),
      count: String(examQuestionCount),
      difficulty: 'ALL',
    });

    if (isPracticeSub && questionFormatFilter !== 'ALL') {
      params.set('formatFilter', questionFormatFilter);
    }

    return `/student/practice/exam-room?${params.toString()}`;
  };

  const handleLaunchExam = async () => {
    if (isLaunching) return;
    const targetUrl = buildTargetExamUrl();
    const trackKey = activeTabInfo.track;
    const costInfo = getExamLevelCost(trackKey);

    if (isAdmin) {
      router.push(targetUrl);
      return;
    }

    // Khách chưa đăng nhập: cho phép dùng thử 1 lượt miễn phí với chế độ Ôn luyện/Ôn tập,
    // còn Bài test ĐGNL / Luyện thi Tốt nghiệp yêu cầu đăng nhập để lưu bảng điểm & phân tích năng lực.
    if (!isLoggedIn) {
      const guest = getGuestOnboarding();
      if (subMode === 'practice' && (!guest || guest.trialUsedCount < 1)) {
        router.push(targetUrl);
        return;
      }
      setPendingReturnUrl(targetUrl);
      setPendingLoginLabel(activeTabInfo.title);
      setRequireLoginOpen(true);
      return;
    }

    setIsLaunching(true);
    try {
      const latest = await examPointsService.getBalance(user?.id);
      if (latest && typeof latest.currentPoints === 'number') {
        const diamonds = Math.max(0, Number(latest.diamonds ?? 0));
        setCurrentPoints(latest.currentPoints);
        setCurrentDiamonds(diamonds);
        notifyExamPointsUpdated(latest.currentPoints, diamonds);

        if (latest.currentPoints < costInfo.costPoints) {
          const diamondUrl = `${targetUrl}&useDiamonds=true`;
          setOutOfPointsModal({
            isOpen: true,
            requiredPoints: costInfo.costPoints,
            levelLabel: activeTabInfo.title,
            targetUrl: diamondUrl,
          });
          return;
        }
      }
      router.push(targetUrl);
    } finally {
      setIsLaunching(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors">
      {/* Header Banner */}
      <section className="bg-white dark:bg-slate-900/70 border-b border-slate-200/80 dark:border-slate-800 pt-8 pb-10 sm:pt-10 sm:pb-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Link href="/luyen-thi" className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white font-medium">
                <ArrowLeft className="w-3.5 h-3.5" />
                Quay lại Luyện thi
              </Link>
              <span>/</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {hubType === 'DGNL' ? 'Đánh giá năng lực 12' : 'Thi tốt nghiệp THPT 12'}
              </span>
            </div>

            <Link
              href={cfg.otherHref}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:border-[#00B8DD] hover:text-[#007D99] dark:hover:text-[#00B8DD] transition-colors"
            >
              <span>{cfg.otherLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="max-w-3xl space-y-2.5">
            <Badge
              className={cn(
                'text-[11px] font-bold border px-3 py-1',
                hubType === 'DGNL'
                  ? 'bg-[#E6F8FC] text-[#007D99] dark:bg-[#00B8DD]/15 dark:text-[#5CE1FF] border-[#00B8DD]/35'
                  : 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border-amber-300 dark:border-amber-700/60'
              )}
            >
              {cfg.badge}
            </Badge>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {cfg.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {cfg.subtitle}
            </p>
          </div>

          {/* 2 Chế Độ Độc Lập Trong Mục Này */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {[
              { key: 'practice' as SubModeTab, data: cfg.practiceTab, Icon: BookOpen },
              { key: 'exam' as SubModeTab, data: cfg.examTab, Icon: hubType === 'DGNL' ? BrainCircuit : GraduationCap },
            ].map(({ key, data, Icon }) => {
              const isSelected = subMode === key;
              return (
                <button
                  key={key}
                  type="button"
                  data-testid={`hub-${hubType.toLowerCase()}-tab-${key}`}
                  onClick={() => setSubMode(key)}
                  className={cn(
                    'text-left p-5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between gap-3',
                    isSelected
                      ? hubType === 'DGNL'
                        ? 'border-[#00B8DD] bg-[#E6F8FC]/60 dark:bg-[#00B8DD]/10 shadow-md shadow-[#00B8DD]/10'
                        : 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30 shadow-md shadow-amber-500/10'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-slate-300 dark:hover:border-slate-700'
                  )}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={cn(
                            'w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
                            isSelected
                              ? hubType === 'DGNL'
                                ? 'bg-[#00B8DD] text-white'
                                : 'bg-amber-500 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          )}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {data.badge}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60">
                        <TiaSangIcon className="w-3.5 h-3.5" />
                        <span>{data.cost} Tia Sáng</span>
                      </span>
                    </div>

                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                      {data.title}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {data.desc}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-800 text-xs">
                    <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                      Đạt 8.5–10đ: thưởng{' '}
                      <strong className="text-amber-600 dark:text-amber-400 inline-flex items-center gap-1">
                        +1 / +2 <TiaSangIcon className="w-3.5 h-3.5" />
                      </strong>
                    </span>
                    <span
                      className={cn(
                        'font-bold inline-flex items-center gap-1',
                        isSelected
                          ? hubType === 'DGNL'
                            ? 'text-[#007D99] dark:text-[#5CE1FF]'
                            : 'text-amber-700 dark:text-amber-400'
                          : 'text-slate-400'
                      )}
                    >
                      {isSelected ? 'Đang chọn' : 'Chọn chế độ này'}
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Config Workbench */}
      <section className="py-8 sm:py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Cột Trái: Cấu hình môn học, chuyên đề, dạng thức */}
          <div className="lg:col-span-2 space-y-5">
            {/* Bước 1: Chọn môn Lớp 12 */}
            <Card className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Bước 1 · Chọn môn Lớp 12
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Môn học sẵn sàng trên hệ thống
                  </h3>
                </div>
                <Badge variant="outline" className="text-[11px]">
                  Khối 12 · GDPT 2018
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ACTIVE_SUBJECT_OPTIONS.map((subj) => {
                  const active = subjectSlug === subj.slug;
                  const SubIcon = subj.slug === 'toan-hoc' ? Calculator : Cpu;
                  return (
                    <button
                      key={subj.slug}
                      type="button"
                      data-testid={`hub-subject-${subj.slug}`}
                      onClick={() => setSubjectSlug(subj.slug)}
                      className={cn(
                        'p-4 rounded-xl border-2 text-left transition-all cursor-pointer space-y-2',
                        active
                          ? 'border-[#00B8DD] bg-[#E6F8FC]/50 dark:bg-[#00B8DD]/10'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-[#00B8DD]/15 text-[#007D99] dark:text-[#00B8DD] flex items-center justify-center">
                            <SubIcon className="w-4 h-4" />
                          </div>
                          <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                            {subj.name}
                          </span>
                        </div>
                        {active && (
                          <CheckCircle2 className="w-4 h-4 text-[#00B8DD] shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {subj.tagline}
                      </p>
                      <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 bg-slate-100/80 dark:bg-slate-800/80 px-2.5 py-1 rounded-lg">
                        {hubType === 'GRADUATION' ? subj.gradSpec : subj.dgnlSpec}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Các môn dự kiến mở rộng */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-400 mr-1">Đang mở rộng thêm:</span>
                {upcomingSubjects.map((s) => (
                  <span
                    key={s.id}
                    className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                  >
                    {s.name} (Sắp mở)
                  </span>
                ))}
              </div>
            </Card>

            {/* Bước 2: Tùy chỉnh theo chế độ con */}
            {subMode === 'practice' ? (
              <Card className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Bước 2 · Thiết lập bài ôn luyện
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {activeTabInfo.title}
                  </h3>
                </div>

                {/* Phạm vi chuyên đề Lớp 12 */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#00B8DD]" />
                    <span>Phạm vi chuyên đề {activeSubjectInfo.name}</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedChapterId(0)}
                      className={cn(
                        'p-3 rounded-xl border text-left text-xs font-bold transition-all cursor-pointer',
                        selectedChapterId === 0
                          ? 'border-[#00B8DD] bg-[#E6F8FC]/60 dark:bg-[#00B8DD]/15 text-[#007D99] dark:text-[#5CE1FF]'
                          : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                      )}
                    >
                      ✨ Tổng hợp toàn bộ chuyên đề Lớp 12
                    </button>
                    {grade12Chapters.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setSelectedChapterId(ch.id)}
                        className={cn(
                          'p-3 rounded-xl border text-left text-xs transition-all cursor-pointer truncate',
                          selectedChapterId === ch.id
                            ? 'border-[#00B8DD] bg-[#E6F8FC]/60 dark:bg-[#00B8DD]/15 text-[#007D99] dark:text-[#5CE1FF] font-bold'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                        )}
                        title={ch.name}
                      >
                        {ch.shortName || ch.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Lọc theo dạng câu hỏi 2025 */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-[#00B8DD]" />
                    <span>Dạng thức câu hỏi muốn tập trung ôn</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'ALL' as FormatFilterValue, label: 'Tất cả dạng thức (hỗn hợp)' },
                      { id: 'SINGLE_CHOICE' as FormatFilterValue, label: 'Phần I · Trắc nghiệm 4 chọn 1' },
                      { id: 'TRUE_FALSE' as FormatFilterValue, label: 'Phần II · Đúng / Sai 4 ý' },
                      ...(subjectSlug === 'toan-hoc'
                        ? [{ id: 'SHORT_ANSWER' as FormatFilterValue, label: 'Phần III · Trả lời ngắn' }]
                        : []),
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setQuestionFormatFilter(opt.id)}
                        className={cn(
                          'px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer',
                          questionFormatFilter === opt.id
                            ? 'border-[#00B8DD] bg-[#00B8DD] text-white shadow-xs'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Số lượng câu & Thời gian */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                      Số lượng câu hỏi
                    </label>
                    <div className="flex gap-2">
                      {[10, 15, 20, 30].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setPracticeCount(num)}
                          className={cn(
                            'flex-1 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-all',
                            practiceCount === num
                              ? 'border-[#00B8DD] bg-[#E6F8FC] dark:bg-[#00B8DD]/20 text-[#007D99] dark:text-[#5CE1FF]'
                              : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                          )}
                        >
                          {num} câu
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                      Chế độ thời gian
                    </label>
                    <div className="flex gap-2">
                      {[
                        { val: 0, label: 'Tự do (Không giới hạn)' },
                        { val: 30, label: '30 phút' },
                        { val: 45, label: '45 phút' },
                      ].map((t) => (
                        <button
                          key={t.val}
                          type="button"
                          onClick={() => setPracticeDuration(t.val)}
                          className={cn(
                            'flex-1 py-2 px-2 rounded-xl border text-xs font-bold cursor-pointer transition-all',
                            practiceDuration === t.val
                              ? 'border-[#00B8DD] bg-[#E6F8FC] dark:bg-[#00B8DD]/20 text-[#007D99] dark:text-[#5CE1FF]'
                              : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                          )}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
            ) : (
              <Card className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Bước 2 · Cấu trúc đề chuẩn
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {activeTabInfo.title} — {activeSubjectInfo.name}
                  </h3>
                </div>

                {hubType === 'GRADUATION' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                      <span className="text-[11px] font-extrabold text-[#007D99] dark:text-[#5CE1FF] uppercase">
                        Phần I · Trắc nghiệm
                      </span>
                      <div className="text-lg font-black text-slate-900 dark:text-white">
                        {subjectSlug === 'tin-hoc' ? '24 câu' : '12 câu'}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        4 phương án chọn 1 · 0,25đ/câu ({subjectSlug === 'tin-hoc' ? '6,0đ' : '3,0đ'})
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                      <span className="text-[11px] font-extrabold text-amber-600 dark:text-amber-400 uppercase">
                        Phần II · Đúng / Sai
                      </span>
                      <div className="text-lg font-black text-slate-900 dark:text-white">4 câu (16 ý)</div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Đúng 1/2/3/4 ý: 0,1 / 0,25 / 0,5 / 1,0đ (Tổng 4,0đ)
                      </p>
                    </div>
                    {subjectSlug === 'toan-hoc' ? (
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                        <span className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400 uppercase">
                          Phần III · Trả lời ngắn
                        </span>
                        <div className="text-lg font-black text-slate-900 dark:text-white">6 câu</div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Điền đáp số chính xác · 0,5đ/câu (Tổng 3,0đ)
                        </p>
                      </div>
                    ) : (
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                        <span className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400 uppercase">
                          Phân bổ Phần II
                        </span>
                        <div className="text-lg font-black text-slate-900 dark:text-white">Chung + CS/ICT</div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Bao phủ 2 câu phần chung và định hướng SQL / Giải thuật
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                      <span className="text-[11px] font-extrabold text-[#007D99] dark:text-[#5CE1FF] uppercase">
                        Ma trận Bloom 12
                      </span>
                      <div className="text-base font-black text-slate-900 dark:text-white">
                        30 · 40 · 20 · 10%
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Nhận biết → Vận dụng cao phủ đều chương trình 12
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                      <span className="text-[11px] font-extrabold text-amber-600 dark:text-amber-400 uppercase">
                        Quy mô bài test
                      </span>
                      <div className="text-base font-black text-slate-900 dark:text-white">
                        {subjectSlug === 'tin-hoc' ? '30 câu · 45 phút' : '35 câu · 60 phút'}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {subjectSlug === 'tin-hoc'
                          ? '24 Logic + 6 Tình huống Đúng/Sai'
                          : '25 Định lượng + 8 Điền số + 2 Phản biện'}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                      <span className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400 uppercase">
                        Kết quả trả về
                      </span>
                      <div className="text-base font-black text-slate-900 dark:text-white">
                        Bản đồ năng lực
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Phát hiện lỗ hổng từng mảng & gợi ý ôn luyện đúng điểm yếu
                      </p>
                    </div>
                  </div>
                )}
              </Card>
            )}
          </div>

          {/* Cột Phải: Tóm tắt phiên & Nút Vào Phòng Thi */}
          <div className="space-y-4">
            <Card
              className={cn(
                'p-5 sm:p-6 rounded-2xl border sticky top-24 space-y-5',
                cfg.accentBorder,
                'bg-white dark:bg-slate-900'
              )}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Tóm tắt bài làm
                  </span>
                  <span className="font-bold text-[#007D99] dark:text-[#5CE1FF] inline-flex items-center gap-2">
                    {isLoggedIn ? (
                      <>
                        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 tabular-nums">
                          <TiaSangIcon className="w-3.5 h-3.5" />
                          {currentPoints}
                        </span>
                        <span className="text-slate-300 dark:text-slate-700">·</span>
                        <span className="inline-flex items-center gap-1 text-[#007D99] dark:text-[#5CE1FF] tabular-nums">
                          <NgocIcon className="w-3.5 h-3.5" />
                          {currentDiamonds}
                        </span>
                      </>
                    ) : (
                      'Chế độ Khách'
                    )}
                  </span>
                </div>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {activeTabInfo.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Môn {activeSubjectInfo.name} · Phục vụ ôn thi Lớp 12 độc lập
                </p>
              </div>

              <div className="space-y-2.5 text-xs border-y border-slate-100 dark:border-slate-800 py-4">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <FileCheck2 className="w-3.5 h-3.5 text-[#00B8DD]" />
                    Số câu hỏi
                  </span>
                  <strong className="text-slate-900 dark:text-white">
                    {subMode === 'practice'
                      ? `${practiceCount} câu`
                      : hubType === 'GRADUATION'
                        ? subjectSlug === 'tin-hoc'
                          ? '28 câu (chuẩn 2025)'
                          : '22 câu (chuẩn 2025)'
                        : subjectSlug === 'tin-hoc'
                          ? '30 câu ĐGNL'
                          : '35 câu ĐGNL'}
                  </strong>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#00B8DD]" />
                    Thời lượng
                  </span>
                  <strong className="text-slate-900 dark:text-white">
                    {subMode === 'practice'
                      ? practiceDuration === 0
                        ? 'Không giới hạn'
                        : `${practiceDuration} phút`
                      : hubType === 'GRADUATION'
                        ? subjectSlug === 'tin-hoc'
                          ? '50 phút'
                          : '90 phút'
                        : subjectSlug === 'tin-hoc'
                          ? '45 phút'
                          : '60 phút'}
                  </strong>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <TiaSangIcon className="w-3.5 h-3.5" />
                    Chi phí mở đề
                  </span>
                  <strong className="text-slate-900 dark:text-white inline-flex items-center gap-1">
                    {isAdmin ? (
                      'Miễn phí (Admin)'
                    ) : (
                      <>
                        {activeTabInfo.cost} Tia Sáng <TiaSangIcon className="w-3.5 h-3.5" />
                      </>
                    )}
                  </strong>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-emerald-500" />
                    Thưởng đạt 8.5–10đ
                  </span>
                  <strong className="text-amber-600 dark:text-amber-400 inline-flex items-center gap-1">
                    +1 / +2 Tia Sáng <TiaSangIcon className="w-3.5 h-3.5" />
                  </strong>
                </div>
              </div>

              <div className="space-y-2 text-[11px] text-slate-600 dark:text-slate-300">
                {subMode === 'practice' ? (
                  <>
                    <div className="flex items-start gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#00B8DD] shrink-0 mt-0.5" />
                      <span>Tập trung tự giải từng dạng bài; mở lời giải chi tiết ngay <strong>sau khi bấm Nộp bài</strong>.</span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <Compass className="w-3.5 h-3.5 text-[#00B8DD] shrink-0 mt-0.5" />
                      <span>Có Gia sư AI gợi ý phương pháp Socratic (không tiết lộ đáp án).</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                      <span>Không mở khóa chương tuần tự SGK — vào thi tổng hợp trực tiếp.</span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                      <span>Nộp bài xong xem lời giải chi tiết + bảng phân tích lỗ hổng kiến thức.</span>
                    </div>
                  </>
                )}
              </div>

              <Button
                type="button"
                data-testid={`hub-${hubType.toLowerCase()}-start-btn`}
                disabled={isLaunching}
                onClick={handleLaunchExam}
                className={cn(
                  'w-full min-h-[48px] rounded-xl font-extrabold text-sm text-white shadow-md cursor-pointer',
                  hubType === 'DGNL'
                    ? 'bg-[#00B8DD] hover:bg-[#009bbd] shadow-[#00B8DD]/25'
                    : 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/25'
                )}
                rightIcon={
                  isLaunching ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ArrowRight className="w-4 h-4" />
                  )
                }
              >
                {isLaunching
                  ? 'Đang kiểm tra số dư...'
                  : subMode === 'practice'
                    ? `Bắt đầu ${activeTabInfo.shortTitle}`
                    : `Vào thi ${activeTabInfo.shortTitle}`}
              </Button>
            </Card>
          </div>
        </div>
      </section>

      <OutOfPointsModal
        isOpen={outOfPointsModal.isOpen}
        onClose={() => setOutOfPointsModal((prev) => ({ ...prev, isOpen: false }))}
        currentPoints={currentPoints}
        currentDiamonds={currentDiamonds}
        requiredPoints={outOfPointsModal.requiredPoints}
        levelLabel={outOfPointsModal.levelLabel}
        onUseDiamonds={() => {
          const url = outOfPointsModal.targetUrl;
          setOutOfPointsModal((prev) => ({ ...prev, isOpen: false }));
          if (url) router.push(url);
        }}
        onNavigatePricing={() => {
          setOutOfPointsModal((prev) => ({ ...prev, isOpen: false }));
          router.push('/pricing');
        }}
      />

      <RequireLoginModal
        isOpen={requireLoginOpen}
        onClose={() => setRequireLoginOpen(false)}
        reason="GENERAL"
        targetLevelName={pendingLoginLabel}
        returnUrl={pendingReturnUrl}
        onSuccessLogin={() => {
          setRequireLoginOpen(false);
          if (pendingReturnUrl) router.push(pendingReturnUrl);
        }}
      />
    </div>
  );
}
