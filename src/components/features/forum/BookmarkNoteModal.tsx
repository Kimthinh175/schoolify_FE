'use client';

import * as React from 'react';
import { StickyNote, Lock, Trash2, CheckCircle2 } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { forumService } from '@/services/forum.service';
import { toast } from 'sonner';

export interface BookmarkNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  postId: string;
  postTitle: string;
  initialNote?: string;
  onSaved: (postId: string, note: string | null) => void;
}

const QUICK_NOTE_CHIPS = [
  'Ôn lại trước thi',
  'Dạng bài hay nhầm',
  'Công thức cần nhớ',
  'Hỏi thêm thầy cô',
];

const MAX_NOTE_LENGTH = 300;

export function BookmarkNoteModal({
  isOpen,
  onClose,
  postId,
  postTitle,
  initialNote = '',
  onSaved,
}: BookmarkNoteModalProps) {
  const [note, setNote] = React.useState(initialNote);
  const [isSaving, setIsSaving] = React.useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setNote(initialNote || '');
    }
  }, [isOpen, initialNote, postId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postId) return;
    setIsSaving(true);
    const trimmed = note.trim().slice(0, MAX_NOTE_LENGTH);
    const res = await forumService.updateBookmarkNote(postId, trimmed);
    setIsSaving(false);

    if (!res.ok) {
      toast.error(res.message || 'Không thể lưu ghi chú cá nhân.');
      return;
    }

    toast.success(
      trimmed
        ? 'Đã lưu ghi chú cá nhân cho bài viết!'
        : 'Đã xóa ghi chú cá nhân.'
    );
    onSaved(postId, trimmed || null);
    onClose();
  };

  const handleClearNote = async () => {
    if (!postId) return;
    setIsSaving(true);
    const res = await forumService.updateBookmarkNote(postId, '');
    setIsSaving(false);

    if (!res.ok) {
      toast.error(res.message || 'Không thể xóa ghi chú cá nhân.');
      return;
    }

    toast.success('Đã xóa ghi chú cá nhân.');
    onSaved(postId, null);
    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="md"
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#00B8DD]/15 text-[#007D99] dark:text-[#5CE1FF] flex items-center justify-center">
            <StickyNote className="w-4 h-4" />
          </div>
          <div>
            <span className="text-base font-black text-slate-900 dark:text-white">
              Ghi Chú Cá Nhân
            </span>
          </div>
        </div>
      }
    >
      <form onSubmit={handleSave} className="space-y-4 py-1 px-0.5 text-xs">
        {/* Quyền riêng tư */}
        <div className="flex items-start gap-2 p-2.5 rounded-xl bg-[#00B8DD]/[0.07] dark:bg-[#00B8DD]/10 border border-[#00B8DD]/25 text-slate-700 dark:text-slate-200">
          <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#007D99] dark:text-[#5CE1FF]" />
          <p className="text-[11px] leading-relaxed">
            Ghi chú và trạng thái lưu bài này là <strong className="text-[#007D99] dark:text-[#5CE1FF]">riêng tư của tài khoản bạn</strong> — người dùng khác sẽ không nhìn thấy.
          </p>
        </div>

        {/* Bài viết đang ghi chú */}
        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
          <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 block mb-0.5">
            Bài viết được lưu
          </span>
          <p className="text-xs font-bold text-slate-800 dark:text-slate-200 line-clamp-2">
            {postTitle}
          </p>
        </div>

        {/* Ô nhập ghi chú */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="font-bold text-slate-700 dark:text-slate-300">
              Nội dung ghi chú ôn tập
            </label>
            <span className="text-[11px] text-slate-400 tabular-nums">
              {note.length}/{MAX_NOTE_LENGTH}
            </span>
          </div>
          <textarea
            rows={3}
            maxLength={MAX_NOTE_LENGTH}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="VD: Ôn lại bước biến đổi cô lập tham số m trước kỳ thi giữa kỳ..."
            className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#00B8DD] focus:ring-2 focus:ring-[#00B8DD]/40 transition-colors resize-none"
          />
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {QUICK_NOTE_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() =>
                  setNote((prev) =>
                    prev.trim()
                      ? `${prev.trim()} • ${chip}`.slice(0, MAX_NOTE_LENGTH)
                      : chip
                  )
                }
                className="px-2 py-1 rounded-lg text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-[#00B8DD]/15 hover:text-[#007D99] dark:hover:text-[#5CE1FF] transition-colors cursor-pointer"
              >
                + {chip}
              </button>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          {initialNote ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isSaving}
              onClick={handleClearNote}
              leftIcon={<Trash2 className="w-3.5 h-3.5" />}
              className="rounded-xl text-xs font-bold text-rose-600 border-rose-200 hover:bg-rose-50 dark:border-rose-900/60 dark:hover:bg-rose-950/30"
            >
              Xóa ghi chú
            </Button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onClose}
              className="rounded-xl text-xs font-bold border-slate-300 dark:border-slate-700"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              size="sm"
              isLoading={isSaving}
              leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
              className="rounded-xl text-xs font-bold bg-[#00B8DD] hover:bg-[#009bbd] text-white px-4 shadow-sm"
            >
              Lưu ghi chú
            </Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
