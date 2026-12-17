'use client';

import * as React from 'react';
import {
  UploadCloud,
  FileText,
  Sparkles,
  Loader2,
  CheckCircle2,
  Sliders,
  RefreshCw,
  AlertTriangle,
  ShieldCheck,
  ImageIcon,
  Wand2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DuplicateAwareQuestion } from '@/services/parsers/question-duplicate-checker';
import { toast } from 'sonner';

export interface PdfImportSummaryReport {
  fileName: string;
  totalPages: number;
  chunksProcessed: number;
  detectedSubjectSlug: string;
  detectedSubjectName: string;
  detectedGrade: number;
  extractedCount: number;
  singleChoiceCount: number;
  trueFalseCount: number;
  shortAnswerCount: number;
  aiSolvedCount: number;
  needsImageReviewCount: number;
  latexWarningCount: number;
  filteredOutImageCount: number;
  modelUsed: string;
  summary: string;
}

interface AiPdfImportPanelProps {
  onImportComplete: (
    questions: DuplicateAwareQuestion[],
    report: PdfImportSummaryReport,
  ) => void;
}

const MAX_PDF_MB = 15;

export function AiPdfImportPanel({ onImportComplete }: AiPdfImportPanelProps) {
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [progressStep, setProgressStep] = React.useState<0 | 1 | 2 | 3>(0);

  // Tùy chọn cấu hình import PDF
  const [subject, setSubject] = React.useState<'AUTO' | 'toan-hoc' | 'tin-hoc'>('AUTO');
  const [grade, setGrade] = React.useState<'AUTO' | '10' | '11' | '12'>('AUTO');
  const [autoSolveMissingAnswers, setAutoSolveMissingAnswers] = React.useState(true);
  const [excludeImageQuestions, setExcludeImageQuestions] = React.useState(false);

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleSelectFile = (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'pdf' && file.type !== 'application/pdf') {
      toast.error('Chỉ hỗ trợ định dạng file đề thi PDF (.pdf).');
      return;
    }
    if (file.size > MAX_PDF_MB * 1024 * 1024) {
      toast.error(`File PDF vượt quá giới hạn ${MAX_PDF_MB}MB.`);
      return;
    }
    setSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleSelectFile(file);
  };

  const handleStartImport = async () => {
    if (!selectedFile) {
      toast.error('Vui lòng chọn hoặc kéo thả một file đề thi .pdf trước!');
      return;
    }

    setIsProcessing(true);
    setProgressStep(1);

    const stepTimer1 = setTimeout(() => setProgressStep(2), 2500);
    const stepTimer2 = setTimeout(() => setProgressStep(3), 12000);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('subject', subject);
      if (grade !== 'AUTO') formData.append('grade', grade);
      formData.append('autoSolveMissingAnswers', String(autoSolveMissingAnswers));
      formData.append('excludeImageQuestions', String(excludeImageQuestions));

      const res = await fetch('/api/v1/agent/pdf-import', {
        method: 'POST',
        body: formData,
      });

      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Không thể bóc tách câu hỏi từ file PDF này.');
      }

      const data = json.data || {};
      const extractedQuestions: DuplicateAwareQuestion[] = Array.isArray(data.questions)
        ? data.questions
        : [];
      const report: PdfImportSummaryReport = data.report;

      if (extractedQuestions.length === 0) {
        toast.warning('Không tìm thấy câu hỏi nào trong file PDF vừa tải lên.');
        return;
      }

      toast.success(
        `Đã bóc tách ${extractedQuestions.length} câu hỏi chuẩn LaTeX từ "${report.fileName}" (${report.totalPages} trang). Đang đối chiếu trùng lặp với kho...`,
      );
      onImportComplete(extractedQuestions, report);
    } catch (err: any) {
      toast.error(err?.message || 'Có lỗi xảy ra khi import đề thi PDF.');
    } finally {
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      setIsProcessing(false);
      setProgressStep(0);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Cột trái: Dropzone tải file PDF + Tiến trình */}
      <div className="lg:col-span-7 space-y-4">
        <Card
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => !isProcessing && fileInputRef.current?.click()}
          className={`p-8 sm:p-10 border-2 border-dashed transition-all text-center cursor-pointer ${
            isDragging
              ? 'border-[#00B8DD] bg-[#00B8DD]/5 dark:bg-[#00B8DD]/10'
              : selectedFile
                ? 'border-emerald-400 bg-emerald-50/40 dark:bg-emerald-950/20'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#00B8DD]/60'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleSelectFile(f);
              e.target.value = '';
            }}
          />

          <div className="flex flex-col items-center justify-center gap-3">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
                selectedFile
                  ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400'
                  : 'bg-[#00B8DD]/10 text-[#00B8DD]'
              }`}
            >
              {selectedFile ? (
                <FileText className="w-7 h-7" />
              ) : (
                <UploadCloud className="w-7 h-7" />
              )}
            </div>

            {selectedFile ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <span className="font-bold text-base text-slate-900 dark:text-white break-all">
                    {selectedFile.name}
                  </span>
                  <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 text-[11px]">
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Nhấn để chọn đề thi .pdf khác hoặc bấm nút bóc tách bên phải
                </p>
              </div>
            ) : (
              <div className="space-y-1.5 max-w-md">
                <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                  Kéo thả hoặc chọn file đề thi <span className="text-[#00B8DD]">.PDF</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Hỗ trợ cả đề PDF dạng chữ lẫn đề PDF scan/chụp ảnh, tự động đọc bảng đáp án cuối trang,
                  chuẩn hóa công thức Toán học sang LaTeX và kiểm tra trùng câu trong kho.
                </p>
                <div className="flex items-center justify-center gap-2 pt-2 flex-wrap">
                  <Badge variant="outline" className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    Tối đa {MAX_PDF_MB}MB · 25 trang
                  </Badge>
                  <Badge variant="outline" className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    TN 4 lựa chọn · Đúng/Sai · Trả lời ngắn
                  </Badge>
                  <Badge variant="outline" className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    Chuẩn LaTeX KaTeX
                  </Badge>
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Thanh tiến trình trực quan khi đang xử lý */}
        {isProcessing ? (
          <Card className="p-5 bg-white dark:bg-slate-900 border border-[#00B8DD]/40 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5 text-sm font-bold text-slate-900 dark:text-white">
              <Loader2 className="w-4 h-4 text-[#00B8DD] animate-spin shrink-0" />
              <span>Đang phân tích đề thi PDF bằng AI...</span>
            </div>
            <div className="space-y-2 text-xs">
              {[
                { step: 1, label: 'Đọc cấu trúc & tách lô trang PDF (giữ nguyên bảng đáp án cuối đề)' },
                { step: 2, label: 'Bóc tách câu hỏi, đáp án đúng & chuẩn hóa công thức LaTeX' },
                { step: 3, label: 'Chuẩn bị đối chiếu trùng lặp 2 tầng với kho câu hỏi PostgreSQL' },
              ].map((item) => {
                const done = progressStep > item.step;
                const active = progressStep === item.step;
                return (
                  <div
                    key={item.step}
                    className={`flex items-center gap-2 ${
                      done
                        ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                        : active
                          ? 'text-[#007D99] dark:text-[#00B8DD] font-semibold'
                          : 'text-slate-400'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : active ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <span className="w-4 h-4 rounded-full border border-slate-300 dark:border-slate-700 inline-block shrink-0" />
                    )}
                    <span>{item.label}</span>
                  </div>
                );
              })}
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                <Sparkles className="w-3.5 h-3.5 text-[#00B8DD]" />
                <span>Chuẩn LaTeX KaTeX</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Tự chuyển phân số, tích phân, căn thức, ma trận sang cú pháp LaTeX và báo lỗi nếu thiếu ngoặc.
              </p>
            </Card>
            <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Check Trùng 2 Tầng</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Phát hiện trùng tuyệt đối, gần trùng (≥85%) và xung đột đáp án ngay với kho PostgreSQL.
              </p>
            </Card>
            <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                <Wand2 className="w-3.5 h-3.5 text-amber-500" />
                <span>Bắt Đáp Án Thông Minh</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Đọc đáp án tô màu/gạch chân, ghép bảng đáp án cuối đề hoặc AI tự giải khi PDF thiếu đáp án.
              </p>
            </Card>
          </div>
        )}
      </div>

      {/* Cột phải: Cấu hình bóc tách đề PDF */}
      <Card className="lg:col-span-5 p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#00B8DD]" />
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Cấu Hình Import Đề Thi
            </h3>
          </div>
          <Badge variant="outline" className="text-[10.5px] border-[#00B8DD]/40 text-[#007D99] dark:text-[#00B8DD]">
            Gemini Native PDF
          </Badge>
        </div>

        {/* Môn học */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Môn học mục tiêu
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { value: 'AUTO', label: 'Tự nhận diện' },
              { value: 'toan-hoc', label: 'Toán Học' },
              { value: 'tin-hoc', label: 'Tin Học' },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={isProcessing}
                onClick={() => setSubject(opt.value as any)}
                className={`px-2.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  subject === opt.value
                    ? 'bg-[#00B8DD] text-white border-[#00B8DD] shadow-xs'
                    : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-[#00B8DD]/50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Khối lớp */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Khối lớp THPT
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { value: 'AUTO', label: 'Tự động' },
              { value: '10', label: 'Lớp 10' },
              { value: '11', label: 'Lớp 11' },
              { value: '12', label: 'Lớp 12' },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={isProcessing}
                onClick={() => setGrade(opt.value as any)}
                className={`px-2 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  grade === opt.value
                    ? 'bg-[#00B8DD] text-white border-[#00B8DD] shadow-xs'
                    : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-[#00B8DD]/50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tùy chọn thông minh */}
        <div className="space-y-2.5 pt-1">
          <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 cursor-pointer">
            <input
              type="checkbox"
              checked={autoSolveMissingAnswers}
              disabled={isProcessing}
              onChange={(e) => setAutoSolveMissingAnswers(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-[#00B8DD] focus:ring-[#00B8DD]"
            />
            <div className="text-xs space-y-0.5">
              <span className="font-semibold text-slate-800 dark:text-slate-100 block">
                Tự giải & viết lời giải nếu PDF thiếu đáp án
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Các câu do AI giải sẽ gắn nhãn &ldquo;AI tự giải&rdquo; để Admin soát lại trước khi lưu.
              </span>
            </div>
          </label>

          <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 cursor-pointer">
            <input
              type="checkbox"
              checked={excludeImageQuestions}
              disabled={isProcessing}
              onChange={(e) => setExcludeImageQuestions(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-[#00B8DD] focus:ring-[#00B8DD]"
            />
            <div className="text-xs space-y-0.5">
              <span className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1">
                <ImageIcon className="w-3.5 h-3.5 text-amber-500" />
                Tự động bỏ qua câu phụ thuộc hình vẽ/đồ thị
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Nếu bỏ chọn, hệ thống vẫn trích xuất và gắn cảnh báo &ldquo;Cần kiểm tra ảnh&rdquo;.
              </span>
            </div>
          </label>
        </div>

        {/* Nút bấm chính */}
        <div className="flex items-center gap-2 pt-1">
          {selectedFile && !isProcessing && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSelectedFile(null)}
              className="h-10 px-3 text-xs shrink-0"
              title="Bỏ chọn file"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </Button>
          )}
          <Button
            type="button"
            disabled={!selectedFile || isProcessing}
            onClick={handleStartImport}
            className="w-full h-10 bg-[#00B8DD] hover:bg-[#009BBF] text-white font-bold text-xs sm:text-sm gap-2 shadow-xs"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Đang bóc tách câu hỏi từ PDF...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Bóc Tách Câu Hỏi Từ Đề PDF
              </>
            )}
          </Button>
        </div>

        <div className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/60 rounded-xl p-2.5">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <span>
            Mọi câu hỏi sau khi bóc tách đều được kiểm tra trùng lặp với PostgreSQL và cho phép sửa trực tiếp trước khi lưu vào kho.
          </span>
        </div>
      </Card>
    </div>
  );
}
