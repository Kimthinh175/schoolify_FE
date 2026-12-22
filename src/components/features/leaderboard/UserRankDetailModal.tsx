'use client';

import * as React from 'react';
import {
  Trophy,
  Flame,
  Award,
  X,
} from 'lucide-react';
import { LeaderboardUser } from '@/types/leaderboard';
import { SUBJECT_DISPLAY_LABELS } from '@/services/leaderboard.service';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { NgocIcon } from '@/components/ui/point-icons';

interface UserRankDetailModalProps {
  user: LeaderboardUser | null;
  isOpen: boolean;
  onClose: () => void;
}

export function UserRankDetailModal({
  user,
  isOpen,
  onClose,
}: UserRankDetailModalProps) {
  if (!user || !isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <style>{`
        @keyframes notebookOpen {
          0% { transform: scaleX(0.25) rotateY(30deg); opacity: 0; }
          100% { transform: scaleX(1) rotateY(0deg); opacity: 1; }
        }
      `}</style>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl min-h-[55vh] max-h-[82vh] flex flex-col rounded-2xl border-[3px] border-slate-800 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden origin-center"
        style={{ animation: 'notebookOpen 0.5s cubic-bezier(0.22, 1, 0.36, 1) forwards' }}
      >
        {/* Header sách */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900">
          <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <Trophy className="w-5 h-5 text-amber-500" />
            <span>Hồ Sơ Thành Tích Học Tập</span>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} className="h-8 w-8 p-0 rounded-full">
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 flex-1 overflow-y-auto">
          {/* Trang phải: Thành tích nhận thưởng & Lịch sử */}
          <div className="p-4 sm:p-5 space-y-3.5 md:order-2 bg-[repeating-linear-gradient(to_bottom,transparent,transparent_27px,#e2e8f0_28px)] dark:bg-[repeating-linear-gradient(to_bottom,transparent,transparent_27px,#1e293b_28px)] md:shadow-[inset_12px_0_18px_-14px_rgba(15,23,42,0.22)]">
            <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>Thành tích nhận thưởng</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="secondary" className="text-[11px] bg-white/90 dark:bg-slate-900">
                  🏅 {user.badgeTitle}
                </Badge>
                <Badge variant="secondary" className="text-[11px] bg-white/90 dark:bg-slate-900">
                  🏆 Hạng #{user.rank} BXH
                </Badge>
                <Badge variant="secondary" className="text-[11px] bg-white/90 dark:bg-slate-900">
                  🔥 Chuỗi {user.streakDays} ngày
                </Badge>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 space-y-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                Lịch sử nhận thưởng & hoạt động
              </span>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-200/60 dark:border-slate-700/60">
                  <span className="text-slate-600 dark:text-slate-300">
                    Hoàn thành {user.quizzesCompleted} bài luyện đề ({SUBJECT_DISPLAY_LABELS[user.primarySubject] || user.primarySubject})
                  </span>
                  <span className="font-bold text-[#00B8DD] shrink-0">
                    +{user.points.toLocaleString('vi-VN')} EXP
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 py-1 border-b border-slate-200/60 dark:border-slate-700/60">
                  <span className="text-slate-600 dark:text-slate-300">
                    Tích lũy Ngọc Tri Thức từ bảng xếp hạng
                  </span>
                  <span className="font-bold text-amber-600 dark:text-amber-400 shrink-0">
                    +{user.gems} 💎
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 py-1">
                  <span className="text-slate-600 dark:text-slate-300">
                    Tỷ lệ trả lời chính xác đạt {user.correctRate}%
                  </span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                    Đạt chuẩn
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Trang trái: Thông tin học viên & Tổng EXP / Tỷ lệ */}
          <div className="p-4 sm:p-5 flex flex-col justify-start space-y-3.5 md:order-1 bg-[repeating-linear-gradient(to_bottom,transparent,transparent_27px,#e2e8f0_28px)] dark:bg-[repeating-linear-gradient(to_bottom,transparent,transparent_27px,#1e293b_28px)] md:border-r-2 md:border-slate-300 dark:md:border-slate-700 md:shadow-[inset_-12px_0_18px_-14px_rgba(15,23,42,0.22)]">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center gap-3.5">
                <div className="relative shrink-0">
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="w-12 h-12 rounded-full object-cover border-2 border-[#00B8DD]"
                  />
                  <span className="absolute -bottom-1 -right-1 bg-[#00B8DD] text-white font-bold text-[10px] px-1.5 py-0.5 rounded-full border-2 border-white dark:border-slate-900">
                    #{user.rank}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                      {user.name}
                    </h3>
                    {user.isCurrentUser && (
                      <Badge variant="primary" className="text-[10px] py-0 px-1.5 font-semibold">
                        Bạn
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {user.className} • {user.schoolName}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <Badge variant="secondary" className="text-[10px] font-semibold inline-flex items-center gap-1">
                      <Award className="w-3 h-3 text-[#00B8DD]" />
                      {user.badgeTitle}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
          <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 text-center">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Tổng EXP</span>
            <p className="text-lg font-black text-[#00B8DD] mt-0.5">
              {user.points.toLocaleString('vi-VN')}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 text-center">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Chuỗi Học</span>
            <p className="text-lg font-black text-orange-500 mt-0.5 flex items-center justify-center gap-1">
              <Flame className="w-4 h-4 fill-orange-500" />
              {user.streakDays} ngày
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 text-center">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Tỷ Lệ Đúng</span>
            <p className="text-lg font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
              {user.correctRate}%
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 text-center">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Số Dư Ngọc</span>
            <p className="text-lg font-bold text-[#007D99] dark:text-[#00B8DD] mt-0.5 inline-flex items-center justify-center gap-1 tabular-nums">
              {user.gems}
              <NgocIcon className="w-4 h-4" />
            </p>
          </div>
        </div>

        {/* Learning details */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Môn sở trường:</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">
              {SUBJECT_DISPLAY_LABELS[user.primarySubject] || user.primarySubject}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Bài tập & đề thi đã giải:</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">{user.quizzesCompleted} bài</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Trạng thái xếp hạng:</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              {user.rankChange === 'UP' ? `Tăng ${user.rankChangeAmount} bậc` : user.rankChange === 'DOWN' ? `Tụt ${user.rankChangeAmount} bậc` : 'Giữ vững vị trí'}
            </span>
          </div>
        </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900">
        <Button variant="secondary" onClick={onClose} size="sm">
          Đóng sách
        </Button>
      </div>
    </div>
  );
}
