'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Building2,
  Package,
  CreditCard,
  Users,
  MessageSquare,
  BookOpen,
  GraduationCap,
  Calendar,
  Award,
  ShoppingBag,
  FileSpreadsheet,
  CheckSquare,
  DollarSign,
  Gift,
  Briefcase,
  HelpCircle,
  FileCheck2,
  BookCheck,
  FileQuestion,
  Database,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  User,
  Activity,
  Newspaper,
  Trophy,
  Receipt,
  ShieldAlert,
  ScrollText,
  UserCog,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import { SystemRole } from '@/types';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: string | number;
  roles: (SystemRole | 'STUDENT')[];
}

const NAV_ITEMS: NavItem[] = [
  // SUPER ADMIN
  {
    label: 'Tổng quan',
    href: '/admin/dashboard',
    icon: <LayoutDashboard className="w-5 h-5" />,
    roles: ['SUPER_ADMIN'],
  },
  {
    label: 'Thống Kê Hành Vi',
    href: '/admin/behavior',
    icon: <Activity className="w-5 h-5" />,
    badge: 'Live',
    roles: ['SUPER_ADMIN'],
  },
  {
    label: 'Ngân Hàng Câu Hỏi',
    href: '/admin/questions',
    icon: <Database className="w-5 h-5" />,
    roles: ['SUPER_ADMIN'],
  },
  {
    label: 'Quản Lý Ma Trận Đề Thi',
    href: '/admin/exams',
    icon: <FileCheck2 className="w-5 h-5" />,
    roles: ['SUPER_ADMIN'],
  },
  {
    label: 'Tin Tức & Bài Viết',
    href: '/admin/news',
    icon: <Newspaper className="w-5 h-5" />,
    badge: 'CMS',
    roles: ['SUPER_ADMIN'],
  },
  {
    label: 'Bảng Xếp Hạng',
    href: '/admin/leaderboard',
    icon: <Trophy className="w-5 h-5 text-amber-500" />,
    badge: 'Mùa 1',
    roles: ['SUPER_ADMIN'],
  },
  {
    label: 'Diễn Đàn & Kiểm Duyệt',
    href: '/admin/forum',
    icon: <MessageSquare className="w-5 h-5 text-[#00B8DD]" />,
    badge: 'Mới',
    roles: ['SUPER_ADMIN'],
  },
  {
    label: 'Thành Tựu & Danh Hiệu',
    href: '/admin/achievements',
    icon: <Award className="w-5 h-5 text-amber-500" />,
    badge: '5 Cấp',
    roles: ['SUPER_ADMIN'],
  },
  {
    label: 'Gói Đăng Ký',
    href: '/admin/packages',
    icon: <Package className="w-5 h-5" />,
    roles: ['SUPER_ADMIN'],
  },
  {
    label: 'Hóa Đơn',
    href: '/admin/orders',
    icon: <CreditCard className="w-5 h-5" />,
    roles: ['SUPER_ADMIN'],
  },
  {
    label: 'Báo Lỗi',
    href: '/admin/reports',
    icon: <ShieldAlert className="w-5 h-5 text-rose-500" />,
    badge: 'CSKH',
    roles: ['SUPER_ADMIN'],
  },
  {
    label: 'Người Dùng',
    href: '/admin/users',
    icon: <Users className="w-5 h-5" />,
    roles: ['SUPER_ADMIN'],
  },
  {
    label: 'Nhật Ký Admin',
    href: '/admin/logs',
    icon: <ScrollText className="w-5 h-5" />,
    roles: ['SUPER_ADMIN'],
  },
  {
    label: 'Tài Khoản Admin',
    href: '/admin/account',
    icon: <UserCog className="w-5 h-5" />,
    roles: ['SUPER_ADMIN'],
  },

  // STUDENT (Người Luyện Thi & Quản Lý Cá Nhân)
  {
    label: 'Hồ Sơ Năng Lực',
    href: '/student/practice',
    icon: <Sparkles className="w-5 h-5" />,
    roles: ['STUDENT'],
  },
  {
    label: 'Thông Tin Cá Nhân',
    href: '/student',
    icon: <User className="w-5 h-5" />,
    roles: ['STUDENT'],
  },
  {
    label: 'Lịch Sử Luyện Đề',
    href: '/student/exams',
    icon: <Award className="w-5 h-5" />,
    roles: ['STUDENT'],
  },
  {
    label: 'Bảng Xếp Hạng',
    href: '/leaderboard',
    icon: <Award className="w-5 h-5" />,
    roles: ['STUDENT'],
  },
  {
    label: 'Thành Tựu & Danh Hiệu',
    href: '/student/achievements',
    icon: <Trophy className="w-5 h-5" />,
    roles: ['STUDENT'],
  },
  {
    label: 'Cửa Hàng',
    href: '/student/rewards',
    icon: <ShoppingBag className="w-5 h-5" />,
    roles: ['STUDENT'],
  },
  {
    label: 'Túi Đồ',
    href: '/student/inventory',
    icon: <Gift className="w-5 h-5" />,
    roles: ['STUDENT'],
  },
  {
    label: 'Lịch Sử Thanh Toán',
    href: '/student/orders',
    icon: <Receipt className="w-5 h-5" />,
    roles: ['STUDENT'],
  },
];

export function AppSidebar({
  isMobileOpen,
  onMobileClose,
  withNavbar = false,
}: {
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
  withNavbar?: boolean;
}) {
  const [collapsed, setCollapsed] = React.useState(false);
  const pathname = usePathname();
  const { currentRole } = useAuthStore();

  const effectiveRole: SystemRole | 'STUDENT' = pathname?.startsWith('/admin')
    ? 'SUPER_ADMIN'
    : currentRole || 'STUDENT';

  const filteredNavItems = NAV_ITEMS.filter((item) => item.roles.includes(effectiveRole));

  const renderSidebar = (isMobile = false) => (
    <aside
      className={cn(
        'flex flex-col border-r border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-slate-950 transition-all duration-300 select-none',
        isMobile
          ? 'h-full w-full'
          : cn(
              'fixed bottom-0 left-0 z-30',
              withNavbar ? 'top-20 h-[calc(100vh-5rem)]' : 'top-0 h-screen',
              collapsed ? 'w-20' : 'w-[276px]'
            )
      )}
    >
      {/* Brand Header: chỉ hiển thị khi không có Navbar hoặc khi mở mobile drawer */}
      {(!withNavbar || isMobile) && (
        <div className="flex h-16 items-center justify-between px-3.5 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <Link href="/" className="flex items-center gap-2 overflow-hidden">
            {!isMobile && collapsed ? (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs p-1">
                <img src="/logo-icon.png" alt="Schoolify" className="h-full w-full object-contain" />
              </div>
            ) : (
              <div className="flex items-center">
                <picture className="block dark:hidden">
                  <source srcSet="/schoolify-logo-nav.webp" type="image/webp" />
                  <img
                    src="/schoolify-logo.png"
                    alt="Schoolify"
                    width={672}
                    height={224}
                    loading="eager"
                    decoding="sync"
                    suppressHydrationWarning
                    className="h-11 sm:h-12 w-auto object-contain"
                  />
                </picture>
                <picture className="hidden dark:block">
                  <source srcSet="/am-ban-nav.webp" type="image/webp" />
                  <img
                    src="/am-ban.png"
                    alt="Schoolify"
                    width={672}
                    height={224}
                    loading="eager"
                    decoding="sync"
                    suppressHydrationWarning
                    className="h-11 sm:h-12 w-auto object-contain"
                  />
                </picture>
              </div>
            )}
          </Link>
          {!isMobile && (
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="hidden md:flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          )}
          {isMobile && (
            <button
              onClick={onMobileClose}
              className="flex md:hidden h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
        </div>
      )}

      {/* Nav links */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1.5 no-scrollbar">
        {filteredNavItems.map((item) => {
          const matches = (href: string) => pathname === href || pathname.startsWith(href + '/');
          // Chỉ active mục khớp cụ thể nhất (tránh /student và /student/exams cùng sáng)
          const isActive =
            matches(item.href) &&
            !filteredNavItems.some((other) => other.href.length > item.href.length && matches(other.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onMobileClose}
              title={!isMobile && collapsed ? item.label : undefined}
              className={cn(
                'flex items-center gap-2.5 px-2.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-all group',
                isActive
                  ? 'bg-[#00B8DD] text-white shadow-sm shadow-[#00B8DD]/25 font-semibold'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white',
                !isMobile && collapsed && 'justify-center px-2'
              )}
            >
              <span className={cn('shrink-0', isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200')}>
                {item.icon}
              </span>
              {(isMobile || !collapsed) && (
                <>
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.badge && (
                    <span
                      className={cn(
                        'rounded-full px-1.5 py-0.5 text-[10.5px] font-bold shrink-0',
                        isActive ? 'bg-white/20 text-white' : 'bg-[#00B8DD]/10 text-[#009BBF] dark:bg-[#00B8DD]/20 dark:text-[#00B8DD]'
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </Link>
          );
        })}
      </div>

      {/* Footer info / Public link & Collapse toggle */}
      <div className="p-3 border-t border-slate-100 dark:border-slate-800 shrink-0 flex items-center justify-between gap-1">
        <Link
          href="/"
          className={cn(
            'flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex-1 min-w-0',
            !isMobile && collapsed && 'justify-center px-0'
          )}
        >
          <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
          {(isMobile || !collapsed) && <span className="truncate">Trang Chủ Public</span>}
        </Link>
        {withNavbar && !isMobile && (
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            title={collapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>
    </aside>
  );

  // Responsive Drawer for Mobile
  return (
    <>
      <div
        className={cn(
          'hidden md:block shrink-0 transition-all duration-300',
          collapsed ? 'w-20' : 'w-[276px]'
        )}
      >
        {renderSidebar(false)}
      </div>
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={onMobileClose} />
          <div className="relative z-50 w-72 max-w-[85vw] h-full bg-white dark:bg-slate-950 shadow-2xl">
            {renderSidebar(true)}
          </div>
        </div>
      )}
    </>
  );
}
