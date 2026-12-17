'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Question } from '@/types/exam';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AdminFormBuilderSkeleton } from '@/components/skeletons/page-skeletons';
import {
  ArrowLeft,
  FileSpreadsheet,
  FileText,
  Sparkles,
  Cpu,
  Layers,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { QuestionImportDropzone } from '@/components/features/admin/questions/QuestionImportDropzone';
import {
  AiDocxScannerPanel,
  KnowledgeScopeReport,
  ParsedQuestionItem,
} from '@/components/features/admin/questions/AiDocxScannerPanel';
import {
  AiPdfImportPanel,
  PdfImportSummaryReport,
} from '@/components/features/admin/questions/AiPdfImportPanel';
import { InlineCorrectionTable } from '@/components/features/admin/questions/InlineCorrectionTable';
import { ImportGuidelineModal } from '@/components/features/admin/questions/ImportGuidelineModal';
import {
  DuplicateAwareQuestion,
  DuplicateCheckStatus,
  DuplicateMatchInfo,
  DuplicateResolutionAction,
  recomputeDuplicateStates,
} from '@/services/parsers/question-duplicate-checker';
import {
  downloadExcelTemplate,
  downloadWordTemplate,
} from '@/services/parsers/template-generator.service';
import { toast } from 'sonner';

function AdminQuestionsImportContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const modeParam = searchParams.get('mode');
  const initialMode: 'AI_PDF_IMPORT' | 'AI_DOCX_GENERATE' | 'RAW_IMPORT' =
    modeParam === 'raw'
      ? 'RAW_IMPORT'
      : modeParam === 'docx'
        ? 'AI_DOCX_GENERATE'
        : 'AI_PDF_IMPORT';

  const [activeTab, setActiveTab] = React.useState<
    'AI_PDF_IMPORT' | 'AI_DOCX_GENERATE' | 'RAW_IMPORT'
  >(initialMode);
  const [parsedQuestions, setParsedQuestions] = React.useState<DuplicateAwareQuestion[] | null>(null);
  const [scopeReport, setScopeReport] = React.useState<KnowledgeScopeReport | null>(null);
  const [pdfReport, setPdfReport] = React.useState<PdfImportSummaryReport | null>(null);
  const [isSavingToDb, setIsSavingToDb] = React.useState(false);
  const [isCheckingDuplicates, setIsCheckingDuplicates] = React.useState(false);

  const runDuplicateCheck = React.useCallback(async (questions: DuplicateAwareQuestion[]) => {
    const initialEvaluated = recomputeDuplicateStates(questions);
    setParsedQuestions(initialEvaluated);

    if (questions.length === 0) return;
    setIsCheckingDuplicates(true);

    try {
      const res = await fetch('/api/v1/agent/docx-check-duplicates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questions }),
      });
      if (!res.ok) return;

      const json = await res.json();
      const results = json?.data?.results;
      if (!Array.isArray(results)) return;

      const dbMatchById = new Map<
        string,
        { match: DuplicateMatchInfo; status: DuplicateCheckStatus; similarityScore?: number }
      >();
      for (const r of results) {
        if ((r.source === 'DB' || r.source === 'BOTH') && r.existingMatch) {
          dbMatchById.set(String(r.clientId), {
            match: r.existingMatch,
            status: r.status as DuplicateCheckStatus,
            similarityScore: r.similarityScore,
          });
        }
      }

      setParsedQuestions((prev) => {
        if (!prev) return prev;
        const withDb = prev.map((q) => {
          const matched = dbMatchById.get(String(q.id));
          return matched
            ? {
                ...q,
                dbMatch: matched.match,
                dbMatchStatus: matched.status,
                similarityScore: matched.similarityScore,
              }
            : q;
        });
        const evaluated = recomputeDuplicateStates(withDb);
        const conflicts = evaluated.filter((x) => x.duplicateStatus === 'CONFLICT_ANSWER').length;
        const dups = evaluated.filter((x) => x.duplicateStatus === 'EXACT_DUPLICATE').length;
        const nears = evaluated.filter((x) => x.duplicateStatus === 'NEAR_DUPLICATE').length;
        if (conflicts > 0 || dups > 0 || nears > 0) {
          const parts: string[] = [];
          if (conflicts > 0) parts.push(`${conflicts} xung đột đáp án`);
          if (dups > 0) parts.push(`${dups} trùng tuyệt đối`);
          if (nears > 0) parts.push(`${nears} gần trùng`);
          toast.warning(`Đối chiếu kho câu hỏi: phát hiện ${parts.join(', ')}.`);
        } else {
          toast.success('Đối chiếu kho PostgreSQL: 100% câu hỏi mới, không bị trùng!');
        }
        return evaluated;
      });
    } catch {
      // Nếu chưa đăng nhập hoặc offline, vẫn giữ kết quả kiểm tra trùng lặp nội bộ trong file
    } finally {
      setIsCheckingDuplicates(false);
    }
  }, []);

  const handleParsedComplete = (questions: ParsedQuestionItem[]) => {
    setScopeReport(null);
    setPdfReport(null);
    void runDuplicateCheck(questions as DuplicateAwareQuestion[]);
  };

  const handlePdfImportComplete = (
    questions: DuplicateAwareQuestion[],
    report: PdfImportSummaryReport,
  ) => {
    setScopeReport(null);
    setPdfReport(report);
    void runDuplicateCheck(questions);
  };

  const handleAiGeneratedComplete = (
    questions: ParsedQuestionItem[],
    report: KnowledgeScopeReport,
  ) => {
    setPdfReport(null);
    setScopeReport(report);
    void runDuplicateCheck(questions as DuplicateAwareQuestion[]);
  };

  const handleSaveToBank = async (
    validQuestions: Question[],
    resolutions?: Record<
      string,
      { action: DuplicateResolutionAction; existingQuestionId?: string }
    >,
  ) => {
    setIsSavingToDb(true);
    try {
      const res = await fetch('/api/v1/agent/docx-save-to-bank', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questions: validQuestions,
          subject: pdfReport?.detectedSubjectSlug || scopeReport?.detectedSubjectSlug || 'toan-hoc',
          grade: pdfReport?.detectedGrade || scopeReport?.detectedGrade || 12,
          duplicateStrategy: 'SKIP_EXACT',
          resolutions,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        const d = json.data || {};
        const inserted = Number(d.insertedCount ?? d.savedCount ?? validQuestions.length);
        const updated = Number(d.updatedCount ?? 0);
        const skipped = Number(d.skippedCount ?? 0);
        toast.success(
          `Lưu thành công: ${inserted} câu mới${updated > 0 ? `, cập nhật ${updated} câu` : ''}${skipped > 0 ? `, bỏ qua ${skipped} câu trùng` : ''}!`,
        );
        setTimeout(() => {
          router.push('/admin/questions');
        }, 1000);
      } else {
        toast.error(json?.message || 'Không thể lưu câu hỏi vào Ngân hàng PostgreSQL.');
      }
    } catch (error: any) {
      toast.error('Lỗi kết nối khi lưu câu hỏi: ' + (error?.message || 'Unknown error'));
    } finally {
      setIsSavingToDb(false);
    }
  };

  const handleReset = () => {
    setParsedQuestions(null);
    setScopeReport(null);
    setPdfReport(null);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Breadcrumb */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-1">
        <div className="max-w-2xl min-w-0">
          <Link
            href="/admin/questions"
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors mb-2 font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Quay lại Ngân hàng câu hỏi gốc
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
            <Sparkles className="w-7 h-7 text-[#00B8DD] shrink-0" />
            <span>Import Từ Đề Thi</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Tải đề thi PDF để AI bóc tách câu hỏi &amp; đáp án chuẩn LaTeX, kiểm tra trùng lặp với kho câu hỏi, hoặc quét đề Word / nhập file Excel.
          </p>
        </div>

        {/* Nút hành động nhanh (flex-wrap chống cuộn ngang) */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <ImportGuidelineModal triggerText="Hướng dẫn & File mẫu" />

          <Button
            size="sm"
            variant="outline"
            onClick={downloadExcelTemplate}
            className="border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-xs gap-1.5 shadow-xs font-medium"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Mẫu Excel (.xlsx)
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={downloadWordTemplate}
            className="border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-900/50 text-xs gap-1.5 shadow-xs font-medium"
          >
            <FileText className="w-3.5 h-3.5" />
            Mẫu Word (.docx)
          </Button>
        </div>
      </div>

      {/* Thanh chuyển đổi chế độ: Import Từ Đề Thi (.pdf) | AI Quét Đề (.docx) | Import Nguyên Bản */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 w-fit">
        <button
          type="button"
          onClick={() => {
            setActiveTab('AI_PDF_IMPORT');
            handleReset();
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'AI_PDF_IMPORT'
              ? 'bg-[#00B8DD] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <FileText className="w-4 h-4 shrink-0" />
          <span>Import Từ Đề Thi (.pdf)</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('AI_DOCX_GENERATE');
            handleReset();
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'AI_DOCX_GENERATE'
              ? 'bg-[#00B8DD] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>AI Scan Đề (.docx) &amp; Sinh Tương Tự</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('RAW_IMPORT');
            handleReset();
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'RAW_IMPORT'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4 shrink-0" />
          <span>Import Nguyên Bản (Word &amp; Excel)</span>
        </button>
      </div>

      {/* Main Content Area */}
      {!parsedQuestions ? (
        activeTab === 'AI_PDF_IMPORT' ? (
          <AiPdfImportPanel onImportComplete={handlePdfImportComplete} />
        ) : activeTab === 'AI_DOCX_GENERATE' ? (
          <AiDocxScannerPanel onGeneratedComplete={handleAiGeneratedComplete} />
        ) : (
          <div className="space-y-6">
            <QuestionImportDropzone onParsedComplete={handleParsedComplete} />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold text-xs mb-1">
                  1
                </div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">Tải File Mẫu Chuẩn</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Tải file mẫu Excel (.xlsx) hoặc Word (.docx) để xem quy chuẩn cấu trúc, cột dữ liệu và ví dụ minh họa.
                </p>
              </Card>

              <Card className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-2">
                <div className="w-8 h-8 rounded-xl bg-sky-100 dark:bg-sky-950/80 text-sky-700 dark:text-sky-300 flex items-center justify-center font-bold text-xs mb-1">
                  2
                </div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">Kéo Thả & Tiền Xử Lý</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Hệ thống tự động phát hiện gạch chân, chữ đỏ, dấu * và phân loại theo 4 cấp độ Bloom nhanh chóng.
                </p>
              </Card>

              <Card className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-2">
                <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 flex items-center justify-center font-bold text-xs mb-1">
                  3
                </div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">Sửa Lỗi Trực Tiếp (Inline)</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Không cần soạn lại từ đầu nếu có lỗi. Sửa trực tiếp trên bảng preview và lưu ngay vào kho.
                </p>
              </Card>
            </div>
          </div>
        )
      ) : (
        /* Khi đã parse hoặc AI đã sinh xong câu hỏi */
        <div className="space-y-6">
          {/* Nếu có Báo cáo Import Từ Đề Thi PDF */}
          {pdfReport && (
            <Card className="p-5 sm:p-6 bg-gradient-to-br from-cyan-50/70 via-white to-sky-50/50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/80 border border-[#00B8DD]/30 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/70 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-[#00B8DD] text-white flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-base text-slate-900 dark:text-white">
                        Kết Quả Import Từ Đề Thi: {pdfReport.fileName}
                      </h3>
                      <Badge className="bg-[#00B8DD] text-white text-xs">
                        {pdfReport.detectedSubjectName} — Khối {pdfReport.detectedGrade}
                      </Badge>
                      <Badge variant="outline" className="text-xs border-emerald-500 text-emerald-700 dark:text-emerald-300">
                        {pdfReport.extractedCount} câu / {pdfReport.totalPages} trang
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {pdfReport.summary}
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleReset}
                  className="gap-1.5 text-xs shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Import đề PDF khác
                </Button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] text-slate-500 block">TN 4 lựa chọn</span>
                  <span className="text-lg font-bold text-slate-900 dark:text-white">{pdfReport.singleChoiceCount}</span>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] text-slate-500 block">Đúng / Sai</span>
                  <span className="text-lg font-bold text-slate-900 dark:text-white">{pdfReport.trueFalseCount}</span>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] text-slate-500 block">Trả lời ngắn</span>
                  <span className="text-lg font-bold text-slate-900 dark:text-white">{pdfReport.shortAnswerCount}</span>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] text-sky-600 dark:text-sky-400 block">AI tự giải</span>
                  <span className="text-lg font-bold text-sky-700 dark:text-sky-300">{pdfReport.aiSolvedCount}</span>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] text-amber-600 dark:text-amber-400 block">Cần soát ảnh</span>
                  <span className="text-lg font-bold text-amber-700 dark:text-amber-300">{pdfReport.needsImageReviewCount}</span>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] text-rose-600 dark:text-rose-400 block">Cảnh báo LaTeX</span>
                  <span className="text-lg font-bold text-rose-700 dark:text-rose-300">{pdfReport.latexWarningCount}</span>
                </div>
              </div>
            </Card>
          )}

          {/* Nếu có Báo cáo AI Quét Phạm Vi Kiến Thức Đề Thi */}
          {scopeReport && (
            <Card className="p-5 sm:p-6 bg-gradient-to-br from-cyan-50/70 via-white to-sky-50/50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/80 border border-[#00B8DD]/30 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/70 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-[#00B8DD] text-white flex items-center justify-center shrink-0">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-base text-slate-900 dark:text-white">
                        Báo Cáo AI Quét Phạm Vi Kiến Thức Đề Thi
                      </h3>
                      <Badge className="bg-[#00B8DD] text-white text-xs">
                        {scopeReport.detectedSubjectName} — Khối {scopeReport.detectedGrade}
                      </Badge>
                      <Badge variant="outline" className="text-xs border-emerald-500 text-emerald-700 dark:text-emerald-300">
                        Đã sinh {parsedQuestions.length} câu hỏi trong phạm vi
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {scopeReport.scopeSummary}
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleReset}
                  className="gap-1.5 text-xs shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Quét đề .docx khác
                </Button>
              </div>

              {/* Danh sách chuyên đề phát hiện được */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {scopeReport.detectedTopics.map((topic, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-snug">
                        Chương {topic.chapterId}: {topic.topicName}
                      </span>
                      <Badge variant="outline" className="text-[11px] font-bold text-[#00B8DD] border-[#00B8DD]/40 shrink-0">
                        {topic.weightPercent}% đề
                      </Badge>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-[#00B8DD] rounded-full"
                        style={{ width: `${Math.min(100, topic.weightPercent)}%` }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-1 pt-0.5">
                      {topic.sampleKeywords.map((kw, kIdx) => (
                        <span
                          key={kIdx}
                          className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-medium text-slate-600 dark:text-slate-300"
                        >
                          #{kw}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#00B8DD]" />
              <span>
                {pdfReport
                  ? `Danh Sách ${parsedQuestions.length} Câu Hỏi Đã Bóc Tách Từ Đề PDF`
                  : scopeReport
                    ? `Danh Sách ${parsedQuestions.length} Câu Hỏi AI Đã Sinh Trong Phạm Vi Kiến Thức`
                    : 'Kết Quả Phân Tích & Kiểm Tra Cú Pháp'}
              </span>
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {isSavingToDb
                ? 'Đang đồng bộ câu hỏi vào PostgreSQL...'
                : isCheckingDuplicates
                  ? 'Đang đối chiếu trùng lặp & xung đột đáp án với PostgreSQL...'
                  : 'Bạn có thể chỉnh sửa đáp án đúng và nội dung ngay tại đây trước khi lưu vào Ngân hàng câu hỏi.'}
            </span>
          </div>

          <InlineCorrectionTable
            initialQuestions={parsedQuestions}
            onSaveToBank={handleSaveToBank}
            onReset={handleReset}
          />
        </div>
      )}
    </div>
  );
}

export default function AdminQuestionsImportPage() {
  return (
    <React.Suspense fallback={<AdminFormBuilderSkeleton />}>
      <AdminQuestionsImportContent />
    </React.Suspense>
  );
}
