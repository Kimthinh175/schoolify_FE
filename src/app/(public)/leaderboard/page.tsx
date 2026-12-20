'use client';

import * as React from 'react';
import {
  Trophy,
  Gift,
  Clock,
} from 'lucide-react';
import {
  LeaderboardTimeframe,
  GradeLevel,
  SubjectFilter,
  LeaderboardUser,
  Season,
} from '@/types/leaderboard';
import {
  leaderboardService,
  normalizeLeaderboardSubject,
} from '@/services/leaderboard.service';
import { catalogService } from '@/services/catalog.service';
import { useAuthStore } from '@/store/auth.store';
import { PodiumTopThree } from '@/components/features/leaderboard/PodiumTopThree';
import { LeaderboardFilters } from '@/components/features/leaderboard/LeaderboardFilters';
import { LeaderboardTable } from '@/components/features/leaderboard/LeaderboardTable';
import { StickyUserRank } from '@/components/features/leaderboard/StickyUserRank';
import { SeasonRewardsModal } from '@/components/features/leaderboard/SeasonRewardsModal';
import { UserRankDetailModal } from '@/components/features/leaderboard/UserRankDetailModal';
import { Button } from '@/components/ui/button';

function computeRemainingTime(endDateIso?: string, seasonStatus?: string) {
  const defaultRemaining = { days: 14, hours: 8, minutes: 24, seconds: 50 };
  if (!endDateIso) return defaultRemaining;
  const diffMs = new Date(endDateIso).getTime() - Date.now();
  if (!Number.isFinite(diffMs)) return defaultRemaining;
  if (diffMs <= 0) {
    // Mùa giải đang ACTIVE ở chế độ dữ liệu mẫu có mốc ngày cũ -> hiển thị chu kỳ 14 ngày hoạt động thay vì 00:00:00:00
    if (seasonStatus === 'ACTIVE' || seasonStatus === 'FREEZING') {
      return defaultRemaining;
    }
    return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds };
}

function mapLeaderboardEntries(entries: Record<string, unknown>[]): LeaderboardUser[] {
  return entries.map((entry, idx) => {
    const rawGrade = entry.grade ?? entry.gradeLevel ?? entry.grade_level ?? 12;
    const gradeNum = Number(String(rawGrade).match(/\d+/)?.[0] || 12);
    const safeGrade = `GRADE_${Math.min(12, Math.max(1, gradeNum))}` as GradeLevel;
    const pts = Number(entry.points || 0);
    const tier =
      idx === 0
        ? 'DIAMOND'
        : idx < 3
          ? 'PLATINUM'
          : idx < 10
            ? 'GOLD'
            : idx < 20
              ? 'SILVER'
              : 'BRONZE';
    const mappedSubject = normalizeLeaderboardSubject(
      String(entry.primarySubject || entry.primary_subject || entry.subject || '')
    );
    return {
      id: String(entry.userId || entry.studentId || `lb-${idx + 1}`),
      rank: Number(entry.rank || idx + 1),
      previousRank: Number(entry.previousRank || entry.rank || idx + 1),
      rankChange: (entry.rankChange as LeaderboardUser['rankChange']) || 'SAME',
      rankChangeAmount: Number(entry.rankChangeAmount || 0),
      name: String(entry.fullname || 'Học sinh Schoolify'),
      avatar: String(
        entry.avatarUrl ||
          entry.avatar_url ||
          'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'
      ),
      schoolName: String(entry.schoolName || entry.school_name || 'Schoolify Toàn Quốc'),
      className: String(entry.className || `Lớp ${gradeNum}`),
      grade: safeGrade,
      primarySubject: mappedSubject === 'ALL' ? 'MATH' : mappedSubject,
      points: pts,
      correctRate: Math.min(100, Math.round(Number(entry.avgScore || 8.5) * 10)),
      quizzesCompleted: Number(entry.totalExams || 0),
      streakDays: Number(entry.streakDays || 1),
      gems: Number(entry.gems ?? pts),
      badgeTitle: idx < 3 ? 'Chiến Thần Tri Thức' : 'Học Viên Nỗ Lực',
      badgeTier: tier,
    };
  });
}

export default function LeaderboardPage() {
  const { user: authUser, isAuthenticated } = useAuthStore();
  const [timeframe, setTimeframe] = React.useState<LeaderboardTimeframe>('WEEKLY');
  const [grade, setGrade] = React.useState<GradeLevel>('ALL');
  const [subject, setSubject] = React.useState<SubjectFilter>('ALL');
  const [search, setSearch] = React.useState('');
  const [liveUsers, setLiveUsers] = React.useState<LeaderboardUser[] | undefined>(undefined);
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  const [activeSeason, setActiveSeason] = React.useState<Season>(() =>
    leaderboardService.getActiveSeason()
  );

  const [selectedUser, setSelectedUser] = React.useState<LeaderboardUser | null>(null);
  const [flyingPlaneUser, setFlyingPlaneUser] = React.useState<LeaderboardUser | null>(null);

  const handleSelectUserWithPlane = React.useCallback((targetUser: LeaderboardUser) => {
    setFlyingPlaneUser(targetUser);
    setTimeout(() => {
      setFlyingPlaneUser(null);
      setSelectedUser(targetUser);
    }, 1300);
  }, []);
  const [isRewardsModalOpen, setIsRewardsModalOpen] = React.useState(false);
  const [highlightUserId, setHighlightUserId] = React.useState<string | undefined>(undefined);

  const [timeLeft, setTimeLeft] = React.useState(() =>
    computeRemainingTime(activeSeason?.endDate, activeSeason?.status)
  );

  // Tải dữ liệu ban đầu (tránh gọi setState đồng bộ đầu effect theo chuẩn React 19)
  React.useEffect(() => {
    let mounted = true;
    async function loadInitial() {
      const [entries, seasons] = await Promise.all([
        catalogService.getLeaderboard(),
        catalogService.getSeasons(),
      ]);
      if (!mounted) return;
      if (Array.isArray(entries) && entries.length > 0) {
        setLiveUsers(mapLeaderboardEntries(entries as unknown as Record<string, unknown>[]));
      }
      if (Array.isArray(seasons) && seasons.length > 0) {
        const active = seasons.find((s) => s.status === 'ACTIVE') || seasons[0];
        if (active) {
          setActiveSeason(active as Season);
          setTimeLeft(computeRemainingTime(active.endDate, active.status));
        }
      }
    }
    void loadInitial();
    return () => {
      mounted = false;
    };
  }, []);

  const handleRefreshFiltersAndData = async () => {
    setSubject('ALL');
    setGrade('ALL');
    setSearch('');
    setHighlightUserId(undefined);
    setIsRefreshing(true);
    try {
      const [entries, seasons] = await Promise.all([
        catalogService.getLeaderboard(),
        catalogService.getSeasons(),
      ]);
      if (Array.isArray(entries) && entries.length > 0) {
        setLiveUsers(mapLeaderboardEntries(entries as unknown as Record<string, unknown>[]));
      }
      if (Array.isArray(seasons) && seasons.length > 0) {
        const active = seasons.find((s) => s.status === 'ACTIVE') || seasons[0];
        if (active) {
          setActiveSeason(active as Season);
          setTimeLeft(computeRemainingTime(active.endDate, active.status));
        }
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  React.useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 };
        if (prev.minutes > 0) return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        if (prev.hours > 0) return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 };
        if (prev.days > 0) return { ...prev, days: prev.days - 1, hours: 23, minutes: 59, seconds: 59 };
        return prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Filtered leaderboard data (chỉ lọc theo Môn, Khối, Tìm kiếm và Chu kỳ)
  const { topThree, restOfUsers, currentUser, nextRankUser, totalCount } = React.useMemo(() => {
    return leaderboardService.getFilteredLeaderboard({
      timeframe,
      scope: 'NATIONAL',
      grade,
      subject,
      search,
      sourceUsers: liveUsers,
      currentAuthUser:
        isAuthenticated && authUser?.id
          ? (() => {
              const authExtra = authUser as unknown as {
                avatarUrl?: string | null;
                gradeLevel?: string | null;
                schoolName?: string | null;
                school_name?: string | null;
                points?: number;
                student_profile?: {
                  grade_level?: string | null;
                  school_name?: string | null;
                  points?: number;
                };
              };
              return {
                id: authUser.id,
                fullname: authUser.fullname || 'Bạn',
                avatar_url: authUser.avatar_url || authExtra.avatarUrl,
                grade_level: authExtra.student_profile?.grade_level || authExtra.gradeLevel,
                school_name:
                  authExtra.student_profile?.school_name ||
                  authExtra.schoolName ||
                  authExtra.school_name ||
                  null,
                points: authExtra.student_profile?.points ?? authExtra.points ?? 0,
              };
            })()
          : null,
    });
  }, [timeframe, grade, subject, search, liveUsers, isAuthenticated, authUser]);

  const handleScrollToMe = () => {
    if (!currentUser) return;
    setHighlightUserId(currentUser.id);
    const targetId = currentUser.rank <= 3 ? 'leaderboard-podium' : `user-rank-${currentUser.rank}`;
    const element = document.getElementById(targetId) || document.getElementById('leaderboard-podium');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/70 dark:bg-slate-950 pb-28">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-5">
        {/* ── HEADER TỔNG QUAN MÙA GIẢI (Gọn, sáng, đồng bộ giao diện Schoolify) ── */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#00B8DD]/10 text-[#00B8DD] text-xs font-semibold">
                  <Trophy className="w-3.5 h-3.5" />
                  {activeSeason.name}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Toàn quốc • {totalCount} thí sinh
                </span>
              </div>

              <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                Bảng Xếp Hạng Mùa Giải
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-xl">
                Xếp hạng theo điểm tích lũy (EXP) từ quá trình luyện đề và hoàn thành bài thi.
              </p>
            </div>

            {/* Cụm đếm ngược & quỹ thưởng */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0 bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 sm:px-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4 text-[#00B8DD]" />
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                    Kết thúc sau
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                    {timeLeft.days} ngày {String(timeLeft.hours).padStart(2, '0')}:
                    {String(timeLeft.minutes).padStart(2, '0')}:
                    {String(timeLeft.seconds).padStart(2, '0')}
                  </span>
                </div>
              </div>

              <div className="hidden sm:block h-8 w-px bg-slate-200 dark:bg-slate-800" />

              <div className="flex items-center justify-between sm:justify-start gap-3">
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                    Quỹ thưởng
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-[#007D99] dark:text-[#00B8DD] tabular-nums">
                    {activeSeason.totalGemsPool.toLocaleString('vi-VN')} Ngọc
                  </span>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsRewardsModalOpen(true)}
                  className="h-8 px-3 rounded-xl text-xs font-semibold border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#00B8DD] hover:text-[#00B8DD] text-slate-700 dark:text-slate-200 gap-1.5 cursor-pointer"
                >
                  <Gift className="w-3.5 h-3.5 text-[#00B8DD]" />
                  <span>Cơ cấu quà</span>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* ── TOP 3 DẪN ĐẦU ── */}
        <section
          id="leaderboard-podium"
          className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Top 3 dẫn đầu
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Nhấn vào học sinh để xem chi tiết
            </span>
          </div>

          <PodiumTopThree
            topThree={topThree}
            onSelectUser={handleSelectUserWithPlane}
          />
        </section>

        {/* ── BỘ LỌC ── */}
        <LeaderboardFilters
          timeframe={timeframe}
          onTimeframeChange={setTimeframe}
          grade={grade}
          onGradeChange={setGrade}
          subject={subject}
          onSubjectChange={setSubject}
          search={search}
          onSearchChange={setSearch}
          totalCount={totalCount}
          isRefreshing={isRefreshing}
          onRefresh={handleRefreshFiltersAndData}
          isFrozen={activeSeason.isFrozen}
        />

        {/* ── BẢNG XẾP HẠNG CHI TIẾT ── */}
        <div className="relative z-10 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span>Danh sách xếp hạng</span>
              <span className="text-xs font-normal text-slate-500">
                (Hạng #4 trở đi: {restOfUsers.length})
              </span>
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Cập nhật mỗi 15 phút
            </span>
          </div>

          <LeaderboardTable
            users={restOfUsers}
            totalCount={totalCount}
            onSelectUser={(user) => setSelectedUser(user)}
            highlightUserId={highlightUserId}
          />
        </div>
      </div>

      {/* ── STICKY USER RANK BAR (Ghim thứ hạng cá nhân) ── */}
      {currentUser && (
        <StickyUserRank
          currentUser={currentUser}
          nextRankUser={nextRankUser}
          totalCount={totalCount}
          onScrollToMe={handleScrollToMe}
          onOpenRewardsModal={() => setIsRewardsModalOpen(true)}
        />
      )}

      {/* ── MODALS ── */}
      <SeasonRewardsModal
        isOpen={isRewardsModalOpen}
        onClose={() => setIsRewardsModalOpen(false)}
        season={activeSeason}
        userRank={currentUser?.rank || 42}
      />

      <UserRankDetailModal
        user={selectedUser}
        isOpen={!!selectedUser}
        onClose={() => setSelectedUser(null)}
      />

      {flyingPlaneUser && (() => {
        const rank = flyingPlaneUser.rank || 99;
        const theme =
          rank === 1
            ? { accent: '#F59E0B', fold: '#FEF3C7', badge: 'TOP 1 • QUÁN QUÂN' }
            : rank === 2
              ? { accent: '#00B8DD', fold: '#E0F7FA', badge: 'TOP 2 • Á QUÂN' }
              : rank === 3
                ? { accent: '#64748B', fold: '#F1F5F9', badge: 'TOP 3 • HẠNG 3' }
                : { accent: '#6366F1', fold: '#EEF2FF', badge: `HẠNG #${rank}` };

        return (
          <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden flex items-center justify-center">
            <style>{`
              @keyframes leaderboardPlaneFly {
                0% { transform: translateX(80vw) translateY(20px) scale(0.85); opacity: 0; }
                45% { transform: translateX(0) translateY(0) scale(1); opacity: 1; }
                75% { transform: translateX(0) translateY(0) scale(1.03); opacity: 1; }
                100% { transform: translateX(0) scaleX(1.25) scaleY(1.4); opacity: 0; }
              }
            `}</style>
            <div
              className="flex items-center"
              style={{ animation: 'leaderboardPlaneFly 1.4s cubic-bezier(0.22, 1, 0.36, 1) forwards' }}
            >
              <svg
                width="680"
                height="240"
                viewBox="0 0 680 240"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="drop-shadow-xl"
              >
                {/* Main wings (notebook paper) */}
                <polygon points="10,120 650,20 590,115" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
                <polygon points="10,120 650,220 590,125" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
                {/* Notebook ruled lines */}
                <line x1="140" y1="98" x2="610" y2="42" stroke="#E2E8F0" strokeWidth="1.2" />
                <line x1="180" y1="106" x2="600" y2="68" stroke="#E2E8F0" strokeWidth="1.2" />
                <line x1="140" y1="142" x2="610" y2="198" stroke="#E2E8F0" strokeWidth="1.2" />
                <line x1="180" y1="134" x2="600" y2="172" stroke="#E2E8F0" strokeWidth="1.2" />
                {/* Center fold */}
                <polygon points="10,120 590,115 570,120 590,125" fill={theme.fold} stroke="#0F172A" strokeWidth="2" />
                {/* Colored nose tip */}
                <polygon points="10,120 75,110 68,120 75,130" fill={theme.accent} />
                {/* Dashed trail */}
                <line x1="590" y1="120" x2="680" y2="120" stroke={theme.accent} strokeWidth="3" strokeDasharray="8 6" />
                {/* Rank & Student Name */}
                <text x="380" y="92" fill={theme.accent} fontSize="13" fontWeight="800" fontFamily="sans-serif">
                  {theme.badge}
                </text>
                <text x="360" y="156" fill="#334155" fontSize="13" fontWeight="700" fontFamily="sans-serif">
                  {flyingPlaneUser.fullName || (flyingPlaneUser as any).name || 'Học sinh'} • +{flyingPlaneUser.points.toLocaleString('vi-VN')} Ngọc
                </text>
              </svg>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
