'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GraduationCap,
  Menu,
  X,
  BookOpen,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  LogIn,
  Lock,
  LogOut,
  LayoutDashboard,
  User,
  Award,
  Trophy,
  ShoppingBag,
  Gift,
  CreditCard,
  ChevronDown,
  Receipt,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { AvatarFrame, useActiveAvatarFrame } from '@/components/ui/avatar-frame';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { NotificationBellMenu } from '@/components/layout/NotificationBellMenu';
import { ChatHeaderButton } from '@/components/layout/ChatHeaderButton';
import { TiaSangIcon, NgocIcon } from '@/components/ui/point-icons';
import { cn } from '@/lib/utils';
import { useAuthStore, PROFILE_UPDATED_EVENT } from '@/store/auth.store';
import { examPointsService } from '@/services/exam-points.service';
import {
  achievementsService,
  notifyUnlockedAchievements,
} from '@/services/achievements.service';
import { useNotificationsStore } from '@/store/notifications.store';
import { AdminPointsEditModal } from '@/components/features/admin/AdminPointsEditModal';
import { toast } from 'sonner';

// Vai trò đăng nhập chính của nền tảng
const LOGIN_ROLES = [
  {
    id: 'student',
    icon: GraduationCap,
    label: 'Người Luyện Thi',
    badge: 'Học sinh & Thí sinh',
    desc: 'Luyện đề thông minh theo ma trận, thi thử K-12, tốt nghiệp THPT, ĐGNL & HSG',
    href: '/login/student',
  },
];

const NAV_LINKS = [
  { label: 'Luyện Thi', href: '/luyen-thi' },
  { label: 'Bảng Xếp Hạng', href: '/leaderboard' },
  { label: 'Diễn Đàn', href: '/forum' },
  { label: 'Gói Đăng Ký', href: '/pricing' },
  { label: 'Tin Tức', href: '/news' },
  { label: 'Giới Thiệu', href: '/about' },
];

export function Navbar({ onOpenMobileSidebar }: { onOpenMobileSidebar?: () => void } = {}) {
  const router = useRouter();
  const { user, isAuthenticated, logout, fetchMe, currentRole } = useAuthStore();
  const isAdmin =
    (currentRole as string) === 'ADMIN' ||
    currentRole === 'SUPER_ADMIN' ||
    (user?.role as string) === 'ADMIN' ||
    user?.role === 'SUPER_ADMIN';
  const [adminPointsModalOpen, setAdminPointsModalOpen] = React.useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [loginDrawerOpen, setLoginDrawerOpen] = React.useState(false);
  const subWindowRef = React.useRef<Window | null>(null);
  const [userMenuOpen, setUserMenuOpen] = React.useState(false);
  const userMenuTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  const [pointsMenuOpen, setPointsMenuOpen] = React.useState(false);
  const pointsMenuTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  const autoCheckinGuardRef = React.useRef<Set<string>>(new Set());

  const headerRef = React.useRef<HTMLElement | null>(null);
  const headerRowRef = React.useRef<HTMLDivElement | null>(null);
  const logoGroupRef = React.useRef<HTMLDivElement | null>(null);
  const rightCtasRef = React.useRef<HTMLDivElement | null>(null);
  const measureNavRef = React.useRef<HTMLDivElement | null>(null);
  const moreMenuRef = React.useRef<HTMLDivElement | null>(null);
  const moreMenuTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  const [visibleNavCount, setVisibleNavCount] = React.useState<number>(NAV_LINKS.length);
  const [canCenterXlNav, setCanCenterXlNav] = React.useState<boolean>(false);
  const [moreMenuOpen, setMoreMenuOpen] = React.useState<boolean>(false);
  const [mobileHeaderHidden, setMobileHeaderHidden] = React.useState<boolean>(false);
  const lastMobileScrollYRef = React.useRef<number>(0);

  const pathname = usePathname();

  React.useEffect(() => {
    setMobileHeaderHidden(false);
    if (typeof window !== 'undefined') {
      lastMobileScrollYRef.current = Math.max(0, window.scrollY || 0);
    }
  }, [pathname]);

  React.useEffect(() => {
    if (mobileMenuOpen || loginDrawerOpen || userMenuOpen || pointsMenuOpen) {
      setMobileHeaderHidden(false);
    }
  }, [mobileMenuOpen, loginDrawerOpen, userMenuOpen, pointsMenuOpen]);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    lastMobileScrollYRef.current = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
    let rafPending = false;

    const updateHeaderOnScroll = () => {
      rafPending = false;
      if (window.innerWidth >= 768) {
        setMobileHeaderHidden(false);
        return;
      }

      const maxScroll = Math.max(
        0,
        (document.documentElement?.scrollHeight || document.body?.scrollHeight || 0) - window.innerHeight
      );
      const rawY = window.scrollY || document.documentElement.scrollTop || 0;
      const curY = Math.max(0, Math.min(rawY, maxScroll > 0 ? maxScroll : rawY));

      if (curY <= 48) {
        setMobileHeaderHidden(false);
        lastMobileScrollYRef.current = curY;
        return;
      }

      const delta = curY - lastMobileScrollYRef.current;
      if (delta > 7 && curY > 76) {
        setMobileHeaderHidden(true);
        lastMobileScrollYRef.current = curY;
      } else if (delta < -7) {
        setMobileHeaderHidden(false);
        lastMobileScrollYRef.current = curY;
      }
    };

    const onScroll = () => {
      if (window.innerWidth >= 768) return;
      if (!rafPending) {
        rafPending = true;
        window.requestAnimationFrame(updateHeaderOnScroll);
      }
    };

    const onResize = () => {
      if (window.innerWidth >= 768) {
        setMobileHeaderHidden(false);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const handleMoreMenuEnter = () => {
    if (moreMenuTimeoutRef.current) clearTimeout(moreMenuTimeoutRef.current);
    setMoreMenuOpen(true);
  };

  const handleMoreMenuLeave = () => {
    moreMenuTimeoutRef.current = setTimeout(() => {
      setMoreMenuOpen(false);
    }, 200);
  };

  const handleUserMenuEnter = () => {
    if (userMenuTimeoutRef.current) clearTimeout(userMenuTimeoutRef.current);
    setUserMenuOpen(true);
  };

  const handleUserMenuLeave = () => {
    userMenuTimeoutRef.current = setTimeout(() => {
      setUserMenuOpen(false);
    }, 200);
  };

  const handlePointsMenuEnter = () => {
    if (pointsMenuTimeoutRef.current) clearTimeout(pointsMenuTimeoutRef.current);
    setPointsMenuOpen(true);
  };

  const handlePointsMenuLeave = () => {
    pointsMenuTimeoutRef.current = setTimeout(() => {
      setPointsMenuOpen(false);
    }, 200);
  };

  const [isMounted, setIsMounted] = React.useState(false);
  const [isPointsLoading, setIsPointsLoading] = React.useState(true);
  const hasLoadedPointsRef = React.useRef(false);
  const isLoadingPointsRef = React.useRef(false);
  const loadedPointsUserIdRef = React.useRef<string | null>(null);
  const [tokenBalance, setTokenBalance] = React.useState<number>(() => {
    if (typeof window === 'undefined') return 9;
    try {
      const stored = window.localStorage.getItem('schoolify_user_tokens');
      if (stored !== null && stored !== '') {
        const parsed = Number(stored);
        if (Number.isFinite(parsed)) return parsed;
      }
    } catch {}
    return 9;
  });
  const [diamondsBalance, setDiamondsBalance] = React.useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    try {
      const stored = window.localStorage.getItem('schoolify_user_diamonds');
      if (stored !== null && stored !== '') {
        const parsed = Number(stored);
        if (Number.isFinite(parsed)) return parsed;
      }
    } catch {}
    return 0;
  });
  const [activePackage, setActivePackage] = React.useState<string>(() => {
    const u = user as any;
    return u?.active_package || u?.activePackage || u?.student_profile?.active_package || 'FREE';
  });
  const { frameTier } = useActiveAvatarFrame(activePackage);

  React.useEffect(() => {
    setIsMounted(true);
  }, []);

  // Đồng bộ trực tiếp gói đang sử dụng từ hồ sơ user (ưu tiên gói cao nhất giống Thông tin cá nhân)
  React.useEffect(() => {
    if (!user) {
      setActivePackage('FREE');
      return;
    }
    const u = user as any;
    const sp = u.student_profile || {};
    const syncedPkg = u.active_package || u.activePackage || sp.active_package || 'FREE';
    setActivePackage(syncedPkg);
  }, [user]);

  React.useEffect(() => {
    if (!isAuthenticated) return;
    fetchMe().catch(() => { });
    const handleProfileUpdated = () => {
      fetchMe().catch(() => { });
    };
    window.addEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdated);
    return () => {
      window.removeEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdated);
    };
  }, [isAuthenticated, fetchMe]);

  const loadPointsFromBackend = React.useCallback(
    async (options?: { silent?: boolean; skipNotificationSync?: boolean }) => {
      if (!isAuthenticated || !user?.id) {
        hasLoadedPointsRef.current = false;
        loadedPointsUserIdRef.current = null;
        setIsPointsLoading(false);
        return;
      }

      if (loadedPointsUserIdRef.current !== user.id) {
        loadedPointsUserIdRef.current = user.id;
        hasLoadedPointsRef.current = false;
      }

      if (isLoadingPointsRef.current) return;
      isLoadingPointsRef.current = true;

      // Chỉ hiện skeleton ở lần tải đầu tiên; các lần đồng bộ ngầm cập nhật số trực tiếp để không bị giật/nhấp nháy
      if (!hasLoadedPointsRef.current && !options?.silent) {
        setIsPointsLoading(true);
      }

      try {
        const normalizedRole = String(user.role || '').toUpperCase();
        const balanceData = await examPointsService.getBalance(user.id);
        if (balanceData) {
          if (typeof balanceData.currentPoints === 'number') {
            setTokenBalance(balanceData.currentPoints);
            try {
              window.localStorage.setItem('schoolify_user_tokens', String(balanceData.currentPoints));
            } catch {}
          }
          if (typeof balanceData.diamonds === 'number') {
            setDiamondsBalance(balanceData.diamonds);
            try {
              window.localStorage.setItem('schoolify_user_diamonds', String(balanceData.diamonds));
            } catch {}
          }
          if (balanceData.activePackage) {
            setActivePackage(balanceData.activePackage);
          }
        }

        hasLoadedPointsRef.current = true;
        setIsPointsLoading(false);

        if (balanceData) {
          // Tự động điểm danh mỗi ngày khi học sinh truy cập vào web (cộng dồn +9 Tia Sáng, BE idempotent 1 lần/ngày VN)
          if (!balanceData.alreadyClaimedToday && normalizedRole !== 'SUPER_ADMIN' && normalizedRole !== 'ADMIN') {
            const vnDay = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
            const guardKey = `${user.id}_${vnDay}`;
            if (!autoCheckinGuardRef.current.has(guardKey)) {
              autoCheckinGuardRef.current.add(guardKey);
              const res = await examPointsService
                .claimDailyPoints({ userId: user.id, forceReset: false })
                .catch(() => null);
              if (res?.success && res?.data?.claimed) {
                const nextTia =
                  typeof res.data.currentPoints === 'number'
                    ? res.data.currentPoints
                    : undefined;
                const nextNgoc =
                  typeof res.data.diamonds === 'number' ? res.data.diamonds : undefined;
                if (nextTia !== undefined) {
                  setTokenBalance(nextTia);
                  try {
                    window.localStorage.setItem('schoolify_user_tokens', String(nextTia));
                  } catch {}
                }
                if (nextNgoc !== undefined) {
                  setDiamondsBalance(nextNgoc);
                  try {
                    window.localStorage.setItem('schoolify_user_diamonds', String(nextNgoc));
                  } catch {}
                }
                const added = typeof res.data.pointsDelta === 'number' ? res.data.pointsDelta : 9;
                window.dispatchEvent(
                  new CustomEvent('tokens-updated', {
                    detail: {
                      points: nextTia,
                      diamonds: nextNgoc,
                    },
                  })
                );
                useNotificationsStore.getState().syncFromBackend({ silent: true }).catch(() => {});
                toast.success('Đã tự động điểm danh hôm nay', {
                  description: `Cộng dồn +${added} Tia Sáng vào tài khoản của bạn!`,
                });
              }
            }
          }
        }

        if (!options?.skipNotificationSync && normalizedRole !== 'SUPER_ADMIN' && normalizedRole !== 'ADMIN') {
          const achRes = await achievementsService
            .getMyAchievements(user.id)
            .catch(() => null);
          if (achRes?.newlyUnlocked && achRes.newlyUnlocked.length > 0) {
            notifyUnlockedAchievements(achRes.newlyUnlocked);
          } else {
            useNotificationsStore.getState().syncFromBackend({ silent: true }).catch(() => {});
          }
        }
      } finally {
        isLoadingPointsRef.current = false;
        hasLoadedPointsRef.current = true;
        setIsPointsLoading(false);
      }
    },
    [isAuthenticated, user?.id, user?.role]
  );

  React.useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      hasLoadedPointsRef.current = false;
      setIsPointsLoading(false);
      return;
    }
    loadPointsFromBackend();

    const handleTokensUpdated = (e: Event) => {
      const customEvt = e as CustomEvent<{ points?: number; diamonds?: number; refreshFromBackend?: boolean }>;
      if (typeof customEvt?.detail?.points === 'number') {
        setTokenBalance(customEvt.detail.points);
      } else if (typeof window !== 'undefined') {
        const stored = window.localStorage.getItem('schoolify_user_tokens');
        if (stored !== null && stored !== '') {
          const parsed = Number(stored);
          if (Number.isFinite(parsed)) {
            setTokenBalance(parsed);
          }
        }
      }
      if (typeof customEvt?.detail?.diamonds === 'number') {
        setDiamondsBalance(customEvt.detail.diamonds);
      } else if (typeof window !== 'undefined') {
        const storedDiamonds = window.localStorage.getItem('schoolify_user_diamonds');
        if (storedDiamonds !== null && storedDiamonds !== '') {
          const parsedDiamonds = Number(storedDiamonds);
          if (Number.isFinite(parsedDiamonds)) {
            setDiamondsBalance(parsedDiamonds);
          }
        }
      }
      if (customEvt?.detail?.refreshFromBackend) {
        loadPointsFromBackend({ silent: true, skipNotificationSync: true });
      }
    };

    const handleVisibilityRefresh = () => {
      if (document.visibilityState === 'visible') {
        loadPointsFromBackend({ silent: true, skipNotificationSync: true });
      }
    };

    window.addEventListener('tokens-updated', handleTokensUpdated);
    document.addEventListener('visibilitychange', handleVisibilityRefresh);
    return () => {
      window.removeEventListener('tokens-updated', handleTokensUpdated);
      document.removeEventListener('visibilitychange', handleVisibilityRefresh);
    };
  }, [isAuthenticated, user?.id, loadPointsFromBackend]);

  React.useEffect(() => {
    let ticking = false;
    let lastState: boolean | null = null;
    const scrolledClasses = ['bg-white/98', 'dark:bg-slate-950/96', 'border-slate-200/90', 'shadow-md', 'shadow-slate-900/5'];
    const defaultClasses = ['bg-white', 'dark:bg-slate-950', 'border-slate-200/80', 'shadow-xs'];

    const applyHeaderScroll = () => {
      ticking = false;
      const isScrolled = window.scrollY > 20;
      if (isScrolled !== lastState) {
        lastState = isScrolled;
        const el = headerRef.current;
        if (el) {
          if (isScrolled) {
            el.classList.remove(...defaultClasses);
            el.classList.add(...scrolledClasses);
          } else {
            el.classList.remove(...scrolledClasses);
            el.classList.add(...defaultClasses);
          }
        }
      }
    };

    const onScroll = () => {
      const isScrolled = window.scrollY > 20;
      if (isScrolled === lastState) return;
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(applyHeaderScroll);
      }
    };

    applyHeaderScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close menus on route change
  const prevPathnameRef = React.useRef(pathname);
  React.useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      setLoginDrawerOpen(false);
      setMobileMenuOpen(false);
      setUserMenuOpen(false);
      setPointsMenuOpen(false);
      setMoreMenuOpen(false);
    }
  }, [pathname]);

  // ESC key closes drawer & menus
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLoginDrawerOpen(false);
        setMobileMenuOpen(false);
        setUserMenuOpen(false);
        setPointsMenuOpen(false);
        setMoreMenuOpen(false);
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Lắng nghe sự kiện đăng nhập thành công từ tab con / popup window
  React.useEffect(() => {
    const killSubWindow = () => {
      if (subWindowRef.current && !subWindowRef.current.closed) {
        try {
          subWindowRef.current.close();
        } catch (e) {}
        subWindowRef.current = null;
      }
    };

    const applyAuth = (user: any, token: string, role?: any) => {
      if (!user || !token) return;
      killSubWindow();

      // Chốt chặn toàn cục trên window: chỉ xử lý 1 lần duy nhất cho mỗi phiên đăng nhập
      const now = Date.now();
      const lastAt = (window as any).__schoolifyLastAuthAt || 0;
      if (now - lastAt < 4000) return;
      (window as any).__schoolifyLastAuthAt = now;

      useAuthStore.getState().login(user, token, role);
      setLoginDrawerOpen(false);
      toast.success('Đăng nhập thành công!', {
        id: 'schoolify-auth-success',
        description: `Chào mừng ${user.fullname || 'bạn'} đến với Schoolify!`,
      });
      try {
        useAuthStore.getState().fetchMe();
      } catch (e) {}
      try {
        router.refresh();
      } catch (e) {}
    };

    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel('schoolify_auth_channel');
      channel.onmessage = (event) => {
        if (event.data?.type === 'LOGIN_SUCCESS') {
          const { user, token, role } = event.data;
          applyAuth(user, token, role);
        } else if (event.data?.type === 'PROFILE_UPDATED' && event.data?.user) {
          useAuthStore.getState().updateUser(event.data.user);
        }
      };
    } catch (e) {}

    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'schoolify_auth_event' && event.newValue) {
        try {
          const data = JSON.parse(event.newValue);
          if (data?.user && data?.token) {
            applyAuth(data.user, data.token, data.role);
          }
        } catch (e) {}
      }
    };

    window.addEventListener('storage', handleStorage);

    const handleFocus = () => {
      if (useAuthStore.getState().isAuthenticated) {
        killSubWindow();
      }
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleFocus);
      channel?.close();
    };
  }, []);

  const recomputeVisibleNav = React.useCallback(() => {
    const rowEl = headerRowRef.current;
    const logoEl = logoGroupRef.current;
    const rightEl = rightCtasRef.current;
    const measureEl = measureNavRef.current;
    if (!rowEl || !logoEl || !rightEl || !measureEl) return;

    if (window.innerWidth < 768) {
      setCanCenterXlNav(true);
      setVisibleNavCount(NAV_LINKS.length);
      return;
    }

    const rowRect = rowEl.getBoundingClientRect();
    const rowStyle = window.getComputedStyle(rowEl);
    const padLeft = parseFloat(rowStyle.paddingLeft) || 0;
    const padRight = parseFloat(rowStyle.paddingRight) || 0;
    const innerWidth = rowRect.width - padLeft - padRight;

    const logoWidth = logoEl.getBoundingClientRect().width;
    const rightWidth = rightEl.getBoundingClientRect().width;

    const itemEls = Array.from(measureEl.querySelectorAll<HTMLElement>('[data-measure-nav-item]'));
    const moreEl = measureEl.querySelector<HTMLElement>('[data-measure-nav-more]');
    if (itemEls.length !== NAV_LINKS.length || !moreEl) return;

    const navStyle = window.getComputedStyle(measureEl);
    const navGap = parseFloat(navStyle.columnGap || navStyle.gap) || 8;
    const itemWidths = itemEls.map((el) => Math.ceil(el.getBoundingClientRect().width));
    const moreBtnWidth = Math.ceil(moreEl.getBoundingClientRect().width);

    const totalAllWidth =
      itemWidths.reduce((sum, w) => sum + w, 0) + navGap * Math.max(0, itemWidths.length - 1);

    const safetyBuffer = 24;
    const isXl = window.innerWidth >= 1280;
    const centeredSideMax = Math.max(logoWidth, rightWidth);
    const centeredBudget = innerWidth - 2 * centeredSideMax - 2 * safetyBuffer;
    const flexBudget = innerWidth - logoWidth - rightWidth - 2 * safetyBuffer;

    if (isXl && totalAllWidth <= centeredBudget) {
      setCanCenterXlNav(true);
      setVisibleNavCount(NAV_LINKS.length);
      return;
    }

    setCanCenterXlNav(false);

    if (totalAllWidth <= flexBudget) {
      setVisibleNavCount(NAV_LINKS.length);
      return;
    }

    let usedWidth = 0;
    let fitCount = 0;
    for (let i = 0; i < itemWidths.length; i++) {
      const nextItemWidth = itemWidths[i] + (fitCount > 0 ? navGap : 0);
      const neededWithMore = usedWidth + nextItemWidth + navGap + moreBtnWidth;
      if (neededWithMore <= flexBudget) {
        usedWidth += nextItemWidth;
        fitCount++;
      } else {
        break;
      }
    }

    setVisibleNavCount(Math.max(0, fitCount));
  }, []);

  React.useEffect(() => {
    recomputeVisibleNav();
    const rafId = window.requestAnimationFrame(recomputeVisibleNav);

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => recomputeVisibleNav())
        : null;

    if (observer) {
      if (headerRowRef.current) observer.observe(headerRowRef.current);
      if (logoGroupRef.current) observer.observe(logoGroupRef.current);
      if (rightCtasRef.current) observer.observe(rightCtasRef.current);
      if (measureNavRef.current) observer.observe(measureNavRef.current);
    }

    window.addEventListener('resize', recomputeVisibleNav);
    document.fonts?.ready?.then(() => recomputeVisibleNav()).catch(() => {});

    return () => {
      window.cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener('resize', recomputeVisibleNav);
    };
  }, [recomputeVisibleNav, isMounted, isAuthenticated, isPointsLoading, isAdmin]);

  React.useEffect(() => {
    if (visibleNavCount >= NAV_LINKS.length) {
      setMoreMenuOpen(false);
    }
  }, [visibleNavCount]);

  const visibleNavLinks = NAV_LINKS.slice(0, visibleNavCount);
  const overflowNavLinks = NAV_LINKS.slice(visibleNavCount);
  const isOverflowActive = overflowNavLinks.some(
    (item) => pathname === item.href || pathname.startsWith(item.href + '/')
  );

  return (
    <>
      {/* ── MAIN NAVBAR HEADER ── */}
      <header
        ref={headerRef}
        className={cn(
          'fixed top-0 left-0 right-0 z-[990] w-full transition-[background-color,border-color,transform] duration-300 ease-out border-b dark:border-slate-800 bg-white dark:bg-slate-950 border-slate-200/80 shadow-xs',
          mobileHeaderHidden &&
            !mobileMenuOpen &&
            !loginDrawerOpen &&
            !userMenuOpen &&
            !pointsMenuOpen &&
            'max-md:-translate-y-full max-md:pointer-events-none'
        )}
      >
        {/* Hidden measurer to compute exact desktop nav widths without layout flicker */}
        <div
          ref={measureNavRef}
          aria-hidden="true"
          className="pointer-events-none invisible fixed -top-[9999px] left-0 hidden md:flex items-center gap-1 sm:gap-1.5 lg:gap-2"
        >
          {NAV_LINKS.map((item) => (
            <span
              key={`measure-${item.href}`}
              data-measure-nav-item
              className="py-2.5 px-2 lg:px-3 text-xs lg:text-sm font-semibold whitespace-nowrap"
            >
              {item.label}
            </span>
          ))}
          <span
            data-measure-nav-more
            className="inline-flex items-center gap-1 py-2.5 px-2 lg:px-3 text-xs lg:text-sm font-semibold whitespace-nowrap"
          >
            <span>Các mục khác</span>
            <ChevronDown className="w-3.5 h-3.5 shrink-0" />
          </span>
        </div>

        <div
          ref={headerRowRef}
          className={cn(
            'mx-auto flex h-20 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8',
            isMounted &&
              canCenterXlNav &&
              'xl:grid xl:grid-cols-[minmax(max-content,1fr)_auto_minmax(max-content,1fr)]'
          )}
        >

          {/* ── Brand Logo & Mobile Sidebar Trigger ── */}
          <div
            ref={logoGroupRef}
            className={cn(
              'flex items-center gap-1.5 shrink-0',
              isMounted && canCenterXlNav && 'xl:justify-self-start'
            )}
          >
            {onOpenMobileSidebar && (
              <button
                type="button"
                onClick={onOpenMobileSidebar}
                className="p-1.5 -ml-1 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors md:hidden cursor-pointer"
                aria-label="Mở danh mục học sinh"
                title="Danh mục học sinh"
              >
                <Menu className="w-5 h-5 text-[#00B8DD]" />
              </button>
            )}

            <Link href="/" className="flex items-center group shrink-0">
              <picture className="block dark:hidden">
                <source srcSet="/schoolify-logo-nav.webp" type="image/webp" />
                <img
                  src="/schoolify-logo.png"
                  alt="Schoolify"
                  width={672}
                  height={224}
                  loading="eager"
                  decoding="sync"
                  fetchPriority="high"
                  suppressHydrationWarning
                  className="h-11 sm:h-12 md:h-14 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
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
                  fetchPriority="high"
                  suppressHydrationWarning
                  className="h-11 sm:h-12 md:h-14 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
                />
              </picture>
            </Link>
          </div>

          {/* ── Desktop Navigation Links ── */}
          <nav
            className={cn(
              'hidden md:flex items-center gap-1 sm:gap-1.5 lg:gap-2 h-full min-w-0',
              !isMounted && 'overflow-hidden',
              isMounted && canCenterXlNav && 'xl:justify-self-center'
            )}
          >
            {visibleNavLinks.map((item) => {
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname === item.href || pathname.startsWith(item.href + '/');

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
                  className={cn(
                    'relative py-2.5 px-2 lg:px-3 text-xs lg:text-sm font-semibold transition-colors whitespace-nowrap shrink-0',
                    isActive
                      ? 'text-[#007D99] dark:text-[#00B8DD]'
                      : 'text-slate-600 hover:text-[#007D99] dark:text-slate-300 dark:hover:text-[#00B8DD]'
                  )}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <motion.div
                      layoutId="navbar-active-underline"
                      className="absolute bottom-0 inset-x-1.5 h-[2.5px] bg-[#00B8DD] rounded-full"
                      transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                    />
                  )}
                </Link>
              );
            })}

            {overflowNavLinks.length > 0 && (
              <div
                ref={moreMenuRef}
                className="relative flex items-center h-full shrink-0"
                onMouseEnter={handleMoreMenuEnter}
                onMouseLeave={handleMoreMenuLeave}
              >
                <button
                  type="button"
                  onClick={() => setMoreMenuOpen((prev) => !prev)}
                  data-testid="navbar-more-menu-btn"
                  aria-expanded={moreMenuOpen}
                  aria-haspopup="menu"
                  className={cn(
                    'relative inline-flex items-center gap-1 py-2.5 px-2 lg:px-3 text-xs lg:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer rounded-xl',
                    isOverflowActive || moreMenuOpen
                      ? 'text-[#007D99] dark:text-[#00B8DD]'
                      : 'text-slate-600 hover:text-[#007D99] dark:text-slate-300 dark:hover:text-[#00B8DD]'
                  )}
                >
                  <span>Các mục khác</span>
                  <ChevronDown
                    className={cn(
                      'w-3.5 h-3.5 shrink-0 transition-transform duration-200',
                      moreMenuOpen && 'rotate-180'
                    )}
                  />
                  {isOverflowActive && (
                    <motion.div
                      layoutId="navbar-active-underline"
                      className="absolute bottom-0 inset-x-1.5 h-[2.5px] bg-[#00B8DD] rounded-full"
                      transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                    />
                  )}
                </button>

                <AnimatePresence>
                  {moreMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      transition={{ duration: 0.15, ease: 'easeOut' }}
                      data-testid="navbar-more-menu-dropdown"
                      role="menu"
                      className={cn(
                        'absolute top-[calc(100%-10px)] w-56 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xl shadow-slate-900/10 dark:shadow-black/50 p-1.5 z-50',
                        visibleNavCount === 0 ? 'left-0' : 'right-0'
                      )}
                    >
                      {overflowNavLinks.map((item) => {
                        const isActive =
                          item.href === '/'
                            ? pathname === '/'
                            : pathname === item.href || pathname.startsWith(item.href + '/');

                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            prefetch={false}
                            role="menuitem"
                            onClick={() => setMoreMenuOpen(false)}
                            className={cn(
                              'flex items-center justify-between px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors',
                              isActive
                                ? 'bg-[#E6F8FC] text-[#007D99] dark:bg-[#00B8DD]/15 dark:text-[#00B8DD]'
                                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#007D99] dark:hover:text-[#00B8DD]'
                            )}
                          >
                            <span>{item.label}</span>
                            {isActive && (
                              <span className="w-1.5 h-1.5 rounded-full bg-[#00B8DD] shrink-0" />
                            )}
                          </Link>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </nav>

          {/* ── Desktop Right CTAs ── */}
          <div
            ref={rightCtasRef}
            className={cn(
              'hidden md:flex items-center justify-end gap-2.5 shrink-0',
              isMounted && canCenterXlNav && 'xl:justify-self-end'
            )}
          >
            {!isMounted ? (
              <div
                className="flex items-center gap-2.5 shrink-0"
                aria-busy="true"
                aria-label="Đang tải thanh công cụ tài khoản..."
              >
                {/* 1. Chat AI Robot icon skeleton */}
                <div className="h-9 w-9 rounded-full border border-slate-200/80 dark:border-slate-800 sk-bone sk-bone--brand shrink-0" />
                {/* 2. Notification Bell icon skeleton */}
                <div className="h-9 w-9 rounded-full border border-slate-200/80 dark:border-slate-800 sk-bone shrink-0" />
                {/* 3. Theme Toggle icon skeleton */}
                <div className="h-9 w-9 rounded-full border border-slate-200/80 dark:border-slate-800 sk-bone shrink-0" />
                {/* 4. Tia Sáng & Ngọc Tri Thức pill skeleton */}
                <div className="inline-flex h-9 items-center gap-2 px-3 rounded-full bg-slate-100/70 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 select-none shrink-0">
                  <div className="flex items-center gap-1.5">
                    <div className="w-3.5 h-3.5 rounded-full sk-bone sk-bone--amber" />
                    <div className="w-4 h-3 rounded-md sk-bone" />
                  </div>
                  <span className="text-slate-300 dark:text-slate-700 font-light select-none">|</span>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3.5 h-3.5 rounded-full sk-bone sk-bone--brand" />
                    <div className="w-8 h-3 rounded-md sk-bone" />
                  </div>
                </div>
                {/* 5. User Avatar icon skeleton */}
                <div className="h-9 w-9 rounded-full border border-slate-200/80 dark:border-slate-800 sk-bone shrink-0" />
              </div>
            ) : (
              <>
                <ChatHeaderButton />
                <NotificationBellMenu />
                <ThemeToggle />

                {isAuthenticated && user ? (
              <div className="flex items-center gap-2.5">
                {/* Diamond / Exam Energy Points Badge (Chỉ hiển thị cho học sinh đã đăng nhập) */}
                {isPointsLoading ? (
                  <div
                    className="inline-flex h-9 items-center gap-2 px-3 rounded-full bg-slate-100/70 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 select-none shrink-0"
                    aria-busy="true"
                    aria-label="Đang tải điểm..."
                  >
                    <div className="flex items-center gap-1.5">
                      <div className="w-3.5 h-3.5 rounded-full sk-bone sk-bone--amber" />
                      <div className="w-4 h-3 rounded-md sk-bone" />
                    </div>
                    <span className="text-slate-300 dark:text-slate-700 font-light select-none">|</span>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3.5 h-3.5 rounded-full sk-bone sk-bone--brand" />
                      <div className="w-8 h-3 rounded-md sk-bone" />
                    </div>
                  </div>
                ) : (
                  <div
                    className="relative"
                    onMouseEnter={handlePointsMenuEnter}
                    onMouseLeave={handlePointsMenuLeave}
                  >
                    <Link
                      href="/student/rewards"
                      onClick={(e) => {
                        if (isAdmin) {
                          e.preventDefault();
                          setPointsMenuOpen((prev) => !prev);
                        }
                      }}
                      onDoubleClick={(e) => {
                        if (isAdmin) {
                          e.preventDefault();
                          e.stopPropagation();
                          setPointsMenuOpen(false);
                          setAdminPointsModalOpen(true);
                        }
                      }}
                      className={cn(
                        "inline-flex h-9 items-center gap-2 px-3 rounded-full bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer shadow-xs select-none",
                        isAdmin && "hover:border-amber-400 hover:ring-2 hover:ring-amber-400/20"
                      )}
                      title={
                        isAdmin
                          ? "⚡ Quản trị viên: Nhấn đúp (2 lần) để chỉnh sửa điểm trực tiếp | ✨ Tia Sáng & 💎 Ngọc Tri Thức"
                          : "✨ Tia Sáng tạo đề hôm nay | 💎 Ngọc Tri Thức tích lũy vĩnh viễn"
                      }
                      data-testid="navbar-points-badge"
                    >
                      <div
                        onClick={(e) => {
                          if (isAdmin) {
                            e.preventDefault();
                            e.stopPropagation();
                          }
                        }}
                        onDoubleClick={(e) => {
                          if (isAdmin) {
                            e.preventDefault();
                            e.stopPropagation();
                            setPointsMenuOpen(false);
                            setAdminPointsModalOpen(true);
                          }
                        }}
                        className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold cursor-pointer"
                        data-testid="navbar-tiasang-badge"
                      >
                        <TiaSangIcon className="w-4 h-4" />
                        <span className="tabular-nums">{tokenBalance}</span>
                      </div>
                      <span className="text-slate-300 dark:text-slate-700 font-light">|</span>
                      <div
                        onClick={(e) => {
                          if (isAdmin) {
                            e.preventDefault();
                            e.stopPropagation();
                          }
                        }}
                        onDoubleClick={(e) => {
                          if (isAdmin) {
                            e.preventDefault();
                            e.stopPropagation();
                            setPointsMenuOpen(false);
                            setAdminPointsModalOpen(true);
                          }
                        }}
                        className="flex items-center gap-1 text-[#00B8DD] font-bold cursor-pointer"
                        data-testid="navbar-ngoc-badge"
                      >
                        <NgocIcon className="w-4 h-4" />
                        <span className="tabular-nums text-slate-800 dark:text-slate-100">{diamondsBalance}</span>
                      </div>
                    </Link>

                    {/* Submenu: Điểm thưởng & Lịch sử */}
                    <AnimatePresence>
                      {pointsMenuOpen && (() => {
                        const normalizedActivePkg = String(activePackage || 'FREE').toUpperCase();
                        const isVipActive = normalizedActivePkg === 'STUDENT_100K';

                        return (
                          <motion.div
                            initial={{ opacity: 0, y: 8, scale: 0.96 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 6, scale: 0.96 }}
                            transition={{ duration: 0.15, ease: 'easeOut' }}
                            className="absolute right-0 top-full mt-2 w-[364px] max-w-[calc(100vw-24px)] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xl shadow-slate-900/15 dark:shadow-black/60 p-4 z-50 text-slate-800 dark:text-slate-100"
                          >
                            {/* Số dư 2 loại điểm */}
                            <div className="grid grid-cols-2 gap-2.5">
                              <div
                                onDoubleClick={(e) => {
                                  if (isAdmin) {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setPointsMenuOpen(false);
                                    setAdminPointsModalOpen(true);
                                  }
                                }}
                                className={cn(
                                  "p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 select-none",
                                  isAdmin && "cursor-pointer hover:border-amber-400 hover:ring-1 hover:ring-amber-400/40"
                                )}
                                title={isAdmin ? "Nhấn đúp 2 lần để chỉnh điểm Tia Sáng" : undefined}
                              >
                                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                                  <TiaSangIcon className="w-4 h-4" flat />
                                  <span>Tia Sáng</span>
                                </div>
                                <div className="mt-1 flex items-baseline gap-0.5 tabular-nums">
                                  <span className="text-2xl font-black text-amber-900 dark:text-amber-200">{tokenBalance}</span>
                                </div>
                                <p className="text-[10px] text-amber-700/80 dark:text-amber-400/80">Tự động +9 mỗi ngày</p>
                              </div>

                              <div
                                onDoubleClick={(e) => {
                                  if (isAdmin) {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setPointsMenuOpen(false);
                                    setAdminPointsModalOpen(true);
                                  }
                                }}
                                className={cn(
                                  "p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 select-none",
                                  isAdmin && "cursor-pointer hover:border-cyan-400 hover:ring-1 hover:ring-cyan-400/40"
                                )}
                                title={isAdmin ? "Nhấn đúp 2 lần để chỉnh điểm Ngọc Tri Thức" : undefined}
                              >
                                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-cyan-700 dark:text-cyan-400">
                                  <NgocIcon className="w-4 h-4" flat />
                                  <span>Ngọc Tri Thức</span>
                                </div>
                                <div className="mt-1 tabular-nums">
                                  <span className="text-2xl font-black text-cyan-900 dark:text-cyan-200">{diamondsBalance}</span>
                                </div>
                                <p className="text-[10px] text-cyan-700/80 dark:text-cyan-400/80">Tích lũy vĩnh viễn</p>
                              </div>
                            </div>

                            {/* Quy tắc tính điểm Tia Sáng & Ngọc Tri Thức (bố cục bảng gọn gàng, dễ tra cứu) */}
                            <div className="mt-3 rounded-xl bg-slate-50/95 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 overflow-hidden">
                              <div className="px-3 py-1.5 border-b border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between gap-2 bg-slate-100/70 dark:bg-slate-800/80">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                  Quy tắc luyện đề
                                </span>
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100/80 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                                  <span>Điểm danh</span>
                                  <span className="inline-flex items-center gap-0.5 font-bold tabular-nums">
                                    +9<TiaSangIcon className="w-2.5 h-2.5" flat />
                                  </span>
                                </span>
                              </div>

                              <div className="divide-y divide-slate-200/70 dark:divide-slate-700/60 text-[11px]">
                                {/* Hàng 1: Đề Cơ bản & Trung bình */}
                                <div className="px-3 py-2 flex items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="font-semibold text-slate-800 dark:text-slate-100 leading-tight">
                                      Cơ bản &amp; Trung bình
                                    </p>
                                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                                      <span>Phí:</span>
                                      <span className="inline-flex items-center gap-0.5 font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                                        -3 / -4<TiaSangIcon className="w-2.5 h-2.5" flat />
                                      </span>
                                    </p>
                                  </div>
                                  <div className="text-right shrink-0 space-y-0.5 tabular-nums">
                                    <div className="flex items-center justify-end gap-1.5 text-[10.5px]">
                                      <span className="text-slate-500 dark:text-slate-400">8.5–9.9đ</span>
                                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-100/80 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold">
                                        +1<TiaSangIcon className="w-2.5 h-2.5" flat />
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-end gap-1.5 text-[10.5px]">
                                      <span className="text-slate-500 dark:text-slate-400">Đạt 10đ</span>
                                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-100/80 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold">
                                        +2<TiaSangIcon className="w-2.5 h-2.5" flat />
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {/* Hàng 2: Đề Cấp Khó / Nâng cao */}
                                <div className="px-3 py-2 flex items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="font-semibold text-[#007D99] dark:text-[#5CE1FF] leading-tight">
                                      Cấp Khó / Nâng cao
                                    </p>
                                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                                      <span>Phí:</span>
                                      <span className="inline-flex items-center gap-0.5 font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                                        -9<TiaSangIcon className="w-2.5 h-2.5" flat />
                                      </span>
                                    </p>
                                  </div>
                                  <div className="text-right shrink-0 space-y-0.5 tabular-nums">
                                    <div className="flex items-center justify-end gap-1.5 text-[10.5px]">
                                      <span className="text-slate-500 dark:text-slate-400">8.5–9.9đ</span>
                                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-cyan-100/80 dark:bg-cyan-950/60 text-[#007D99] dark:text-[#5CE1FF] font-bold">
                                        +1<NgocIcon className="w-2.5 h-2.5" flat />
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-end gap-1.5 text-[10.5px]">
                                      <span className="text-slate-500 dark:text-slate-400">Đạt 10đ</span>
                                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-cyan-100/80 dark:bg-cyan-950/60 text-[#007D99] dark:text-[#5CE1FF] font-bold">
                                        +2<NgocIcon className="w-2.5 h-2.5" flat />
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {/* Hàng 3: Dưới 5.0 điểm */}
                                <div className="px-3 py-2 flex items-center justify-between gap-2 bg-rose-50/40 dark:bg-rose-950/15">
                                  <div className="min-w-0">
                                    <p className="font-semibold text-rose-600 dark:text-rose-400 leading-tight">
                                      Điểm dưới 5.0đ
                                    </p>
                                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                                      Miễn trừ bài luyện khắc phục
                                    </p>
                                  </div>
                                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-rose-100/80 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 font-bold text-[10.5px] shrink-0 tabular-nums">
                                    -1<TiaSangIcon className="w-2.5 h-2.5" flat />
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Footer: gói đang sử dụng & liên kết (gói cao nhất -> Gia hạn gói, các gói còn lại -> Nâng cấp gói) */}
                            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-xs">
                              <Link
                                href="/pricing"
                                onClick={() => setPointsMenuOpen(false)}
                                className="text-slate-600 dark:text-slate-300 hover:text-[#00B8DD] transition-colors truncate"
                                title={
                                  isVipActive
                                    ? 'Bạn đang dùng gói cao nhất — bấm để gia hạn cho tháng tiếp theo'
                                    : 'Xem & nâng cấp gói'
                                }
                              >
                                {isVipActive
                                  ? '👑 Thủ Khoa VIP'
                                  : normalizedActivePkg === 'STUDENT_50K'
                                    ? '🔥 Bứt Phá'
                                    : '🌱 Tân Binh'}
                                <span className="text-[#00B8DD] font-semibold">
                                  {isVipActive ? ' · Gia hạn gói' : ' · Nâng cấp gói'}
                                </span>
                              </Link>
                              <Link
                                href="/student/rewards"
                                onClick={() => setPointsMenuOpen(false)}
                                className="text-[#00B8DD] hover:underline font-bold flex items-center gap-1 shrink-0"
                              >
                                Lịch sử &amp; Đổi quà <ArrowRight className="w-3.5 h-3.5" />
                              </Link>
                            </div>
                          </motion.div>
                        );
                      })()}
                    </AnimatePresence>
                  </div>
                )}

                {/* User Avatar with Hover Submenu */}
                <div
                  className="relative"
                  onMouseEnter={handleUserMenuEnter}
                  onMouseLeave={handleUserMenuLeave}
                >
                  <button
                    onClick={() => setUserMenuOpen((prev) => !prev)}
                    className="flex items-center justify-center p-0.5 rounded-full hover:ring-2 hover:ring-[#00B8DD] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B8DD]"
                    aria-label="Quản lý trang cá nhân"
                    title={user.fullname || 'Trang cá nhân'}
                  >
                    <AvatarFrame tier={frameTier} size="sm" showBadge={false}>
                      <Avatar
                        src={user.avatar_url || (user as any).avatarUrl || (user as any).avatar}
                        alt={user.fullname}
                        fallback={user.fullname?.charAt(0).toUpperCase() || 'U'}
                        size="sm"
                        className="w-9 h-9 border border-slate-200 dark:border-slate-700 shadow-xs"
                      />
                    </AvatarFrame>
                  </button>

                  {/* Submenu Dropdown */}
                  <AnimatePresence>
                    {userMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.96 }}
                        transition={{ duration: 0.15, ease: 'easeOut' }}
                        className="absolute right-0 top-full mt-2 w-72 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xl shadow-slate-900/15 dark:shadow-black/60 p-2.5 z-50 text-slate-800 dark:text-slate-100"
                      >
                        {/* Header Profile Info (Bấm vào để vào trang cá nhân) */}
                        <Link
                          href={user.role === 'SUPER_ADMIN' ? '/admin/dashboard' : '/student'}
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 mb-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer group"
                          title="Xem trang thông tin cá nhân"
                        >
                          <AvatarFrame tier={frameTier} size="md">
                            <Avatar
                              src={user.avatar_url || (user as any).avatarUrl || (user as any).avatar}
                              alt={user.fullname}
                              fallback={user.fullname?.charAt(0).toUpperCase() || 'U'}
                              size="md"
                              className="w-10 h-10 border border-slate-200 dark:border-slate-700 shadow-xs shrink-0"
                            />
                          </AvatarFrame>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-[#00B8DD] transition-colors">
                              {user.fullname || 'Người dùng'}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {user.email || 'user@schoolify.edu.vn'}
                            </p>
                            <div className="mt-1">
                              <span className="inline-flex items-center text-[9px] font-bold px-2 py-0.5 rounded-full bg-[#00B8DD]/15 text-[#007D99] dark:text-[#00B8DD]">
                                {user.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Người Luyện Thi'}
                              </span>
                            </div>
                          </div>
                        </Link>

                        {/* Navigation Items */}
                        <div className="space-y-0.5 text-xs">
                          {user.role === 'SUPER_ADMIN' ? (
                            <>
                              <Link
                                href="/admin/dashboard"
                                onClick={() => setUserMenuOpen(false)}
                                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary transition-colors font-medium"
                              >
                                <LayoutDashboard className="w-4 h-4 text-emerald-500" />
                                <span>Quản Trị Hệ Thống</span>
                              </Link>
                              <Link
                                href="/luyen-thi"
                                onClick={() => setUserMenuOpen(false)}
                                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary transition-colors font-medium"
                              >
                                <Sparkles className="w-4 h-4 text-[#00B8DD]" />
                                <span>Cổng Luyện Thi K-12</span>
                              </Link>
                              <Link
                                href="/admin/account"
                                onClick={() => setUserMenuOpen(false)}
                                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary transition-colors font-medium"
                              >
                                <User className="w-4 h-4 text-primary" />
                                <span>Tài Khoản Admin</span>
                              </Link>
                            </>
                          ) : (
                            <>
                              <Link
                                href="/student/practice"
                                prefetch={false}
                                onClick={() => setUserMenuOpen(false)}
                                className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-cyan-50 dark:bg-cyan-950/50 text-[#007D99] dark:text-[#00B8DD] hover:bg-cyan-100 dark:hover:bg-cyan-900/60 transition-colors font-bold mb-1"
                              >
                                <Sparkles className="w-4 h-4 text-[#00B8DD]" />
                                <span>Hồ Sơ Năng Lực</span>
                              </Link>
                              <Link
                                href="/student"
                                prefetch={false}
                                onClick={() => setUserMenuOpen(false)}
                                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary transition-colors font-medium"
                              >
                                <User className="w-4 h-4 text-primary" />
                                <span>Thông Tin Cá Nhân</span>
                              </Link>
                              <Link
                                href="/student/exams"
                                prefetch={false}
                                onClick={() => setUserMenuOpen(false)}
                                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary transition-colors font-medium"
                              >
                                <Award className="w-4 h-4 text-amber-500" />
                                <span>Lịch Sử Luyện Đề</span>
                              </Link>
                              <Link
                                href="/leaderboard"
                                prefetch={false}
                                onClick={() => setUserMenuOpen(false)}
                                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary transition-colors font-medium"
                              >
                                <Award className="w-4 h-4 text-sky-500" />
                                <span>Bảng Xếp Hạng</span>
                              </Link>
                              <Link
                                href="/student/achievements"
                                prefetch={false}
                                onClick={() => setUserMenuOpen(false)}
                                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary transition-colors font-medium"
                              >
                                <Trophy className="w-4 h-4 text-[#00B8DD]" />
                                <span>Thành Tựu &amp; Danh Hiệu</span>
                              </Link>
                              <Link
                                href="/student/rewards"
                                prefetch={false}
                                onClick={() => setUserMenuOpen(false)}
                                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary transition-colors font-medium"
                              >
                                <ShoppingBag className="w-4 h-4 text-emerald-500" />
                                <span>Cửa Hàng</span>
                              </Link>
                              <Link
                                href="/student/inventory"
                                prefetch={false}
                                onClick={() => setUserMenuOpen(false)}
                                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary transition-colors font-medium"
                              >
                                <Gift className="w-4 h-4 text-violet-500" />
                                <span>Túi Đồ</span>
                              </Link>
                              <Link
                                href="/student/orders"
                                prefetch={false}
                                onClick={() => setUserMenuOpen(false)}
                                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary transition-colors font-medium"
                              >
                                <Receipt className="w-4 h-4 text-[#00B8DD]" />
                                <span>Lịch Sử Thanh Toán</span>
                              </Link>
                            </>
                          )}

                          <Link
                            href="/student/rewards"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center justify-between px-3 py-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary transition-colors font-medium pt-1.5 border-t border-slate-100 dark:border-slate-800/80"
                          >
                            <div className="flex items-center gap-2.5">
                              <TiaSangIcon className="w-4 h-4" />
                              <span>Tia Sáng làm đề</span>
                            </div>
                            <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">
                              {tokenBalance}
                            </span>
                          </Link>
                        </div>

                        {/* Divider & Logout */}
                        <div className="mt-1 pt-1 border-t border-slate-100 dark:border-slate-800">
                          <button
                            onClick={() => {
                              setUserMenuOpen(false);
                              logout();
                            }}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-semibold text-xs w-full transition-colors cursor-pointer"
                          >
                            <LogOut className="w-4 h-4" />
                            <span>Đăng xuất</span>
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            ) : (
              /* Guest default user icon button → Opens login drawer (distinct from logged-in letter Avatar) */
              <button
                type="button"
                onClick={() => setLoginDrawerOpen(true)}
                data-testid="navbar-login-btn"
                aria-label="Đăng nhập"
                title="Đăng nhập tài khoản"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-dashed border-slate-300 dark:border-slate-600 bg-slate-50/80 hover:bg-[#00B8DD]/10 dark:bg-slate-900/70 dark:hover:bg-[#00B8DD]/15 text-slate-500 hover:text-[#009BBD] dark:text-slate-400 dark:hover:text-[#5CE1FF] hover:border-[#00B8DD] transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B8DD]"
              >
                <User className="w-4 h-4" />
              </button>
            )}
              </>
            )}
          </div>

          {/* ── Mobile Hamburger & Theme ── */}
          <div className="flex items-center gap-1.5 sm:gap-2 md:hidden shrink-0">
            {!isMounted ? (
              <div
                className="flex items-center gap-1.5 sm:gap-2 shrink-0"
                aria-busy="true"
                aria-label="Đang tải thanh công cụ..."
              >
                <div className="h-9 w-9 rounded-full border border-slate-200/80 dark:border-slate-800 sk-bone sk-bone--brand shrink-0" />
                <div className="h-9 w-9 rounded-full border border-slate-200/80 dark:border-slate-800 sk-bone shrink-0" />
                <div className="hidden sm:inline-flex h-9 w-9 rounded-full border border-slate-200/80 dark:border-slate-800 sk-bone shrink-0" />
                <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 h-7 rounded-full bg-slate-100/70 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 select-none shrink-0">
                  <div className="flex items-center gap-1">
                    <div className="w-3 h-3 rounded-full sk-bone sk-bone--amber" />
                    <div className="w-4 h-2.5 rounded sk-bone" />
                  </div>
                  <span className="text-slate-300 dark:text-slate-600 select-none">|</span>
                  <div className="flex items-center gap-1">
                    <div className="w-3 h-3 rounded-full sk-bone sk-bone--brand" />
                    <div className="w-7 h-2.5 rounded sk-bone" />
                  </div>
                </div>
                <div className="h-9 w-9 rounded-full border border-slate-200/80 dark:border-slate-800 sk-bone shrink-0" />
              </div>
            ) : (
              <>
                <ChatHeaderButton />
                <NotificationBellMenu />
                <div className="hidden sm:inline-flex">
                  <ThemeToggle />
                </div>
                {isAuthenticated && user && (
                  isPointsLoading ? (
                    <div
                      className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 h-7 rounded-full bg-slate-100/70 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 select-none shrink-0"
                      aria-busy="true"
                      aria-label="Đang tải điểm..."
                    >
                      <div className="flex items-center gap-1">
                        <div className="w-3 h-3 rounded-full sk-bone sk-bone--amber" />
                        <div className="w-4 h-2.5 rounded sk-bone" />
                      </div>
                      <span className="text-slate-300 dark:text-slate-600 select-none">|</span>
                      <div className="flex items-center gap-1">
                        <div className="w-3 h-3 rounded-full sk-bone sk-bone--brand" />
                        <div className="w-7 h-2.5 rounded sk-bone" />
                      </div>
                    </div>
                  ) : (
                    <Link
                      href="/student/rewards"
                      onClick={(e) => {
                        if (isAdmin) {
                          e.preventDefault();
                          setAdminPointsModalOpen(true);
                        }
                      }}
                      onDoubleClick={(e) => {
                        if (isAdmin) {
                          e.preventDefault();
                          e.stopPropagation();
                          setAdminPointsModalOpen(true);
                        }
                      }}
                      className={cn(
                        "hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold border border-slate-200/80 dark:border-slate-700/80 select-none shrink-0",
                        isAdmin && "hover:border-amber-400"
                      )}
                      title={isAdmin ? "⚡ Quản trị viên: Chạm hoặc nhấn đúp để chỉnh sửa điểm" : "✨ Tia Sáng tạo đề | 💎 Ngọc Tri Thức"}
                      data-testid="mobile-navbar-points-badge"
                    >
                      <div className="flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-bold">
                        <TiaSangIcon className="w-3.5 h-3.5" />
                        <span className="tabular-nums">{tokenBalance}</span>
                      </div>
                      <span className="text-slate-300 dark:text-slate-600">|</span>
                      <div className="flex items-center gap-0.5 text-[#00B8DD] font-bold">
                        <NgocIcon className="w-3.5 h-3.5" />
                        <span className="tabular-nums text-slate-800 dark:text-slate-100">{diamondsBalance}</span>
                      </div>
                    </Link>
                  )
                )}

                {isAuthenticated && user ? (
              <Link
                href={user.role === 'SUPER_ADMIN' ? '/admin/dashboard' : '/student'}
                className="flex items-center justify-center p-0.5 rounded-full hover:ring-2 hover:ring-[#00B8DD] transition-all shrink-0"
                title={user.fullname || 'Trang cá nhân'}
              >
                <AvatarFrame tier={frameTier} size="xs" showBadge={false}>
                  <Avatar
                    src={user.avatar_url || (user as any).avatarUrl || (user as any).avatar}
                    alt={user.fullname}
                    fallback={user.fullname?.charAt(0).toUpperCase() || 'U'}
                    size="sm"
                    className="w-8 h-8 border border-slate-200 dark:border-slate-700 shadow-xs"
                  />
                </AvatarFrame>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setLoginDrawerOpen(true)}
                data-testid="navbar-login-btn-mobile"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-dashed border-slate-300 dark:border-slate-600 bg-slate-50/80 hover:bg-[#00B8DD]/10 dark:bg-slate-900/70 dark:hover:bg-[#00B8DD]/15 text-slate-500 hover:text-[#009BBD] dark:text-slate-400 dark:hover:text-[#5CE1FF] hover:border-[#00B8DD] transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B8DD]"
                aria-label="Đăng nhập"
                title="Đăng nhập tài khoản"
              >
                <User className="w-4 h-4" />
              </button>
            )}
              </>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="rounded-xl p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* ── MOBILE MENU DRAWER ── */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              data-lenis-prevent=""
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: 'easeOut' as const }}
              className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 pt-4 pb-6 md:hidden shadow-lg"
            >
              <div className="flex flex-col space-y-4">
                {/* Thanh ví Tia Sáng / Ngọc & Giao diện Sáng/Tối cho màn hình nhỏ (< sm) */}
                <div className="flex sm:hidden items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                  {isAuthenticated && user ? (
                    <Link
                      href="/student/rewards"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold border border-slate-200/80 dark:border-slate-700"
                    >
                      <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 tabular-nums">
                        <TiaSangIcon className="w-3.5 h-3.5" />
                        {tokenBalance}
                      </span>
                      <span className="text-slate-300 dark:text-slate-600">|</span>
                      <span className="inline-flex items-center gap-1 text-[#007D99] dark:text-[#5CE1FF] tabular-nums">
                        <NgocIcon className="w-3.5 h-3.5" />
                        {diamondsBalance}
                      </span>
                    </Link>
                  ) : (
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Giao diện hiển thị
                    </span>
                  )}
                  <ThemeToggle />
                </div>

                <div className="space-y-1">
                  {NAV_LINKS.map((item) => {
                    const isActive =
                      item.href === '/'
                        ? pathname === '/'
                        : pathname === item.href || pathname.startsWith(item.href + '/');

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={cn(
                          'block px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors',
                          isActive
                            ? 'text-[#007D99] dark:text-[#00B8DD] font-bold bg-[#E6F8FC]/60 dark:bg-slate-800 border-l-4 border-[#00B8DD]'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        )}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>

                {!isAuthenticated && (
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2.5">
                    <button
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setLoginDrawerOpen(true);
                      }}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm text-slate-800 dark:text-slate-100 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                    >
                      <LogIn className="w-4 h-4 text-[#00B8DD]" />
                      <span>Đăng Nhập</span>
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ── LOGIN ROLE DRAWER (RIGHT SIDEBAR) ── */}
      <AnimatePresence>
        {loginDrawerOpen && (
          <div
            data-lenis-prevent=""
            data-lenis-prevent-wheel=""
            data-lenis-prevent-touch=""
            className="fixed inset-0 z-[999] overflow-hidden"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setLoginDrawerOpen(false)}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
            />

            <div className="fixed inset-y-0 right-0 flex max-w-full pl-10">
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="w-screen max-w-md bg-white dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col justify-between"
              >
                <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-300">
                        <LogIn className="w-4 h-4" />
                      </div>
                      <div>
                        <h2 className="text-sm font-semibold text-slate-900 dark:text-white leading-tight">
                          Đăng Nhập Schoolify
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Chọn phân hệ của bạn để tiếp tục
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setLoginDrawerOpen(false)}
                      className="rounded-lg p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      aria-label="Đóng"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Drawer Body - Role Login Cards */}
                <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 space-y-3" data-lenis-prevent="">
                  <div className="flex items-center justify-between mb-1.5 px-0.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Chọn cổng đăng nhập
                    </span>
                  </div>

                  {LOGIN_ROLES.map((role) => {
                    const Icon = role.icon;
                    return (
                      <a
                        key={role.id}
                        href={role.href}
                        onClick={(e) => {
                          e.preventDefault();
                          setLoginDrawerOpen(false);
                          if (typeof window !== 'undefined') {
                            const width = 500;
                            const height = 720;
                            const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
                            const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));
                            const popupUrl = `${role.href}${role.href.includes('?') ? '&' : '?'}popup=1`;
                            const sub = window.open(
                              popupUrl,
                              `SchoolifyAuth_${role.id}`,
                              `width=${width},height=${height},left=${left},top=${top},menubar=no,toolbar=no,location=no,status=no,resizable=yes,scrollbars=yes`
                            );
                            subWindowRef.current = sub;
                          }
                        }}
                        className="group flex items-start gap-3.5 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-[#00B8DD]/40 hover:bg-slate-50/70 dark:hover:bg-slate-850/80 transition-all duration-150 cursor-pointer block"
                      >
                        <div className="h-10 w-10 rounded-lg flex items-center justify-center shrink-0 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700/80 group-hover:text-[#00B8DD] group-hover:border-[#00B8DD]/30 group-hover:bg-[#00B8DD]/5 transition-colors">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#00B8DD] transition-colors truncate">
                              {role.label}
                            </p>
                            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                              {role.badge}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                            {role.desc}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-slate-900 dark:group-hover:text-slate-100 group-hover:translate-x-0.5 transition-all shrink-0 mt-3" />
                      </a>
                    );
                  })}

                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800/80 mt-4 text-xs text-slate-500 dark:text-slate-400 flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-medium text-slate-700 dark:text-slate-300">Đăng nhập nhanh không cần mật khẩu</span>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Xác thực tức thì bằng tài khoản Google (Gmail) hoặc nhận mã OTP gửi qua số điện thoại.
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Admin Points Edit Modal (Nhấn đúp 2 lần vào số điểm để mở) */}
      {isAdmin && (
        <AdminPointsEditModal
          isOpen={adminPointsModalOpen}
          onClose={() => setAdminPointsModalOpen(false)}
          currentTokenBalance={tokenBalance}
          currentDiamondsBalance={diamondsBalance}
          userId={user?.id}
          onUpdated={(newPoints, newDiamonds) => {
            setTokenBalance(newPoints);
            setDiamondsBalance(newDiamonds);
          }}
        />
      )}
    </>
  );
}
