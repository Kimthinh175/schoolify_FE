'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TiaSangIcon } from '@/components/ui/point-icons';
import { PracticeHistoryList } from '@/components/features/student/PracticeHistoryList';
import { ExamPointHistoryPanel } from '@/components/features/student/ExamPointHistoryPanel';

export default function StudentExamsPage() {
  const [activeTab, setActiveTab] = React.useState<'EXAMS' | 'POINTS'>('EXAMS');

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Badge className="bg-cyan-50 text-[#007D99] dark:bg-cyan-950/60 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800 text-[10px] font-bold">
            Khảo Thí &amp; Luyện Đề
          </Badge>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Lịch Sử Luyện Thi &amp; Điểm Số
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Xem lại các đề đã luyện và theo dõi biến động Tia Sáng, Ngọc Tri Thức.
          </p>
        </div>
        <Link href="/luyen-thi" className="shrink-0">
          <Button
            className="min-h-[44px] bg-[#00B8DD] hover:bg-[#009bbd] text-white font-bold shadow-md shadow-[#00B8DD]/25 text-xs px-4 rounded-xl cursor-pointer"
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
          >
            Luyện Đề Mới Ngay
          </Button>
        </Link>
      </header>

      {/* Switcher: Lịch sử làm đề | Biến động Tia Sáng & Ngọc */}
      <div className="inline-flex p-1 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('EXAMS')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'EXAMS'
              ? 'bg-white dark:bg-slate-800 text-[#007D99] dark:text-[#00B8DD] shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Lịch Sử Làm Đề</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('POINTS')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'POINTS'
              ? 'bg-white dark:bg-slate-800 text-[#007D99] dark:text-[#00B8DD] shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <TiaSangIcon className="w-4 h-4" />
          <span>Lịch Sử Tia Sáng &amp; Ngọc</span>
        </button>
      </div>

      {activeTab === 'EXAMS' ? (
        <PracticeHistoryList showHeader={false} />
      ) : (
        <ExamPointHistoryPanel />
      )}
    </div>
  );
}
