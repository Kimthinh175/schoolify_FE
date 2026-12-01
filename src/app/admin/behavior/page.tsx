'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Eye,
  FileCheck2,
  FileX2,
  Database,
  Package,
  Users,
  RotateCcw,
  CheckCircle2,
  TrendingUp,
  Monitor,
  Smartphone,
  Tablet,
  Award,
  Clock,
  Search,
  Layers,
  Crown,
  Zap,
  MessageSquare,
  Brain,
  ArrowUpRight,
  Globe,
  MapPin,
  Bot,
  Compass,
  HelpCircle,
  Inbox,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TiaSangIcon, NgocIcon } from '@/components/ui/point-icons';
import {
  catalogService,
  BehaviorAnalyticsData,
} from '@/services/catalog.service';

type AttemptFilterType =
  | 'ALL'
  | 'COMPLETED'
  | 'ABANDONED'
  | 'UNDER_5'
  | 'FROM_5_TO_6_5'
  | 'FROM_6_5_TO_8_5'
  | 'FROM_8_5_TO_10';

const CARD_CLASS =
  'bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl shadow-2xs';

const SUB_CARD_CLASS =
  'rounded-xl bg-[#F8FAFC] dark:bg-slate-800/50 border border-[#E2E8F0] dark:border-slate-800';

function InfoTooltip({ text }: { text: string }) {
  return (
    <span className="relative inline-flex items-center group align-middle">
      <button
        type="button"
        aria-label={text}
        className="inline-flex items-center justify-center w-4 h-4 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00B8DD] transition-colors cursor-help"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>
      <span
        role="tooltip"
        className="pointer-events-none opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-150 absolute left-1/2 -translate-x-1/2 bottom-[calc(100%+8px)] z-40 w-60 sm:w-64 p-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-normal leading-relaxed shadow-lg border border-slate-700/80 text-left normal-case tracking-normal"
      >
        {text}
      </span>
    </span>
  );
}

function CompletionDonut({
  completedRate,
  abandonRate,
  total,
}: {
  completedRate: number;
  abandonRate: number;
  total: number;
}) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const hasData = total > 0;
  const completedArc = hasData ? (Math.min(100, Math.max(0, completedRate)) / 100) * circumference : 0;
  const abandonArc = hasData ? (Math.min(100, Math.max(0, abandonRate)) / 100) * circumference : 0;

  return (
    <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 flex items-center justify-center">
      <svg viewBox="0 0 96 96" className="w-full h-full -rotate-90">
        <circle
          cx="48"
          cy="48"
          r={radius}
          fill="none"
          strokeWidth="10"
          className="stroke-slate-100 dark:stroke-slate-800"
        />
        {hasData && abandonArc > 0 && (
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            strokeWidth="10"
            strokeDasharray={`${abandonArc} ${circumference}`}
            strokeDashoffset={-completedArc}
            strokeLinecap="butt"
            className="stroke-rose-500 transition-all duration-500"
          />
        )}
        {hasData && completedArc > 0 && (
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            strokeWidth="10"
            strokeDasharray={`${completedArc} ${circumference}`}
            strokeDashoffset={0}
            strokeLinecap="butt"
            className="stroke-emerald-500 transition-all duration-500"
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tabular-nums leading-none">
          {hasData ? `${completedRate}%` : '—'}
        </span>
        <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-1">
          {hasData ? 'Hoàn thành' : 'Chưa có đề'}
        </span>
      </div>
    </div>
  );
}

function EmptyStateNote({
  title,
  description,
  compact = false,
}: {
  title: string;
  description?: string;
  compact?: boolean;
}) {
  if (compact) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/40 border border-dashed border-[#E2E8F0] dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
        <Inbox className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span>{title}</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center text-center px-4 py-7 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/40 border border-dashed border-[#E2E8F0] dark:border-slate-700">
      <div className="w-9 h-9 rounded-full bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 flex items-center justify-center text-slate-400 mb-2">
        <Inbox className="w-4 h-4" />
      </div>
      <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">{title}</p>
      {description && (
        <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 max-w-xs">
          {description}
        </p>
      )}
    </div>
  );
}

export default function AdminBehaviorAnalyticsPage() {
  const [data, setData] = React.useState<BehaviorAnalyticsData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [visitHoverOpen, setVisitHoverOpen] = React.useState(false);
  const [questionHoverOpen, setQuestionHoverOpen] = React.useState(false);
  const [geoTab, setGeoTab] = React.useState<'LOCATIONS' | 'RECENT_LOGS'>('LOCATIONS');
  const [attemptFilter, setAttemptFilter] = React.useState<AttemptFilterType>('ALL');
  const [searchQuery, setSearchQuery] = React.useState('');

  const fetchAnalytics = React.useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await catalogService.getBehaviorAnalytics();
      if (res) setData(res);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    fetchAnalytics(false);
  }, [fetchAnalytics]);

  const formatNumber = (n: number) =>
    new Intl.NumberFormat('vi-VN').format(Number(n || 0));

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
      Number(amount || 0),
    );

  const formatDuration = (sec: number) => {
    const s = Math.max(0, Math.round(Number(sec || 0)));
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return rem > 0 ? `${m}p ${rem}s` : `${m} phút`;
  };

  const traffic = data?.webTraffic;
  const exams = data?.studentExams;
  const qBank = data?.questionBank;
  const pkgSales = data?.packageSales;
  const everything = data?.platformEverything;

  const filteredAttempts = React.useMemo(() => {
    const list = exams?.recentAttempts || [];
    return list.filter((item) => {
      if (attemptFilter === 'COMPLETED' && item.completionStatus !== 'COMPLETED') return false;
      if (attemptFilter === 'ABANDONED' && item.completionStatus === 'COMPLETED') return false;
      if (
        attemptFilter === 'UNDER_5' &&
        (item.completionStatus !== 'COMPLETED' || item.score >= 5.0)
      )
        return false;
      if (
        attemptFilter === 'FROM_5_TO_6_5' &&
        (item.completionStatus !== 'COMPLETED' || item.score < 5.0 || item.score >= 6.5)
      )
        return false;
      if (
        attemptFilter === 'FROM_6_5_TO_8_5' &&
        (item.completionStatus !== 'COMPLETED' || item.score < 6.5 || item.score >= 8.5)
      )
        return false;
      if (
        attemptFilter === 'FROM_8_5_TO_10' &&
        (item.completionStatus !== 'COMPLETED' || item.score < 8.5)
      )
        return false;

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchName = item.studentName.toLowerCase().includes(q);
        const matchTitle = item.examTitle.toLowerCase().includes(q);
        const matchSubj = item.subjectName.toLowerCase().includes(q);
        return matchName || matchTitle || matchSubj;
      }
      return true;
    });
  }, [exams?.recentAttempts, attemptFilter, searchQuery]);

  if (loading && !data) {
    return (
      <div className="space-y-6 pb-12 animate-pulse">
        <div className="h-20 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-40 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 h-80 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl" />
          <div className="lg:col-span-7 h-80 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl" />
        </div>
      </div>
    );
  }

  const maxDailyVisit = Math.max(
    1,
    ...(traffic?.dailyTrend?.map((d) => d.visits) || [1]),
  );

  const totalExamsCreated = exams?.totalCreated || 0;
  const completedExamsCount = exams?.completedCount || 0;
  const abandonedExamsCount = exams?.abandonedOrBlankCount || 0;
  const completionRate = exams?.completionRate || 0;
  const abandonRate = exams?.abandonRate || 0;

  const scoreBuckets = [
    {
      id: 'UNDER_5' as AttemptFilterType,
      range: '< 5.0đ',
      shortLabel: 'Dưới 5đ',
      hint: 'Cần củng cố nền tảng (-1 Tia Sáng)',
      count: exams?.scoreDistribution?.under5?.count || 0,
      pct: exams?.scoreDistribution?.under5?.percentage || 0,
      barColor: 'bg-rose-500',
      badgeClass: 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
      dotColor: 'bg-rose-500',
    },
    {
      id: 'FROM_5_TO_6_5' as AttemptFilterType,
      range: '5.0 – 6.5đ',
      shortLabel: 'Trung bình',
      hint: 'Nắm cơ bản, cần luyện thêm',
      count: exams?.scoreDistribution?.from5to6_5?.count || 0,
      pct: exams?.scoreDistribution?.from5to6_5?.percentage || 0,
      barColor: 'bg-amber-500',
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
      dotColor: 'bg-amber-500',
    },
    {
      id: 'FROM_6_5_TO_8_5' as AttemptFilterType,
      range: '6.5 – 8.5đ',
      shortLabel: 'Khá',
      hint: 'Thông hiểu & Vận dụng tốt',
      count: exams?.scoreDistribution?.from6_5to8_5?.count || 0,
      pct: exams?.scoreDistribution?.from6_5to8_5?.percentage || 0,
      barColor: 'bg-[#00B8DD]',
      badgeClass: 'bg-sky-50 text-[#0088A9] border-sky-200/80 dark:bg-sky-950/50 dark:text-[#00B8DD] dark:border-sky-800/60',
      dotColor: 'bg-[#00B8DD]',
    },
    {
      id: 'FROM_8_5_TO_10' as AttemptFilterType,
      range: '8.5 – 10đ',
      shortLabel: 'Giỏi / Xuất sắc',
      hint: 'Đạt thưởng Ngọc Tri Thức',
      count: exams?.scoreDistribution?.from8_5to10?.count || 0,
      pct: exams?.scoreDistribution?.from8_5to10?.percentage || 0,
      barColor: 'bg-emerald-500',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
      dotColor: 'bg-emerald-500',
    },
  ];

  const maxScoreBucketCount = Math.max(1, ...scoreBuckets.map((b) => b.count));

  const aiMessagesCount = everything?.aiAndAdaptiveLearning?.totalAiChatMessages || 0;
  const aiSessionsCount = everything?.aiAndAdaptiveLearning?.totalAiChatSessions || 0;
  const aiExampleCount = everything?.aiAndAdaptiveLearning?.usedAiExampleCount || 0;

  const drill3Count = everything?.aiAndAdaptiveLearning?.totalDrill3Sessions || 0;
  const highGritTotal =
    (everything?.aiAndAdaptiveLearning?.spiritBreakdown?.highGrit || 0) +
    (everything?.aiAndAdaptiveLearning?.spiritBreakdown?.moderateInitiative || 0);
  const lowPatienceTotal =
    (everything?.aiAndAdaptiveLearning?.spiritBreakdown?.lowPatience || 0) +
    (everything?.aiAndAdaptiveLearning?.spiritBreakdown?.avoidanceSkipped || 0);

  const trackingSinceLabel = data?.trackingSince
    ? new Date(data.trackingSince).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
    : '09/11/2026';

  const generatedAtLabel = data?.generatedAt
    ? new Date(data.generatedAt).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
    : '--:--:--';

  return (
    <div className="space-y-6 pb-14 text-slate-900 dark:text-slate-100">
      {/* =====================================================================
          HEADER & ACTION BAR
      ====================================================================== */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E2E8F0] dark:border-slate-800">
        <div className="min-w-0 space-y-2">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Thống Kê Hành Vi Hệ Thống
            </h1>
            <InfoTooltip text="Giám sát trực tiếp từ PostgreSQL: lượt truy cập, đề thi học sinh đã tạo (hoàn thành ≥ 3 câu vs bỏ trống < 3 câu, phổ điểm 4 mốc), ngân hàng câu hỏi và gói đã bán." />
          </div>

          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Theo dõi lưu lượng, bài làm học sinh và doanh thu theo thời gian thực.
          </p>

          {/* Trạng thái real-time + thời gian cập nhật gom về bên trái dưới tiêu đề */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-0.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0088A9] dark:text-[#00B8DD]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              Real-time PostgreSQL
            </span>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <span className="tabular-nums">
              Cập nhật lúc <strong className="font-semibold text-slate-700 dark:text-slate-200">{generatedAtLabel}</strong>
            </span>
            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>
            <span className="tabular-nums">
              Ghi nhận từ <strong className="font-semibold text-slate-700 dark:text-slate-200">{trackingSinceLabel}</strong>
            </span>
          </div>
        </div>

        {/* Các nút thao tác bên phải: 2 secondary viền mảnh + 1 primary, đồng nhất chiều cao 36px (h-9) */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchAnalytics(true)}
            disabled={refreshing}
            className="h-9 px-3.5 text-xs font-semibold gap-1.5 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#00B8DD]' : 'text-slate-500'}`} />
            Làm mới
          </Button>
          <Link href="/admin/questions">
            <Button
              variant="outline"
              size="sm"
              className="h-9 px-3.5 text-xs font-semibold gap-1.5 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Database className="w-3.5 h-3.5 text-slate-500" />
              Ngân hàng đề
            </Button>
          </Link>
          <Link href="/admin/orders">
            <Button
              size="sm"
              className="h-9 px-4 text-xs font-semibold gap-1.5 rounded-xl bg-[#00B8DD] hover:bg-[#009BBD] text-white shadow-2xs"
            >
              <Package className="w-3.5 h-3.5" />
              Quản lý đơn gói
            </Button>
          </Link>
        </div>
      </div>

      {/* =====================================================================
          BLOCK 1: KPI TỔNG QUAN (4 THẺ TRỌNG TÂM)
      ====================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* KPI 1: LƯỢT TRUY CẬP WEB (HOVER CHI TIẾT THIẾT BỊ & VỊ TRÍ) */}
        <div
          className="relative"
          onMouseEnter={() => setVisitHoverOpen(true)}
          onMouseLeave={() => setVisitHoverOpen(false)}
        >
          <Card
            onClick={() => setVisitHoverOpen((prev) => !prev)}
            className={`h-full p-5 sm:p-6 ${CARD_CLASS} hover:border-slate-300 dark:hover:border-slate-700 flex flex-col justify-between cursor-pointer transition-colors`}
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Lượt truy cập web
                    </p>
                    <InfoTooltip text="Di chuột hoặc bấm vào thẻ để xem chi tiết thiết bị, hệ điều hành và vị trí địa lý." />
                  </div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1.5 tabular-nums tracking-tight">
                    {formatNumber(traffic?.totalVisits || 0)}
                    <span className="text-xs font-medium text-slate-400 ml-1.5">lượt</span>
                  </div>
                </div>
                <div className="h-9 w-9 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 flex items-center justify-center text-[#00B8DD] shrink-0">
                  <Eye className="w-4 h-4" />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-slate-600 dark:text-slate-300 tabular-nums">
                  <Monitor className="w-3 h-3 text-slate-400" />
                  PC: <b className="text-slate-800 dark:text-slate-100">{traffic?.deviceBreakdown?.desktop || 0}</b>
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-slate-600 dark:text-slate-300 tabular-nums">
                  <Smartphone className="w-3 h-3 text-slate-400" />
                  Mobile: <b className="text-slate-800 dark:text-slate-100">{traffic?.deviceBreakdown?.mobile || 0}</b>
                </span>
                {(() => {
                  const topRealLoc = (traffic?.byLocation || []).find(
                    (l) => l.countryCode !== 'LEGACY' && l.countryCode !== 'BOT',
                  );
                  if (!topRealLoc) return null;
                  return (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-slate-600 dark:text-slate-300 max-w-full">
                      <MapPin className="w-3 h-3 text-[#00B8DD] shrink-0" />
                      <span className="truncate max-w-[110px]">{topRealLoc.city}</span>
                    </span>
                  );
                })()}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">Phiên duy nhất</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                  {formatNumber(traffic?.uniqueVisitors || 0)} phiên
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">7 ngày / Hôm nay</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatNumber(traffic?.last7DaysVisits || 0)} / +{formatNumber(traffic?.todayVisits || 0)}
                </span>
              </div>
            </div>
          </Card>

          {/* HOVER POPOVER CHI TIẾT THIẾT BỊ & VỊ TRÍ ĐỊA LÝ */}
          {visitHoverOpen && (
            <div className="absolute left-0 right-0 sm:right-auto sm:w-[440px] top-[calc(100%+8px)] z-50 rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 shadow-xl p-4 sm:p-5 animate-in fade-in zoom-in-95 duration-150 space-y-3.5">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-[#00B8DD]" />
                    Thiết bị &amp; Vị trí truy cập
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                    {formatNumber(traffic?.totalVisits || 0)} lượt xem • {formatNumber(traffic?.uniqueVisitors || 0)} phiên duy nhất
                  </p>
                </div>
                <Badge className="bg-[#00B8DD]/10 text-[#0088A9] dark:text-[#00B8DD] border border-[#00B8DD]/25 font-semibold text-xs tabular-nums">
                  {formatNumber(traffic?.uniqueVisitors || 0)} phiên
                </Badge>
              </div>

              <div className="max-h-72 overflow-y-auto pr-1 space-y-3.5">
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Thiết bị &amp; Hệ điều hành
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    {[
                      { label: 'Desktop', value: traffic?.deviceBreakdown?.desktop || 0 },
                      { label: 'Mobile', value: traffic?.deviceBreakdown?.mobile || 0 },
                      { label: 'Tablet', value: traffic?.deviceBreakdown?.tablet || 0 },
                      { label: 'Bot', value: traffic?.deviceBreakdown?.bot || 0 },
                    ].map((d) => (
                      <div key={d.label} className={`p-2 ${SUB_CARD_CLASS}`}>
                        <div className="text-[10px] text-slate-500">{d.label}</div>
                        <div className="font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                          {formatNumber(d.value)}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(traffic?.byOs || []).slice(0, 5).map((os) => (
                      <span
                        key={os.name}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 tabular-nums"
                      >
                        {os.name}: <b className="text-slate-900 dark:text-white">{os.visits}</b> ({os.percentage}%)
                      </span>
                    ))}
                    {(traffic?.byBrowser || []).slice(0, 4).map((br) => (
                      <span
                        key={br.name}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-sky-50/70 dark:bg-sky-950/50 border border-sky-200/60 dark:border-sky-800/60 text-[11px] text-[#0088A9] dark:text-[#00B8DD] tabular-nums"
                      >
                        {br.name}: <b>{br.visits}</b>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Vị trí địa lý
                  </div>
                  {(traffic?.byLocation || []).length === 0 ? (
                    <EmptyStateNote compact title="Chưa có dữ liệu vị trí truy cập." />
                  ) : (
                    <div className="space-y-1.5">
                      {(traffic?.byLocation || []).slice(0, 6).map((loc) => (
                        <div key={loc.locationKey} className={`p-2 ${SUB_CARD_CLASS}`}>
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100 min-w-0">
                              <MapPin className="w-3.5 h-3.5 text-[#00B8DD] shrink-0" />
                              <span className="truncate">{loc.city}</span>
                              {loc.countryCode !== 'LEGACY' && (
                                <span className="text-[10px] font-normal text-slate-400 shrink-0">
                                  ({loc.country})
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-semibold text-slate-900 dark:text-white tabular-nums shrink-0">
                              {formatNumber(loc.visits)} ({loc.percentage}%)
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-200/70 dark:bg-slate-700 rounded-full overflow-hidden mt-1.5">
                            <div
                              className="h-full rounded-full bg-[#00B8DD] transition-all duration-300"
                              style={{ width: `${Math.max(4, loc.percentage)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* KPI 2: SỐ ĐỀ HỌC SINH ĐÃ TẠO */}
        <Card className={`p-5 sm:p-6 ${CARD_CLASS} flex flex-col justify-between`}>
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Đề học sinh đã tạo
                  </p>
                  <InfoTooltip text="Hoàn thành: chọn từ 3 câu trở lên. Bỏ trống: chọn 0 câu hoặc dưới 3 câu rồi thoát/nộp." />
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1.5 tabular-nums tracking-tight">
                  {formatNumber(totalExamsCreated)}
                  <span className="text-xs font-medium text-slate-400 ml-1.5">đề</span>
                </div>
              </div>
              <div className="h-9 w-9 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 flex items-center justify-center text-[#00B8DD] shrink-0">
                <FileCheck2 className="w-4 h-4" />
              </div>
            </div>

            {/* Mini progress bar trực quan ngay trên KPI */}
            <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
              {totalExamsCreated > 0 && (
                <>
                  <div
                    className="h-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${completionRate}%` }}
                  />
                  <div
                    className="h-full bg-rose-500 transition-all duration-500"
                    style={{ width: `${abandonRate}%` }}
                  />
                </>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                Hoàn thành
              </span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {formatNumber(completedExamsCount)} ({completionRate}%)
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                Bỏ trống (&lt; 3 câu)
              </span>
              <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                {formatNumber(abandonedExamsCount)} ({abandonRate}%)
              </span>
            </div>
          </div>
        </Card>

        {/* KPI 3: NGÂN HÀNG CÂU HỎI (HOVER XEM TỪNG MÔN) */}
        <div
          className="relative"
          onMouseEnter={() => setQuestionHoverOpen(true)}
          onMouseLeave={() => setQuestionHoverOpen(false)}
        >
          <Card
            onClick={() => setQuestionHoverOpen((prev) => !prev)}
            className={`h-full p-5 sm:p-6 ${CARD_CLASS} hover:border-slate-300 dark:hover:border-slate-700 flex flex-col justify-between cursor-pointer transition-colors`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Ngân hàng câu hỏi
                  </p>
                  <InfoTooltip text="Di chuột hoặc bấm vào thẻ để xem số lượng câu hỏi theo từng môn học và mức Bloom." />
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1.5 tabular-nums tracking-tight">
                  {formatNumber(qBank?.totalQuestions || 0)}
                  <span className="text-xs font-medium text-slate-400 ml-1.5">câu</span>
                </div>
              </div>
              <div className="h-9 w-9 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 flex items-center justify-center text-[#00B8DD] shrink-0">
                <Database className="w-4 h-4" />
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">Phạm vi môn học</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                  {qBank?.totalSubjects || 0} môn K-12
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">Xem nhanh theo môn</span>
                <span className="font-semibold text-[#0088A9] dark:text-[#00B8DD]">
                  Hover chi tiết →
                </span>
              </div>
            </div>
          </Card>

          {/* HOVER POPOVER CHI TIẾT TỪNG MÔN */}
          {questionHoverOpen && (
            <div className="absolute left-0 right-0 sm:left-auto sm:right-0 sm:w-[400px] top-[calc(100%+8px)] z-50 rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 shadow-xl p-4 sm:p-5 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Database className="w-4 h-4 text-[#00B8DD]" />
                    Câu hỏi theo từng môn
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                    {formatNumber(qBank?.totalQuestions || 0)} câu trên {qBank?.totalSubjects || 0} môn
                  </p>
                </div>
                <Badge className="bg-[#00B8DD]/10 text-[#0088A9] dark:text-[#00B8DD] border border-[#00B8DD]/25 font-semibold text-xs tabular-nums">
                  {formatNumber(qBank?.totalQuestions || 0)} câu
                </Badge>
              </div>

              <div className="max-h-72 overflow-y-auto pr-1 space-y-2">
                {(qBank?.bySubject || []).map((subj) => (
                  <div key={subj.slug} className={`p-2.5 ${SUB_CARD_CLASS}`}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: subj.color }}
                        />
                        <span className="truncate">{subj.name}</span>
                      </div>
                      <span className="font-bold text-slate-900 dark:text-white tabular-nums shrink-0">
                        {formatNumber(subj.count)} <span className="text-slate-400 font-medium">({subj.percentage}%)</span>
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200/70 dark:bg-slate-700 rounded-full overflow-hidden mt-1.5">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(4, subj.percentage)}%`,
                          backgroundColor: subj.color,
                        }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 mt-1.5 text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>NB: <b className="text-slate-700 dark:text-slate-200">{subj.byBloom?.NHAN_BIET || 0}</b></span>
                      <span>TH: <b className="text-slate-700 dark:text-slate-200">{subj.byBloom?.THONG_HIEU || 0}</b></span>
                      <span>VD: <b className="text-slate-700 dark:text-slate-200">{subj.byBloom?.VAN_DUNG || 0}</b></span>
                      <span>VDC: <b className="text-slate-700 dark:text-slate-200">{subj.byBloom?.VAN_DUNG_CAO || 0}</b></span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* KPI 4: GÓI ĐĂNG KÝ ĐÃ BÁN */}
        <Card className={`p-5 sm:p-6 ${CARD_CLASS} flex flex-col justify-between`}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Gói đăng ký đã bán
              </p>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1.5 tabular-nums tracking-tight">
                {formatNumber(pkgSales?.totalSold || 0)}
                <span className="text-xs font-medium text-slate-400 ml-1.5">gói</span>
              </div>
              <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
                {formatMoney(pkgSales?.totalRevenue || 0)}
              </p>
            </div>
            <div className="h-9 w-9 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 flex items-center justify-center text-amber-500 shrink-0">
              <Crown className="w-4 h-4" />
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">Gói 1 (50k)</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                {formatNumber(pkgSales?.package1?.soldCount || 0)} gói
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">Gói 2 VIP (100k)</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                {formatNumber(pkgSales?.package2?.soldCount || 0)} gói
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* =====================================================================
          BLOCK 2: BIỂU ĐỒ & PHÂN TÍCH HÀNH VI + PHỔ ĐIỂM
      ====================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* CỘT TRÁI (5 cols): HOÀN THÀNH VS BỎ TRỐNG ĐỀ THI */}
        <Card className={`lg:col-span-5 p-5 sm:p-6 ${CARD_CLASS} flex flex-col justify-between gap-5`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-[#00B8DD] shrink-0" />
                Hoàn thành vs Bỏ trống
                <InfoTooltip text="Đề bị bỏ trống được tính khi học sinh không chọn câu nào (0 câu) hoặc chỉ chọn 1–2 câu rồi thoát/nộp." />
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                So sánh tỷ lệ làm bài nghiêm túc và rời đề sớm.
              </p>
            </div>
            <Badge
              variant="outline"
              className="border-[#E2E8F0] dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold text-xs tabular-nums shrink-0"
            >
              {formatNumber(totalExamsCreated)} đề
            </Badge>
          </div>

          {/* Donut + Progress Bar trực quan */}
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <CompletionDonut
              completedRate={completionRate}
              abandonRate={abandonRate}
              total={totalExamsCreated}
            />

            <div className="flex-1 w-full space-y-3">
              {totalExamsCreated === 0 ? (
                <EmptyStateNote
                  compact
                  title="Chưa có dữ liệu đề thi hoàn thành hoặc bỏ trống."
                />
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      Hoàn thành {completionRate}%
                    </span>
                    <span className="font-semibold text-rose-600 dark:text-rose-400">
                      Bỏ trống {abandonRate}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-500"
                      style={{ width: `${completionRate}%` }}
                    />
                    <div
                      className="h-full bg-rose-500 transition-all duration-500"
                      style={{ width: `${abandonRate}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div className={`p-3 ${SUB_CARD_CLASS}`}>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    Hoàn thành
                  </div>
                  <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
                    {formatNumber(completedExamsCount)}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                    TB: <b className="text-slate-700 dark:text-slate-200">{exams?.avgCompletedScore || 0}đ</b>
                  </div>
                </div>

                <div className={`p-3 ${SUB_CARD_CLASS}`}>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                    <FileX2 className="w-3.5 h-3.5 shrink-0" />
                    Bỏ trống
                  </div>
                  <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
                    {formatNumber(abandonedExamsCount)}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Chọn &lt; 3 câu
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Chi tiết bóc tách nhóm bỏ trống */}
          <div className={`p-3.5 ${SUB_CARD_CLASS} divide-y divide-slate-200/70 dark:divide-slate-700/70 text-xs`}>
            <div className="flex items-center justify-between pb-2">
              <span className="text-slate-600 dark:text-slate-400">Không chọn câu nào (0 câu)</span>
              <span className="font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                {formatNumber(exams?.abandonedBreakdown?.zeroAnswersCount || 0)} đề
              </span>
            </div>
            <div className="flex items-center justify-between pt-2">
              <span className="text-slate-600 dark:text-slate-400">Chỉ chọn 1 – 2 câu rồi thoát</span>
              <span className="font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                {formatNumber(exams?.abandonedBreakdown?.under3AnswersCount || 0)} đề
              </span>
            </div>
          </div>
        </Card>

        {/* CỘT PHẢI (7 cols): PHỔ ĐIỂM 4 MỐC */}
        <Card className={`lg:col-span-7 p-5 sm:p-6 ${CARD_CLASS} flex flex-col justify-between gap-5`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-[#00B8DD] shrink-0" />
                Phổ điểm đề đã hoàn thành
                <InfoTooltip text="Bấm vào từng mốc điểm để lọc nhanh bảng nhật ký bài làm học sinh ở cuối trang." />
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Phân bổ {formatNumber(completedExamsCount)} đề hoàn thành theo 4 khung điểm chuẩn.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
              <span className="px-2.5 py-1 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-slate-600 dark:text-slate-300 font-medium">
                &lt; 5đ: <strong className="text-rose-600 dark:text-rose-400">{exams?.completedOverview?.under5Count || 0}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-slate-600 dark:text-slate-300 font-medium">
                ≥ 5đ: <strong className="text-emerald-600 dark:text-emerald-400">{exams?.completedOverview?.aboveOrEqual5Count || 0}</strong>
              </span>
            </div>
          </div>

          {completedExamsCount === 0 ? (
            <div className="space-y-4">
              <EmptyStateNote
                title="Chưa có đề thi hoàn thành để vẽ phổ điểm"
                description="Khi học sinh hoàn thành từ 3 câu trở lên, biểu đồ cột và tỷ lệ 4 khung điểm sẽ tự động cập nhật tại đây."
              />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {scoreBuckets.map((bucket) => (
                  <div
                    key={bucket.id}
                    className={`p-3 ${SUB_CARD_CLASS} flex items-center justify-between gap-2`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                        <span className={`w-2 h-2 rounded-full ${bucket.dotColor} shrink-0`} />
                        <span className="truncate">{bucket.range}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 truncate">{bucket.shortLabel}</div>
                    </div>
                    <span className="text-xs font-semibold text-slate-400 tabular-nums shrink-0">—</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Biểu đồ cột gọn cho 4 mốc điểm */}
              <div className={`p-4 ${SUB_CARD_CLASS}`}>
                <div className="grid grid-cols-4 gap-3 sm:gap-5 items-end h-28 pt-3">
                  {scoreBuckets.map((bucket) => {
                    const barHeight =
                      bucket.count > 0
                        ? Math.max(14, Math.round((bucket.count / maxScoreBucketCount) * 100))
                        : 6;
                    const isSelected = attemptFilter === bucket.id;
                    return (
                      <button
                        key={bucket.id}
                        type="button"
                        onClick={() =>
                          setAttemptFilter(isSelected ? 'ALL' : bucket.id)
                        }
                        className="flex flex-col items-center justify-end h-full group cursor-pointer focus:outline-none"
                        title={`${bucket.range}: ${bucket.count} đề (${bucket.pct}%) — ${bucket.hint}`}
                      >
                        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 tabular-nums mb-1">
                          {bucket.count} <span className="text-[10px] font-normal text-slate-400">({bucket.pct}%)</span>
                        </span>
                        <div className="w-full max-w-[44px] flex-1 flex items-end justify-center">
                          <div
                            className={`w-full rounded-t-lg transition-all duration-300 ${
                              bucket.count > 0 ? bucket.barColor : 'bg-slate-200 dark:bg-slate-700'
                            } ${isSelected ? 'ring-2 ring-offset-2 ring-[#00B8DD]' : 'opacity-90 group-hover:opacity-100'}`}
                            style={{ height: `${barHeight}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-2 tabular-nums">
                          {bucket.range}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4 Sub-card mốc điểm đồng nhất viền mảnh trung tính */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {scoreBuckets.map((bucket) => {
                  const isSelected = attemptFilter === bucket.id;
                  return (
                    <button
                      key={bucket.id}
                      type="button"
                      onClick={() =>
                        setAttemptFilter(isSelected ? 'ALL' : bucket.id)
                      }
                      className={`text-left p-3.5 rounded-xl bg-white dark:bg-slate-900 border transition-all cursor-pointer ${
                        isSelected
                          ? 'border-[#00B8DD] ring-2 ring-[#00B8DD]/15'
                          : 'border-[#E2E8F0] dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-semibold tabular-nums ${bucket.badgeClass}`}
                        >
                          {bucket.range}
                        </span>
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                          {bucket.pct}%
                        </span>
                      </div>
                      <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2.5 tabular-nums">
                        {formatNumber(bucket.count)}
                        <span className="text-xs font-medium text-slate-400 ml-1">đề</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mt-2">
                        <div
                          className={`h-full rounded-full ${bucket.barColor}`}
                          style={{ width: `${bucket.count > 0 ? Math.max(6, bucket.pct) : 0}%` }}
                        />
                      </div>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1.5 truncate">
                        {bucket.shortLabel}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* =====================================================================
          BLOCK 2B: LƯU LƯỢNG 14 NGÀY & PHÂN BỔ NGÂN HÀNG CÂU HỎI
      ====================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* CỘT TRÁI (6 cols): XU HƯỚNG TRUY CẬP & TOP TRANG */}
        <Card className={`lg:col-span-6 p-5 sm:p-6 ${CARD_CLASS} space-y-5`}>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#00B8DD] shrink-0" />
              Lưu lượng 14 ngày &amp; Top trang
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Xu hướng truy cập theo ngày và các trang xem nhiều nhất.
            </p>
          </div>

          <div className={`p-3.5 ${SUB_CARD_CLASS}`}>
            {(traffic?.dailyTrend || []).length === 0 ? (
              <EmptyStateNote compact title="Chưa có dữ liệu xu hướng 14 ngày." />
            ) : (
              <div className="grid grid-cols-7 sm:grid-cols-14 gap-1.5 items-end h-32 pt-3">
                {(traffic?.dailyTrend || []).map((day) => {
                  const heightPct =
                    day.visits > 0
                      ? Math.max(12, Math.round((day.visits / maxDailyVisit) * 100))
                      : 6;
                  return (
                    <div
                      key={day.date}
                      className="flex flex-col items-center justify-end h-full group"
                    >
                      <span className="text-[9px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums mb-1 h-3">
                        {day.visits > 0 ? day.visits : ''}
                      </span>
                      <div className="w-full flex-1 flex items-end justify-center">
                        <div
                          className={`w-full max-w-[18px] rounded-t-md transition-colors ${
                            day.visits > 0
                              ? 'bg-[#00B8DD] group-hover:bg-[#009BBD]'
                              : 'bg-slate-200 dark:bg-slate-700'
                          }`}
                          style={{ height: `${heightPct}%` }}
                          title={`${day.label}: ${day.visits} lượt truy cập, ${day.examsCreated} đề tạo`}
                        />
                      </div>
                      <span className="text-[9px] text-slate-400 mt-1.5 tabular-nums">
                        {day.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Top trang truy cập
            </div>
            {(traffic?.topPages || []).length === 0 ? (
              <EmptyStateNote compact title="Chưa có dữ liệu trang truy cập." />
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {(traffic?.topPages || []).map((pg) => (
                  <div
                    key={pg.path}
                    className={`p-3 ${SUB_CARD_CLASS} flex items-center justify-between gap-3 text-xs`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {pg.pageTitle}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                        {pg.path}
                      </div>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {formatNumber(pg.visits)} <span className="font-medium text-slate-400">({pg.percentage}%)</span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {pg.uniqueVisitors} khách
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* CỘT PHẢI (6 cols): NGÂN HÀNG CÂU HỎI TỪNG MÔN */}
        <Card className={`lg:col-span-6 p-5 sm:p-6 ${CARD_CLASS} space-y-5`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Database className="w-4 h-4 text-[#00B8DD] shrink-0" />
                Ngân hàng câu hỏi theo môn
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                Phân bổ {formatNumber(qBank?.totalQuestions || 0)} câu theo môn và mức nhận thức.
              </p>
            </div>
            <Link href="/admin/questions">
              <Button
                variant="outline"
                size="sm"
                className="h-8 px-3 text-xs font-semibold gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                Quản lý <ArrowUpRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>

          {(qBank?.bySubject || []).length === 0 ? (
            <EmptyStateNote title="Chưa có câu hỏi nào trong ngân hàng đề." />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[390px] overflow-y-auto pr-1">
              {(qBank?.bySubject || []).map((subj) => (
                <div
                  key={subj.slug}
                  className={`p-3.5 ${SUB_CARD_CLASS} hover:border-slate-300 dark:hover:border-slate-700 transition-colors`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: subj.color }}
                      />
                      <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {subj.name}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200 tabular-nums shrink-0">
                      {formatNumber(subj.count)} <span className="text-slate-400 font-medium">({subj.percentage}%)</span>
                    </span>
                  </div>

                  <div className="w-full h-1.5 bg-slate-200/70 dark:bg-slate-700 rounded-full overflow-hidden mt-2.5">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(4, subj.percentage)}%`,
                        backgroundColor: subj.color,
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-1 mt-2.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>NB: <b className="text-slate-700 dark:text-slate-200">{subj.byBloom?.NHAN_BIET || 0}</b></span>
                    <span>TH: <b className="text-slate-700 dark:text-slate-200">{subj.byBloom?.THONG_HIEU || 0}</b></span>
                    <span className="text-right">
                      VD: <b className="text-slate-700 dark:text-slate-200">{(subj.byBloom?.VAN_DUNG || 0) + (subj.byBloom?.VAN_DUNG_CAO || 0)}</b>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* =====================================================================
          BLOCK 2C: HỆ SINH THÁI NGƯỜI DÙNG, KINH TẾ ĐIỂM, AI & DRILL-3
      ====================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* 1. NGƯỜI DÙNG THỰC TẾ */}
        <Card className={`p-5 sm:p-6 ${CARD_CLASS} flex flex-col justify-between gap-4`}>
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Người dùng thực tế
              </span>
              <Users className="w-4 h-4 text-[#00B8DD]" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1.5 tabular-nums">
              {formatNumber(everything?.users?.studentsCount || 0)}
              <span className="text-xs font-medium text-slate-400 ml-1.5">học sinh</span>
            </div>
          </div>

          <div className={`p-3 ${SUB_CARD_CLASS} divide-y divide-slate-200/70 dark:divide-slate-700/70 text-xs tabular-nums`}>
            <div className="flex justify-between items-center pb-1.5">
              <span className="text-slate-500 dark:text-slate-400">Lớp 12</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{everything?.users?.grade12Count || 0}</span>
            </div>
            <div className="flex justify-between items-center py-1.5">
              <span className="text-slate-500 dark:text-slate-400">Lớp 11</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{everything?.users?.grade11Count || 0}</span>
            </div>
            <div className="flex justify-between items-center py-1.5">
              <span className="text-slate-500 dark:text-slate-400">Lớp 10</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{everything?.users?.grade10Count || 0}</span>
            </div>
            {(everything?.users?.otherGradesCount || 0) > 0 && (
              <div className="flex justify-between items-center py-1.5">
                <span className="text-slate-500 dark:text-slate-400">Khối khác</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{everything?.users?.otherGradesCount || 0}</span>
              </div>
            )}
            <div className="flex justify-between items-center py-1.5">
              <span className="text-slate-500 dark:text-slate-400">Chưa đủ hồ sơ</span>
              <span className="font-semibold text-amber-600 dark:text-amber-400">{everything?.users?.incompleteProfileCount || 0}</span>
            </div>
            <div className="flex justify-between items-center pt-1.5">
              <span className="text-slate-500 dark:text-slate-400">Quản trị viên</span>
              <span className="font-semibold text-slate-900 dark:text-white">{everything?.users?.adminsCount || 0}</span>
            </div>
          </div>
        </Card>

        {/* 2. KINH TẾ ĐIỂM & ĐỔI QUÀ (TÁCH RIÊNG 2 SUB-CARD RÕ RÀNG) */}
        <Card className={`p-5 sm:p-6 ${CARD_CLASS} flex flex-col justify-between gap-4`}>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Kinh tế điểm &amp; Đổi quà
              </span>
              <Zap className="w-4 h-4 text-amber-500" />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className={`p-3 ${SUB_CARD_CLASS}`}>
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <TiaSangIcon className="w-3.5 h-3.5 shrink-0" />
                  Tia Sáng
                </div>
                <div className="text-lg font-extrabold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
                  {formatNumber(everything?.pointsAndEconomy?.totalTiaSangInCirculation || 0)}
                </div>
              </div>

              <div className={`p-3 ${SUB_CARD_CLASS}`}>
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <NgocIcon className="w-3.5 h-3.5 shrink-0" />
                  Ngọc Tri Thức
                </div>
                <div className="text-lg font-extrabold text-[#0088A9] dark:text-[#00B8DD] mt-1 tabular-nums">
                  {formatNumber(everything?.pointsAndEconomy?.totalDiamondsInCirculation || 0)}
                </div>
              </div>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs tabular-nums">
            <div className="flex justify-between items-center pb-2">
              <span className="text-slate-500 dark:text-slate-400">Mở đề trừ Tia Sáng</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {everything?.pointsAndEconomy?.totalExamStartsLogged || 0} lượt
              </span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-slate-500 dark:text-slate-400">Thưởng ≥ 8.5 / Phạt &lt; 5</span>
              <span className="font-semibold">
                <span className="text-emerald-600 dark:text-emerald-400">+{everything?.pointsAndEconomy?.totalRewardsGranted || 0}</span>
                <span className="text-slate-300 dark:text-slate-600 mx-1">/</span>
                <span className="text-rose-600 dark:text-rose-400">-{everything?.pointsAndEconomy?.totalPenalties || 0}</span>
              </span>
            </div>
            <div className="flex justify-between items-center pt-2">
              <span className="text-slate-500 dark:text-slate-400">Điểm danh / Đổi quà</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {everything?.pointsAndEconomy?.totalCheckins || 0} / {everything?.pointsAndEconomy?.storeRedemptionsCount || 0}
              </span>
            </div>
          </div>
        </Card>

        {/* 3. GIA SƯ AI SOCRATIC */}
        <Card className={`p-5 sm:p-6 ${CARD_CLASS} flex flex-col justify-between gap-4`}>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Gia sư AI Socratic
              </span>
              <MessageSquare className="w-4 h-4 text-[#00B8DD]" />
            </div>

            {aiMessagesCount === 0 && aiSessionsCount === 0 ? (
              <EmptyStateNote
                compact
                title="Chưa phát sinh tin nhắn gia sư AI."
              />
            ) : (
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                {formatNumber(aiMessagesCount)}
                <span className="text-xs font-medium text-slate-400 ml-1.5">tin nhắn</span>
              </div>
            )}
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs tabular-nums">
            <div className="flex justify-between items-center pb-2">
              <span className="text-slate-500 dark:text-slate-400">Phiên hội thoại AI</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {formatNumber(aiSessionsCount)} phiên
              </span>
            </div>
            <div className="flex justify-between items-center pt-2">
              <span className="text-slate-500 dark:text-slate-400">Dùng giải mẫu trong bài</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {formatNumber(aiExampleCount)} lượt
              </span>
            </div>
          </div>
        </Card>

        {/* 4. HÀNH VI LUYỆN THÍCH ỨNG (DRILL-3) */}
        <Card className={`p-5 sm:p-6 ${CARD_CLASS} flex flex-col justify-between gap-4`}>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Luyện thích ứng (Drill-3)
              </span>
              <Brain className="w-4 h-4 text-emerald-500" />
            </div>

            {drill3Count === 0 ? (
              <EmptyStateNote
                compact
                title="Chưa có phiên luyện Drill-3 nào."
              />
            ) : (
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                {formatNumber(drill3Count)}
                <span className="text-xs font-medium text-slate-400 ml-1.5">phiên</span>
              </div>
            )}
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs tabular-nums">
            <div className="flex justify-between items-center pb-2">
              <span className="text-slate-500 dark:text-slate-400">Kiên trì / Chủ động</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                {formatNumber(highGritTotal)} phiên
              </span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-slate-500 dark:text-slate-400">Bỏ cuộc / Skip câu</span>
              <span className="font-semibold text-rose-600 dark:text-rose-400">
                {formatNumber(lowPatienceTotal)} phiên
              </span>
            </div>
            <div className="flex justify-between items-center pt-2">
              <span className="text-slate-500 dark:text-slate-400">Chủ đề / Lộ trình</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {everything?.aiAndAdaptiveLearning?.topicMasteriesCount || 0} / {everything?.aiAndAdaptiveLearning?.roadmapStepsCount || 0}
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* =====================================================================
          BLOCK 3: DOANH THU & GÓI ĐĂNG KÝ (GÓI 1 & GÓI 2)
      ====================================================================== */}
      <Card className={`p-5 sm:p-6 ${CARD_CLASS} space-y-5`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Crown className="w-4 h-4 text-amber-500 shrink-0" />
              Doanh thu &amp; Gói đăng ký
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Số lượng bán ra, học sinh đang kích hoạt và đơn chờ thanh toán.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
            <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60 font-semibold px-3 py-1">
              Đã bán: {formatNumber(pkgSales?.totalSold || 0)} gói
            </Badge>
            <Badge
              variant="outline"
              className="border-[#E2E8F0] dark:border-slate-700 text-slate-800 dark:text-slate-200 font-semibold px-3 py-1"
            >
              Tổng doanh thu: {formatMoney(pkgSales?.totalRevenue || 0)}
            </Badge>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* GÓI 1: GÓI BỨT PHÁ (50K) */}
          <div className={`p-5 ${SUB_CARD_CLASS} space-y-4`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <Badge className="bg-[#00B8DD]/15 text-[#0088A9] dark:text-[#00B8DD] border border-[#00B8DD]/30 font-semibold text-[11px]">
                  GÓI 1
                </Badge>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-2">
                  {pkgSales?.package1?.label || 'Gói 1: Gói Bứt Phá (50k)'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                  Đơn giá: <b className="text-slate-700 dark:text-slate-200">{formatMoney(pkgSales?.package1?.unitPrice || 50000)}</b> / tháng
                </p>
              </div>
              <div className="text-right tabular-nums">
                <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {formatNumber(pkgSales?.package1?.soldCount || 0)}
                  <span className="text-xs font-medium text-slate-400 ml-1">gói</span>
                </div>
                <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {formatMoney(pkgSales?.package1?.revenue || 0)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800">
                <div className="text-[11px] text-slate-500">Đã thanh toán</div>
                <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
                  {pkgSales?.package1?.soldCount || 0}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800">
                <div className="text-[11px] text-slate-500">Đang Active</div>
                <div className="text-base font-bold text-[#0088A9] dark:text-[#00B8DD] tabular-nums mt-0.5">
                  {pkgSales?.package1?.activeSubscribersCount || 0}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800">
                <div className="text-[11px] text-slate-500">Chờ QR</div>
                <div className="text-base font-bold text-amber-600 dark:text-amber-400 tabular-nums mt-0.5">
                  {pkgSales?.package1?.pendingOrdersCount || 0}
                </div>
              </div>
            </div>

            {pkgSales?.package1?.buyers && pkgSales.package1.buyers.length > 0 && (
              <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5 pt-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Học sinh đã mua:</span>
                {pkgSales.package1.buyers.map((b) => (
                  <Badge
                    key={b}
                    variant="outline"
                    className="text-[11px] bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-700"
                  >
                    {b}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* GÓI 2: GÓI THỦ KHOA VIP (100K) */}
          <div className={`p-5 ${SUB_CARD_CLASS} space-y-4`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 font-semibold text-[11px]">
                  GÓI 2 (VIP)
                </Badge>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-2">
                  {pkgSales?.package2?.label || 'Gói 2: Gói Thủ Khoa VIP (100k)'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                  Đơn giá: <b className="text-slate-700 dark:text-slate-200">{formatMoney(pkgSales?.package2?.unitPrice || 100000)}</b> / tháng
                </p>
              </div>
              <div className="text-right tabular-nums">
                <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {formatNumber(pkgSales?.package2?.soldCount || 0)}
                  <span className="text-xs font-medium text-slate-400 ml-1">gói</span>
                </div>
                <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {formatMoney(pkgSales?.package2?.revenue || 0)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800">
                <div className="text-[11px] text-slate-500">Đã thanh toán</div>
                <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
                  {pkgSales?.package2?.soldCount || 0}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800">
                <div className="text-[11px] text-slate-500">Đang Active</div>
                <div className="text-base font-bold text-[#0088A9] dark:text-[#00B8DD] tabular-nums mt-0.5">
                  {pkgSales?.package2?.activeSubscribersCount || 0}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800">
                <div className="text-[11px] text-slate-500">Chờ QR</div>
                <div className="text-base font-bold text-amber-600 dark:text-amber-400 tabular-nums mt-0.5">
                  {pkgSales?.package2?.pendingOrdersCount || 0}
                </div>
              </div>
            </div>

            {pkgSales?.package2?.buyers && pkgSales.package2.buyers.length > 0 && (
              <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5 pt-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Học sinh sở hữu:</span>
                {pkgSales.package2.buyers.map((b) => (
                  <Badge
                    key={b}
                    variant="outline"
                    className="text-[11px] bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-700"
                  >
                    {b}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* =====================================================================
          BLOCK 4: CHI TIẾT THIẾT BỊ, ĐỊA LÝ & NHẬT KÝ HOẠT ĐỘNG
      ====================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* CỘT TRÁI (5 cols): THIẾT BỊ, HĐH & TRÌNH DUYỆT */}
        <Card className={`lg:col-span-5 p-5 sm:p-6 ${CARD_CLASS} space-y-5`}>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Monitor className="w-4 h-4 text-[#00B8DD] shrink-0" />
              Thiết bị, HĐH &amp; Trình duyệt
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Phân bổ nền tảng truy cập của người dùng thực tế.
            </p>
          </div>

          {/* 4 ô loại thiết bị trung tính, sạch sẽ */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              {
                label: 'Desktop',
                value: traffic?.deviceBreakdown?.desktop || 0,
                icon: Monitor,
                iconColor: 'text-[#00B8DD]',
              },
              {
                label: 'Mobile',
                value: traffic?.deviceBreakdown?.mobile || 0,
                icon: Smartphone,
                iconColor: 'text-emerald-600 dark:text-emerald-400',
              },
              {
                label: 'Tablet',
                value: traffic?.deviceBreakdown?.tablet || 0,
                icon: Tablet,
                iconColor: 'text-slate-600 dark:text-slate-300',
              },
              {
                label: 'Bot',
                value: traffic?.deviceBreakdown?.bot || 0,
                icon: Bot,
                iconColor: 'text-amber-600 dark:text-amber-400',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className={`p-3 ${SUB_CARD_CLASS}`}>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${item.iconColor}`} />
                    {item.label}
                  </div>
                  <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-1.5 tabular-nums">
                    {formatNumber(item.value)}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Hệ điều hành (OS) */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-slate-400" />
              Hệ điều hành (OS)
            </div>
            {(traffic?.byOs || []).length === 0 ? (
              <EmptyStateNote compact title="Chưa có dữ liệu hệ điều hành." />
            ) : (
              <div className="space-y-2">
                {(traffic?.byOs || []).map((os) => (
                  <div key={os.name} className={`p-2.5 ${SUB_CARD_CLASS}`}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {os.name}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                        <b className="text-slate-900 dark:text-white">{formatNumber(os.visits)}</b> lượt ({os.percentage}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200/70 dark:bg-slate-700 rounded-full overflow-hidden mt-1.5">
                      <div
                        className="h-full rounded-full bg-[#00B8DD] transition-all duration-300"
                        style={{ width: `${Math.max(4, os.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Trình duyệt (Browser) */}
          <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-slate-400" />
              Trình duyệt
            </div>
            {(traffic?.byBrowser || []).length === 0 ? (
              <EmptyStateNote compact title="Chưa có dữ liệu trình duyệt." />
            ) : (
              <div className="space-y-2">
                {(traffic?.byBrowser || []).map((br) => (
                  <div key={br.name} className={`p-2.5 ${SUB_CARD_CLASS}`}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {br.name}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                        <b className="text-slate-900 dark:text-white">{formatNumber(br.visits)}</b> lượt ({br.percentage}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200/70 dark:bg-slate-700 rounded-full overflow-hidden mt-1.5">
                      <div
                        className="h-full rounded-full bg-slate-600 dark:bg-slate-400 transition-all duration-300"
                        style={{ width: `${Math.max(4, br.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* CỘT PHẢI (7 cols): VỊ TRÍ ĐỊA LÝ & NHẬT KÝ PHIÊN TRUY CẬP */}
        <Card className={`lg:col-span-7 p-5 sm:p-6 ${CARD_CLASS} space-y-5`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#00B8DD] shrink-0" />
                Địa lý &amp; Nhật ký phiên truy cập
                <InfoTooltip text="Thống kê Tỉnh/Thành phố, Quốc gia qua Cloudflare & GeoIP kèm nhật ký truy cập chi tiết." />
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Phân bổ khu vực truy cập và lịch sử các phiên gần nhất.
              </p>
            </div>

            <div className="inline-flex items-center p-1 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 gap-1">
              <button
                type="button"
                onClick={() => setGeoTab('LOCATIONS')}
                className={`h-8 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer tabular-nums ${
                  geoTab === 'LOCATIONS'
                    ? 'bg-[#00B8DD] text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Khu vực ({traffic?.byLocation?.length || 0})
              </button>
              <button
                type="button"
                onClick={() => setGeoTab('RECENT_LOGS')}
                className={`h-8 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer tabular-nums ${
                  geoTab === 'RECENT_LOGS'
                    ? 'bg-[#00B8DD] text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Nhật ký phiên ({traffic?.recentVisits?.length || 0})
              </button>
            </div>
          </div>

          {geoTab === 'LOCATIONS' ? (
            <div className="space-y-4">
              {(traffic?.byCountry || []).length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {(traffic?.byCountry || []).map((c) => (
                    <span
                      key={`${c.countryCode}-${c.country}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 tabular-nums"
                    >
                      <Globe className="w-3.5 h-3.5 text-[#00B8DD] shrink-0" />
                      <span>{c.country}</span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {c.visits}
                      </span>
                      <span className="text-slate-400">({c.percentage}%)</span>
                    </span>
                  ))}
                </div>
              )}

              {(traffic?.byLocation || []).length === 0 ? (
                <EmptyStateNote
                  title="Chưa có dữ liệu vị trí địa lý"
                  description="Các lượt truy cập mới từ trang khách sẽ tự động hiển thị Tỉnh/Thành phố và Quốc gia tại đây."
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
                  {(traffic?.byLocation || []).map((loc, idx) => (
                    <div
                      key={loc.locationKey}
                      className={`p-3.5 ${SUB_CARD_CLASS} hover:border-slate-300 dark:hover:border-slate-700 transition-colors`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-bold tabular-nums shrink-0">
                              {idx + 1}
                            </span>
                            <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                              {loc.city}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{loc.country}</span>
                            {loc.countryCode && loc.countryCode !== 'LEGACY' && (
                              <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 text-[10px] font-mono font-semibold text-slate-600 dark:text-slate-300">
                                {loc.countryCode}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="text-right shrink-0 tabular-nums">
                          <div className="text-sm font-bold text-slate-900 dark:text-white">
                            {formatNumber(loc.visits)} lượt
                          </div>
                          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                            {formatNumber(loc.uniqueVisitors)} phiên ({loc.percentage}%)
                          </div>
                        </div>
                      </div>

                      <div className="w-full h-1.5 bg-slate-200/70 dark:bg-slate-700 rounded-full overflow-hidden mt-2.5">
                        <div
                          className="h-full rounded-full bg-[#00B8DD] transition-all duration-300"
                          style={{ width: `${Math.max(4, loc.percentage)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[430px] overflow-y-auto pr-1">
              {(traffic?.recentVisits || []).length === 0 ? (
                <EmptyStateNote title="Chưa ghi nhận phiên truy cập nào." />
              ) : (
                (traffic?.recentVisits || []).map((rv) => (
                  <div
                    key={rv.id}
                    className={`p-3.5 ${SUB_CARD_CLASS} space-y-2 text-xs`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0 flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-semibold ${
                            rv.deviceType === 'MOBILE'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60'
                              : rv.deviceType === 'BOT'
                                ? 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60'
                                : 'bg-white text-slate-700 border-[#E2E8F0] dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700'
                          }`}
                        >
                          {rv.deviceType}
                        </Badge>
                        <span className="font-semibold text-slate-900 dark:text-white break-words">
                          {rv.pageTitle}
                        </span>
                        <span className="font-mono text-[11px] text-[#0088A9] dark:text-[#00B8DD] break-all">
                          {rv.path}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 flex items-center gap-1 shrink-0 tabular-nums">
                        <Clock className="w-3 h-3" />
                        {new Date(rv.createdAt).toLocaleString('vi-VN')}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Monitor className="w-3 h-3 text-slate-400 shrink-0" />
                        {rv.deviceModel} • {rv.osName} • {rv.browserName}
                        {rv.screenResolution ? ` (${rv.screenResolution})` : ''}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        {rv.locationLabel}
                      </span>
                      {rv.ipAddress && (
                        <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 font-mono text-[10px] tabular-nums">
                          {rv.ipAddress}
                        </span>
                      )}
                      {rv.ispName && <span>ISP: {rv.ispName}</span>}
                      <span className="text-slate-400">
                        {rv.userName ? rv.userName : `Khách (${rv.sessionId.slice(0, 12)})`}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </Card>
      </div>

      {/* =====================================================================
          BLOCK 4B: NHẬT KÝ CHI TIẾT BÀI LÀM HỌC SINH
      ====================================================================== */}
      <Card className={`p-5 sm:p-6 ${CARD_CLASS} space-y-4`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#00B8DD] shrink-0" />
              Nhật ký bài làm học sinh
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Tra cứu số câu đã chọn, thời gian làm và khung điểm từng đề.
            </p>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm học sinh, môn, tên đề..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/60 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#00B8DD] focus:ring-2 focus:ring-[#00B8DD]/20 transition-all"
            />
          </div>
        </div>

        {/* Filter pills đồng nhất chiều cao h-9 */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'ALL', label: `Tất cả (${exams?.totalCreated || 0})` },
            { id: 'COMPLETED', label: `Hoàn thành ≥ 3 câu (${exams?.completedCount || 0})` },
            { id: 'ABANDONED', label: `Bỏ trống < 3 câu (${exams?.abandonedOrBlankCount || 0})` },
            { id: 'UNDER_5', label: `< 5đ (${exams?.scoreDistribution?.under5?.count || 0})` },
            { id: 'FROM_5_TO_6_5', label: `5 – 6.5đ (${exams?.scoreDistribution?.from5to6_5?.count || 0})` },
            { id: 'FROM_6_5_TO_8_5', label: `6.5 – 8.5đ (${exams?.scoreDistribution?.from6_5to8_5?.count || 0})` },
            { id: 'FROM_8_5_TO_10', label: `8.5 – 10đ (${exams?.scoreDistribution?.from8_5to10?.count || 0})` },
          ].map((tab) => {
            const active = attemptFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAttemptFilter(tab.id as AttemptFilterType)}
                className={`h-9 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer tabular-nums border ${
                  active
                    ? 'bg-[#00B8DD] border-[#00B8DD] text-white shadow-2xs'
                    : 'bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Danh sách bài làm */}
        <div className="space-y-2.5">
          {filteredAttempts.length === 0 ? (
            <EmptyStateNote
              title="Không có bản ghi đề thi nào khớp bộ lọc"
              description="Thử chuyển sang mục Tất cả hoặc xóa từ khóa tìm kiếm để xem toàn bộ nhật ký."
            />
          ) : (
            filteredAttempts.slice(0, 25).map((att) => {
              const isBlank = att.completionStatus !== 'COMPLETED';
              return (
                <div
                  key={att.id}
                  className={`p-4 ${SUB_CARD_CLASS} flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-slate-300 dark:hover:border-slate-700 transition-colors`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-slate-900 dark:text-white">
                        {att.studentName}
                      </span>
                      <Badge
                        variant="outline"
                        className="text-[10px] font-semibold bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-700 text-slate-600 dark:text-slate-300"
                      >
                        Khối {att.grade} • {att.subjectName}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-semibold ${
                          isBlank
                            ? 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60'
                        }`}
                      >
                        {att.completionLabel}
                      </Badge>
                    </div>
                    <div className="text-xs font-medium text-slate-700 dark:text-slate-300 break-words">
                      {att.examTitle}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>
                        Đã chọn:{' '}
                        <b className={isBlank ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}>
                          {att.answeredCount}/{att.totalQuestions} câu
                        </b>
                      </span>
                      <span className="text-slate-300 dark:text-slate-700">•</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <b className="text-slate-700 dark:text-slate-200">{formatDuration(att.timeSpentSeconds)}</b>
                      </span>
                      <span className="text-slate-300 dark:text-slate-700">•</span>
                      <span>
                        {new Date(att.createdAt).toLocaleString('vi-VN', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0 tabular-nums">
                    <div
                      className={`text-xl font-extrabold ${
                        isBlank
                          ? 'text-slate-400'
                          : att.score < 5
                            ? 'text-rose-600 dark:text-rose-400'
                            : att.score < 6.5
                              ? 'text-amber-600 dark:text-amber-400'
                              : att.score < 8.5
                                ? 'text-[#0088A9] dark:text-[#00B8DD]'
                                : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {att.score.toFixed(1)}đ
                    </div>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 text-slate-600 dark:text-slate-300">
                      {att.scoreBucket}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Card>
    </div>
  );
}
