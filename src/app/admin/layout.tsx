'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import { DashboardLayoutWrapper } from '@/components/layout/DashboardLayoutWrapper';
import { useAuthStore } from '@/store/auth.store';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, token, currentRole, isAuthenticated, setRole, logout } = useAuthStore();
  const [authHydrated, setAuthHydrated] = React.useState(false);

  React.useEffect(() => {
    if (useAuthStore.persist?.hasHydrated?.()) {
      const timer = setTimeout(() => setAuthHydrated(true), 0);
      return () => clearTimeout(timer);
    }
    const unsub = useAuthStore.persist?.onFinishHydration?.(() => {
      setAuthHydrated(true);
    });
    const timer = setTimeout(() => setAuthHydrated(true), 150);
    return () => {
      unsub?.();
      clearTimeout(timer);
    };
  }, []);

  const isRootOrLogin = pathname === '/admin' || pathname === '/admin/login';

  const isAdminRole = React.useMemo(() => {
    if (!user) return false;
    const uRole = String(user.role || '').toUpperCase();
    const cRole = String(currentRole || '').toUpperCase();
    return uRole === 'SUPER_ADMIN' || uRole === 'ADMIN' || cRole === 'SUPER_ADMIN' || cRole === 'ADMIN';
  }, [user, currentRole]);

  const hasRealJwt = React.useMemo(() => {
    return typeof token === 'string' && token.trim().split('.').length === 3;
  }, [token]);

  const redirectTriggeredRef = React.useRef(false);

  React.useEffect(() => {
    if (!authHydrated) return;

    // Xóa cookie mock cũ nếu tồn tại trong trình duyệt để không ghi đè JWT thật từ Backend
    if (typeof document !== 'undefined' && document.cookie.includes('access_token=mock-')) {
      document.cookie = 'access_token=; path=/; max-age=0; SameSite=Lax';
    }

    const forceReauthToAdminLogin = async (shouldClearStore: boolean) => {
      if (isRootOrLogin || redirectTriggeredRef.current) return;
      redirectTriggeredRef.current = true;
      if (shouldClearStore) {
        logout();
      }
      // Xóa HttpOnly access_token ở Backend trước khi về /admin để proxy.ts không đá ngược lại /admin/dashboard
      try {
        await fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'include' });
      } catch {}
      if (typeof window !== 'undefined') {
        window.location.replace('/admin');
      } else {
        router.replace('/admin');
      }
    };

    // Nếu chưa đăng nhập hoặc mất JWT trong localStorage mà vào /admin/* -> dọn cookie HttpOnly rồi về /admin
    if (!isAuthenticated || !user) {
      void forceReauthToAdminLogin(false);
      return;
    }

    // Nếu đang ở /admin/* nhưng chỉ có token mock cũ hoặc thiếu JWT 3 phần -> dọn phiên và yêu cầu đăng nhập lại
    if (isAdminRole && !hasRealJwt) {
      void forceReauthToAdminLogin(true);
      return;
    }

    // Nếu đã đăng nhập nhưng role != admin -> đưa ra trang 403
    if (!isAdminRole) {
      if (!isRootOrLogin) {
        router.replace('/403');
      }
      return;
    }

    // Chỉ đồng bộ cookie access_token nếu đang giữ JWT thật (3 phần)
    if (typeof document !== 'undefined' && hasRealJwt && !document.cookie.includes('access_token=')) {
      document.cookie = `access_token=${token}; path=/; max-age=2592000; SameSite=Lax`;
    }

    // Đồng bộ currentRole = SUPER_ADMIN cho menu Sidebar Admin
    if (currentRole !== 'SUPER_ADMIN') {
      setRole('SUPER_ADMIN');
    }
  }, [authHydrated, isAuthenticated, user, token, hasRealJwt, isAdminRole, isRootOrLogin, currentRole, setRole, logout, router]);

  if (isRootOrLogin) {
    return <>{children}</>;
  }

  const isAuthorized = Boolean(authHydrated && isAuthenticated && user && isAdminRole && hasRealJwt);

  if (!isAuthorized) {
    return (
      <div className="min-h-screen w-full bg-slate-950 flex items-center justify-center">
        <RefreshCw className="w-6 h-6 animate-spin text-[#00B8DD]" />
      </div>
    );
  }

  return <DashboardLayoutWrapper>{children}</DashboardLayoutWrapper>;
}
