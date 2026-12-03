'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ForumActionMenuItem {
  id: string;
  label: string;
  description?: string;
  icon: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
  active?: boolean;
  disabled?: boolean;
  dividerBefore?: boolean;
}

export interface ForumActionMenuProps {
  items: ForumActionMenuItem[];
  ariaLabel?: string;
  buttonSize?: 'sm' | 'md';
  className?: string;
}

/**
 * Menu 3 chấm (⋯) kiểu Facebook với Popover nổi (render qua Portal để không bao giờ bị cắt bởi overflow-hidden).
 * Hỗ trợ đóng khi click ra ngoài, nhấn Escape, hoặc cuộn trang.
 */
export function ForumActionMenu({
  items,
  ariaLabel = 'Tùy chọn',
  buttonSize = 'md',
  className,
}: ForumActionMenuProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [position, setPosition] = React.useState<{
    top: number;
    left: number;
    caretRight: number;
    openUpward: boolean;
  } | null>(null);

  const buttonRef = React.useRef<HTMLButtonElement | null>(null);
  const menuRef = React.useRef<HTMLDivElement | null>(null);

  const visibleItems = React.useMemo(
    () => items.filter((item) => Boolean(item)),
    [items]
  );

  const updatePosition = React.useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const menuWidth = 248;
    const estimatedHeight = visibleItems.length * 46 + 24;
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const margin = 12;

    let left = rect.right - menuWidth;
    if (left < margin) left = margin;
    if (left + menuWidth > viewportW - margin) {
      left = Math.max(margin, viewportW - menuWidth - margin);
    }

    const spaceBelow = viewportH - rect.bottom;
    const openUpward = spaceBelow < estimatedHeight + 16 && rect.top > estimatedHeight + 16;

    const top = openUpward
      ? Math.max(margin, rect.top - estimatedHeight - 8)
      : Math.min(viewportH - estimatedHeight - margin, rect.bottom + 8);

    const btnCenterX = rect.left + rect.width / 2;
    const caretRight = Math.max(12, Math.min(menuWidth - 20, left + menuWidth - btnCenterX - 6));

    setPosition({ top, left, caretRight, openUpward });
  }, [visibleItems.length]);

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isOpen) {
      updatePosition();
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  React.useEffect(() => {
    if (!isOpen) return;

    updatePosition();

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (buttonRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setIsOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    const handleScrollOrResize = () => {
      setIsOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown, true);
    document.addEventListener('touchstart', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown, true);
      document.removeEventListener('touchstart', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [isOpen, updatePosition]);

  if (visibleItems.length === 0) return null;

  return (
    <div className={cn('relative inline-flex shrink-0', className)}>
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        title={ariaLabel}
        className={cn(
          'rounded-full flex items-center justify-center transition-colors cursor-pointer select-none',
          buttonSize === 'sm' ? 'w-7 h-7' : 'w-8 h-8',
          isOpen
            ? 'bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white'
            : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-100'
        )}
      >
        <MoreHorizontal className={buttonSize === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} />
      </button>

      {isOpen &&
        position &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: position.top,
              left: position.left,
              width: 248,
            }}
            className="z-[120] rounded-2xl bg-white dark:bg-[#242526] border border-slate-200/90 dark:border-slate-700/80 shadow-[0_12px_32px_rgba(15,23,42,0.18)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.55)] p-1.5 animate-in fade-in zoom-in-95 duration-150"
          >
            {/* Mũi tên nhỏ hướng lên nút 3 chấm giống Facebook */}
            {!position.openUpward && (
              <div
                style={{ right: position.caretRight }}
                className="absolute -top-1.5 w-3 h-3 rotate-45 bg-white dark:bg-[#242526] border-l border-t border-slate-200/90 dark:border-slate-700/80"
              />
            )}

            <div className="relative z-10 flex flex-col gap-0.5">
              {visibleItems.map((item, idx) => (
                <React.Fragment key={item.id}>
                  {item.dividerBefore && idx > 0 && (
                    <div className="my-1 mx-2 border-t border-slate-200/80 dark:border-slate-700/80" />
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (item.disabled) return;
                      setIsOpen(false);
                      item.onClick();
                    }}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-[13px] font-semibold transition-colors cursor-pointer',
                      item.disabled && 'opacity-45 cursor-not-allowed',
                      item.danger
                        ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                        : item.active
                        ? 'text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30'
                        : 'text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10'
                    )}
                  >
                    <span
                      className={cn(
                        'w-5 h-5 flex items-center justify-center shrink-0',
                        item.danger
                          ? 'text-rose-500 dark:text-rose-400'
                          : item.active
                          ? 'text-amber-500 dark:text-amber-400'
                          : 'text-slate-600 dark:text-slate-300'
                      )}
                    >
                      {item.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block leading-tight">{item.label}</span>
                      {item.description && (
                        <span className="block text-[11px] font-normal text-slate-400 dark:text-slate-400 mt-0.5 leading-snug">
                          {item.description}
                        </span>
                      )}
                    </div>
                  </button>
                </React.Fragment>
              ))}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
