'use client';

import * as React from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  FileSpreadsheet,
  FileText,
  HelpCircle,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import {
  QUESTION_TYPE_GUIDES,
  VALIDATION_RULES_SUMMARY,
} from '@/constants/import-guidelines';
import {
  downloadExcelTemplate,
  downloadWordTemplate,
} from '@/services/parsers/template-generator.service';

export function ImportGuidelineModal({
  triggerText = 'Hướng dẫn & File mẫu',
  triggerClassName,
}: {
  triggerText?: string;
  triggerClassName?: string;
}) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<'types' | 'word' | 'excel' | 'rules'>('types');

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setIsOpen(true)}
        className={
          triggerClassName ||
          'h-9 px-3 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white gap-1.5 font-medium text-xs shadow-2xs shrink-0 whitespace-nowrap cursor-pointer transition-colors'
        }
      >
        <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
        {triggerText}
      </Button>

      <Dialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        maxWidth="4xl"
        title={
          <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold">
            <Sparkles className="w-5 h-5 text-[#00B8DD]" />
            Hướng Dẫn Import Câu Hỏi (Excel &amp; Word)
          </div>
        }
        description="Chuẩn 3 dạng thức đề thi THPT 2025 (GDPT 2018) cho môn Toán học & Tin học."
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2 w-full">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                onClick={downloadExcelTemplate}
                className="rounded-xl bg-[#008C5A] hover:bg-[#00734A] text-white gap-1.5 text-xs font-semibold shadow-xs cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Tải mẫu Excel (.xlsx)
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  void downloadWordTemplate();
                }}
                className="rounded-xl border-[#00B8DD]/40 text-[#007D99] dark:text-[#00B8DD] bg-[#00B8DD]/10 hover:bg-[#00B8DD]/15 gap-1.5 text-xs font-semibold shadow-xs cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                Tải mẫu Word (.docx)
              </Button>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsOpen(false)}
              className="rounded-xl text-xs border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Đóng
            </Button>
          </div>
        }
      >
        <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
          {/* Thanh Tab chuyển đổi */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('types')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'types'
                  ? 'bg-white dark:bg-slate-900 text-[#007D99] dark:text-[#00B8DD] shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              3 Dạng câu hỏi
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('excel')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'excel'
                  ? 'bg-white dark:bg-slate-900 text-[#007D99] dark:text-[#00B8DD] shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Cột bảng Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('word')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'word'
                  ? 'bg-white dark:bg-slate-900 text-[#007D99] dark:text-[#00B8DD] shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Quy ước Word (.docx)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('rules')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'rules'
                  ? 'bg-white dark:bg-slate-900 text-[#007D99] dark:text-[#00B8DD] shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Quy tắc chấm điểm
            </button>
          </div>

          {/* TAB 1: 3 Dạng câu hỏi chuẩn THPT 2025 */}
          {activeTab === 'types' && (
            <div className="grid grid-cols-1 gap-3">
              {QUESTION_TYPE_GUIDES.map((item) => (
                <div
                  key={item.type}
                  className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                        {item.name}
                      </span>
                      <Badge
                        variant="outline"
                        className="text-[10px] bg-[#00B8DD]/10 text-[#007D99] dark:text-[#00B8DD] border-[#00B8DD]/30 font-semibold"
                      >
                        {item.badge}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{item.description}</p>
                  <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/50 rounded-lg px-3 py-1.5">
                    <strong>Excel:</strong> {item.excelSyntax}
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {item.wordSyntax}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 2: Cột bảng Excel */}
          {activeTab === 'excel' && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs text-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 font-semibold text-[11px]">
                    <th className="p-3">Tên Cột</th>
                    <th className="p-3">Bắt buộc</th>
                    <th className="p-3">Mô tả &amp; Giá trị hợp lệ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[11px]">
                  <tr>
                    <td className="p-3 font-mono text-slate-900 dark:text-white font-bold">STT</td>
                    <td className="p-3 text-slate-400">Tùy chọn</td>
                    <td className="p-3 text-slate-700 dark:text-slate-300">Số thứ tự câu hỏi (1, 2, 3...)</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono text-slate-900 dark:text-white font-bold">LoaiCauHoi</td>
                    <td className="p-3 text-emerald-600 dark:text-emerald-400 font-semibold">Có</td>
                    <td className="p-3 font-mono text-slate-700 dark:text-slate-300">
                      TN_1 • DUNG_SAI • DIEN_SO
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono text-slate-900 dark:text-white font-bold">Chuong</td>
                    <td className="p-3 text-slate-400">Tùy chọn</td>
                    <td className="p-3 text-slate-700 dark:text-slate-300">
                      Tên chương / chuyên đề (dùng để sinh đề theo ma trận)
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono text-slate-900 dark:text-white font-bold">MucDo</td>
                    <td className="p-3 text-slate-400">Tùy chọn</td>
                    <td className="p-3 font-mono text-slate-700 dark:text-slate-300">
                      NB, TH, VD, VDC (mặc định là TH)
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono text-slate-900 dark:text-white font-bold">NoiDung</td>
                    <td className="p-3 text-emerald-600 dark:text-emerald-400 font-semibold">Có</td>
                    <td className="p-3 text-slate-700 dark:text-slate-300">
                      Nội dung câu hỏi (hỗ trợ KaTeX bọc trong $...$)
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono text-slate-900 dark:text-white font-bold">DapAnA – DapAnD</td>
                    <td className="p-3 text-slate-400">Tùy dạng</td>
                    <td className="p-3 text-slate-700 dark:text-slate-300">
                      Điền 4 phương án với TN_1, điền 4 mệnh đề a–d với DUNG_SAI, để trống với DIEN_SO
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono text-slate-900 dark:text-white font-bold">DapAnDung</td>
                    <td className="p-3 text-emerald-600 dark:text-emerald-400 font-semibold">Có</td>
                    <td className="p-3 font-mono text-slate-700 dark:text-slate-300">
                      TN_1: A | DUNG_SAI: Đ, Đ, S, Đ | DIEN_SO: 10
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono text-slate-900 dark:text-white font-bold">Diem</td>
                    <td className="p-3 text-slate-400">Tùy chọn</td>
                    <td className="p-3 text-slate-700 dark:text-slate-300">
                      Mặc định 0.25 (TN_1), 1.0 (DUNG_SAI), 0.5 (DIEN_SO)
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono text-slate-900 dark:text-white font-bold">LoiGiai</td>
                    <td className="p-3 text-slate-400">Tùy chọn</td>
                    <td className="p-3 text-slate-700 dark:text-slate-300">
                      Hướng dẫn giải chi tiết hiển thị cho học sinh sau khi nộp bài
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 3: Quy ước Word */}
          {activeTab === 'word' && (
            <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
              <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
                <h4 className="font-bold text-sm text-[#007D99] dark:text-[#00B8DD] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  3 Cách Đánh Dấu Đáp Án Đúng Trong File Word (.docx)
                </h4>
                <p>Hệ thống tự động phát hiện đáp án đúng nếu bạn dùng 1 trong 3 cách sau trong Microsoft Word:</p>
                <ul className="list-disc pl-5 space-y-1.5 text-slate-700 dark:text-slate-300">
                  <li>
                    <strong className="text-slate-900 dark:text-white">Cách 1 (Gạch chân — Ctrl+U):</strong> Bôi đen chữ cái đáp án rồi bấm gạch chân: <span className="underline font-bold text-slate-900 dark:text-white">B.</span>
                  </li>
                  <li>
                    <strong className="text-slate-900 dark:text-white">Cách 2 (Tô màu đỏ):</strong> Đổi màu chữ cái đáp án sang màu đỏ (<span className="text-red-600 dark:text-red-400 font-bold">A.</span>).
                  </li>
                  <li>
                    <strong className="text-slate-900 dark:text-white">Cách 3 (Dấu sao):</strong> Đặt dấu sao ngay trước chữ cái phương án (<code className="text-amber-700 dark:text-amber-300 font-bold bg-amber-50 dark:bg-amber-950/40 px-1 rounded border border-amber-200 dark:border-amber-800/60">*B. Phương án đúng</code>).
                  </li>
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                  Gắn Nhãn Mức Độ &amp; Chương Ngay Trong Tiêu Đề Câu
                </h4>
                <p>
                  Viết ngay sau chữ <code className="font-bold">Câu 1:</code> các thẻ{' '}
                  <code className="text-[#007D99] dark:text-[#00B8DD] font-bold bg-[#00B8DD]/10 px-1 rounded">[NB]</code>,{' '}
                  <code className="text-[#007D99] dark:text-[#00B8DD] font-bold bg-[#00B8DD]/10 px-1 rounded">[TH]</code>,{' '}
                  <code className="text-[#007D99] dark:text-[#00B8DD] font-bold bg-[#00B8DD]/10 px-1 rounded">[VD]</code>,{' '}
                  <code className="text-[#007D99] dark:text-[#00B8DD] font-bold bg-[#00B8DD]/10 px-1 rounded">[VDC]</code> và{' '}
                  <code className="text-slate-700 dark:text-slate-200 font-bold bg-slate-100 dark:bg-slate-800 px-1 rounded">[Tên chương]</code>.
                </p>
              </div>
            </div>
          )}

          {/* TAB 4: Quy tắc chấm điểm */}
          {activeTab === 'rules' && (
            <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
              {VALIDATION_RULES_SUMMARY.map((rule, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-1.5"
                >
                  <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-[#00B8DD] shrink-0" />
                    {rule.title}
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 leading-relaxed text-xs">{rule.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </Dialog>
    </>
  );
}
