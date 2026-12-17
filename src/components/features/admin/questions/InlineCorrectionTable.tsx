'use client';

import * as React from 'react';
import { Question, DifficultyLevel } from '@/types/exam';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Pagination } from '@/components/ui/pagination';
import { MathFormulaToolbar } from '@/components/features/admin/questions/MathFormulaToolbar';
import { MathRenderer } from '@/components/ui/math-renderer';
import {
  CheckCircle2,
  AlertTriangle,
  Save,
  Check,
  RotateCcw,
  Pencil,
  ImageIcon,
  UploadCloud,
  Trash2,
  X,
  Copy,
  ShieldAlert,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  DuplicateAwareQuestion,
  DuplicateResolutionAction,
  recomputeDuplicateStates,
} from '@/services/parsers/question-duplicate-checker';

type ParsedQuestionItem = DuplicateAwareQuestion;

interface InlineCorrectionTableProps {
  initialQuestions: ParsedQuestionItem[];
  onSaveToBank: (
    validQuestions: Question[],
    resolutions?: Record<
      string,
      { action: DuplicateResolutionAction; existingQuestionId?: string }
    >,
  ) => void;
  onReset: () => void;
}

export function InlineCorrectionTable({
  initialQuestions,
  onSaveToBank,
  onReset,
}: InlineCorrectionTableProps) {
  const [questions, setQuestions] = React.useState<ParsedQuestionItem[]>(() =>
    recomputeDuplicateStates(initialQuestions),
  );
  const [filterMode, setFilterMode] = React.useState<
    'ALL' | 'ERROR' | 'CONFLICT' | 'DUPLICATE' | 'VALID'
  >('ALL');
  const [currentPage, setCurrentPage] = React.useState(1);
  const [editingQuestion, setEditingQuestion] = React.useState<ParsedQuestionItem | null>(null);
  const [questionToDelete, setQuestionToDelete] = React.useState<ParsedQuestionItem | null>(null);

  const ITEMS_PER_PAGE = 10;

  React.useEffect(() => {
    setQuestions(recomputeDuplicateStates(initialQuestions));
    setCurrentPage(1);
  }, [initialQuestions]);

  const handleToggleAnswer = (qIndex: number, aIndex: number) => {
    setQuestions((prev) => {
      const updated = [...prev];
      const targetQ = { ...updated[qIndex] };
      if (!targetQ.answers) return prev;

      const newAnswers = targetQ.answers.map((ans, idx) => {
        if (targetQ.type === 'SINGLE_CHOICE') {
          return { ...ans, is_answer: idx === aIndex };
        } else {
          return idx === aIndex ? { ...ans, is_answer: !ans.is_answer } : ans;
        }
      });

      targetQ.answers = newAnswers;

      const hasCorrect = newAnswers.some((a) => a.is_answer);
      if (hasCorrect && targetQ.hasError && targetQ.errorReason?.includes('đáp án')) {
        targetQ.hasError = false;
        targetQ.errorReason = undefined;
      }

      updated[qIndex] = targetQ;
      return recomputeDuplicateStates(updated);
    });
    toast.success('Đã cập nhật đáp án đúng!');
  };

  const handleChangeDifficulty = (qIndex: number, diff: DifficultyLevel) => {
    setQuestions((prev) => {
      const updated = [...prev];
      updated[qIndex] = { ...updated[qIndex], difficulty: diff };
      return updated;
    });
  };

  const handleEditContent = (qIndex: number, newContent: string) => {
    setQuestions((prev) => {
      const updated = [...prev];
      const targetQ = { ...updated[qIndex], content: newContent };
      if (
        newContent.trim().length > 0 &&
        targetQ.hasError &&
        targetQ.errorReason?.includes('nội dung')
      ) {
        targetQ.hasError = false;
        targetQ.errorReason = undefined;
      }
      updated[qIndex] = targetQ;
      return recomputeDuplicateStates(updated);
    });
  };

  // Gắn ảnh nhanh cho một câu hỏi
  const handleAttachImage = (qIndex: number, imageBase64OrUrl: string | null) => {
    setQuestions((prev) => {
      const updated = [...prev];
      updated[qIndex] = { ...updated[qIndex], image_url: imageBase64OrUrl || undefined };
      return updated;
    });
    if (imageBase64OrUrl) {
      toast.success('Đã cập nhật hình ảnh minh họa cho câu hỏi!');
    } else {
      toast.info('Đã gỡ ảnh minh họa!');
    }
  };

  // Mở modal sửa chi tiết
  const handleOpenEditModal = (q: ParsedQuestionItem) => {
    setEditingQuestion(JSON.parse(JSON.stringify(q)));
  };

  // Lưu câu hỏi từ modal sửa chi tiết
  const handleSaveModalEdit = () => {
    if (!editingQuestion) return;

    if (!editingQuestion.content.trim()) {
      toast.error('Nội dung câu hỏi không được để trống!');
      return;
    }

    const originalIdx = questions.findIndex((item) => item.id === editingQuestion.id);
    if (originalIdx === -1) return;

    const updatedQ = { ...editingQuestion };
    // Kiểm tra xem lỗi đã được giải quyết chưa theo từng dạng câu hỏi
    const hasCorrect = updatedQ.answers?.some((a) => a.is_answer);
    const hasContent = updatedQ.content.trim().length > 0;
    let isValid = false;

    if (hasContent) {
      if (updatedQ.type === 'GROUP_QUESTIONS') {
        isValid = true;
      } else if (updatedQ.type === 'FILL_BLANK') {
        isValid = Boolean(updatedQ.shortAnswerCorrect?.trim() || hasCorrect);
      } else if (updatedQ.type === 'MATCHING') {
        isValid = Boolean((updatedQ.matching_pairs && updatedQ.matching_pairs.length >= 2) || hasCorrect);
      } else if (updatedQ.type === 'ORDERING') {
        isValid = Boolean((updatedQ.ordering_items && updatedQ.ordering_items.length >= 2) || hasCorrect);
      } else if (updatedQ.type === 'CLOZE_DROPDOWN') {
        isValid = Boolean((updatedQ.cloze_blanks && updatedQ.cloze_blanks.length > 0) || updatedQ.content.includes('[') || hasCorrect);
      } else {
        isValid = Boolean(hasCorrect);
      }
    }

    if (isValid) {
      updatedQ.hasError = false;
      updatedQ.errorReason = undefined;
    }

    setQuestions((prev) => {
      const list = [...prev];
      list[originalIdx] = updatedQ;
      return recomputeDuplicateStates(list);
    });

    setEditingQuestion(null);
    toast.success(`Đã lưu thay đổi cho câu #${updatedQ.originalIndex}!`);
  };

  // Xác nhận loại bỏ câu hỏi
  const handleConfirmDeleteQuestion = () => {
    if (!questionToDelete) return;
    const targetId = questionToDelete.id;
    const targetIdx = questionToDelete.originalIndex;

    setQuestions((prev) => recomputeDuplicateStates(prev.filter((item) => item.id !== targetId)));
    setQuestionToDelete(null);
    toast.success(`Đã loại bỏ câu #${targetIdx} khỏi danh sách import!`);
  };

  const handleSetDuplicateResolution = (qIndex: number, action: DuplicateResolutionAction) => {
    setQuestions((prev) => {
      const updated = [...prev];
      updated[qIndex] = { ...updated[qIndex], duplicateResolution: action };
      return updated;
    });
  };

  const handleSkipAllDuplicates = () => {
    setQuestions((prev) =>
      prev.map((q) =>
        q.duplicateStatus === 'EXACT_DUPLICATE' || q.duplicateStatus === 'NEAR_DUPLICATE'
          ? { ...q, duplicateResolution: 'SKIP' }
          : q,
      ),
    );
    toast.success('Đã đánh dấu bỏ qua toàn bộ câu hỏi trùng & gần trùng!');
  };

  const totalCount = questions.length;
  const errorCount = questions.filter((q) => q.hasError).length;
  const conflictCount = questions.filter((q) => q.duplicateStatus === 'CONFLICT_ANSWER').length;
  const unresolvedConflictCount = questions.filter(
    (q) => q.duplicateStatus === 'CONFLICT_ANSWER' && !q.duplicateResolution,
  ).length;
  const duplicateCount = questions.filter(
    (q) => q.duplicateStatus === 'EXACT_DUPLICATE' || q.duplicateStatus === 'NEAR_DUPLICATE',
  ).length;
  const validCount = totalCount - errorCount;
  const effectiveSaveCount = questions.filter(
    (q) => !q.hasError && q.duplicateResolution !== 'SKIP',
  ).length;

  const handleFilterModeChange = (
    mode: 'ALL' | 'ERROR' | 'CONFLICT' | 'DUPLICATE' | 'VALID',
  ) => {
    setFilterMode(mode);
    setCurrentPage(1);
  };

  const filteredQuestions = questions.filter((q) => {
    if (filterMode === 'ERROR') return q.hasError;
    if (filterMode === 'CONFLICT') return q.duplicateStatus === 'CONFLICT_ANSWER';
    if (filterMode === 'DUPLICATE')
      return q.duplicateStatus === 'EXACT_DUPLICATE' || q.duplicateStatus === 'NEAR_DUPLICATE';
    if (filterMode === 'VALID') return !q.hasError;
    return true;
  });

  const totalPages = Math.ceil(filteredQuestions.length / ITEMS_PER_PAGE);
  const paginatedQuestions = filteredQuestions.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handleSave = () => {
    const validOnly = questions.filter((q) => !q.hasError);
    if (validOnly.length === 0) {
      toast.error('Chưa có câu hỏi hợp lệ nào để lưu!');
      return;
    }
    if (unresolvedConflictCount > 0) {
      setFilterMode('CONFLICT');
      setCurrentPage(1);
      toast.error(
        `Còn ${unresolvedConflictCount} câu xung đột đáp án chưa chọn hướng xử lý (Bỏ qua / Ghi đè / Giữ cả hai)!`,
      );
      return;
    }

    const questionsToSave = validOnly.filter((q) => q.duplicateResolution !== 'SKIP');
    if (questionsToSave.length === 0) {
      toast.info('Tất cả câu hỏi hợp lệ đều đang chọn Bỏ qua do trùng lặp.');
      return;
    }

    const resolutions: Record<
      string,
      { action: DuplicateResolutionAction; existingQuestionId?: string }
    > = {};
    for (const q of questionsToSave) {
      if (q.duplicateResolution) {
        resolutions[String(q.id)] = {
          action: q.duplicateResolution,
          existingQuestionId: q.existingMatch?.id,
        };
      }
    }

    onSaveToBank(questionsToSave, resolutions);
  };

  return (
    <div className="space-y-4">
      {/* Thanh công cụ thống kê & Bộ lọc */}
      <Card className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={filterMode === 'ALL' ? 'default' : 'outline'}
            onClick={() => handleFilterModeChange('ALL')}
            className={`text-xs ${
              filterMode === 'ALL'
                ? 'bg-primary text-white'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            Tất cả ({totalCount})
          </Button>
          <Button
            size="sm"
            variant={filterMode === 'ERROR' ? 'destructive' : 'outline'}
            onClick={() => handleFilterModeChange('ERROR')}
            className="text-xs gap-1.5"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Cần sửa ({errorCount})
          </Button>
          {conflictCount > 0 && (
            <Button
              size="sm"
              variant={filterMode === 'CONFLICT' ? 'destructive' : 'outline'}
              onClick={() => handleFilterModeChange('CONFLICT')}
              className={`text-xs gap-1.5 ${
                filterMode === 'CONFLICT'
                  ? 'bg-rose-600 text-white'
                  : 'text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              Xung đột đáp án ({conflictCount})
            </Button>
          )}
          {duplicateCount > 0 && (
            <Button
              size="sm"
              variant={filterMode === 'DUPLICATE' ? 'default' : 'outline'}
              onClick={() => handleFilterModeChange('DUPLICATE')}
              className={`text-xs gap-1.5 ${
                filterMode === 'DUPLICATE'
                  ? 'bg-amber-600 text-white'
                  : 'text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40'
              }`}
            >
              <Copy className="w-3.5 h-3.5" />
              Trùng lặp ({duplicateCount})
            </Button>
          )}
          <Button
            size="sm"
            variant={filterMode === 'VALID' ? 'default' : 'outline'}
            onClick={() => handleFilterModeChange('VALID')}
            className={`text-xs gap-1.5 ${
              filterMode === 'VALID'
                ? 'bg-emerald-600 text-white'
                : 'text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Hợp lệ ({validCount})
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
          {duplicateCount > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleSkipAllDuplicates}
              className="text-xs gap-1 border-amber-300 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40"
            >
              <Copy className="w-3.5 h-3.5" />
              Bỏ qua câu trùng ({duplicateCount})
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={onReset}
            className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 text-xs gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Nhập file khác
          </Button>

          <Button
            size="sm"
            onClick={handleSave}
            disabled={validCount === 0}
            className="bg-primary hover:bg-primary/90 text-white font-semibold text-xs gap-2 shadow-xs"
          >
            <Save className="w-4 h-4" />
            Lưu vào Ngân Hàng ({effectiveSaveCount} câu)
          </Button>
        </div>
      </Card>

      {/* Danh sách các câu hỏi đã parse */}
      <div className="space-y-3">
        {paginatedQuestions.map((q) => {
          const originalIdx = questions.findIndex((item) => item.id === q.id);
          const isConflict = q.duplicateStatus === 'CONFLICT_ANSWER';
          const isExactDup = q.duplicateStatus === 'EXACT_DUPLICATE';
          const isNearDup = q.duplicateStatus === 'NEAR_DUPLICATE';
          const simPct = q.similarityScore ?? q.existingMatch?.similarityScore;
          const sourceLabel =
            q.duplicateSource === 'BOTH'
              ? 'DB & trong file'
              : q.duplicateSource === 'DB'
                ? 'Đã có trong DB'
                : 'Trùng trong file';

          return (
            <Card
              key={q.id}
              className={`p-5 transition-all shadow-xs ${
                q.hasError || isConflict
                  ? 'bg-rose-50/40 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800 ring-1 ring-rose-200 dark:ring-rose-900'
                  : isExactDup || isNearDup
                    ? 'bg-amber-50/30 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800'
                    : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800'
              }`}
            >
              {/* Header câu hỏi: Trạng thái Hợp lệ/Lỗi ở bên trái nhận diện, Nút Bỏ câu ở ngoài cùng bên phải */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800 mb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-sm text-slate-900 dark:text-white">
                    Câu #{q.originalIndex}
                  </span>

                  {/* Trạng thái lỗi / Hợp lệ: Đặt ngay cạnh số thứ tự câu hỏi */}
                  {q.hasError ? (
                    <Badge className="bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800 text-[11px] gap-1 font-semibold">
                      <AlertTriangle className="w-3 h-3 text-red-600 dark:text-red-400" />
                      {q.errorReason || 'Có lỗi định dạng'}
                    </Badge>
                  ) : (
                    <Badge className="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 text-[11px] gap-1 font-semibold">
                      <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                      Hợp lệ
                    </Badge>
                  )}

                  {isConflict && (
                    <Badge className="bg-rose-600 text-white border-rose-700 text-[11px] gap-1 font-semibold">
                      <ShieldAlert className="w-3 h-3" />
                      Xung đột đáp án ({sourceLabel})
                    </Badge>
                  )}

                  {isExactDup && (
                    <Badge className="bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800 text-[11px] gap-1 font-semibold">
                      <Copy className="w-3 h-3" />
                      Trùng lặp ({sourceLabel})
                    </Badge>
                  )}

                  {isNearDup && (
                    <Badge className="bg-orange-100 dark:bg-orange-950/70 text-orange-800 dark:text-orange-300 border-orange-300 dark:border-orange-800 text-[11px] gap-1 font-semibold">
                      <Copy className="w-3 h-3" />
                      Gần trùng {simPct ? `${simPct}%` : ''} ({sourceLabel})
                    </Badge>
                  )}

                  {q.answerSource === 'AI_SOLVED' && (
                    <Badge className="bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300 border-sky-300 dark:border-sky-800 text-[10.5px] font-semibold">
                      AI tự giải
                    </Badge>
                  )}

                  {q.needsImageReview && (
                    <Badge
                      title={q.imageNote || 'Câu hỏi có thể tham chiếu hình vẽ hoặc đồ thị trong đề PDF'}
                      className="bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 border-orange-300 dark:border-orange-800 text-[10.5px] gap-1 font-semibold"
                    >
                      <ImageIcon className="w-3 h-3" />
                      Cần kiểm tra ảnh
                    </Badge>
                  )}

                  {q.latexWarnings && q.latexWarnings.length > 0 && (
                    <Badge
                      title={q.latexWarnings.join(' | ')}
                      className="bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800 text-[10.5px] gap-1 font-semibold"
                    >
                      <AlertTriangle className="w-3 h-3" />
                      Kiểm tra LaTeX ({q.latexWarnings.length})
                    </Badge>
                  )}

                  {q.duplicateResolution === 'SKIP' && (
                    <Badge variant="outline" className="text-[10px] text-slate-500 border-slate-300">
                      Sẽ bỏ qua khi lưu
                    </Badge>
                  )}
                  {q.duplicateResolution === 'OVERWRITE' && (
                    <Badge className="bg-sky-100 text-sky-800 border-sky-300 text-[10px]">
                      Sẽ ghi đè câu cũ
                    </Badge>
                  )}

                  <Badge
                    variant="outline"
                    className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 font-medium"
                  >
                    {q.type}
                  </Badge>
                  <Badge
                    variant="outline"
                    className="text-[10px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 font-medium"
                  >
                    {q.chapter || 'Chương chung'}
                  </Badge>
                  {q.groupCode && (
                    <Badge
                      variant="outline"
                      className="text-[10px] text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/50 border-purple-200 dark:border-purple-800 font-semibold"
                    >
                      Nhóm: {q.groupCode}
                    </Badge>
                  )}
                </div>

                {/* Nhóm nút hành động: Nút Bỏ câu nằm ngoài cùng bên phải */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {/* Selector Độ khó nhanh */}
                  <select
                    value={q.difficulty || 'UNDERSTANDING'}
                    onChange={(e) =>
                      handleChangeDifficulty(originalIdx, e.target.value as DifficultyLevel)
                    }
                    className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs rounded-lg px-2.5 py-1 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-primary font-medium"
                  >
                    <option value="RECOGNITION">Nhận biết</option>
                    <option value="UNDERSTANDING">Thông hiểu</option>
                    <option value="APPLICATION">Vận dụng</option>
                    <option value="ADVANCED_APPLICATION">Vận dụng cao</option>
                  </select>

                  {/* Nút sửa chi tiết (Mở Modal Soạn Thảo Đầy Đủ) */}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleOpenEditModal(q)}
                    className="h-7 text-xs px-2.5 gap-1 border-slate-200 dark:border-slate-700 hover:border-primary hover:text-primary font-medium bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                  >
                    <Pencil className="w-3 h-3" />
                    Sửa chi tiết
                  </Button>

                  {/* Nút loại bỏ câu hỏi (Nằm ngoài cùng bên phải) */}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setQuestionToDelete(q)}
                    className="h-7 px-2.5 text-xs text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 gap-1 border border-rose-100 dark:border-rose-900/50 hover:border-rose-200 dark:hover:border-rose-800 transition-colors"
                    title="Bỏ câu hỏi này khỏi danh sách import"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Bỏ câu</span>
                  </Button>
                </div>
              </div>

              {/* Cảnh báo & Hướng xử lý Trùng lặp / Gần trùng / Xung đột đáp án */}
              {(isConflict || isExactDup || isNearDup) && q.existingMatch && (
                <div
                  className={`p-3 rounded-xl border text-xs mb-3 space-y-2 ${
                    isConflict
                      ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800'
                      : 'bg-amber-50/70 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold flex items-center gap-1.5 text-slate-900 dark:text-slate-100">
                      {isConflict ? (
                        <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                      ) : (
                        <Copy className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      )}
                      <span>
                        {isConflict
                          ? 'Phát hiện câu hỏi giống nhau nhưng KHÁC ĐÁP ÁN — vui lòng chọn hướng xử lý:'
                          : isNearDup
                            ? `Phát hiện câu hỏi gần trùng ${simPct ? `(${simPct}%)` : ''} với kho (${sourceLabel}) — vui lòng đối chiếu:`
                            : `Câu hỏi trùng khớp nội dung và đáp án (${sourceLabel}):`}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {q.existingMatch.id
                        ? `DB ID: ${q.existingMatch.id}`
                        : q.existingMatch.batchIndex
                          ? `Trùng với Câu #${q.existingMatch.batchIndex} trong file`
                          : ''}
                    </span>
                  </div>

                  {isNearDup && q.existingMatch.existingContent && (
                    <div className="p-2.5 rounded-lg bg-white/90 dark:bg-slate-900 border border-amber-200 dark:border-amber-900 space-y-1">
                      <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400 block">
                        Nội dung câu gốc đang có trong kho ({q.existingMatch.answerSummary}):
                      </span>
                      <div className="text-slate-700 dark:text-slate-200 text-[11.5px] leading-relaxed">
                        <MathRenderer content={q.existingMatch.existingContent} />
                      </div>
                    </div>
                  )}

                  {isConflict && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="p-2 rounded-lg bg-white/90 dark:bg-slate-900 border border-rose-200 dark:border-rose-900">
                        <span className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">
                          Đáp án đã lưu ({q.existingMatch.id ? 'PostgreSQL' : `Câu #${q.existingMatch.batchIndex}`})
                        </span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 break-words">
                          {q.existingMatch.answerSummary}
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-white/90 dark:bg-slate-900 border border-rose-200 dark:border-rose-900">
                        <span className="text-[10px] font-bold uppercase text-rose-600 block mb-0.5">
                          Đáp án của câu đang nhập
                        </span>
                        <span className="font-semibold text-rose-700 dark:text-rose-300 break-words">
                          {q.incomingAnswerSummary || '(Chưa xác định)'}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <Button
                      type="button"
                      size="sm"
                      variant={q.duplicateResolution === 'SKIP' ? 'default' : 'outline'}
                      onClick={() => handleSetDuplicateResolution(originalIdx, 'SKIP')}
                      className={`h-7 text-[11px] px-2.5 ${
                        q.duplicateResolution === 'SKIP'
                          ? 'bg-slate-800 text-white'
                          : 'bg-white dark:bg-slate-900'
                      }`}
                    >
                      Bỏ qua câu mới
                    </Button>
                    {q.existingMatch.id && (
                      <Button
                        type="button"
                        size="sm"
                        variant={q.duplicateResolution === 'OVERWRITE' ? 'default' : 'outline'}
                        onClick={() => handleSetDuplicateResolution(originalIdx, 'OVERWRITE')}
                        className={`h-7 text-[11px] px-2.5 ${
                          q.duplicateResolution === 'OVERWRITE'
                            ? 'bg-sky-600 text-white'
                            : 'bg-white dark:bg-slate-900 border-sky-300 text-sky-700 dark:text-sky-300'
                        }`}
                      >
                        Ghi đè câu cũ trong DB
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant={q.duplicateResolution === 'KEEP_BOTH' ? 'default' : 'outline'}
                      onClick={() => handleSetDuplicateResolution(originalIdx, 'KEEP_BOTH')}
                      className={`h-7 text-[11px] px-2.5 ${
                        q.duplicateResolution === 'KEEP_BOTH'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white dark:bg-slate-900'
                      }`}
                    >
                      Vẫn giữ cả hai
                    </Button>
                  </div>
                </div>
              )}

              {/* Ngữ liệu đọc hiểu đính kèm nếu là câu con của chùm câu */}
              {q.passage_content && q.type !== 'GROUP_QUESTIONS' && (
                <div className="p-2.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/80 text-xs mb-3 space-y-1">
                  <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                    <span>📖 Ngữ liệu dùng chung ({q.groupCode ? `Nhóm ${q.groupCode}` : 'Chùm câu'}):</span>
                  </span>
                  <p className="line-clamp-2 text-slate-700 dark:text-slate-300 text-[11px] italic leading-relaxed">
                    &ldquo;{q.passage_content}&rdquo;
                  </p>
                </div>
              )}

              {/* Nội dung câu hỏi (Hiển thị render KaTeX và input sửa nhanh) */}
              <div className="space-y-1.5 mb-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Nội dung câu hỏi:
                  </label>
                  <span className="text-[10px] text-slate-400">
                    Click &ldquo;Sửa chi tiết&rdquo; để dùng thanh công thức Toán và tải ảnh
                  </span>
                </div>
                <Input
                  value={q.content}
                  onChange={(e) => handleEditContent(originalIdx, e.target.value)}
                  className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-xs focus:border-primary font-sans"
                />

                {/* Render KaTeX công thức toán ngay trên thẻ câu hỏi */}
                {q.content.includes('$') && (
                  <div className="p-2.5 rounded-lg bg-slate-50/80 dark:bg-slate-950/80 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200">
                    <span className="text-[10px] font-bold text-slate-400 block mb-0.5">
                      Hiển thị công thức:
                    </span>
                    <MathRenderer content={q.content} />
                  </div>
                )}
              </div>

              {/* Hình ảnh minh họa (nếu có hoặc nút thêm ảnh nhanh) */}
              <div className="mb-3">
                {q.image_url ? (
                  <div className="flex items-center gap-3 p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl w-fit">
                    <img
                      src={q.image_url}
                      alt={`Minh họa câu #${q.originalIndex}`}
                      className="max-h-24 rounded-lg border border-slate-200 dark:border-slate-800 object-contain bg-white dark:bg-slate-900"
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleAttachImage(originalIdx, null)}
                      className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 h-7 px-2 gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      Gỡ ảnh
                    </Button>
                  </div>
                ) : (
                  <label className="cursor-pointer inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-primary transition-colors py-1 shrink-0">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === 'string') {
                              handleAttachImage(originalIdx, reader.result);
                            }
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                    <ImageIcon className="w-3.5 h-3.5 text-slate-400" />
                    <span className="whitespace-nowrap">+ Thêm ảnh minh họa cho câu này</span>
                  </label>
                )}
              </div>

              {/* Hiển thị chi tiết theo từng loại câu hỏi */}
              {q.type === 'FILL_BLANK' ? (
                <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs flex items-center justify-between">
                  <span className="font-bold text-emerald-900 dark:text-emerald-300">
                    🎯 Đáp số / Kết quả ngắn chuẩn:
                  </span>
                  <Badge className="bg-emerald-600 text-white font-mono text-xs px-2.5 py-1">
                    {q.shortAnswerCorrect || (q.answers && q.answers[0] && q.answers[0].content) || '(Chưa nhập)'}
                  </Badge>
                </div>
              ) : q.type === 'GROUP_QUESTIONS' ? (
                <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-300 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <span>📚 Chùm câu hỏi ngữ liệu:</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">
                    {q.sub_questions && q.sub_questions.length > 0
                      ? `Đã liên kết ${q.sub_questions.length} câu hỏi con theo nhóm này.`
                      : 'Nội dung này làm ngữ liệu chung (đoạn văn, bài đọc, đồ thị) cho các câu hỏi con.'}
                  </p>
                </div>
              ) : q.type === 'MATCHING' && q.matching_pairs && q.matching_pairs.length > 0 ? (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Các cặp ghép nối ({q.matching_pairs.length} cặp):
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.matching_pairs.map((p, pIdx) => (
                      <div key={p.id || pIdx} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{p.left_text}</span>
                        <span className="text-primary font-bold">⇄</span>
                        <span className="text-slate-600 dark:text-slate-400">{p.right_text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : q.type === 'ORDERING' && q.ordering_items && q.ordering_items.length > 0 ? (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Thứ tự sắp xếp đúng:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {[...q.ordering_items]
                      .sort((a, b) => a.correct_order - b.correct_order)
                      .map((it, itIdx) => (
                        <Badge key={it.id || itIdx} variant="outline" className="px-3 py-1.5 text-xs gap-1.5 bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200">
                          <span className="w-4 h-4 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center">
                            {it.correct_order}
                          </span>
                          <span>{it.content}</span>
                        </Badge>
                      ))}
                  </div>
                </div>
              ) : q.type === 'CLOZE_DROPDOWN' && q.cloze_blanks && q.cloze_blanks.length > 0 ? (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Các ô đục lỗ ({q.cloze_blanks.length} ô):
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {q.cloze_blanks.map((b) => (
                      <div key={b.id} className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-xs">
                        <span className="font-bold text-sky-900 dark:text-sky-300">Ô {b.index}: </span>
                        <span className="text-emerald-700 dark:text-emerald-400 font-bold underline mr-1.5">
                          {b.correct_answer}
                        </span>
                        <span className="text-slate-500 text-[10px]">
                          (Lựa chọn: {b.options.join(', ')})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : q.answers && q.answers.length > 0 ? (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Các phương án (Click vào chữ cái để chọn/bỏ đáp án đúng):
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.answers.map((ans, aIdx) => (
                      <div
                        key={ans.id}
                        onClick={() => handleToggleAnswer(originalIdx, aIdx)}
                        className={`flex items-center gap-2.5 p-2.5 rounded-xl cursor-pointer border transition-all ${
                          ans.is_answer
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700 font-semibold shadow-xs'
                            : 'bg-slate-50 dark:bg-slate-950/80 border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-100/50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center text-xs font-bold shrink-0 ${
                            ans.is_answer
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {ans.label || String.fromCharCode(65 + aIdx)}
                        </span>
                        <div className="text-xs truncate flex-1">
                          <MathRenderer content={ans.content} inline />
                        </div>
                        {ans.is_answer && (
                          <Check className="w-3.5 h-3.5 ml-auto text-emerald-600 dark:text-emerald-400 shrink-0" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Lời giải chi tiết nếu có */}
              {q.explain && (
                <div className="mt-2.5 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800">
                  <span className="text-sky-700 dark:text-sky-400 font-semibold">Lời giải: </span>
                  <MathRenderer content={q.explain} inline />
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Phân trang: Tự động hiển thị khi số lượng câu hỏi > 10 */}
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={filteredQuestions.length}
        itemsPerPage={ITEMS_PER_PAGE}
        onPageChange={setCurrentPage}
      />

      {/* MODAL SỬA CHI TIẾT TOÀN DIỆN CÂU HỎI */}
      {editingQuestion && (
        <Dialog
          isOpen={Boolean(editingQuestion)}
          onClose={() => setEditingQuestion(null)}
          title={
            <div className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Pencil className="w-4 h-4 text-primary" />
              Chỉnh Sửa Chi Tiết - Câu #{editingQuestion.originalIndex}
            </div>
          }
          description="Chỉnh sửa nội dung, công thức KaTeX, hình ảnh minh họa, các phương án và lời giải chi tiết."
          maxWidth="4xl"
          footer={
            <div className="flex items-center justify-end gap-2 w-full">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditingQuestion(null)}
                className="text-xs border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
              >
                Hủy bỏ
              </Button>
              <Button
                size="sm"
                onClick={handleSaveModalEdit}
                className="bg-primary hover:bg-primary/90 text-white text-xs font-semibold gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                Lưu thay đổi
              </Button>
            </div>
          }
        >
          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            {/* Phân loại & Metadata */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
              <div>
                <label className="font-semibold text-slate-600 dark:text-slate-400 block mb-1">Mức độ nhận thức:</label>
                <select
                  value={editingQuestion.difficulty || 'UNDERSTANDING'}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      difficulty: e.target.value as DifficultyLevel,
                    })
                  }
                  className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-lg p-2 font-medium"
                >
                  <option value="RECOGNITION">Nhận biết</option>
                  <option value="UNDERSTANDING">Thông hiểu</option>
                  <option value="APPLICATION">Vận dụng</option>
                  <option value="ADVANCED_APPLICATION">Vận dụng cao</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-600 dark:text-slate-400 block mb-1">Chương / Chuyên đề:</label>
                <Input
                  value={editingQuestion.chapter || ''}
                  onChange={(e) =>
                    setEditingQuestion({ ...editingQuestion, chapter: e.target.value })
                  }
                  placeholder="Ví dụ: Khảo sát hàm số"
                  className="h-8.5 bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-600 dark:text-slate-400 block mb-1">Điểm số:</label>
                <Input
                  type="number"
                  step="0.05"
                  value={editingQuestion.points || 0.25}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      points: parseFloat(e.target.value) || 0.25,
                    })
                  }
                  className="h-8.5 bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-xs"
                />
              </div>
            </div>

            {/* Nội dung câu hỏi + Thanh ký tự Toán */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-900 dark:text-white">Nội dung câu hỏi:</label>
                <span className="text-[11px] text-slate-400">
                  Công thức bọc trong <code className="text-primary font-bold">$...$</code>
                </span>
              </div>

              <MathFormulaToolbar
                label="Ký tự Toán:"
                onInsert={(snippet) => {
                  setEditingQuestion((prev) =>
                    prev
                      ? {
                          ...prev,
                          content: prev.content ? `${prev.content} ${snippet}` : snippet,
                        }
                      : null
                  );
                }}
                previewContent={editingQuestion.content}
              />

              <textarea
                rows={4}
                value={editingQuestion.content}
                onChange={(e) =>
                  setEditingQuestion({ ...editingQuestion, content: e.target.value })
                }
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary focus:bg-white dark:focus:bg-slate-900 font-sans"
              />
            </div>

            {/* Hình ảnh minh họa */}
            <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-primary" />
                  Ảnh minh họa cho câu hỏi:
                </span>
                {editingQuestion.image_url && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setEditingQuestion({ ...editingQuestion, image_url: undefined })
                    }
                    className="h-6 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 px-2 gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    Xóa ảnh
                  </Button>
                )}
              </div>

              {editingQuestion.image_url ? (
                <div className="p-2 bg-white dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800 w-fit">
                  <img
                    src={editingQuestion.image_url}
                    alt="Minh họa"
                    className="max-h-40 rounded object-contain"
                  />
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <label className="cursor-pointer shrink-0">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === 'string') {
                              setEditingQuestion({
                                ...editingQuestion,
                                image_url: reader.result,
                              });
                              toast.success('Đã tải ảnh lên!');
                            }
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-2xs whitespace-nowrap shrink-0">
                      <UploadCloud className="w-3.5 h-3.5 text-primary" />
                      Tải ảnh lên từ thiết bị
                    </span>
                  </label>

                  <Input
                    placeholder="Hoặc dán URL ảnh tại đây..."
                    className="h-8.5 text-xs bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white flex-1 min-w-[200px]"
                    onBlur={(e) => {
                      const val = e.target.value.trim();
                      if (val) {
                        setEditingQuestion({
                          ...editingQuestion,
                          image_url: val,
                        });
                        toast.success('Đã gắn link ảnh!');
                      }
                    }}
                  />
                </div>
              )}
            </div>

            {/* Các phương án trả lời */}
            {editingQuestion.answers && editingQuestion.answers.length > 0 && (
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-900 dark:text-white block">
                  Các phương án trả lời (Click chữ cái để đánh dấu đáp án đúng):
                </label>
                <div className="space-y-2">
                  {editingQuestion.answers.map((ans, aIdx) => (
                    <div key={ans.id} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const nextAnswers = editingQuestion.answers!.map((a, idx) => {
                            if (editingQuestion.type === 'SINGLE_CHOICE') {
                              return { ...a, is_answer: idx === aIdx };
                            } else {
                              return idx === aIdx ? { ...a, is_answer: !a.is_answer } : a;
                            }
                          });
                          setEditingQuestion({
                            ...editingQuestion,
                            answers: nextAnswers,
                          });
                        }}
                        className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 transition-all ${
                          ans.is_answer
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {ans.label || String.fromCharCode(65 + aIdx)}
                      </button>

                      <Input
                        value={ans.content}
                        onChange={(e) => {
                          const nextAnswers = [...editingQuestion.answers!];
                          nextAnswers[aIdx] = { ...nextAnswers[aIdx], content: e.target.value };
                          setEditingQuestion({
                            ...editingQuestion,
                            answers: nextAnswers,
                          });
                        }}
                        className="h-8.5 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white flex-1 focus:bg-white dark:focus:bg-slate-900"
                        placeholder={`Nội dung phương án ${ans.label}...`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Lời giải chi tiết (Nâng cấp toàn diện với Toolbar Toán & Live Preview) */}
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-900 dark:text-white block">
                  Lời giải chi tiết:
                </label>
                <span className="text-[11px] text-slate-400">
                  Hỗ trợ công thức Toán học <code className="text-primary font-bold">$...$</code>
                </span>
              </div>

              {/* Thanh ký tự Toán cho Lời giải */}
              <MathFormulaToolbar
                label="Ký tự giải:"
                onInsert={(snippet) => {
                  setEditingQuestion((prev) =>
                    prev
                      ? {
                          ...prev,
                          explain: prev.explain ? `${prev.explain} ${snippet}` : snippet,
                        }
                      : null
                  );
                }}
                previewContent={editingQuestion.explain || ''}
              />

              <textarea
                rows={3}
                value={editingQuestion.explain || ''}
                onChange={(e) =>
                  setEditingQuestion({ ...editingQuestion, explain: e.target.value })
                }
                placeholder="Nhập hướng dẫn giải, các bước giải hoặc phương pháp chi tiết..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-primary focus:bg-white dark:focus:bg-slate-900 font-sans"
              />
            </div>
          </div>
        </Dialog>
      )}

      {/* POPUP XÁC NHẬN BỎ CÂU HỎI KHỎI DANH SÁCH IMPORT (AN TOÀN) */}
      {questionToDelete && (
        <Dialog
          isOpen={Boolean(questionToDelete)}
          onClose={() => setQuestionToDelete(null)}
          title={
            <div className="flex items-center gap-2 text-base font-bold text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
              Xác Nhận Loại Bỏ Câu Hỏi
            </div>
          }
          description="Hành động này sẽ loại bỏ câu hỏi khỏi danh sách xem trước và sẽ không lưu vào Ngân hàng câu hỏi."
          maxWidth="md"
          footer={
            <div className="flex items-center justify-end gap-2 w-full">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setQuestionToDelete(null)}
                className="text-xs border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
              >
                Hủy bỏ
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={handleConfirmDeleteQuestion}
                className="text-xs font-semibold gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Xác nhận loại bỏ
              </Button>
            </div>
          }
        >
          <div className="p-3.5 bg-rose-50/60 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-800 text-xs text-slate-700 dark:text-slate-300 space-y-2">
            <div className="font-bold text-rose-900 dark:text-rose-200 flex items-center justify-between">
              <span>Câu #{questionToDelete.originalIndex} ({questionToDelete.type})</span>
              <Badge variant="outline" className="text-[10px] bg-rose-100 dark:bg-rose-900 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800">
                {questionToDelete.chapter || 'Chương chung'}
              </Badge>
            </div>
            <div className="line-clamp-3 text-slate-600 dark:text-slate-300 italic bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-rose-100 dark:border-rose-900/50">
              &ldquo;{questionToDelete.content || '(Chưa có nội dung)'}&rdquo;
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Bạn có thể nhập lại câu này sau từ file nguồn nếu cần.
            </p>
          </div>
        </Dialog>
      )}
    </div>
  );
}
