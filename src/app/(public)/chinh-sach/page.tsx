import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Scale,
  ArrowRight,
  Calendar,
  Phone,
  Mail,
  MapPin,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { LEGAL_POLICIES, SCHOOLIFY_LEGAL_META } from '@/data/legal-policies';
import { LegalPolicyIcon } from '@/components/features/legal/LegalDocumentView';

export const metadata: Metadata = {
  title: 'Trung tâm Chính sách & Pháp lý | Schoolify',
  description:
    'Hệ thống 7 văn bản chính sách và điều khoản chính thức của nền tảng giáo dục trực tuyến Schoolify: Bảo mật thông tin, Giải quyết khiếu nại, Chính sách giá, Thanh toán, Điều kiện cung cấp dịch vụ, Chấm dứt dịch vụ & hoàn tiền và Điều khoản dịch vụ.',
};

export default function LegalPoliciesHubPage() {
  return (
    <div className="min-h-screen bg-slate-50/70 dark:bg-slate-950 py-10 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-12">
        {/* Hero Header */}
        <section className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 sm:p-10 lg:p-12 shadow-xs relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#00B8DD]/10 blur-3xl pointer-events-none" />
          <div className="relative max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#E6F8FC] dark:bg-cyan-950/60 border border-[#00B8DD]/30 text-xs font-bold text-[#007D99] dark:text-[#4AD9F5]">
              <Scale className="w-3.5 h-3.5" />
              <span>TRUNG TÂM CHÍNH SÁCH &amp; PHÁP LÝ • SCHOOLIFY</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-black text-slate-900 dark:text-white tracking-tight leading-tight">
              Minh bạch quyền lợi, chuẩn mực pháp lý &amp; bảo vệ người học
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Toàn bộ quy định vận hành, bảng giá, quy trình thanh toán VietQR/PayOS, cơ chế bảo vệ dữ liệu cá nhân, tiếp nhận khiếu nại và chính sách hoàn tiền của nền tảng{' '}
              <strong className="text-slate-900 dark:text-white">Schoolify</strong> được công bố đầy đủ, rõ ràng để học sinh, phụ huynh và giáo viên dễ dàng tra cứu trước và trong suốt quá trình sử dụng dịch vụ.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2 text-xs text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-medium">
                <Calendar className="w-3.5 h-3.5 text-[#00B8DD]" />
                Hiệu lực hiện hành: {SCHOOLIFY_LEGAL_META.effectiveDate}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-medium">
                <ShieldCheck className="w-3.5 h-3.5 text-[#00B8DD]" />
                Tuân thủ Nghị định 13/2023/NĐ-CP &amp; Luật Giao dịch Điện tử
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                7 văn bản đầy đủ
              </span>
            </div>
          </div>
        </section>

        {/* Grid of 7 Official Legal Documents */}
        <section aria-label="Danh sách văn bản chính sách">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {LEGAL_POLICIES.map((policy) => (
              <Link
                key={policy.slug}
                href={`/chinh-sach/${policy.slug}`}
                className="group rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-5 shadow-xs hover:border-[#00B8DD] hover:shadow-md hover:shadow-[#00B8DD]/8 transition-all"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-[#E6F8FC] dark:bg-cyan-950/60 border border-[#00B8DD]/25 text-[#007D99] dark:text-[#4AD9F5] group-hover:bg-[#00B8DD] group-hover:text-white flex items-center justify-center transition-colors">
                      <LegalPolicyIcon icon={policy.icon} className="w-5 h-5" />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300">
                        {policy.code}
                      </span>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500">
                        {policy.sections.length} điều
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white group-hover:text-[#007D99] dark:group-hover:text-[#4AD9F5] transition-colors leading-snug">
                      {policy.title}
                    </h2>
                    <p className="text-[13.5px] text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                      {policy.summary}
                    </p>
                  </div>

                  {/* Top 2 Highlights */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {policy.highlights.slice(0, 2).map((hl) => (
                      <div
                        key={hl.label}
                        className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 px-3 py-2"
                      >
                        <span className="block text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                          {hl.label}
                        </span>
                        <span className="block text-xs font-bold text-slate-800 dark:text-slate-200 truncate mt-0.5">
                          {hl.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-[#007D99] dark:text-[#4AD9F5]">
                  <span>Đọc toàn văn</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Official Contact & Dispute Reception Card */}
        <section className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-slate-900 text-slate-200 p-7 sm:p-9 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
            <div className="lg:col-span-2 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#00B8DD]">
                Đầu mối tiếp nhận pháp lý &amp; CSKH chính thức
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                {SCHOOLIFY_LEGAL_META.operatorName}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                Nếu bạn cần hỗ trợ đối soát thanh toán, yêu cầu hoàn tiền, khiếu nại học thuật hoặc thực thi quyền bảo vệ dữ liệu cá nhân, vui lòng liên hệ trực tiếp qua các kênh chính thức dưới đây.
              </p>
            </div>

            <div className="space-y-2.5 text-xs sm:text-sm">
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#00B8DD] shrink-0" />
                <span>
                  Tổng đài:{' '}
                  <a
                    href={`tel:${SCHOOLIFY_LEGAL_META.hotline.replace(/\s+/g, '')}`}
                    className="font-bold text-white hover:text-[#4AD9F5]"
                  >
                    {SCHOOLIFY_LEGAL_META.hotline}
                  </a>
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#00B8DD] shrink-0" />
                <a
                  href={`mailto:${SCHOOLIFY_LEGAL_META.supportEmail}`}
                  className="font-semibold text-white hover:text-[#4AD9F5] break-all"
                >
                  {SCHOOLIFY_LEGAL_META.supportEmail}
                </a>
              </div>
              <div className="flex items-start gap-2.5 text-slate-300">
                <MapPin className="w-4 h-4 text-[#00B8DD] shrink-0 mt-0.5" />
                <span>{SCHOOLIFY_LEGAL_META.address}</span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
