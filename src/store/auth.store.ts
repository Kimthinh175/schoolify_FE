'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, SystemRole } from '@/types';

export const PROFILE_UPDATED_EVENT = 'schoolify-profile-updated';

export function notifyProfileUpdated(userPartial?: Partial<User>) {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(
      new CustomEvent(PROFILE_UPDATED_EVENT, {
        detail: { user: userPartial, updatedAt: Date.now() },
      })
    );
    window.dispatchEvent(new Event('knowledge-profile-updated'));
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel('schoolify_auth_channel');
      ch.postMessage({ type: 'PROFILE_UPDATED', user: userPartial });
      ch.close();
    }
  } catch {}
}

function mergeUserWithProfile(current: User | null, incoming: Partial<User>): User {
  const curSp = (
    (current as unknown as { student_profile?: Record<string, unknown> })?.student_profile || {}
  ) as Record<string, unknown>;
  const incSpRaw = (
    (incoming as unknown as { student_profile?: Record<string, unknown> })?.student_profile || {}
  ) as Record<string, unknown>;
  const incSp: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(incSpRaw)) {
    if (v === undefined) continue;
    incSp[k] = v;
  }
  const incAny = incoming as Record<string, unknown>;
  if (incAny.active_package !== undefined) incSp.active_package = incAny.active_package;
  if (incAny.package_expires_at !== undefined) incSp.package_expires_at = incAny.package_expires_at;
  if (incAny.queued_packages !== undefined) incSp.queued_packages = incAny.queued_packages;

  const mergedSp =
    Object.keys(curSp).length > 0 || Object.keys(incSp).length > 0
      ? { ...curSp, ...incSp }
      : undefined;

  return {
    ...(current || {}),
    ...incoming,
    ...(mergedSp ? { student_profile: mergedSp } : {}),
  } as User;
}

interface AuthStoreState {
  user: User | null;
  token: string | null;
  currentRole: SystemRole | 'STUDENT';
  isAuthenticated: boolean;

  // Actions
  login: (user: User, token: string, role?: SystemRole | 'STUDENT', _unusedSchoolId?: string) => void;
  logout: () => void;
  fetchMe: () => Promise<User | null>;
  setRole: (role: SystemRole | 'STUDENT') => void;
  updateUser: (userPartial: Partial<User>) => void;
}

const resolveUserRole = (
  user: User,
  preferredRole?: SystemRole | 'STUDENT'
): SystemRole | 'STUDENT' => {
  if (preferredRole) return preferredRole;
  if (user.role === 'SUPER_ADMIN' || (user.role as string) === 'ADMIN') return 'SUPER_ADMIN';
  return 'STUDENT';
};

export const useAuthStore = create<AuthStoreState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      currentRole: 'STUDENT',
      isAuthenticated: false,

      login: (user, token, role) => {
        const resolvedRole = resolveUserRole(user, role);
        const prevUserId = get().user?.id;
        if (typeof window !== 'undefined') {
          try {
            // Luôn đồng bộ hoặc xóa cookie access_token cũ (tránh cookie Admin cũ đè lên phiên Học sinh)
            document.cookie = 'access_token=; path=/; max-age=0; SameSite=Lax';
            if (typeof token === 'string' && token.trim().split('.').length === 3) {
              document.cookie = `access_token=${token.trim()}; path=/; max-age=604800; SameSite=Lax`;
            }
            if (prevUserId && prevUserId !== user.id) {
              window.localStorage.removeItem('schoolify_notifications_v1');
              window.localStorage.removeItem('schoolify_user_tokens');
              window.localStorage.removeItem('schoolify_user_diamonds');
            }
          } catch {}
        }

        set({
          user,
          token,
          currentRole: resolvedRole,
          isAuthenticated: true,
        });
      },

      logout: () => {
        if (typeof window !== 'undefined') {
          fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
          try {
            document.cookie = 'access_token=; path=/; max-age=0; SameSite=Lax';
            window.localStorage.removeItem('schoolify_user_tokens');
            window.localStorage.removeItem('schoolify_user_diamonds');
            window.localStorage.removeItem('schoolify_notifications_v1');
            window.localStorage.removeItem('schoolify-notifications-storage');
            window.localStorage.removeItem('schoolify_guest_onboarding');
            window.dispatchEvent(new CustomEvent('tokens-updated', { detail: { points: 0, diamonds: 0 } }));
            window.dispatchEvent(new CustomEvent('exam-points-updated', { detail: { points: 0, diamonds: 0 } }));
            window.dispatchEvent(new Event('knowledge-profile-updated'));
          } catch {}
        }
        set({
          user: null,
          token: null,
          currentRole: 'STUDENT',
          isAuthenticated: false,
        });
      },

      fetchMe: async () => {
        const { token, isAuthenticated, currentRole, user: currentBefore } = get();
        try {
          const res = await fetch('/api/v1/auth/me', {
            method: 'GET',
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            credentials: 'include',
            cache: 'no-store',
          });
          if (res.status === 401) {
            set({
              user: null,
              token: null,
              currentRole: 'STUDENT',
              isAuthenticated: false,
            });
            return null;
          }
          if (!res.ok) return null;
          const data = await res.json().catch(() => null);
          if (data?.user) {
            const current = get().user || currentBefore;
            // Chống ghi đè sai phiên khi cookie cũ của tài khoản khác (VD: Admin) còn sót trên trình duyệt
            if (current?.id && data.user.id && String(current.id) !== String(data.user.id)) {
              return current;
            }
            const merged = mergeUserWithProfile(current, data.user as Partial<User>);
            const resolvedRole =
              merged.role === 'SUPER_ADMIN' || (merged.role as string) === 'ADMIN'
                ? 'SUPER_ADMIN'
                : isAuthenticated
                  ? currentRole
                  : resolveUserRole(merged);
            set({
              user: merged,
              isAuthenticated: true,
              currentRole: resolvedRole,
            });
            return merged;
          }
          return null;
        } catch {
          return null;
        }
      },

      setRole: (role) => set({ currentRole: role }),

      updateUser: (userPartial) => {
        const currentUser = get().user;
        if (!currentUser) return;
        set({ user: mergeUserWithProfile(currentUser, userPartial) });
      },
    }),
    {
      name: 'schoolify-auth-storage',
    }
  )
);
