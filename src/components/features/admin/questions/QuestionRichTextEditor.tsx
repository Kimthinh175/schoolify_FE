'use client';

import * as React from 'react';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  Quote,
  Code,
  FileCode2,
  Sigma,
  Eye,
  PencilLine,
  Columns2,
  Heading3,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { MathRenderer } from '@/components/ui/math-renderer';
import { MathFormulaToolbar } from '@/components/features/admin/questions/MathFormulaToolbar';

type EditorViewMode = 'write' | 'split' | 'preview';

interface QuestionRichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  mathToolbarLabel?: string;
  defaultMode?: EditorViewMode;
}

/**
 * Render bản xem trước hỗ trợ Markdown cơ bản (bold, italic, underline, code, list, quote)
 * kết hợp trực tiếp với MathRenderer (KaTeX) chuẩn Schoolify.
 */
function RichMathPreview({ content }: { content: string }) {
  if (!content.trim()) {
    return (
      <p className="text-xs italic text-slate-400 dark:text-slate-500">
        Chưa có nội dung để xem trước...
      </p>
    );
  }

  // Tách các khối code ```lang ... ``` trước để giữ nguyên format code SQL/Python
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed break-words">
      {segments.map((seg, segIdx) => {
        if (seg.startsWith('```') && seg.endsWith('```')) {
          const inner = seg.slice(3, -3).replace(/^[a-zA-Z0-9_-]*\n/, '');
          return (
            <pre
              key={segIdx}
              className="p-3 rounded-xl bg-slate-900 text-slate-100 text-xs font-mono overflow-x-auto border border-slate-800"
            >
              <code>{inner}</code>
            </pre>
          );
        }

        const lines = seg.split('\n');
        return (
          <div key={segIdx} className="space-y-1">
            {lines.map((line, lineIdx) => {
              const trimmed = line.trim();
              if (!trimmed) return <div key={lineIdx} className="h-1.5" />;

              if (trimmed.startsWith('### ')) {
                return (
                  <h4 key={lineIdx} className="font-bold text-sm sm:text-base text-slate-900 dark:text-white pt-1">
                    <MathRenderer inline content={trimmed.slice(4)} />
                  </h4>
                );
              }

              if (trimmed.startsWith('> ')) {
                return (
                  <blockquote
                    key={lineIdx}
                    className="pl-3 py-1 border-l-2 border-primary bg-primary/5 dark:bg-primary/10 rounded-r-lg text-slate-700 dark:text-slate-200 italic"
                  >
                    <MathRenderer inline content={trimmed.slice(2)} />
                  </blockquote>
                );
              }

              if (/^[-*•]\s+/.test(trimmed)) {
                return (
                  <div key={lineIdx} className="flex items-start gap-2 pl-1">
                    <span className="text-primary font-bold select-none">•</span>
                    <div className="flex-1">
                      <MathRenderer inline content={trimmed.replace(/^[-*•]\s+/, '')} />
                    </div>
                  </div>
                );
              }

              if (/^\d+\.\s+/.test(trimmed)) {
                const match = trimmed.match(/^(\d+\.)\s+(.*)$/);
                return (
                  <div key={lineIdx} className="flex items-start gap-2 pl-1">
                    <span className="text-primary font-bold select-none shrink-0">{match?.[1]}</span>
                    <div className="flex-1">
                      <MathRenderer inline content={match?.[2] || ''} />
                    </div>
                  </div>
                );
              }

              return (
                <div key={lineIdx}>
                  <MathRenderer inline content={line} />
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

export function QuestionRichTextEditor({
  value,
  onChange,
  placeholder = 'Nhập nội dung tại đây...',
  rows = 5,
  mathToolbarLabel = 'Chèn nhanh công thức:',
  defaultMode = 'write',
}: QuestionRichTextEditorProps) {
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);
  const [viewMode, setViewMode] = React.useState<EditorViewMode>(defaultMode);

  /** Chèn hoặc bọc cú pháp định dạng tại đúng vị trí con trỏ / vùng bôi đen */
  const applyFormat = React.useCallback(
    (prefix: string, suffix = '', defaultSample = '') => {
      const el = textareaRef.current;
      if (!el) {
        onChange(value ? `${value}${prefix}${defaultSample}${suffix}` : `${prefix}${defaultSample}${suffix}`);
        return;
      }

      const start = el.selectionStart ?? value.length;
      const end = el.selectionEnd ?? value.length;
      const selected = value.slice(start, end);
      const inner = selected || defaultSample;
      const nextValue = value.slice(0, start) + prefix + inner + suffix + value.slice(end);

      onChange(nextValue);

      requestAnimationFrame(() => {
        el.focus();
        const cursorStart = start + prefix.length;
        const cursorEnd = cursorStart + inner.length;
        el.setSelectionRange(cursorStart, cursorEnd);
      });
    },
    [value, onChange]
  );

  /** Thêm tiền tố đầu dòng cho dòng hiện tại hoặc các dòng đang bôi đen */
  const applyLinePrefix = React.useCallback(
    (prefix: string, numbered = false) => {
      const el = textareaRef.current;
      if (!el) {
        onChange(value ? `${value}\n${prefix}` : prefix);
        return;
      }

      const start = el.selectionStart ?? value.length;
      const end = el.selectionEnd ?? value.length;
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const selectedBlock = value.slice(lineStart, end) || 'Nội dung';
      const formatted = selectedBlock
        .split('\n')
        .map((line, idx) => `${numbered ? `${idx + 1}. ` : prefix}${line}`)
        .join('\n');

      const nextValue = value.slice(0, lineStart) + formatted + value.slice(end);
      onChange(nextValue);

      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(lineStart, lineStart + formatted.length);
      });
    },
    [value, onChange]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey) {
      if (e.key.toLowerCase() === 'b') {
        e.preventDefault();
        applyFormat('**', '**', 'in đậm');
      } else if (e.key.toLowerCase() === 'i') {
        e.preventDefault();
        applyFormat('*', '*', 'in nghiêng');
      } else if (e.key.toLowerCase() === 'u') {
        e.preventDefault();
        applyFormat('<u>', '</u>', 'gạch chân');
      }
    }
  };

  const wordCount = React.useMemo(() => {
    const trimmed = value.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [value]);

  const toolbarBtnClass =
    'h-7 px-2 rounded-lg inline-flex items-center justify-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-primary hover:shadow-2xs transition-all cursor-pointer';

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-hidden focus-within:border-primary/70 transition-colors">
      {/* Thanh công cụ định dạng văn bản */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 bg-slate-50/90 dark:bg-slate-900/90 border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-0.5">
          <button
            type="button"
            title="In đậm (Ctrl + B)"
            onClick={() => applyFormat('**', '**', 'in đậm')}
            className={toolbarBtnClass}
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="In nghiêng (Ctrl + I)"
            onClick={() => applyFormat('*', '*', 'in nghiêng')}
            className={toolbarBtnClass}
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Gạch chân (Ctrl + U)"
            onClick={() => applyFormat('<u>', '</u>', 'gạch chân')}
            className={toolbarBtnClass}
          >
            <Underline className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Gạch ngang"
            onClick={() => applyFormat('~~', '~~', 'gạch ngang')}
            className={toolbarBtnClass}
          >
            <Strikethrough className="w-3.5 h-3.5" />
          </button>

          <span className="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-1" />

          <button
            type="button"
            title="Tiêu đề nhỏ"
            onClick={() => applyLinePrefix('### ')}
            className={toolbarBtnClass}
          >
            <Heading3 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Danh sách gạch đầu dòng"
            onClick={() => applyLinePrefix('- ')}
            className={toolbarBtnClass}
          >
            <List className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Danh sách đánh số"
            onClick={() => applyLinePrefix('1. ', true)}
            className={toolbarBtnClass}
          >
            <ListOrdered className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Trích dẫn / Ghi chú"
            onClick={() => applyLinePrefix('> ')}
            className={toolbarBtnClass}
          >
            <Quote className="w-3.5 h-3.5" />
          </button>

          <span className="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-1" />

          <button
            type="button"
            title="Mã lệnh nội dòng (Code inline)"
            onClick={() => applyFormat('`', '`', 'SELECT * FROM users')}
            className={toolbarBtnClass}
          >
            <Code className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Khối mã nguồn (Python / SQL)"
            onClick={() => applyFormat('\n```python\n', '\n```\n', 'def solve(n):\n    return n * 2')}
            className={toolbarBtnClass}
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline text-[11px]">Code</span>
          </button>
          <button
            type="button"
            title="Công thức Toán nội dòng ($...$)"
            onClick={() => applyFormat('$', '$', 'x^2 + 1')}
            className={toolbarBtnClass}
          >
            <Sigma className="w-3.5 h-3.5 text-primary" />
            <span className="hidden sm:inline text-[11px]">Toán</span>
          </button>
        </div>

        {/* Chuyển chế độ Viết / Chia đôi / Xem trước */}
        <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setViewMode('write')}
            className={cn(
              'px-2 py-1 rounded-md inline-flex items-center gap-1 transition-all cursor-pointer',
              viewMode === 'write'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            )}
          >
            <PencilLine className="w-3 h-3" />
            <span>Viết</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('split')}
            className={cn(
              'hidden sm:inline-flex px-2 py-1 rounded-md items-center gap-1 transition-all cursor-pointer',
              viewMode === 'split'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            )}
          >
            <Columns2 className="w-3 h-3" />
            <span>Chia đôi</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('preview')}
            className={cn(
              'px-2 py-1 rounded-md inline-flex items-center gap-1 transition-all cursor-pointer',
              viewMode === 'preview'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            )}
          >
            <Eye className="w-3 h-3" />
            <span>Xem trước</span>
          </button>
        </div>
      </div>

      {/* Thanh chèn nhanh ký hiệu Toán học KaTeX */}
      <div className="px-2.5 py-2 border-b border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-950">
        <MathFormulaToolbar
          label={mathToolbarLabel}
          onInsert={(snippet) => applyFormat(snippet, '', '')}
        />
      </div>

      {/* Khu vực soạn thảo & xem trước */}
      <div
        className={cn(
          'grid grid-cols-1',
          viewMode === 'split' && 'sm:grid-cols-2 sm:divide-x divide-slate-200 dark:divide-slate-800'
        )}
      >
        {viewMode !== 'preview' && (
          <textarea
            ref={textareaRef}
            rows={rows}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="w-full p-3.5 bg-white dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none font-sans resize-y min-h-[120px]"
          />
        )}

        {viewMode !== 'write' && (
          <div className="p-3.5 bg-slate-50/60 dark:bg-slate-900/40 min-h-[120px] overflow-x-auto">
            <RichMathPreview content={value} />
          </div>
        )}
      </div>

      {/* Footer trạng thái */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-slate-50/70 dark:bg-slate-900/60 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 dark:text-slate-500">
        <span>Hỗ trợ Markdown, Code (Python/SQL) &amp; KaTeX ($...$)</span>
        <span className="tabular-nums font-medium">
          {wordCount} từ • {value.length} ký tự
        </span>
      </div>
    </div>
  );
}
