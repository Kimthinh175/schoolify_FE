'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  MessageSquareWarning,
  Tag,
  CreditCard,
  ClipboardCheck,
  RotateCcw,
  FileText,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Scale,
  Info,
  AlertTriangle,
  CheckCircle2,
  Phone,
  Mail,
  MapPin,
  Globe,
  Printer,
  Clock,
  BookOpen,
  ListChecks,
} from 'lucide-react';
import {
  LEGAL_POLICIES,
  SCHOOLIFY_LEGAL_META,
  type LegalIconKey,
  type LegalPolicyDocument,
  type LegalCallout,
} from '@/data/legal-policies';
import { cn } from '@/lib/utils';

export function LegalPolicyIcon({
  icon,
  className = 'w-5 h-5',
}: {
  icon: LegalIconKey;
  className?: string;
}) {
  switch (icon) {
    case 'shield':
      return <ShieldCheck className={className} />;
    case 'message-square-warning':
      return <MessageSquareWarning className={className} />;
    case 'tag':
      return <Tag className={className} />;
    case 'credit-card':
      return <CreditCard className={className} />;
    case 'clipboard-check':
      return <ClipboardCheck className={className} />;
    case 'rotate-ccw':
      return <RotateCcw className={className} />;
    case 'file-text':
    default:
      return <FileText className={className} />;
  }
}

function CalloutBox({ callout }: { callout: LegalCallout }) {
  const styles = {
    info: {
      wrapper:
        'bg-[#F0FBFE] dark:bg-cyan-950/35 border-[#00B8DD]/35 dark:border-cyan-800/60 text-slate-800 dark:text-slate-200',
      iconWrap: 'bg-[#00B8DD]/15 text-[#007D99] dark:text-[#00B8DD]',
      title: 'text-[#006980] dark:text-[#4AD9F5]',
      Icon: Info,
    },
    warning: {
      wrapper:
        'bg-amber-50/90 dark:bg-amber-950/30 border-amber-300/80 dark:border-amber-800/70 text-slate-800 dark:text-slate-200',
      iconWrap: 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300',
      title: 'text-amber-900 dark:text-amber-200',
      Icon: AlertTriangle,
    },
    success: {
      wrapper:
        'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-300/80 dark:border-emerald-800/70 text-slate-800 dark:text-slate-200',
      iconWrap: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300',
      title: 'text-emerald-900 dark:text-emerald-200',
      Icon: CheckCircle2,
    },
  }[callout.tone];

  const Icon = styles.Icon;

  return (
    <div
      className={cn(
        'mt-5 rounded-2xl border p-4 sm:p-5 flex items-start gap-3.5',
        styles.wrapper
      )}
    >
      <div
        className={cn(
          'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5',
          styles.iconWrap
        )}
      >
        <Icon className="w-4.5 h-4.5" />
      </div>
      <div className="min-w-0 space-y-1">
        <p className={cn('text-sm font-bold leading-snug', styles.title)}>
          {callout.title}
        </p>
        <p className="text-[13.5px] leading-relaxed text-slate-700 dark:text-slate-300">
          {callout.text}
        </p>
      </div>
    </div>
  );
}

export function LegalDocumentView({ policy }: { policy: LegalPolicyDocument }) {
  const [activeSectionId, setActiveSectionId] = React.useState<string>(
    policy.sections[0]?.id ?? ''
  );

  React.useEffect(() => {
    setActiveSectionId(policy.sections[0]?.id ?? '');

    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      return;
    }

    const elements = policy.sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveSectionId(visible[0].target.id);
        }
      },
      {
        rootMargin: '-104px 0px -65% 0px',
        threshold: 0.05,
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [policy.slug, policy.sections]);

  const currentIdx = LEGAL_POLICIES.findIndex((item) => item.slug === policy.slug);
  const prevPolicy = currentIdx > 0 ? LEGAL_POLICIES[currentIdx - 1] : null;
  const nextPolicy =
    currentIdx >= 0 && currentIdx < LEGAL_POLICIES.length - 1
      ? LEGAL_POLICIES[currentIdx + 1]
      : null;

  return (
    <div className="min-h-screen bg-slate-50/70 dark:bg-slate-950">
      {/* Top Breadcrumb & Subtle Strip */}
      <div className="border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/70 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"
          >
            <Link
              href="/"
              className="hover:text-[#007D99] dark:hover:text-[#00B8DD] transition-colors font-medium"
            >
              Trang chủ
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <Link
              href="/chinh-sach"
              className="hover:text-[#007D99] dark:hover:text-[#00B8DD] transition-colors font-medium"
            >
              Chính sách &amp; Pháp lý
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="text-slate-900 dark:text-slate-100 font-semibold">
              {policy.shortTitle}
            </span>
          </nav>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-[#00B8DD] hover:text-[#007D99] dark:hover:text-[#00B8DD] transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>In / Lưu PDF</span>
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Horizontal Policy Switcher */}
      <div className="lg:hidden border-b border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/90 sticky top-16 z-20 backdrop-blur-sm print:hidden">
        <div className="max-w-7xl mx-auto px-4 py-2.5 overflow-x-auto">
          <div className="flex items-center gap-2 min-w-max">
            <Link
              href="/chinh-sach"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#00B8DD] transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Tất cả (7)</span>
            </Link>
            {LEGAL_POLICIES.map((item) => {
              const isActive = item.slug === policy.slug;
              return (
                <Link
                  key={item.slug}
                  href={`/chinh-sach/${item.slug}`}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all',
                    isActive
                      ? 'bg-[#00B8DD] border-[#00B8DD] text-white shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#00B8DD]/60 hover:text-[#007D99] dark:hover:text-[#00B8DD]'
                  )}
                >
                  <LegalPolicyIcon icon={item.icon} className="w-3.5 h-3.5" />
                  <span>{item.shortTitle}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main 3-Column Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 lg:py-12">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* LEFT SIDEBAR: All 7 Policies */}
          <aside className="hidden lg:block w-68 shrink-0 sticky top-24 space-y-5 print:hidden">
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
              <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#007D99] dark:text-[#00B8DD]">
                    Trung tâm Pháp lý
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    7 văn bản chính thức
                  </p>
                </div>
                <Link
                  href="/chinh-sach"
                  className="text-[11px] font-semibold text-slate-500 hover:text-[#007D99] dark:hover:text-[#00B8DD] underline underline-offset-2"
                >
                  Tổng quan
                </Link>
              </div>

              <nav aria-label="Danh mục chính sách" className="space-y-1">
                {LEGAL_POLICIES.map((item) => {
                  const isActive = item.slug === policy.slug;
                  return (
                    <Link
                      key={item.slug}
                      href={`/chinh-sach/${item.slug}`}
                      className={cn(
                        'group flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs transition-all',
                        isActive
                          ? 'bg-[#E6F8FC] dark:bg-cyan-950/60 text-[#006980] dark:text-[#4AD9F5] font-bold border border-[#00B8DD]/35 shadow-2xs'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white font-medium border border-transparent'
                      )}
                    >
                      <span
                        className={cn(
                          'w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors',
                          isActive
                            ? 'bg-[#00B8DD] text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:text-[#007D99] dark:group-hover:text-[#00B8DD]'
                        )}
                      >
                        <LegalPolicyIcon icon={item.icon} className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="block truncate leading-snug">{item.shortTitle}</span>
                        <span
                          className={cn(
                            'text-[10px] font-mono',
                            isActive
                              ? 'text-[#007D99]/80 dark:text-[#4AD9F5]/80'
                              : 'text-slate-400 dark:text-slate-500'
                          )}
                        >
                          {item.code}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* Quick Legal Support Box */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-gradient-to-br from-slate-900 to-slate-800 text-slate-200 p-4 space-y-3 shadow-xs">
              <p className="text-xs font-bold text-white flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#00B8DD]" />
                <span>Cần hỗ trợ hoặc đối soát?</span>
              </p>
              <p className="text-[11.5px] text-slate-300 leading-relaxed">
                Đội ngũ CSKH &amp; Pháp chế Schoolify tiếp nhận thắc mắc về thanh toán, hoàn tiền và bảo vệ dữ liệu.
              </p>
              <div className="space-y-1.5 text-[11.5px] pt-1">
                <a
                  href={`tel:${SCHOOLIFY_LEGAL_META.hotline.replace(/\s+/g, '')}`}
                  className="flex items-center gap-2 text-slate-200 hover:text-[#4AD9F5] transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-[#00B8DD] shrink-0" />
                  <span className="font-semibold">{SCHOOLIFY_LEGAL_META.hotline}</span>
                </a>
                <a
                  href={`mailto:${SCHOOLIFY_LEGAL_META.supportEmail}`}
                  className="flex items-center gap-2 text-slate-200 hover:text-[#4AD9F5] transition-colors break-all"
                >
                  <Mail className="w-3.5 h-3.5 text-[#00B8DD] shrink-0" />
                  <span>{SCHOOLIFY_LEGAL_META.supportEmail}</span>
                </a>
              </div>
            </div>
          </aside>

          {/* CENTER COLUMN: Official Document Content */}
          <article className="flex-1 min-w-0 space-y-6">
            {/* Document Header Card */}
            <header className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 lg:p-9 shadow-xs">
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#E6F8FC] dark:bg-cyan-950/60 border border-[#00B8DD]/30 text-[11px] font-bold text-[#007D99] dark:text-[#4AD9F5] font-mono">
                  {policy.code}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Phiên bản {policy.version}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  <Calendar className="w-3 h-3 text-[#00B8DD]" />
                  Hiệu lực: {policy.effectiveDate}
                </span>
              </div>

              <div className="flex items-start gap-4">
                <div className="hidden sm:flex w-12 h-12 rounded-2xl bg-gradient-to-br from-[#00B8DD] to-[#007D99] text-white items-center justify-center shrink-0 shadow-sm mt-0.5">
                  <LegalPolicyIcon icon={policy.icon} className="w-6 h-6" />
                </div>
                <div className="min-w-0 space-y-2">
                  <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
                    {policy.title}
                  </h1>
                  <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    {policy.subtitle}
                  </p>
                </div>
              </div>

              {/* Legal Basis Strip */}
              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400">
                <Scale className="w-4 h-4 text-[#00B8DD] shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong className="text-slate-800 dark:text-slate-200 font-semibold">
                    Căn cứ pháp lý &amp; Phạm vi áp dụng:{' '}
                  </strong>
                  {policy.legalBasis}
                </p>
              </div>

              {/* Executive Summary */}
              <div className="mt-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 p-4 sm:p-5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#007D99] dark:text-[#00B8DD] mb-1.5">
                  Tóm tắt nội dung cốt lõi
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {policy.summary}
                </p>
              </div>

              {/* Key Highlights Grid */}
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {policy.highlights.map((hl) => (
                  <div
                    key={hl.label}
                    className="rounded-xl border border-slate-200/75 dark:border-slate-800 bg-white dark:bg-slate-900/80 px-4 py-3 flex flex-col justify-center"
                  >
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {hl.label}
                    </span>
                    <span className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                      {hl.value}
                    </span>
                  </div>
                ))}
              </div>
            </header>

            {/* Mobile/Tablet Compact TOC */}
            <details className="xl:hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-3.5 shadow-xs print:hidden">
              <summary className="flex items-center justify-between gap-2 text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer list-none">
                <span className="flex items-center gap-2">
                  <ListChecks className="w-4 h-4 text-[#00B8DD]" />
                  <span>Mục lục văn bản ({policy.sections.length} điều khoản)</span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </summary>
              <ul className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
                {policy.sections.map((sec) => (
                  <li key={sec.id}>
                    <a
                      href={`#${sec.id}`}
                      className="text-slate-600 dark:text-slate-300 hover:text-[#007D99] dark:hover:text-[#00B8DD] block py-0.5 leading-snug"
                    >
                      {sec.title}
                    </a>
                  </li>
                ))}
              </ul>
            </details>

            {/* Body Sections */}
            <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 lg:p-10 shadow-xs divide-y divide-slate-100 dark:divide-slate-800/80">
              {policy.sections.map((section, idx) => (
                <section
                  key={section.id}
                  id={section.id}
                  className={cn(
                    'scroll-mt-28',
                    idx === 0 ? 'pb-8' : 'py-8',
                    idx === policy.sections.length - 1 && 'pb-0'
                  )}
                >
                  <div className="flex items-center gap-2.5 mb-4">
                    <span className="w-1.5 h-6 rounded-full bg-[#00B8DD] shrink-0" />
                    <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-snug">
                      {section.title}
                    </h2>
                  </div>

                  {/* Paragraphs */}
                  {section.paragraphs && section.paragraphs.length > 0 && (
                    <div className="space-y-3.5 text-[14.5px] sm:text-[15px] text-slate-700 dark:text-slate-300 leading-7">
                      {section.paragraphs.map((p, pIdx) => (
                        <p key={pIdx}>{p}</p>
                      ))}
                    </div>
                  )}

                  {/* Bullet List */}
                  {section.bullets && section.bullets.length > 0 && (
                    <ul className="mt-4 space-y-2.5">
                      {section.bullets.map((item, bIdx) => (
                        <li
                          key={bIdx}
                          className="flex items-start gap-3 text-[14.5px] text-slate-700 dark:text-slate-300 leading-relaxed"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#00B8DD] shrink-0 mt-2.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Structured Data Table */}
                  {section.table && (
                    <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200/90 dark:border-slate-800">
                      <table className="w-full text-left border-collapse min-w-[540px]">
                        {section.table.caption && (
                          <caption className="px-4 py-2.5 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200/80 dark:border-slate-800">
                            {section.table.caption}
                          </caption>
                        )}
                        <thead>
                          <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200/90 dark:border-slate-700">
                            {section.table.headers.map((head, hIdx) => (
                              <th
                                key={hIdx}
                                className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200"
                              >
                                {head}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[13.5px]">
                          {section.table.rows.map((row, rIdx) => (
                            <tr
                              key={rIdx}
                              className="odd:bg-white even:bg-slate-50/40 dark:odd:bg-slate-900 dark:even:bg-slate-900/60 hover:bg-[#F0FBFE]/60 dark:hover:bg-cyan-950/20 transition-colors"
                            >
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={cn(
                                    'px-4 py-3.5 align-top leading-relaxed',
                                    cIdx === 0
                                      ? 'font-semibold text-slate-900 dark:text-white'
                                      : 'text-slate-700 dark:text-slate-300'
                                  )}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Step-by-Step Timeline */}
                  {section.steps && section.steps.length > 0 && (
                    <div className="mt-5 space-y-3.5">
                      {section.steps.map((st, sIdx) => (
                        <div
                          key={sIdx}
                          className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start gap-3.5"
                        >
                          <div className="inline-flex items-center justify-center px-3 py-1 rounded-xl bg-[#00B8DD] text-white text-xs font-extrabold shrink-0 w-fit">
                            {st.step}
                          </div>
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h3 className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white">
                                {st.title}
                              </h3>
                              {st.sla && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E6F8FC] dark:bg-cyan-950/60 border border-[#00B8DD]/30 text-[11px] font-bold text-[#007D99] dark:text-[#4AD9F5]">
                                  <Clock className="w-3 h-3" />
                                  {st.sla}
                                </span>
                              )}
                            </div>
                            <p className="text-[13.5px] text-slate-700 dark:text-slate-300 leading-relaxed">
                              {st.desc}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Tone Callout */}
                  {section.callout && <CalloutBox callout={section.callout} />}
                </section>
              ))}
            </div>

            {/* Official Operator & Legal Contact Footer Card */}
            <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-5 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#007D99] dark:text-[#00B8DD]">
                    Đơn vị vận hành &amp; Đầu mối tiếp nhận pháp lý
                  </p>
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white mt-1">
                    {SCHOOLIFY_LEGAL_META.operatorName}
                  </h3>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Cập nhật gần nhất: <strong>{policy.lastUpdated}</strong>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-[13.5px] text-slate-700 dark:text-slate-300">
                <div className="flex items-start gap-2.5">
                  <Globe className="w-4 h-4 text-[#00B8DD] shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      Cổng thông tin chính thức
                    </span>
                    <a
                      href={SCHOOLIFY_LEGAL_META.website}
                      className="font-semibold text-[#007D99] dark:text-[#4AD9F5] hover:underline"
                    >
                      {SCHOOLIFY_LEGAL_META.website}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-[#00B8DD] shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      Email hỗ trợ &amp; Khiếu nại
                    </span>
                    <a
                      href={`mailto:${SCHOOLIFY_LEGAL_META.supportEmail}`}
                      className="font-semibold text-slate-900 dark:text-white hover:text-[#007D99] dark:hover:text-[#4AD9F5]"
                    >
                      {SCHOOLIFY_LEGAL_META.supportEmail}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-[#00B8DD] shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      Tổng đài hỗ trợ
                    </span>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {SCHOOLIFY_LEGAL_META.hotline}{' '}
                      <span className="font-normal text-slate-500 dark:text-slate-400">
                        ({SCHOOLIFY_LEGAL_META.supportHours})
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#00B8DD] shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      Địa chỉ liên hệ
                    </span>
                    <p className="font-medium text-slate-800 dark:text-slate-200">
                      {SCHOOLIFY_LEGAL_META.address}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Prev / Next Policy Navigation */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 print:hidden">
              {prevPolicy ? (
                <Link
                  href={`/chinh-sach/${prevPolicy.slug}`}
                  className="group rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 hover:border-[#00B8DD] transition-all shadow-xs flex items-center gap-3.5"
                >
                  <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:bg-[#00B8DD] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                    <ArrowLeft className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      Văn bản trước ({prevPolicy.code})
                    </span>
                    <span className="block text-sm font-bold text-slate-900 dark:text-white group-hover:text-[#007D99] dark:group-hover:text-[#4AD9F5] truncate">
                      {prevPolicy.shortTitle}
                    </span>
                  </div>
                </Link>
              ) : (
                <Link
                  href="/chinh-sach"
                  className="group rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 hover:border-[#00B8DD] transition-all shadow-xs flex items-center gap-3.5"
                >
                  <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:bg-[#00B8DD] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                    <ArrowLeft className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      Quay về danh mục
                    </span>
                    <span className="block text-sm font-bold text-slate-900 dark:text-white group-hover:text-[#007D99] dark:group-hover:text-[#4AD9F5] truncate">
                      Trung tâm Chính sách &amp; Pháp lý
                    </span>
                  </div>
                </Link>
              )}

              {nextPolicy ? (
                <Link
                  href={`/chinh-sach/${nextPolicy.slug}`}
                  className="group rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 hover:border-[#00B8DD] transition-all shadow-xs flex items-center justify-between gap-3.5 text-right"
                >
                  <div className="min-w-0 flex-1">
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      Văn bản tiếp theo ({nextPolicy.code})
                    </span>
                    <span className="block text-sm font-bold text-slate-900 dark:text-white group-hover:text-[#007D99] dark:group-hover:text-[#4AD9F5] truncate">
                      {nextPolicy.shortTitle}
                    </span>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:bg-[#00B8DD] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </Link>
              ) : (
                <Link
                  href="/pricing"
                  className="group rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 hover:border-[#00B8DD] transition-all shadow-xs flex items-center justify-between gap-3.5 text-right"
                >
                  <div className="min-w-0 flex-1">
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      Khám phá nền tảng
                    </span>
                    <span className="block text-sm font-bold text-slate-900 dark:text-white group-hover:text-[#007D99] dark:group-hover:text-[#4AD9F5] truncate">
                      Xem bảng giá &amp; Gói học tập
                    </span>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:bg-[#00B8DD] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </Link>
              )}
            </div>
          </article>

          {/* RIGHT SIDEBAR: Sticky On-Page Table of Contents */}
          <aside className="hidden xl:block w-60 shrink-0 sticky top-24 print:hidden">
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-1.5">
                <ListChecks className="w-3.5 h-3.5 text-[#00B8DD]" />
                <span>Mục lục điều khoản</span>
              </p>
              <nav aria-label="Mục lục văn bản" className="space-y-1">
                {policy.sections.map((sec) => {
                  const isActive = activeSectionId === sec.id;
                  return (
                    <a
                      key={sec.id}
                      href={`#${sec.id}`}
                      onClick={() => setActiveSectionId(sec.id)}
                      className={cn(
                        'block text-xs leading-snug py-1.5 pl-3 border-l-2 transition-all',
                        isActive
                          ? 'border-[#00B8DD] text-[#007D99] dark:text-[#4AD9F5] font-bold bg-[#F0FBFE]/60 dark:bg-cyan-950/30 rounded-r-lg pr-2'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      )}
                    >
                      {sec.title}
                    </a>
                  );
                })}
              </nav>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
