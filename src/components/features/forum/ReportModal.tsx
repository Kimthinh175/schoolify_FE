'use client';

import * as React from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  AlertTriangle,
  CheckCircle2,
  Flag,
  ImagePlus,
  Info,
  Loader2,
  ShieldAlert,
  Upload,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import { forumService } from '@/services/forum.service';

export interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetType: 'POST' | 'COMMENT';
  targetId: string;
  targetTitle?: string;
  onSuccess?: (msg: string) => void;
}

interface EvidenceImageItem {
  id: string;
  file: File;
  previewUrl: string;
  name: string;
  size: number;
}

const MAX_EVIDENCE_IMAGES = 4;
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const REPORT_REASONS = [
  {
    key: 'SPAM',
    label: 'Spam / Tin rác / Quảng cáo trái phép',
    desc: 'Đăng lặp lại, chứa đường link lừa đảo, cờ bạc hoặc bán hàng không liên quan đến học tập.',
  },
  {
    key: 'OFFENSIVE_LANGUAGE',
    label: 'Ngôn từ thiếu chuẩn mực, thô tục',
    desc: 'Sử dụng từ ngữ kích động, xúc phạm người khác, chửi bậy, không tôn trọng thành viên.',
  },
  {
    key: 'MISINFORMATION',
    label: 'Nội dung giải sai kiến thức nghiêm trọng',
    desc: 'Cố tình cung cấp lời giải sai, công thức bịa đặt gây ảnh hưởng đến việc ôn thi của học sinh.',
  },
  {
    key: 'HARASSMENT',
    label: 'Quấy rối / Công kích cá nhân',
    desc: 'Đe dọa, bắt nạt, chế giễu bạn học hoặc giáo viên trong cộng đồng.',
  },
  {
    key: 'OTHER',
    label: 'Lý do khác',
    desc: 'Các hành vi vi phạm chuẩn mực văn hóa học đường khác.',
  },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh'));
    reader.readAsDataURL(file);
  });
}

async function uploadEvidenceImage(item: EvidenceImageItem): Promise<string> {
  try {
    const uploadRes = await forumService.uploadImage(item.file);
    if (uploadRes.ok && uploadRes.url) {
      return uploadRes.url;
    }
  } catch {
    // try cloudinary route fallback
  }

  try {
    const fd = new FormData();
    fd.append('file', item.file);
    const res = await fetch('/api/v1/upload/cloudinary', {
      method: 'POST',
      body: fd,
    });
    if (res.ok) {
      const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      if (typeof json?.url === 'string' && json.url) {
        return json.url;
      }
    }
  } catch {
    // fallback to dataUrl
  }

  return item.previewUrl;
}

export function ReportModal({
  isOpen,
  onClose,
  targetType,
  targetId,
  targetTitle,
  onSuccess,
}: ReportModalProps) {
  const { user: authUser } = useAuthStore();
  const [selectedReason, setSelectedReason] = React.useState<string>('SPAM');
  const [description, setDescription] = React.useState('');
  const [evidenceUrl, setEvidenceUrl] = React.useState('');
  const [evidenceImages, setEvidenceImages] = React.useState<EvidenceImageItem[]>([]);
  const [isDraggingOver, setIsDraggingOver] = React.useState(false);
  const [uploadErrorMsg, setUploadErrorMsg] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [prevIsOpen, setPrevIsOpen] = React.useState(isOpen);
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setSelectedReason('SPAM');
      setDescription('');
      setEvidenceUrl('');
      setEvidenceImages([]);
      setIsDraggingOver(false);
      setUploadErrorMsg(null);
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }

  const processFiles = async (files: FileList | File[]) => {
    setUploadErrorMsg(null);
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    const remainingSlots = MAX_EVIDENCE_IMAGES - evidenceImages.length;
    if (remainingSlots <= 0) {
      setUploadErrorMsg(`Chỉ được đính kèm tối đa ${MAX_EVIDENCE_IMAGES} ảnh bằng chứng.`);
      return;
    }

    const toAdd = fileArray.slice(0, remainingSlots);
    if (fileArray.length > remainingSlots) {
      setUploadErrorMsg(
        `Chỉ chọn được tối đa ${MAX_EVIDENCE_IMAGES} ảnh. Đã lấy ${remainingSlots} ảnh đầu tiên.`
      );
    }

    const newItems: EvidenceImageItem[] = [];
    for (const file of toAdd) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        setUploadErrorMsg(`Tệp "${file.name}" không đúng định dạng ảnh (JPG, PNG, WEBP, GIF).`);
        continue;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        setUploadErrorMsg(`Ảnh "${file.name}" vượt quá dung lượng tối đa 5MB.`);
        continue;
      }
      try {
        const previewUrl = await readFileAsDataUrl(file);
        newItems.push({
          id: `ev-img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          file,
          previewUrl,
          name: file.name,
          size: file.size,
        });
      } catch {
        setUploadErrorMsg(`Không thể đọc ảnh "${file.name}".`);
      }
    }

    if (newItems.length > 0) {
      setEvidenceImages((prev) => [...prev, ...newItems].slice(0, MAX_EVIDENCE_IMAGES));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      void processFiles(e.target.files);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingOver(false);
    if (e.dataTransfer.files) {
      void processFiles(e.dataTransfer.files);
    }
  };

  const handleRemoveImage = (id: string) => {
    setEvidenceImages((prev) => prev.filter((item) => item.id !== id));
    setUploadErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReason) {
      setErrorMsg('Vui lòng chọn một lý do vi phạm.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const uploadedUrls = await Promise.all(
        evidenceImages.map((img) => uploadEvidenceImage(img))
      );
      const manualUrl = evidenceUrl.trim();
      const allEvidenceUrls = Array.from(
        new Set([...uploadedUrls.filter(Boolean), ...(manualUrl ? [manualUrl] : [])])
      );

      const result = await forumService.createReport({
        targetType,
        targetId,
        targetTitle: targetTitle?.trim() || undefined,
        reason: selectedReason,
        description: description.trim() || undefined,
        evidenceUrls: allEvidenceUrls,
        userId: authUser?.id || 'seed-student-01',
        reporterName: authUser?.fullname || 'Học sinh Schoolify',
        reporterRole: authUser?.role || 'STUDENT',
      });

      if (!result.ok) {
        setErrorMsg(result.message || 'Không thể gửi báo cáo. Vui lòng thử lại.');
        return;
      }

      setSuccessMsg(result.message);
      if (onSuccess) onSuccess(result.message);

      setTimeout(() => {
        onClose();
      }, 1500);
    } catch {
      setErrorMsg('Có lỗi xảy ra khi gửi báo cáo. Vui lòng thử lại sau.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="lg"
      title={
        <div className="flex items-center gap-2.5 text-rose-600 dark:text-rose-400">
          <div className="w-8 h-8 rounded-xl bg-rose-500/10 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Báo cáo vi phạm quy tắc cộng đồng
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-normal mt-0.5">
              Đối tượng báo cáo:{' '}
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {targetType === 'POST' ? 'Bài hỏi / Chủ đề' : 'Bình luận / Lời giải'}
              </span>
              {targetTitle && (
                <span className="italic"> — &ldquo;{targetTitle.slice(0, 50)}...&rdquo;</span>
              )}
            </p>
          </div>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-1">
        {successMsg ? (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-sm flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <p className="font-medium leading-relaxed">{successMsg}</p>
          </div>
        ) : (
          <>
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Flag className="w-3.5 h-3.5 text-rose-500" />
                <span>Chọn lý do vi phạm chính:</span>
              </label>

              <div className="space-y-2">
                {REPORT_REASONS.map((r) => {
                  const isSelected = selectedReason === r.key;
                  return (
                    <button
                      key={r.key}
                      type="button"
                      onClick={() => setSelectedReason(r.key)}
                      className={cn(
                        'w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3 cursor-pointer',
                        isSelected
                          ? 'border-rose-500 bg-rose-50/60 dark:bg-rose-950/30 text-rose-900 dark:text-rose-100 shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900/60 text-slate-700 dark:text-slate-300'
                      )}
                    >
                      <input
                        type="radio"
                        checked={isSelected}
                        onChange={() => setSelectedReason(r.key)}
                        className="mt-1 text-rose-600 focus:ring-rose-500 cursor-pointer"
                      />
                      <div className="space-y-0.5 flex-1">
                        <div className="text-xs sm:text-sm font-semibold">{r.label}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                          {r.desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Mô tả chi tiết vi phạm (tùy chọn):
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Cung cấp thêm chi tiết để Admin xử lý nhanh chóng..."
                rows={3}
                className="w-full text-xs sm:text-sm p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 resize-none"
              />
            </div>

            {/* Khu vực tải ảnh chụp bằng chứng từ máy */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <ImagePlus className="w-3.5 h-3.5 text-rose-500" />
                  <span>Thêm ảnh chụp bằng chứng (tùy chọn):</span>
                </label>
                <span className="text-[11px] text-slate-400">
                  {evidenceImages.length}/{MAX_EVIDENCE_IMAGES} ảnh
                </span>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />

              <div
                onClick={() => {
                  if (evidenceImages.length < MAX_EVIDENCE_IMAGES) {
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingOver(true);
                }}
                onDragLeave={() => setIsDraggingOver(false)}
                onDrop={handleDrop}
                className={cn(
                  'rounded-xl border-2 border-dashed p-3.5 transition-all flex flex-col sm:flex-row items-center justify-between gap-3',
                  evidenceImages.length >= MAX_EVIDENCE_IMAGES
                    ? 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 opacity-60 cursor-not-allowed'
                    : isDraggingOver
                      ? 'border-rose-500 bg-rose-50/60 dark:bg-rose-950/30 cursor-pointer'
                      : 'border-slate-200 dark:border-slate-800 hover:border-rose-400 bg-slate-50/50 dark:bg-slate-900/60 cursor-pointer'
                )}
              >
                <div className="flex items-center gap-3 text-center sm:text-left">
                  <div className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Bấm để chọn ảnh hoặc kéo thả ảnh chụp màn hình vào đây
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Hỗ trợ JPG, PNG, WEBP, GIF • Tối đa 5MB mỗi ảnh
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={evidenceImages.length >= MAX_EVIDENCE_IMAGES}
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="text-xs h-8 shrink-0"
                >
                  Chọn ảnh
                </Button>
              </div>

              {uploadErrorMsg && (
                <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[11px] flex items-center justify-between gap-2">
                  <span>{uploadErrorMsg}</span>
                  <button
                    type="button"
                    onClick={() => setUploadErrorMsg(null)}
                    className="p-0.5 rounded hover:bg-rose-100 dark:hover:bg-rose-900 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {evidenceImages.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  {evidenceImages.map((img) => (
                    <div
                      key={img.id}
                      className="relative group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.previewUrl}
                        alt={img.name}
                        className="w-full h-20 object-cover rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(img.id)}
                        title="Gỡ ảnh này"
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-slate-900/75 hover:bg-rose-600 text-white flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <div className="px-1 pt-1 flex items-center justify-between gap-1 text-[10px] text-slate-500">
                        <span className="truncate">{img.name}</span>
                        <span className="shrink-0">{formatBytes(img.size)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Hoặc dán URL ảnh chụp bằng chứng (nếu có):
              </label>
              <input
                type="url"
                value={evidenceUrl}
                onChange={(e) => setEvidenceUrl(e.target.value)}
                placeholder="https://imgur.com/evidence.png"
                className="w-full text-xs sm:text-sm px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
            </div>

            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[11px] flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Báo cáo của bạn được gửi ẩn danh và bảo mật đến Ban Kiểm duyệt Schoolify. Chúng tôi
                cam kết duy trì môi trường trao đổi học tập chuẩn mực và tôn trọng lẫn nhau.
              </span>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isSubmitting}
                className="text-xs"
              >
                Hủy bỏ
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold gap-1.5 shadow-sm shadow-rose-600/20"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang gửi báo cáo...</span>
                  </>
                ) : (
                  <>
                    <Flag className="w-3.5 h-3.5" />
                    <span>Gửi báo cáo vi phạm</span>
                  </>
                )}
              </Button>
            </div>
          </>
        )}
      </form>
    </Dialog>
  );
}
