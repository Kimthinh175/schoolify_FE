'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  User,
  Mail,
  Phone,
  Building,
  GraduationCap,
  MapPin,
  Lock,
  Camera,
  CheckCircle2,
  Save,
  Loader2,
  Upload,
  ShieldCheck,
  Sparkles,
  Calendar,
  Crown,
  Clock,
  ArrowUpRight,
  FileText,
  ChevronDown,
  PauseCircle,
  Check,
} from 'lucide-react';
import {
  usersService,
  getLocalProfileMetadata,
  normalizeGradeLevelLabel,
} from '@/services/users.service';
import { examPointsService } from '@/services/exam-points.service';
import { chapterRoadmapService } from '@/services/chapter-roadmap.service';
import { getGuestOnboarding } from '@/lib/semester-utils';
import { useNotificationsStore } from '@/store/notifications.store';
import { Progress } from '@/components/ui/progress';
import { TiaSangIcon, NgocIcon } from '@/components/ui/point-icons';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Avatar } from '@/components/ui/avatar';
import {
  AvatarFrame,
  AvatarFrameSelector,
  useActiveAvatarFrame,
} from '@/components/ui/avatar-frame';
import { useAuthStore, notifyProfileUpdated } from '@/store/auth.store';
import { getStoreAvatarFrame } from '@/lib/avatar-frames';
import { cn } from '@/lib/utils';

function getPackageShortTitle(tier?: string | null): string {
  const norm = String(tier || 'FREE').toUpperCase();
  if (norm === 'STUDENT_100K') return 'Gói Thủ Khoa VIP';
  if (norm === 'STUDENT_50K') return 'Gói Bứt Phá';
  if (norm && norm !== 'FREE') return String(tier);
  return 'Gói Tân Binh';
}

function getPackageDisplayTitle(tier?: string | null): string {
  const norm = String(tier || 'FREE').toUpperCase();
  if (norm === 'STUDENT_100K') return 'Gói Thủ Khoa VIP (100k)';
  if (norm === 'STUDENT_50K') return 'Gói Bứt Phá (50k)';
  if (norm && norm !== 'FREE') return String(tier);
  return 'Gói Tân Binh (Miễn Phí)';
}

function formatRemainingTimeVN(ms: number | null): string {
  if (ms === null) return 'Vĩnh viễn';
  if (!Number.isFinite(ms) || ms <= 0) return 'Đã hết hạn';
  const totalMinutes = Math.max(1, Math.floor(ms / 60000));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;
  if (days >= 1 && hours > 0) return `${days} ngày ${hours} giờ`;
  if (days >= 1) return `${days} ngày`;
  if (hours >= 1 && mins > 0) return `${hours} giờ ${mins} phút`;
  if (hours >= 1) return `${hours} giờ`;
  return `${mins} phút`;
}

const PRESET_AVATARS = [
  { name: 'Học sinh Nam 1', url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80' },
  { name: 'Học sinh Nữ 1', url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80' },
  { name: 'Học sinh Nam 2', url: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=200&auto=format&fit=crop&q=80' },
  { name: 'Học sinh Nữ 2', url: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&auto=format&fit=crop&q=80' },
  { name: 'Thầy Giáo', url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&auto=format&fit=crop&q=80' },
  { name: 'Cô Giáo', url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&auto=format&fit=crop&q=80' },
];

const GRADE_LEVELS = [
  'Lớp 12',
  'Lớp 11',
  'Lớp 10',
  'Lớp 9',
  'Lớp 8',
  'Lớp 7',
  'Lớp 6',
  'Lớp 5',
  'Lớp 4',
  'Lớp 3',
  'Lớp 2',
  'Lớp 1',
];

import { StudentAccountSkeleton } from '@/components/skeletons/page-skeletons';

export function StudentAccountHub() {
  const { user, updateUser, fetchMe } = useAuthStore();
  const [isMounted, setIsMounted] = React.useState(false);
  const [authHydrated, setAuthHydrated] = React.useState(false);

  React.useEffect(() => {
    setIsMounted(true);
    if (useAuthStore.persist?.hasHydrated?.()) {
      setAuthHydrated(true);
    } else {
      const unsub = useAuthStore.persist?.onFinishHydration?.(() => {
        setAuthHydrated(true);
      });
      const timer = setTimeout(() => setAuthHydrated(true), 200);
      return () => {
        unsub?.();
        clearTimeout(timer);
      };
    }
  }, []);

  // Form profile state (Đồng bộ bảng users + student_profile)
  const [fullname, setFullname] = React.useState(user?.fullname || '');
  const [email, setEmail] = React.useState(user?.email || '');
  const [phone, setPhone] = React.useState(user?.phone || '');
  const [avatarUrl, setAvatarUrl] = React.useState(user?.avatar_url || '');
  const [dateOfBirth, setDateOfBirth] = React.useState('');
  const [school, setSchool] = React.useState('');
  const [grade, setGrade] = React.useState('Lớp 12');
  const [city, setCity] = React.useState('');
  const [bio, setBio] = React.useState('');

  // Snapshot các trường kinh tế & gói cước của student_profile
  const [examPointsBalance, setExamPointsBalance] = React.useState<number>(0);
  const [diamondsBalance, setDiamondsBalance] = React.useState<number>(0);
  const [activePackageName, setActivePackageName] = React.useState<string>(
    () =>
      ((user as any)?.active_package ||
        (user as unknown as { student_profile?: { active_package?: string } })?.student_profile
          ?.active_package ||
        'FREE')
  );
  const [packageExpiresAt, setPackageExpiresAt] = React.useState<string | null>(
    () =>
      ((user as any)?.package_expires_at ??
        (user as unknown as { student_profile?: { package_expires_at?: string | null } })
          ?.student_profile?.package_expires_at ??
        null)
  );
  const [queuedPackages, setQueuedPackages] = React.useState<
    Array<{
      tier: string;
      remaining_ms: number | null;
      package_name: string;
      paused_at?: string;
    }>
  >(() => {
    const raw =
      (user as any)?.queued_packages ||
      (user as any)?.queuedPackages ||
      (user as any)?.student_profile?.queued_packages;
    return Array.isArray(raw) ? raw : [];
  });
  const [isPackageListboxOpen, setIsPackageListboxOpen] = React.useState(false);
  const [isSwitchingPackage, setIsSwitchingPackage] = React.useState(false);
  const packageListboxRef = React.useRef<HTMLDivElement>(null);
  const [nowTs, setNowTs] = React.useState<number>(() => Date.now());
  const [lastDailyGrantDate, setLastDailyGrantDate] = React.useState<string | null>(null);
  const { frameTier, setTier: setFrameTier } = useActiveAvatarFrame(activePackageName);

  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [savedSuccess, setSavedSuccess] = React.useState(false);

  // Password state
  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [passwordSuccess, setPasswordSuccess] = React.useState(false);
  const [isSavingPassword, setIsSavingPassword] = React.useState(false);

  React.useEffect(() => {
    if (user) {
      const sp = (user as any)?.student_profile || {};
      const localMeta = getLocalProfileMetadata(user.id);

      setFullname(user.fullname || '');
      setEmail(user.email || '');
      setPhone(user.phone || '');
      setAvatarUrl(user.avatar_url || (user as any)?.avatarUrl || (user as any)?.avatar || '');

      const rawGrade = sp.grade_level || (user as any)?.gradeLevel || 'Lớp 12';
      setGrade(normalizeGradeLevelLabel(rawGrade));

      const rawDob = sp.date_of_birth || (user as any)?.dateOfBirth || localMeta.date_of_birth || '';
      setDateOfBirth(rawDob ? String(rawDob).slice(0, 10) : '');

      setSchool(
        sp.school_name ||
          (user as any)?.schoolName ||
          localMeta.school_name ||
          ''
      );
      setCity(sp.province || (user as any)?.province || localMeta.province || '');
      setBio(sp.bio || (user as any)?.bio || localMeta.bio || '');

      if (typeof sp.exam_points === 'number') setExamPointsBalance(sp.exam_points);
      if (typeof sp.points === 'number') setDiamondsBalance(sp.points);
      const syncedPkg = (user as any)?.active_package || sp.active_package || 'FREE';
      setActivePackageName(syncedPkg);
      const syncedExp = (user as any)?.package_expires_at ?? sp.package_expires_at ?? null;
      setPackageExpiresAt(syncedExp);
      const rawQueued = (user as any)?.queued_packages || (user as any)?.queuedPackages || sp.queued_packages;
      setQueuedPackages(Array.isArray(rawQueued) ? rawQueued : []);
      if (sp.last_daily_grant_date) setLastDailyGrantDate(sp.last_daily_grant_date);
    }
  }, [user]);

  // Hàm đồng bộ trực tiếp gói đăng ký, thời hạn & các gói bảo lưu từ Backend thật (PostgreSQL)
  const syncSubscriptionFromBackend = React.useCallback(
    async (showFeedback = false) => {
      if (!user?.id) return;
      try {
        const freshUser = await useAuthStore.getState().fetchMe();
        const u = (freshUser || null) as any;
        if (u) {
          const pkg = u.active_package || u.activePackage || u.student_profile?.active_package || 'FREE';
          const exp =
            u.package_expires_at ?? u.packageExpiresAt ?? u.student_profile?.package_expires_at ?? null;
          const queued =
            u.queued_packages || u.queuedPackages || u.student_profile?.queued_packages || [];
          setActivePackageName(pkg);
          setPackageExpiresAt(exp);
          setQueuedPackages(Array.isArray(queued) ? queued : []);
          if (typeof u.exam_points === 'number') setExamPointsBalance(u.exam_points);
          else if (typeof u.student_profile?.exam_points === 'number') {
            setExamPointsBalance(u.student_profile.exam_points);
          }
          if (typeof u.points === 'number') setDiamondsBalance(u.points);
          else if (typeof u.student_profile?.points === 'number') {
            setDiamondsBalance(u.student_profile.points);
          }
          setNowTs(Date.now());
          if (showFeedback) {
            toast.success('Đã đồng bộ thông tin gói đăng ký mới nhất!');
          }
        }
      } catch {
        if (showFeedback) {
          toast.error('Không thể đồng bộ thông tin gói lúc này.');
        }
      }
    },
    [user?.id]
  );

  // Đóng Listbox chọn gói khi bấm ra ngoài hoặc nhấn Esc
  React.useEffect(() => {
    if (!isPackageListboxOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (packageListboxRef.current && !packageListboxRef.current.contains(e.target as Node)) {
        setIsPackageListboxOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsPackageListboxOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isPackageListboxOpen]);

  // Chuyển đổi gói đang kích hoạt sang một gói đang bảo lưu (dữ liệu thật lưu xuống PostgreSQL)
  const handleSwitchActivePackage = React.useCallback(
    async (targetTier: string) => {
      if (!user?.id || isSwitchingPackage) return;
      const normTarget = String(targetTier || '').toUpperCase();
      if (normTarget === String(activePackageName || 'FREE').toUpperCase()) {
        setIsPackageListboxOpen(false);
        return;
      }
      setIsSwitchingPackage(true);
      try {
        const res = await usersService.switchMyPackage(normTarget);
        const u = res.user as any;
        if (u) {
          const nextPkg = u.active_package || u.activePackage || u.student_profile?.active_package || normTarget;
          const nextExp =
            u.package_expires_at ?? u.packageExpiresAt ?? u.student_profile?.package_expires_at ?? null;
          const nextQueued =
            u.queued_packages || u.queuedPackages || u.student_profile?.queued_packages || [];
          setActivePackageName(nextPkg);
          setPackageExpiresAt(nextExp);
          setQueuedPackages(Array.isArray(nextQueued) ? nextQueued : []);
          setNowTs(Date.now());
          useAuthStore.getState().updateUser(u);
          notifyProfileUpdated(u);
          if (typeof window !== 'undefined') {
            window.dispatchEvent(
              new CustomEvent('tokens-updated', { detail: { refreshFromBackend: true } })
            );
          }
        } else {
          await syncSubscriptionFromBackend(false);
        }
        setIsPackageListboxOpen(false);
        toast.success(res.message || `Đã chuyển sang ${getPackageDisplayTitle(normTarget)}!`);
      } catch (err: any) {
        toast.error(err?.message || 'Không thể chuyển đổi gói sử dụng lúc này.');
      } finally {
        setIsSwitchingPackage(false);
      }
    },
    [user?.id, isSwitchingPackage, activePackageName, syncSubscriptionFromBackend]
  );

  // Đồng bộ số dư Tia Sáng, Ngọc Tri Thức & gói đăng ký thực tế từ Backend
  React.useEffect(() => {
    if (!user?.id) {
      setExamPointsBalance(0);
      setDiamondsBalance(0);
      setActivePackageName('FREE');
      setPackageExpiresAt(null);
      setQueuedPackages([]);
      setLastDailyGrantDate(null);
      setFullname('');
      setEmail('');
      setPhone('');
      setAvatarUrl('');
      setDateOfBirth('');
      setSchool('');
      setCity('');
      setBio('');
      return;
    }

    examPointsService
      .getBalance(user.id)
      .then((bal) => {
        if (!bal) return;
        if (typeof bal.currentPoints === 'number') setExamPointsBalance(bal.currentPoints);
        if (typeof bal.diamonds === 'number') setDiamondsBalance(bal.diamonds);
        if (bal.activePackage) setActivePackageName(bal.activePackage);
        if (bal.lastDailyGrantDate) setLastDailyGrantDate(bal.lastDailyGrantDate);
      })
      .catch(() => {});

    void syncSubscriptionFromBackend(false);

    const handleTokensUpdated = (ev: Event) => {
      const detail = (ev as CustomEvent<{ points?: number; diamonds?: number; refreshFromBackend?: boolean }>).detail;
      if (typeof detail?.points === 'number') setExamPointsBalance(detail.points);
      if (typeof detail?.diamonds === 'number') setDiamondsBalance(detail.diamonds);
      if (detail?.refreshFromBackend || detail?.points === undefined || detail?.diamonds === undefined) {
        examPointsService
          .getBalance(user.id)
          .then((bal) => {
            if (!bal) return;
            if (typeof bal.currentPoints === 'number') setExamPointsBalance(bal.currentPoints);
            if (typeof bal.diamonds === 'number') setDiamondsBalance(bal.diamonds);
            if (bal.activePackage) setActivePackageName(bal.activePackage);
            if (bal.lastDailyGrantDate) setLastDailyGrantDate(bal.lastDailyGrantDate);
          })
          .catch(() => {});
        // Đồng bộ lại gói đăng ký & danh sách gói bảo lưu khi vừa nâng cấp/đổi gói
        void syncSubscriptionFromBackend(false);
      }
    };

    const handleVisibilityRefresh = () => {
      if (document.visibilityState === 'visible') {
        void syncSubscriptionFromBackend(false);
      }
    };

    const minuteTick = window.setInterval(() => setNowTs(Date.now()), 60000);

    window.addEventListener('tokens-updated', handleTokensUpdated as EventListener);
    document.addEventListener('visibilitychange', handleVisibilityRefresh);
    return () => {
      window.clearInterval(minuteTick);
      window.removeEventListener('tokens-updated', handleTokensUpdated as EventListener);
      document.removeEventListener('visibilitychange', handleVisibilityRefresh);
    };
  }, [user?.id, syncSubscriptionFromBackend]);

  // Tự động kiểm tra và đồng bộ tiến độ làm bài thử ở chế độ Khách (Guest Try-First) vào tài khoản
  React.useEffect(() => {
    if (!user?.id) return;
    const guest = getGuestOnboarding();
    if (!guest) return;
    const hasGuestProgress =
      Object.keys(guest.completedChapters || {}).length > 0 ||
      Object.keys(guest.completedDiagnostics || {}).length > 0 ||
      Boolean(guest.pendingTrialSubmission);

    if (hasGuestProgress) {
      chapterRoadmapService
        .syncGuestOnboarding()
        .then((synced) => {
          if (synced) {
            useNotificationsStore.getState().addNotification({
              id: `guest-sync-${Date.now()}`,
              type: 'success',
              category: 'LEARNING',
              title: 'Đã đồng bộ tiến độ làm thử vào Hồ sơ',
              message:
                'Kết quả đánh giá năng lực và tiến độ chương bạn làm thử trước khi đăng nhập đã được hợp nhất vào tài khoản.',
              link: '/student/practice',
            });
          }
        })
        .catch(() => {});
    }
  }, [user?.id]);

  // Tính toán Độ hoàn thiện Hồ sơ Học sinh (Profile Completeness 0% -> 100%)
  const profileCompletion = React.useMemo(() => {
    const checks = [
      { label: 'Họ và tên', done: Boolean(fullname.trim()) },
      { label: 'Email định danh', done: Boolean(email.trim()) },
      { label: 'Số điện thoại', done: Boolean(phone.trim()) },
      { label: 'Ảnh đại diện', done: Boolean(avatarUrl.trim() || user?.avatar_url) },
      { label: 'Ngày sinh', done: Boolean(dateOfBirth.trim()) },
      { label: 'Khối lớp', done: Boolean(grade.trim()) },
      { label: 'Trường THPT', done: Boolean(school.trim()) },
      { label: 'Mục tiêu học tập (Bio)', done: Boolean(bio.trim()) },
    ];
    const doneCount = checks.filter((c) => c.done).length;
    const percent = Math.round((doneCount / checks.length) * 100);
    const missing = checks.filter((c) => !c.done).map((c) => c.label);
    return { percent, doneCount, total: checks.length, missing };
  }, [fullname, email, phone, avatarUrl, user?.avatar_url, dateOfBirth, grade, school, bio]);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Dung lượng ảnh tối đa là 5MB. Vui lòng chọn ảnh khác.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const rawDataUrl = reader.result;
      const img = new Image();
      img.onload = () => {
        try {
          const maxSize = 256;
          const ratio = Math.min(maxSize / img.width, maxSize / img.height, 1);
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * ratio));
          canvas.height = Math.max(1, Math.round(img.height * ratio));
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const compressed = canvas.toDataURL('image/jpeg', 0.82);
            setAvatarUrl(compressed);
          } else {
            setAvatarUrl(rawDataUrl);
          }
        } catch {
          setAvatarUrl(rawDataUrl);
        }
        toast.success('Đã tải ảnh lên! Hãy bấm "Lưu Thay Đổi Thông Tin" để hoàn tất.');
      };
      img.onerror = () => {
        setAvatarUrl(rawDataUrl);
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) {
      toast.error('Không tìm thấy tài khoản học sinh.');
      return;
    }

    if (!fullname.trim()) {
      toast.error('Vui lòng nhập Họ và tên.');
      return;
    }

    const trimmedPhone = phone.trim();
    if (trimmedPhone && !/^(0|\+84)[0-9]{8,10}$/.test(trimmedPhone.replace(/\s+/g, ''))) {
      toast.error('Số điện thoại không hợp lệ (VD: 0912345678 hoặc +84912345678).');
      return;
    }

    if (dateOfBirth) {
      const dobDate = new Date(dateOfBirth);
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      if (Number.isNaN(dobDate.getTime()) || dobDate > today) {
        toast.error('Ngày sinh không hợp lệ hoặc không thể ở tương lai.');
        return;
      }
    }

    try {
      setIsSaving(true);
      const updated = await usersService.updateUser(user.id, {
        fullname: fullname.trim(),
        phone: phone.trim() || undefined,
        avatar_url: avatarUrl.trim() || undefined,
        grade_level: grade,
        date_of_birth: dateOfBirth.trim(),
        school_name: school.trim(),
        province: city.trim(),
        bio: bio.trim(),
        equipped_frame: frameTier,
      });

      const currentSp = (user as any)?.student_profile || {};
      const nextUserPatch = {
        fullname: updated?.fullname || fullname.trim(),
        phone: updated?.phone ?? (phone.trim() || undefined),
        avatar_url: updated?.avatar_url ?? (avatarUrl.trim() || undefined),
        student_profile: {
          ...currentSp,
          grade_level: updated?.gradeLevel || grade,
          date_of_birth: dateOfBirth.trim() || null,
          school_name: school.trim() || null,
          province: city.trim() || null,
          bio: bio.trim() || null,
          equipped_frame: frameTier,
        },
      };
      updateUser(nextUserPatch as any);
      notifyProfileUpdated(nextUserPatch as any);
      await fetchMe().catch(() => {});
      setSavedSuccess(true);
      toast.success('Cập nhật thông tin cá nhân thành công!', {
        description: `Đã đồng bộ hồ sơ (${nextUserPatch.fullname} • ${nextUserPatch.student_profile.grade_level}) trên toàn hệ thống.`,
      });
      setTimeout(() => setSavedSuccess(false), 3500);
    } catch (err: any) {
      const detailMsg = err?.message || 'Không thể kết nối máy chủ để lưu thông tin cá nhân.';
      toast.error('Cập nhật hồ sơ thất bại', {
        description: detailMsg,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      toast.error('Vui lòng nhập mật khẩu hiện tại.');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp.');
      return;
    }

    try {
      setIsSavingPassword(true);
      const token = useAuthStore.getState().token;
      const res = await fetch('/api/v1/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = Array.isArray(json?.message)
          ? json.message.join(', ')
          : json?.message || 'Đổi mật khẩu thất bại. Vui lòng kiểm tra mật khẩu hiện tại.';
        toast.error(msg);
        return;
      }

      setPasswordSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Đổi mật khẩu tài khoản thành công!');
      setTimeout(() => setPasswordSuccess(false), 3000);
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi kết nối khi đổi mật khẩu.');
    } finally {
      setIsSavingPassword(false);
    }
  };

  if (!isMounted || (!authHydrated && !user)) {
    return <StudentAccountSkeleton />;
  }

  if (authHydrated && !user) {
    return (
      <Card className="max-w-lg mx-auto my-12 p-8 text-center space-y-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="w-12 h-12 rounded-2xl bg-[#00B8DD]/10 text-[#00B8DD] flex items-center justify-center mx-auto">
          <User className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Phiên đăng nhập đã kết thúc
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Vui lòng đăng nhập tài khoản học sinh để xem và quản lý hồ sơ cá nhân của bạn.
        </p>
        <Link href="/login/student?returnUrl=/student" className="inline-block">
          <Button className="bg-[#00B8DD] hover:bg-[#009bbd] text-white font-semibold rounded-xl px-5">
            Đăng nhập ngay
          </Button>
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-6 pb-12 max-w-5xl mx-auto">
      {/* ── 1. Page Header (Thuần túy Thông Tin Cá Nhân) ── */}
      <div className="pb-4 border-b border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Badge variant="outline" className="mb-2 bg-slate-100/80 text-slate-600 dark:bg-slate-800/80 dark:text-slate-300 border-slate-200/90 dark:border-slate-700 font-semibold">
            <User className="w-3.5 h-3.5 mr-1 text-slate-400 dark:text-slate-500" />
            Hồ Sơ Cá Nhân
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Thông Tin Cá Nhân
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Quản lý thông tin hồ sơ học sinh, ảnh đại diện, khối lớp học tập và bảo mật tài khoản.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link href="/student/exams">
            <Button
              variant="outline"
              size="sm"
              className="h-9 px-3.5 text-xs font-semibold border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 rounded-xl cursor-pointer gap-1.5"
            >
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              <span>Lịch Sử Luyện Thi &amp; Điểm Số</span>
            </Button>
          </Link>
          <Link href="/student/practice">
            <Button
              size="sm"
              className="h-9 px-3.5 text-xs font-bold bg-[#00B8DD] hover:bg-[#009bbd] text-white rounded-xl cursor-pointer gap-1.5 shadow-2xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Hồ Sơ Năng Lực &amp; Lộ Trình AI</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Thông báo thành công */}
      {savedSuccess && (
        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>Cập nhật thông tin cá nhân thành công và đã đồng bộ toàn hệ thống!</span>
        </div>
      )}

      {/* ── 1.5. Dashboard Tóm Tắt Hồ Sơ Học Sinh (student_profile Snapshot) ── */}
      {(() => {
        const normalizedActivePkg = String(activePackageName || 'FREE').toUpperCase();
        const isPaidActive = normalizedActivePkg !== 'FREE';
        const isVipActive = normalizedActivePkg === 'STUDENT_100K';
        const activePkgTitle = getPackageDisplayTitle(normalizedActivePkg);
        const activePkgShortTitle = getPackageShortTitle(normalizedActivePkg);
        const activeRemainingMs =
          isPaidActive && packageExpiresAt
            ? Math.max(0, new Date(packageExpiresAt).getTime() - nowTs)
            : null;
        const totalOwnedPackages = 1 + queuedPackages.length;

        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {/* Card 1: Gói cước & Hạn dùng (active_package, package_expires_at, queued_packages) */}
              <Card
                className={cn(
                  'relative overflow-visible p-4 rounded-2xl border shadow-2xs flex flex-col justify-between gap-2',
                  isPackageListboxOpen && 'z-30',
                  isVipActive
                    ? 'border-amber-200/90 dark:border-amber-800/60 bg-gradient-to-br from-amber-50/55 to-white dark:from-amber-950/25 dark:to-slate-900'
                    : isPaidActive
                      ? 'border-[#00B8DD]/35 dark:border-[#00B8DD]/40 bg-gradient-to-br from-[#00B8DD]/[0.06] to-white dark:from-[#00B8DD]/10 dark:to-slate-900'
                      : 'border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900'
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Gói học tập hiện tại
                  </span>
                  <Crown className="w-4 h-4 text-amber-500 drop-shadow-[0_0_3px_rgba(245,158,11,0.4)]" />
                </div>

                {/* Hàng giữa: Tên gói hiển thị đầy đủ (dạng Listbox nếu có > 1 gói) */}
                <div className="flex items-center">
                  {queuedPackages.length > 0 ? (
                    <div ref={packageListboxRef} className="relative w-full">
                      <button
                        type="button"
                        role="combobox"
                        aria-haspopup="listbox"
                        aria-expanded={isPackageListboxOpen}
                        disabled={isSwitchingPackage}
                        onClick={() => setIsPackageListboxOpen((prev) => !prev)}
                        className={cn(
                          'inline-flex items-center justify-between gap-1.5 w-full rounded-lg px-2 py-1 -mx-2 text-left transition-colors cursor-pointer',
                          'hover:bg-slate-100/90 dark:hover:bg-slate-800/80',
                          isPackageListboxOpen && 'bg-slate-100 dark:bg-slate-800 ring-1 ring-[#00B8DD]/40'
                        )}
                        title="Bấm để chọn và chuyển đổi gói muốn sử dụng"
                      >
                        <span className="text-base xl:text-[17px] font-bold text-slate-900 dark:text-white tracking-tight leading-snug whitespace-nowrap">
                          {activePkgShortTitle}
                        </span>
                        {isSwitchingPackage ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#00B8DD] shrink-0" />
                        ) : (
                          <ChevronDown
                            className={cn(
                              'w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 transition-transform duration-150',
                              isPackageListboxOpen && 'rotate-180 text-[#00B8DD]'
                            )}
                          />
                        )}
                      </button>

                      {isPackageListboxOpen && (
                        <div
                          role="listbox"
                          aria-label="Chọn gói học tập muốn sử dụng"
                          className="absolute left-0 top-full mt-2 w-72 sm:w-80 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl shadow-slate-900/15 dark:shadow-black/50 p-1.5 z-50 space-y-1"
                        >
                          <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center justify-between">
                            <span>Chọn gói muốn sử dụng</span>
                            <span>{totalOwnedPackages} gói</span>
                          </div>

                          {/* Gói đang kích hoạt hiện tại */}
                          <button
                            type="button"
                            role="option"
                            aria-selected="true"
                            onClick={() => setIsPackageListboxOpen(false)}
                            className="w-full p-2.5 rounded-xl bg-[#00B8DD]/10 border border-[#00B8DD]/30 text-left flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                  {activePkgTitle}
                                </span>
                              </div>
                              <p className="text-[10.5px] text-[#007D99] dark:text-[#5CE1FF] mt-0.5 tabular-nums">
                                {packageExpiresAt
                                  ? `Đang dùng • Hết hạn ${new Date(packageExpiresAt).toLocaleDateString('vi-VN')}`
                                  : 'Đang dùng • Vĩnh viễn'}
                              </p>
                            </div>
                            <span className="w-5 h-5 rounded-full bg-[#00B8DD] text-white flex items-center justify-center shrink-0">
                              <Check className="w-3 h-3" />
                            </span>
                          </button>

                          {/* Danh sách các gói bảo lưu có thể bấm để chuyển sang dùng */}
                          {queuedPackages.map((q, idx) => {
                            const qName = q.package_name || getPackageDisplayTitle(q.tier);
                            const qEstExpiry =
                              q.remaining_ms === null
                                ? null
                                : new Date(nowTs + Math.max(0, q.remaining_ms));
                            return (
                              <button
                                key={`${q.tier}-${idx}`}
                                type="button"
                                role="option"
                                aria-selected="false"
                                disabled={isSwitchingPackage}
                                onClick={() => void handleSwitchActivePackage(q.tier)}
                                className="w-full p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/80 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <PauseCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                                      {qName}
                                    </span>
                                  </div>
                                  <p className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                                    Bảo lưu: {formatRemainingTimeVN(q.remaining_ms)}
                                    {qEstExpiry
                                      ? ` • Hạn mới ${qEstExpiry.toLocaleDateString('vi-VN')}`
                                      : ''}
                                  </p>
                                </div>
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 shrink-0">
                                  Dùng gói này
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : (
                    <span
                      className="text-base xl:text-[17px] font-bold text-slate-900 dark:text-white tracking-tight leading-snug whitespace-nowrap"
                      title={activePkgTitle}
                    >
                      {activePkgShortTitle}
                    </span>
                  )}
                </div>

                {/* Hàng dưới: Ngày hết hạn thật + nút Nâng cấp / Gia hạn tháng tiếp */}
                <div className="flex items-center justify-between gap-2">
                  <p
                    className="text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums"
                    title={
                      packageExpiresAt
                        ? `Hết hạn lúc ${new Date(packageExpiresAt).toLocaleString('vi-VN')} (Còn ${formatRemainingTimeVN(activeRemainingMs)})`
                        : 'Gói hiện tại không giới hạn thời gian sử dụng'
                    }
                  >
                    {packageExpiresAt ? (
                      <>
                        Hết hạn:{' '}
                        <strong className="text-slate-700 dark:text-slate-200">
                          {new Date(packageExpiresAt).toLocaleDateString('vi-VN')}
                        </strong>
                      </>
                    ) : (
                      'Hết hạn: Vĩnh viễn'
                    )}
                  </p>
                  <Link
                    href="/pricing"
                    className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#007D99] dark:text-[#00B8DD] hover:underline transition-colors shrink-0 whitespace-nowrap"
                    title={
                      isVipActive
                        ? 'Bạn đang dùng gói cao nhất — bấm để gia hạn cho tháng tiếp theo'
                        : 'Nâng cấp lên gói cao hơn'
                    }
                  >
                    <span>{isVipActive ? 'Gia hạn gói' : 'Nâng cấp gói'}</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </div>
              </Card>

              {/* Card 2: Năng lượng Tia Sáng (exam_points & last_daily_grant_date) */}
              <Card className="p-4 rounded-2xl border border-amber-200/80 dark:border-amber-800/50 bg-gradient-to-br from-amber-50/50 to-white dark:from-amber-950/20 dark:to-slate-900 shadow-2xs flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                    Tia Sáng luyện đề
                  </span>
                  <TiaSangIcon className="w-4 h-4" />
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {examPointsBalance}
                  </span>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    tia khả dụng
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                  {lastDailyGrantDate
                    ? `Cấp tự động gần nhất: ${lastDailyGrantDate}`
                    : 'Cấp tự động mỗi ngày theo gói'}
                </p>
              </Card>

              {/* Card 3: Ngọc Tri Thức tích lũy (points) */}
              <Card className="p-4 rounded-2xl border border-cyan-200/80 dark:border-cyan-800/50 bg-gradient-to-br from-cyan-50/50 to-white dark:from-cyan-950/20 dark:to-slate-900 shadow-2xs flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#007D99] dark:text-[#5CE1FF]">
                    Ngọc Tri Thức đổi quà
                  </span>
                  <NgocIcon className="w-4 h-4" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                      {new Intl.NumberFormat('vi-VN').format(diamondsBalance)}
                    </span>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      ngọc
                    </span>
                  </div>
                  <Link
                    href="/student/rewards"
                    className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#007D99] dark:text-[#00B8DD] hover:underline transition-colors shrink-0"
                  >
                    <span>Đổi quà</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                  Tích lũy từ điểm danh, đề Khó (≥8.5đ), BXH &amp; thành tựu
                </p>
              </Card>

              {/* Card 4: Khối lớp & Định danh tài khoản (grade_level, last_login_at) */}
              <Card className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Khối lớp &amp; Trạng thái
                  </span>
                  <GraduationCap className="w-4 h-4 text-[#00B8DD] drop-shadow-[0_0_3px_rgba(0,184,221,0.4)]" />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-slate-900 dark:text-white">
                    {grade || 'Lớp 12'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                    Đang hoạt động
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate flex items-center gap-1">
                  <Clock className="w-3 h-3 shrink-0" />
                  <span>
                    {user?.last_login_at
                      ? `Đăng nhập: ${new Date(user.last_login_at).toLocaleDateString('vi-VN')}`
                      : 'Phiên đăng nhập bảo mật'}
                  </span>
                </p>
              </Card>
            </div>
        );
      })()}

      {/* ── 1.8. Thanh Độ Hoàn Thiện Hồ Sơ & Trạng Thái Liên Kết Định Danh ── */}
      <Card className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              Độ hoàn thiện hồ sơ học sinh:
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {profileCompletion.percent}% ({profileCompletion.doneCount}/{profileCompletion.total} mục)
            </span>
          </div>

          {/* Trạng thái xác thực tài khoản (users.email, users.phone, users.google_id) */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-emerald-50/80 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
              <CheckCircle2 className="w-3 h-3 text-emerald-500" />
              <span>Email đã xác thực</span>
            </span>
            {phone.trim() ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-emerald-50/80 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
                <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                <span>Đã liên kết SĐT</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-50 text-slate-500 dark:bg-slate-800/70 dark:text-slate-400 border border-dashed border-slate-300 dark:border-slate-700">
                <span>Chưa có SĐT</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-cyan-50/80 text-[#007D99] dark:bg-cyan-950/40 dark:text-[#5CE1FF] border border-cyan-200/80 dark:border-cyan-800/60">
              <ShieldCheck className="w-3 h-3 text-[#00B8DD]" />
              <span>{user?.google_id ? 'Đã liên kết Google' : 'Bảo mật SSO / OTP'}</span>
            </span>
          </div>
        </div>

        <Progress
          value={profileCompletion.percent}
          className="h-1.5 bg-slate-100 dark:bg-slate-800"
        />

        {profileCompletion.missing.length > 0 ? (
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Bổ sung thêm{' '}
            <strong className="font-semibold text-slate-700 dark:text-slate-200">
              {profileCompletion.missing.join(', ')}
            </strong>{' '}
            ở bên dưới để đạt 100% hồ sơ và giúp AI cá nhân hóa lộ trình chính xác hơn.
          </p>
        ) : (
          <p className="text-[11px] text-slate-600 dark:text-slate-300 font-medium">
            ✓ Hồ sơ học tập của bạn đã hoàn thiện 100% tất cả các trường dữ liệu.
          </p>
        )}
      </Card>

      {/* ── 2. Card 1: Ảnh Đại Diện & Khung Danh Hiệu ── */}
      <Card className="p-5 sm:p-6 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs space-y-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
          {/* Avatar với AvatarFrame */}
          <div
            className={cn(
              'relative group shrink-0',
              getStoreAvatarFrame(user?.equippedAvatarFrame ?? user?.equipped_avatar_frame) &&
                'm-4 sm:m-5'
            )}
          >
            <AvatarFrame tier={frameTier} size="2xl">
              <Avatar
                src={avatarUrl || user?.avatar_url}
                alt={fullname}
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover shadow-sm"
              />
            </AvatarFrame>
            <button
              type="button"
              onClick={handleUploadClick}
              className="absolute -bottom-1 -right-1 z-20 p-2 rounded-full bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white shadow-sm cursor-pointer transition-transform hover:scale-105 active:scale-95 border-2 border-white dark:border-slate-900"
              title="Tải ảnh mới từ máy"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />
          </div>

          {/* Thông tin tóm tắt & chọn nhanh avatar */}
          <div className="space-y-2 min-w-0 flex-1 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                {fullname || 'Học sinh Schoolify'}
              </h2>
              <Badge variant="outline" className="bg-slate-100/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 text-[11px] font-medium">
                Học Sinh Luyện Thi
              </Badge>
              <Badge variant="outline" className="text-[10px] font-mono text-slate-500 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                Mã HS: {user?.id ? `HS-${user.id.slice(0, 8).toUpperCase()}` : 'HS-NEW'}
              </Badge>
              <span
                className={cn(
                  'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border',
                  String(activePackageName || 'FREE').toUpperCase() === 'STUDENT_100K'
                    ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60'
                    : String(activePackageName || 'FREE').toUpperCase() === 'STUDENT_50K'
                      ? 'bg-cyan-50 dark:bg-cyan-950/50 text-[#007D99] dark:text-[#5CE1FF] border-cyan-200/80 dark:border-cyan-800/60'
                      : 'bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700'
                )}
                title={
                  queuedPackages.length > 0
                    ? `Đang dùng: ${getPackageDisplayTitle(activePackageName)} • Đang bảo lưu ${queuedPackages.length} gói`
                    : 'Gói đăng ký hiện tại lấy trực tiếp từ hệ thống'
                }
              >
                {String(activePackageName || 'FREE').toUpperCase() !== 'FREE' && (
                  <Crown className="w-3 h-3 shrink-0" />
                )}
                <span>{getPackageDisplayTitle(activePackageName)}</span>
              </span>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              {email}
            </p>

            {/* Chọn nhanh avatar mẫu */}
            <div className="pt-2">
              <span className="text-[11px] text-slate-400 block mb-1.5 font-medium">
                Hoặc chọn nhanh avatar mẫu:
              </span>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                {PRESET_AVATARS.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setAvatarUrl(item.url);
                      toast.info(`Đã chọn ảnh "${item.name}". Bấm "Lưu Thông Tin" để lưu lại!`);
                    }}
                    className={cn(
                      'relative p-0.5 rounded-full transition-all cursor-pointer hover:scale-105',
                      avatarUrl === item.url
                        ? 'ring-2 ring-[#00B8DD] scale-105'
                        : 'opacity-70 hover:opacity-100'
                    )}
                    title={item.name}
                  >
                    <img src={item.url} alt={item.name} className="w-8 h-8 rounded-full object-cover" />
                  </button>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleUploadClick}
                  className="h-8 text-[11px] rounded-full gap-1.5 border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <Upload className="w-3 h-3 text-slate-400" />
                  Tải ảnh từ máy
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Khung Avatar Danh Hiệu */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Khung Avatar Danh Hiệu:
            </label>
            <span className="text-[11px] text-slate-400">
              Chỉ mở khóa khung theo gói đăng ký hiện tại hoặc cấp thấp hơn
            </span>
          </div>
          <AvatarFrameSelector
            currentTier={frameTier}
            unlockedPackage={activePackageName}
            onSelectTier={(selected) => {
              const applied = setFrameTier(selected);
              if (!applied) return;
              toast.success('Đã đổi khung avatar hiển thị!', {
                description:
                  selected === 'STUDENT_100K'
                    ? 'Đang hiển thị Khung Thủ Khoa VIP.'
                    : selected === 'STUDENT_50K'
                      ? 'Đang hiển thị Khung Bứt Phá.'
                      : 'Đang hiển thị Khung Tiêu Chuẩn.',
              });
            }}
            onLockedClick={(lockedFrame) => {
              toast.info(`Khung "${lockedFrame.name}" chưa được mở khóa`, {
                description: `Bạn cần mua hoặc nâng cấp lên ${lockedFrame.badge} tại mục Gói Đăng Ký để sử dụng khung này.`,
              });
            }}
          />
        </div>
      </Card>

      {/* ── 3. Card 2: Chi Tiết Thông Tin Cá Nhân & Form Cập Nhật ── */}
      <Card className="p-6 border-slate-200/90 dark:border-slate-800 rounded-3xl bg-white dark:bg-slate-900 shadow-2xs space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <User className="w-4 h-4 text-slate-400" />
              <span>Chi Tiết Hồ Sơ Cá Nhân</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Chỉnh sửa thông tin cá nhân và nhấn Lưu để đồng bộ vào cơ sở dữ liệu.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Họ và tên thí sinh <span className="text-rose-500">*</span>
              </label>
              <Input
                value={fullname}
                onChange={(e) => setFullname(e.target.value)}
                placeholder="Nhập họ và tên đầy đủ"
                leftIcon={<User className="w-4 h-4 text-slate-400" />}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Địa chỉ Email <span className="text-slate-400 font-normal">(Cố định theo tài khoản)</span>
              </label>
              <Input
                value={email}
                disabled
                className="bg-slate-100 dark:bg-slate-800/60 font-mono text-slate-500 cursor-not-allowed"
                leftIcon={<Mail className="w-4 h-4 text-slate-400" />}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Số điện thoại liên lạc
              </label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0912 345 678"
                leftIcon={<Phone className="w-4 h-4 text-slate-400" />}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Ngày sinh
              </label>
              <Input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                leftIcon={<Calendar className="w-4 h-4 text-slate-400" />}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Khối lớp học tập
              </label>
              <div className="relative flex items-center">
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="appearance-none w-full h-11 pl-10 pr-10 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 text-sm font-medium text-slate-900 dark:text-slate-100 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#00B8DD] cursor-pointer"
                >
                  {GRADE_LEVELS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
                <GraduationCap className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Trường THPT
              </label>
              <Input
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                placeholder="Tên trường học của bạn"
                leftIcon={<Building className="w-4 h-4 text-slate-400" />}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Tỉnh / Thành phố
              </label>
              <Input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="TP. Hồ Chí Minh"
                leftIcon={<MapPin className="w-4 h-4 text-slate-400" />}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Mục tiêu học tập &amp; Giới thiệu ngắn (Bio)
              </label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={2}
                placeholder="Ví dụ: Mục tiêu đạt 9+ Toán kỳ thi THPT Quốc Gia & ĐGNL..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00B8DD]"
              />
            </div>
          </div>

          <div className="pt-3 flex justify-end">
            <Button
              type="submit"
              disabled={isSaving}
              className="bg-[#00B8DD] hover:bg-[#009bbd] text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-xs cursor-pointer gap-2"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang lưu thông tin...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Lưu Thay Đổi Thông Tin</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </Card>

      {/* ── 4. Card 3: Bảo Mật & Đổi Mật Khẩu ── */}
      <Card className="p-6 border-slate-200/90 dark:border-slate-800 rounded-3xl bg-white dark:bg-slate-900 shadow-2xs space-y-5">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-slate-400" />
            <span>Bảo Mật &amp; Đổi Mật Khẩu</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Khuyến nghị đặt mật khẩu có ít nhất 6 ký tự để bảo vệ tài khoản của bạn.
          </p>
        </div>

        {passwordSuccess && (
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Đổi mật khẩu tài khoản thành công!</span>
          </div>
        )}

        <form onSubmit={handleSavePassword} className="space-y-4 max-w-xl">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Mật khẩu hiện tại
            </label>
            <Input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              leftIcon={<Lock className="w-4 h-4 text-slate-400" />}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Mật khẩu mới
              </label>
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                leftIcon={<Lock className="w-4 h-4 text-slate-400" />}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Xác nhận mật khẩu mới
              </label>
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                leftIcon={<Lock className="w-4 h-4 text-slate-400" />}
                required
              />
            </div>
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              disabled={isSavingPassword}
              className="bg-[#00B8DD] hover:bg-[#009bbd] text-white font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer shadow-xs gap-2"
            >
              {isSavingPassword ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang cập nhật...</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span>Cập Nhật Mật Khẩu</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
