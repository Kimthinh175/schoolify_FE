'use client';

import * as React from 'react';
import katex from 'katex';
import { normalizeMathExpression } from '@/components/ui/math-renderer';
import { cn } from '@/lib/utils';

export interface LiveKatexEditorHandle {
  insertLatex: (latex: string) => void;
  focus: () => void;
  setRawValue: (raw: string, renderAll?: boolean) => void;
}

export interface LiveKatexEditorProps {
  value: string;
  onChange: (nextRaw: string) => void;
  placeholder?: string;
  className?: string;
  onPasteImages?: (files: File[]) => void;
}

const INLINE_MATH_RE = /\$\$([^\n$][\s\S]*?)\$\$|\$([^$\n]+?)\$/g;

function createMathTokenElement(raw: string, isDisplay: boolean): HTMLSpanElement {
  const innerRaw = isDisplay ? raw.slice(2, -2).trim() : raw.slice(1, -1).trim();
  const normalized = normalizeMathExpression(innerRaw);
  const span = document.createElement('span');
  span.className = cn(
    'inline-flex items-center align-middle px-1.5 py-0.5 mx-0.5 rounded-lg',
    'bg-[#00A8CC]/10 dark:bg-[#22C3E6]/15 border border-transparent hover:border-[#00A8CC]/35',
    'cursor-text select-none transition-colors',
    isDisplay && 'flex justify-center my-1.5 px-3 py-2'
  );
  span.setAttribute('contenteditable', 'false');
  span.dataset.mathToken = '1';
  span.dataset.raw = raw;
  span.title = 'Click hoặc đưa con trỏ quay lại để sửa công thức';

  try {
    katex.render(normalized || innerRaw, span, {
      displayMode: isDisplay,
      throwOnError: false,
      strict: false,
    });
  } catch {
    span.textContent = raw;
  }

  return span;
}

function isMathTokenEl(node: Node | null): node is HTMLSpanElement {
  return (
    Boolean(node) &&
    node!.nodeType === Node.ELEMENT_NODE &&
    (node as HTMLElement).dataset?.mathToken === '1'
  );
}

function extractRawText(root: HTMLElement): string {
  const walk = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return (node.nodeValue || '').replace(/\u00A0/g, ' ');
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const el = node as HTMLElement;
    if (el.dataset?.mathToken === '1') {
      return el.dataset.raw || '';
    }
    if (el.tagName === 'BR') return '\n';
    let out = '';
    el.childNodes.forEach((child) => {
      out += walk(child);
    });
    if (el.tagName === 'DIV' || el.tagName === 'P') {
      return `\n${out}`;
    }
    return out;
  };

  let raw = '';
  root.childNodes.forEach((child, idx) => {
    const piece = walk(child);
    if (idx === 0 && piece.startsWith('\n')) raw += piece.slice(1);
    else raw += piece;
  });
  return raw;
}

export const LiveKatexEditor = React.forwardRef<LiveKatexEditorHandle, LiveKatexEditorProps>(
  function LiveKatexEditor({ value, onChange, placeholder, className, onPasteImages }, ref) {
    const editorRef = React.useRef<HTMLDivElement | null>(null);
    const isComposingRef = React.useRef(false);
    const savedRangeRef = React.useRef<Range | null>(null);
    const lastEmittedRef = React.useRef<string>('');

    const setCaret = React.useCallback((node: Node, offset: number) => {
      const sel = window.getSelection();
      if (!sel) return;
      const range = document.createRange();
      const max =
        node.nodeType === Node.TEXT_NODE
          ? (node.nodeValue || '').length
          : node.childNodes.length;
      range.setStart(node, Math.max(0, Math.min(offset, max)));
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
      savedRangeRef.current = range.cloneRange();
    }, []);

    const emitChange = React.useCallback(() => {
      const el = editorRef.current;
      if (!el) return;
      const raw = extractRawText(el);
      lastEmittedRef.current = raw;
      onChange(raw);
    }, [onChange]);

    const syncLiveMath = React.useCallback(
      (forceAll = false) => {
        const el = editorRef.current;
        if (!el || isComposingRef.current) return;

        if (el.innerHTML === '<br>') {
          el.innerHTML = '';
          return;
        }

        const sel = window.getSelection();
        let caretNode: Node | null = null;
        let caretOffset = 0;
        if (
          !forceAll &&
          sel &&
          sel.rangeCount > 0 &&
          sel.isCollapsed &&
          el.contains(sel.anchorNode)
        ) {
          caretNode = sel.anchorNode;
          caretOffset = sel.anchorOffset;
        }

        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
          acceptNode(node) {
            const parentEl = node.parentElement;
            if (parentEl && parentEl.closest('[data-math-token="1"]')) {
              return NodeFilter.FILTER_REJECT;
            }
            return node.nodeValue && node.nodeValue.includes('$')
              ? NodeFilter.FILTER_ACCEPT
              : NodeFilter.FILTER_SKIP;
          },
        });

        const textNodes: Text[] = [];
        let curNode: Node | null;
        while ((curNode = walker.nextNode())) {
          textNodes.push(curNode as Text);
        }

        for (const textNode of textNodes) {
          const text = textNode.nodeValue || '';
          INLINE_MATH_RE.lastIndex = 0;
          const matches: Array<{
            start: number;
            end: number;
            raw: string;
            isDisplay: boolean;
          }> = [];
          let m: RegExpExecArray | null;
          while ((m = INLINE_MATH_RE.exec(text)) !== null) {
            const raw = m[0];
            const isDisplay = raw.startsWith('$$');
            const inner = (m[1] ?? m[2] ?? '').trim();
            if (!inner) continue;
            matches.push({ start: m.index, end: m.index + raw.length, raw, isDisplay });
          }
          if (matches.length === 0) continue;

          const isCaretHere = caretNode === textNode;
          const toCollapse = matches.filter((item) => {
            if (forceAll || !isCaretHere) return true;
            // Giữ nguyên chuỗi gốc khi con trỏ nằm trong hoặc chạm vào [start, end]
            return caretOffset < item.start || caretOffset > item.end;
          });
          if (toCollapse.length === 0) continue;

          const frag = document.createDocumentFragment();
          let cursor = 0;
          let newCaretNode: Node | null = null;
          let newCaretOffset = 0;

          for (const item of toCollapse) {
            if (item.start > cursor) {
              const beforeNode = document.createTextNode(text.slice(cursor, item.start));
              frag.appendChild(beforeNode);
              if (isCaretHere && caretOffset >= cursor && caretOffset <= item.start) {
                newCaretNode = beforeNode;
                newCaretOffset = caretOffset - cursor;
              }
            }
            frag.appendChild(createMathTokenElement(item.raw, item.isDisplay));
            cursor = item.end;
          }

          const afterNode = document.createTextNode(text.slice(cursor));
          frag.appendChild(afterNode);
          if (isCaretHere && !newCaretNode && caretOffset >= cursor) {
            newCaretNode = afterNode;
            newCaretOffset = caretOffset - cursor;
          }

          textNode.parentNode?.replaceChild(frag, textNode);
          if (newCaretNode) {
            setCaret(newCaretNode, newCaretOffset);
          }
        }
      },
      [setCaret]
    );

    const unwrapMathToken = React.useCallback(
      (
        token: HTMLSpanElement,
        entryPos: 'inside-end' | 'inside-start' | 'end' | 'start' = 'inside-end'
      ) => {
        const el = editorRef.current;
        const parent = token.parentNode;
        if (!el || !parent) return;

        const raw = token.dataset.raw || '';
        const delimLen = raw.startsWith('$$') ? 2 : 1;

        const prev =
          token.previousSibling && token.previousSibling.nodeType === Node.TEXT_NODE
            ? (token.previousSibling as Text)
            : null;
        const next =
          token.nextSibling && token.nextSibling.nodeType === Node.TEXT_NODE
            ? (token.nextSibling as Text)
            : null;
        const prevText = prev ? prev.nodeValue || '' : '';
        const nextText = next ? next.nodeValue || '' : '';

        const merged = document.createTextNode(prevText + raw + nextText);
        parent.insertBefore(merged, prev || token);
        if (prev) parent.removeChild(prev);
        if (next) parent.removeChild(next);
        parent.removeChild(token);

        let targetOffset = prevText.length + raw.length - delimLen;
        if (entryPos === 'inside-start') targetOffset = prevText.length + delimLen;
        else if (entryPos === 'end') targetOffset = prevText.length + raw.length;
        else if (entryPos === 'start') targetOffset = prevText.length;

        el.focus();
        setCaret(merged, targetOffset);
      },
      [setCaret]
    );

    const getAdjacentMathToken = React.useCallback(
      (direction: 'left' | 'right'): HTMLSpanElement | null => {
        const el = editorRef.current;
        const sel = window.getSelection();
        if (!el || !sel || sel.rangeCount === 0 || !sel.isCollapsed) return null;
        const { anchorNode, anchorOffset } = sel;
        if (!anchorNode || !el.contains(anchorNode)) return null;

        if (anchorNode.nodeType === Node.TEXT_NODE) {
          if (direction === 'left' && anchorOffset === 0) {
            let cur = anchorNode.previousSibling;
            while (cur && cur.nodeType === Node.TEXT_NODE && cur.nodeValue === '') {
              cur = cur.previousSibling;
            }
            if (isMathTokenEl(cur)) return cur;
          }
          if (direction === 'right' && anchorOffset === (anchorNode.nodeValue || '').length) {
            let cur = anchorNode.nextSibling;
            while (cur && cur.nodeType === Node.TEXT_NODE && cur.nodeValue === '') {
              cur = cur.nextSibling;
            }
            if (isMathTokenEl(cur)) return cur;
          }
        } else if (anchorNode.nodeType === Node.ELEMENT_NODE) {
          if (direction === 'left' && anchorOffset > 0) {
            let idx = anchorOffset - 1;
            while (
              idx >= 0 &&
              anchorNode.childNodes[idx]?.nodeType === Node.TEXT_NODE &&
              anchorNode.childNodes[idx]?.nodeValue === ''
            ) {
              idx--;
            }
            const prev = idx >= 0 ? anchorNode.childNodes[idx] : null;
            if (isMathTokenEl(prev)) return prev;
          }
          if (direction === 'right' && anchorOffset < anchorNode.childNodes.length) {
            let idx = anchorOffset;
            while (
              idx < anchorNode.childNodes.length &&
              anchorNode.childNodes[idx]?.nodeType === Node.TEXT_NODE &&
              anchorNode.childNodes[idx]?.nodeValue === ''
            ) {
              idx++;
            }
            const next = idx < anchorNode.childNodes.length ? anchorNode.childNodes[idx] : null;
            if (isMathTokenEl(next)) return next;
          }
        }
        return null;
      },
      []
    );

    const setRawValue = React.useCallback(
      (raw: string, renderAll = true) => {
        const el = editorRef.current;
        if (!el) return;
        lastEmittedRef.current = raw;
        el.innerHTML = '';
        if (raw) {
          const lines = raw.split('\n');
          lines.forEach((line, idx) => {
            if (idx > 0) el.appendChild(document.createElement('br'));
            if (line) el.appendChild(document.createTextNode(line));
          });
          if (renderAll) {
            syncLiveMath(true);
          }
        }
        savedRangeRef.current = null;
      },
      [syncLiveMath]
    );

    // Sync external value changes (e.g. reset / opening modal for editing)
    React.useEffect(() => {
      if (value !== lastEmittedRef.current) {
        setRawValue(value, true);
      }
    }, [value, setRawValue]);

    const insertLatex = React.useCallback(
      (latex: string) => {
        const el = editorRef.current;
        if (!el) return;
        el.focus();

        const sel = window.getSelection();
        if (!sel) return;
        if (savedRangeRef.current && el.contains(savedRangeRef.current.startContainer)) {
          sel.removeAllRanges();
          sel.addRange(savedRangeRef.current);
        } else if (sel.rangeCount === 0 || !el.contains(sel.anchorNode)) {
          const range = document.createRange();
          range.selectNodeContents(el);
          range.collapse(false);
          sel.removeAllRanges();
          sel.addRange(range);
        }

        const range = sel.getRangeAt(0);
        range.deleteContents();

        let prefix = '';
        if (range.startContainer.nodeType === Node.TEXT_NODE && range.startOffset > 0) {
          const ch = (range.startContainer.nodeValue || '')[range.startOffset - 1];
          if (ch && !/\s/.test(ch)) prefix = ' ';
        }
        const insertedText = prefix + latex.trim();
        const node = document.createTextNode(insertedText);
        range.insertNode(node);

        const prev =
          node.previousSibling && node.previousSibling.nodeType === Node.TEXT_NODE
            ? (node.previousSibling as Text)
            : null;
        const next =
          node.nextSibling && node.nextSibling.nodeType === Node.TEXT_NODE
            ? (node.nextSibling as Text)
            : null;
        const prevLen = prev ? (prev.nodeValue || '').length : 0;
        const merged = document.createTextNode(
          (prev ? prev.nodeValue || '' : '') + insertedText + (next ? next.nodeValue || '' : '')
        );
        const parent = node.parentNode;
        if (parent) {
          parent.insertBefore(merged, prev || node);
          if (prev) parent.removeChild(prev);
          if (next) parent.removeChild(next);
          parent.removeChild(node);
          setCaret(merged, prevLen + insertedText.length);
        }

        syncLiveMath(false);
        emitChange();
      },
      [setCaret, syncLiveMath, emitChange]
    );

    React.useImperativeHandle(
      ref,
      () => ({
        insertLatex,
        focus: () => editorRef.current?.focus(),
        setRawValue,
      }),
      [insertLatex, setRawValue]
    );

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'ArrowLeft' || e.key === 'Backspace') {
        const leftToken = getAdjacentMathToken('left');
        if (leftToken) {
          e.preventDefault();
          unwrapMathToken(leftToken, e.key === 'Backspace' ? 'end' : 'inside-end');
          return;
        }
      } else if (e.key === 'ArrowRight' || e.key === 'Delete') {
        const rightToken = getAdjacentMathToken('right');
        if (rightToken) {
          e.preventDefault();
          unwrapMathToken(rightToken, e.key === 'Delete' ? 'start' : 'inside-start');
          return;
        }
      }
    };

    const handleKeyUp = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (
        ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Enter', ' '].includes(
          e.key
        )
      ) {
        syncLiveMath(false);
      }
      const el = editorRef.current;
      const sel = window.getSelection();
      if (el && sel && sel.rangeCount > 0 && el.contains(sel.anchorNode)) {
        savedRangeRef.current = sel.getRangeAt(0).cloneRange();
      }
    };

    const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement | null;
      const token = target?.closest('[data-math-token="1"]') as HTMLSpanElement | null;
      if (token && editorRef.current?.contains(token)) {
        e.preventDefault();
        unwrapMathToken(token, 'inside-end');
      }
    };

    const handleMouseUp = () => {
      window.setTimeout(() => {
        syncLiveMath(false);
        const el = editorRef.current;
        const sel = window.getSelection();
        if (el && sel && sel.rangeCount > 0 && el.contains(sel.anchorNode)) {
          savedRangeRef.current = sel.getRangeAt(0).cloneRange();
        }
      }, 0);
    };

    const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
      const items = e.clipboardData?.items;
      if (items && onPasteImages) {
        const imageFiles: File[] = [];
        for (let i = 0; i < items.length; i++) {
          if (items[i].type.startsWith('image/')) {
            const file = items[i].getAsFile();
            if (file) imageFiles.push(file);
          }
        }
        if (imageFiles.length > 0) {
          e.preventDefault();
          onPasteImages(imageFiles);
          return;
        }
      }

      e.preventDefault();
      const plain = e.clipboardData.getData('text/plain');
      if (!plain) return;
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0) return;
      const range = sel.getRangeAt(0);
      range.deleteContents();
      const tn = document.createTextNode(plain);
      range.insertNode(tn);
      setCaret(tn, plain.length);
      syncLiveMath(false);
      emitChange();
    };

    return (
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        spellCheck={false}
        role="textbox"
        aria-multiline="true"
        data-placeholder={
          placeholder ||
          'Chia sẻ câu chuyện, kinh nghiệm hoặc câu hỏi của bạn... (gõ $...$ rồi bấm dấu cách để hiện công thức)'
        }
        onCompositionStart={() => {
          isComposingRef.current = true;
        }}
        onCompositionEnd={() => {
          isComposingRef.current = false;
          syncLiveMath(false);
          emitChange();
        }}
        onInput={() => {
          syncLiveMath(false);
          emitChange();
        }}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onBlur={() => {
          syncLiveMath(true);
          emitChange();
        }}
        onPaste={handlePaste}
        className={cn(
          'w-full min-h-[144px] max-h-[320px] overflow-y-auto px-3.5 py-3 rounded-xl',
          'border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-[#17202E]',
          'text-sm leading-7 text-[#1D2B3A] dark:text-[#F2EEE6] whitespace-pre-wrap break-words outline-none',
          'focus:border-[#00A8CC] focus:ring-2 focus:ring-[#00A8CC]/20 transition-all',
          'empty:before:content-[attr(data-placeholder)] empty:before:text-[#727E8C] dark:empty:before:text-slate-500 empty:before:pointer-events-none',
          className
        )}
      />
    );
  }
);
