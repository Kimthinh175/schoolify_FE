'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Trophy,
  Gift,
  Award,
  Medal,
  Ticket,
  ShoppingBag,
} from 'lucide-react';
import { Season } from '@/types/leaderboard';
import { Dialog } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { NgocIcon } from '@/components/ui/point-icons';

interface SeasonRewardsModalProps {
  isOpen: boolean;
  onClose: () => void;
  season: Season;
  userRank?: number;
}

export function SeasonRewardsModal({
  isOpen,
  onClose,
  season,
  userRank = 42,
}: SeasonRewardsModalProps) {
  // Find which tier user currently belongs to
  const userCurrentTier = season.rewards.find(
    (t) => userRank >= t.minRank && userRank <= t.maxRank
  );

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="2xl"
      title={
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Cơ Cấu Phần Thưởng Mùa Giải
            </h3>
            <p className="text-xs font-normal text-slate-500">
              {season.name} ({season.code})
            </p>
          </div>
        </div>
      }
    >
      <div className="space-y-4 my-2 max-h-[70vh] overflow-y-auto pr-1">
        {/* User Current Tier Projection Banner */}
        <div className="p-4 rounded-2xl bg-[#00B8DD]/[0.05] dark:bg-[#00B8DD]/10 border border-[#00B8DD]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[#007D99] dark:text-[#00B8DD]">
              Phần thưởng dự kiến của bạn (Hạng #{userRank})
            </span>
            <div className="flex items-center gap-2.5 mt-1.5">
              <div className="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 border border-[#00B8DD]/25 flex items-center justify-center shrink-0">
                <Gift className="w-4 h-4 text-[#00B8DD]" />
              </div>
              <div>
                <p className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                  {userCurrentTier ? userCurrentTier.tierRank : 'Chứng nhận tham gia'}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1 flex-wrap">
                  <span>Nhận</span>
                  <strong className="text-[#007D99] dark:text-[#00B8DD] inline-flex items-center gap-1">
                    {userCurrentTier?.gemReward || 100}
                    <NgocIcon className="w-3.5 h-3.5" />
                    Ngọc
                  </strong>
                  <span>• {userCurrentTier?.badgeName || 'Huy hiệu thành viên'}</span>
                </p>
              </div>
            </div>
          </div>
          <Badge variant="secondary" className="self-start sm:self-center font-semibold px-3 py-1">
            Chốt giải ngày 25/12
          </Badge>
        </div>

        {/* Tiers List */}
        <div className="space-y-2.5">
          {season.rewards.map((tier, idx) => {
            const isFirst = idx === 0;
            const isUserTier = userCurrentTier?.id === tier.id;

            return (
              <div
                key={tier.id}
                className={cn(
                  'p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3',
                  isUserTier
                    ? 'border-[#00B8DD] bg-[#00B8DD]/5 dark:bg-[#00B8DD]/10 ring-2 ring-[#00B8DD]/30'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                )}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      'w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 border',
                      idx === 0
                        ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60'
                        : idx === 1
                        ? 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                        : idx === 2
                        ? 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800/60'
                        : 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                    )}
                  >
                    {idx === 0 ? (
                      <Trophy className="w-4 h-4" />
                    ) : idx <= 2 ? (
                      <Medal className="w-4 h-4" />
                    ) : (
                      `#${tier.minRank}`
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                        {tier.tierRank}
                      </h4>
                      {isUserTier && (
                        <Badge variant="primary" className="text-[10px] py-0 px-1.5 font-bold">
                          Thứ hạng của bạn
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {tier.description}
                    </p>
                    <div className="flex items-center gap-2 mt-2 flex-wrap text-[11px]">
                      <span className="font-semibold text-[#007D99] dark:text-[#00B8DD] flex items-center gap-1">
                        <NgocIcon className="w-3.5 h-3.5" />
                        +{tier.gemReward.toLocaleString('vi-VN')} Ngọc
                      </span>
                      <span>•</span>
                      <span className="text-slate-600 dark:text-slate-300 font-medium inline-flex items-center gap-1">
                        <Award className="w-3 h-3 text-slate-400" />
                        {tier.badgeName}
                      </span>
                      {tier.voucherDiscountPct && (
                        <>
                          <span>•</span>
                          <span className="text-[#007D99] dark:text-[#00B8DD] font-semibold flex items-center gap-0.5">
                            <Ticket className="w-3 h-3" /> Voucher -{tier.voucherDiscountPct}%
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Rules footer */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-500 space-y-1">
          <p className="font-bold text-slate-700 dark:text-slate-300">
            Thể lệ nhận thưởng:
          </p>
          <p>• Ngọc thưởng sẽ được tự động cộng vào tài khoản học sinh ngay khi mùa giải kết thúc và hoàn tất thẩm định đối soát.</p>
          <p>• Trường hợp nghi vấn gian lận bài thi sẽ bị trừ điểm hoặc loại khỏi danh sách trao giải.</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
        <Link href="/student/rewards" onClick={onClose}>
          <Button
            variant="outline"
            size="sm"
            className="rounded-xl text-xs font-semibold border-slate-200 dark:border-slate-700 hover:border-[#00B8DD] hover:text-[#00B8DD] gap-1.5 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#00B8DD]" />
            Đến Cửa Hàng Đổi Quà
          </Button>
        </Link>
        <Button variant="secondary" onClick={onClose} size="sm" className="rounded-xl cursor-pointer">
          Đóng
        </Button>
      </div>
    </Dialog>
  );
}
