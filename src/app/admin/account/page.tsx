'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  User,
  Mail,
  Phone,
  Camera,
  Save,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Link as LinkIcon,
  Upload,
  ScrollText,
  Users,
  Clock,
  Shield,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { StudentAccountSkeleton } from '@/components/skeletons/page-skeletons';
import { useAuthStore, notifyProfileUpdated } from '@/store/auth.store';
import { usersService } from '@/services/users.service';
import { toast } from 'sonner';

const ADMIN_PRESET_AVATARS = [
  {
    name: 'Quản trị 1',
    url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&auto=format&fit=crop&q=80',
  },
  {
    name: 'Quản trị 2',
    url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&auto=format&fit=crop&q=80',
  },
  {
    name: 'Quản trị 3',
    url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80',
  },
  {
    name: 'Quản trị 4',
    url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80',
  },
  {
    name: 'Quản trị 5',
    url: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=200&auto=format&fit=crop&q=80',
  },
  {
    name: 'Quản trị 6',
    url: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&auto=format&fit=crop&q=80',
  },
];

function formatDateTimeVN(value?: string | Date | null) {
  if (!value) return 'Đang hoạt động';
  try {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return 'Đang hoạt động';
    return d.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Đang hoạt động';
  }
}

export default function AdminAccountPage() {
  const { user, token, updateUser, fetchMe } = useAuthStore();
  const [isMounted, setIsMounted] = React.useState(false);
  const [authHydrated, setAuthHydrated] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Profile state
  const [fullname, setFullname] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [avatarUrl, setAvatarUrl] = React.useState('');
  const [showAvatarPicker, setShowAvatarPicker] = React.useState(false);
  const [customAvatarInput, setCustomAvatarInput] = React.useState('');
  const [isSavingProfile, setIsSavingProfile] = React.useState(false);
  const [profileSaved, setProfileSaved] = React.useState(false);
  const [profileError, setProfileError] = React.useState<string | null>(null);

  // Password state
  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [showCurrentPwd, setShowCurrentPwd] = React.useState(false);
  const [showNewPwd, setShowNewPwd] = React.useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = React.useState(false);
  const [isSavingPassword, setIsSavingPassword] = React.useState(false);
  const [passwordSaved, setPasswordSaved] = React.useState(false);
  const [passwordError, setPasswordError] = React.useState<string | null>(null);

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

  React.useEffect(() => {
    if (!isMounted) return;
    fetchMe().catch(() => {});
  }, [isMounted, fetchMe]);

  React.useEffect(() => {
    if (!user) return;
    const rawAvatar =
      user.avatar_url ||
      (user as unknown as { avatarUrl?: string; avatar?: string }).avatarUrl ||
      (user as unknown as { avatar?: string }).avatar ||
      '';
    setFullname(user.fullname || '');
    setEmail(user.email || '');
    setPhone(user.phone || '');
    setAvatarUrl(rawAvatar);
    setCustomAvatarInput(rawAvatar);
  }, [user]);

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
            setAvatarUrl(canvas.toDataURL('image/jpeg', 0.82));
          } else {
            setAvatarUrl(rawDataUrl);
          }
        } catch {
          setAvatarUrl(rawDataUrl);
        }
        toast.success('Đã chọn ảnh đại diện mới! Bấm "Lưu Thông Tin Tài Khoản" để áp dụng.');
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
      setProfileError('Không tìm thấy phiên đăng nhập Quản trị viên.');
      return;
    }
    const trimmedName = fullname.trim();
    if (trimmedName.length < 2) {
      setProfileError('Họ và tên phải có ít nhất 2 ký tự.');
      return;
    }
    const trimmedPhone = phone.trim();
    if (trimmedPhone && !/^(0|\+84)[0-9]{8,10}$/.test(trimmedPhone.replace(/[\s.-]/g, ''))) {
      setProfileError('Số điện thoại không đúng định dạng (ví dụ: 0912345678 hoặc +84912345678).');
      return;
    }

    try {
      setIsSavingProfile(true);
      setProfileError(null);
      setProfileSaved(false);

      const updated = await usersService.updateUser(user.id, {
        fullname: trimmedName,
        phone: trimmedPhone,
        avatar_url: avatarUrl.trim(),
      });

      const nextPatch = {
        fullname: updated?.fullname || trimmedName,
        phone: updated?.phone ?? (trimmedPhone || undefined),
        avatar_url: updated?.avatar_url ?? (avatarUrl.trim() || undefined),
      };
      updateUser(nextPatch);
      notifyProfileUpdated(nextPatch);
      await fetchMe().catch(() => {});

      setProfileSaved(true);
      toast.success('Đã cập nhật thông tin tài khoản Quản trị viên!');
      setTimeout(() => setProfileSaved(false), 3500);
    } catch (err: any) {
      const msg = err?.message || 'Không thể cập nhật thông tin tài khoản.';
      setProfileError(msg);
      toast.error(msg);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const passwordStrength = React.useMemo(() => {
    if (!newPassword) return null;
    let score = 0;
    if (newPassword.length >= 8) score += 1;
    if (/[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword)) score += 1;
    if (/[0-9]/.test(newPassword)) score += 1;
    if (/[^A-Za-z0-9]/.test(newPassword)) score += 1;
    if (newPassword.length < 6 || score <= 1) {
      return { label: 'Yếu (nên có chữ hoa, số hoặc ký tự đặc biệt)', color: 'bg-rose-500', width: 'w-1/3' };
    }
    if (score === 2 || score === 3) {
      return { label: 'Trung bình khá', color: 'bg-amber-500', width: 'w-2/3' };
    }
    return { label: 'Mạnh', color: 'bg-emerald-500', width: 'w-full' };
  }, [newPassword]);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSaved(false);

    if (!currentPassword.trim()) {
      setPasswordError('Vui lòng nhập mật khẩu hiện tại.');
      return;
    }
    if (newPassword.trim().length < 6) {
      setPasswordError('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Mật khẩu xác nhận không khớp với mật khẩu mới.');
      return;
    }
    if (currentPassword === newPassword) {
      setPasswordError('Mật khẩu mới phải khác mật khẩu hiện tại.');
      return;
    }

    try {
      setIsSavingPassword(true);
      const authToken = token || useAuthStore.getState().token;
      const res = await fetch('/api/v1/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({
          currentPassword,
          newPassword: newPassword.trim(),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = Array.isArray(json?.message)
          ? json.message.join(', ')
          : json?.message || 'Đổi mật khẩu thất bại. Vui lòng kiểm tra lại mật khẩu hiện tại.';
        setPasswordError(msg);
        toast.error(msg);
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSaved(true);
      toast.success('Đổi mật khẩu Quản trị viên thành công!');
      setTimeout(() => setPasswordSaved(false), 4000);
    } catch (err: any) {
      const msg = err?.message || 'Lỗi kết nối máy chủ khi đổi mật khẩu.';
      setPasswordError(msg);
      toast.error(msg);
    } finally {
      setIsSavingPassword(false);
    }
  };

  if (!isMounted || (!authHydrated && !user)) {
    return <StudentAccountSkeleton />;
  }

  const createdAtLabel = formatDateTimeVN(
    (user as unknown as { created_at?: string; createdAt?: string })?.created_at ||
      (user as unknown as { createdAt?: string })?.createdAt
  );
  const lastLoginLabel = formatDateTimeVN(
    (user as unknown as { last_login_at?: string; lastLoginAt?: string })?.last_login_at ||
      (user as unknown as { lastLoginAt?: string })?.lastLoginAt
  );

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E6F8FC] dark:bg-[#00B8DD]/15 text-xs font-bold text-[#007D99] dark:text-[#5CE1FF] mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-[#00B8DD]" />
            <span>Quản Trị Tài Khoản</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Tài Khoản Quản Trị Viên
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Quản lý thông tin hồ sơ quản trị, ảnh đại diện và mật khẩu đăng nhập hệ thống.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link href="/admin/logs">
            <Button
              variant="outline"
              size="sm"
              className="h-9 px-3.5 text-xs font-semibold border-slate-200 dark:border-slate-700 rounded-xl gap-1.5 cursor-pointer"
            >
              <ScrollText className="w-3.5 h-3.5 text-[#00B8DD]" />
              <span>Nhật Ký Admin</span>
            </Button>
          </Link>
          <Link href="/admin/users">
            <Button
              variant="outline"
              size="sm"
              className="h-9 px-3.5 text-xs font-semibold border-slate-200 dark:border-slate-700 rounded-xl gap-1.5 cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 text-slate-500" />
              <span>Quản Lý Người Dùng</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Overview Banner */}
      <Card className="p-6 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="relative">
            <Avatar
              src={avatarUrl}
              alt={fullname || 'Admin'}
              fallback={fullname?.charAt(0).toUpperCase() || 'A'}
              size="xl"
              className="w-24 h-24 sm:w-28 sm:h-28 text-2xl border-4 border-[#00B8DD]/25 shadow-md object-cover"
            />
            <button
              type="button"
              onClick={handleUploadClick}
              className="absolute bottom-0 right-0 p-2 rounded-full bg-[#00B8DD] text-white hover:bg-[#009BBD] transition-all shadow-lg cursor-pointer hover:scale-105 active:scale-95"
              title="Tải ảnh đại diện từ máy"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          <div className="text-center sm:text-left space-y-2 flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white truncate">
                {fullname || 'Quản trị viên Schoolify'}
              </h2>
              <Badge className="bg-[#00B8DD] text-white font-bold text-[10px]">
                SUPER_ADMIN
              </Badge>
              <Badge
                variant="outline"
                className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 font-semibold text-[10px]"
              >
                Đang hoạt động
              </Badge>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
              {email || 'admin@schoolify.top'}
            </p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[#00B8DD]" />
                Đăng nhập bằng Email &amp; Mật khẩu
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                Đăng nhập gần nhất: {lastLoginLabel}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleUploadClick}
              className="border-dashed border-slate-300 dark:border-slate-700 text-xs font-semibold gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[#00B8DD]" />
              <span>Tải ảnh</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowAvatarPicker((prev) => !prev)}
              className="border-slate-200 dark:border-slate-700 text-xs font-semibold gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#00B8DD]" />
              <span>{showAvatarPicker ? 'Đóng chọn ảnh' : 'Đổi ảnh đại diện'}</span>
            </Button>
          </div>
        </div>

        {showAvatarPicker && (
          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 space-y-4">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Chọn ảnh đại diện mẫu có sẵn:
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
              {ADMIN_PRESET_AVATARS.map((item) => {
                const isSelected = avatarUrl === item.url;
                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => {
                      setAvatarUrl(item.url);
                      setCustomAvatarInput(item.url);
                    }}
                    className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#00B8DD] bg-[#E6F8FC] dark:bg-[#00B8DD]/20 ring-2 ring-[#00B8DD]'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50'
                    }`}
                  >
                    <Avatar src={item.url} alt={item.name} size="md" className="w-12 h-12" />
                    <span className="text-[10px] font-medium text-slate-600 dark:text-slate-400 truncate w-full text-center">
                      {item.name}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5 pt-1">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Hoặc dán đường dẫn ảnh trực tiếp (URL):
              </label>
              <div className="flex gap-2">
                <Input
                  placeholder="https://example.com/admin-avatar.jpg"
                  value={customAvatarInput}
                  onChange={(e) => setCustomAvatarInput(e.target.value)}
                  leftIcon={<LinkIcon className="w-4 h-4 text-slate-400" />}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (customAvatarInput.trim()) {
                      setAvatarUrl(customAvatarInput.trim());
                    }
                  }}
                  className="shrink-0 text-xs font-bold cursor-pointer"
                >
                  Áp dụng
                </Button>
              </div>
            </div>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Card: Thông tin cá nhân Admin */}
        <Card className="p-6 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <form onSubmit={handleSaveProfile} className="space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <User className="w-4 h-4 text-[#00B8DD]" />
                <span>Thông Tin Hồ Sơ Quản Trị</span>
              </h3>
              <span className="text-[11px] text-slate-400">
                Tạo lúc: {createdAtLabel}
              </span>
            </div>

            {profileSaved && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Cập nhật hồ sơ Quản trị viên thành công!</span>
              </div>
            )}

            {profileError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{profileError}</span>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Họ và tên <span className="text-rose-500">*</span>
                </label>
                <Input
                  value={fullname}
                  onChange={(e) => setFullname(e.target.value)}
                  leftIcon={<User className="w-4 h-4 text-[#00B8DD]" />}
                  placeholder="Nhập họ tên quản trị viên..."
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Email đăng nhập <span className="text-slate-400 font-normal">(Cố định)</span>
                </label>
                <div className="relative">
                  <Input
                    value={email}
                    disabled
                    leftIcon={<Mail className="w-4 h-4 text-slate-400" />}
                    className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 cursor-not-allowed pr-8 font-mono"
                  />
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  Email là định danh duy nhất dùng để đăng nhập vào cổng Quản trị.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Số điện thoại liên hệ
                </label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  leftIcon={<Phone className="w-4 h-4 text-[#00B8DD]" />}
                  placeholder="Ví dụ: 0912345678"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                disabled={isSavingProfile}
                className="bg-[#00B8DD] hover:bg-[#009BBD] text-white font-bold px-5 h-10 rounded-xl shadow-sm shadow-[#00B8DD]/20 cursor-pointer disabled:opacity-60"
                leftIcon={
                  isSavingProfile ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )
                }
              >
                {isSavingProfile ? 'Đang lưu...' : 'Lưu Thông Tin Tài Khoản'}
              </Button>
            </div>
          </form>
        </Card>

        {/* Card: Đổi mật khẩu Quản trị viên */}
        <Card className="p-6 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <form onSubmit={handleChangePassword} className="space-y-5">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-amber-500" />
                <span>Bảo Mật &amp; Đổi Mật Khẩu</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Chỉ tài khoản Quản trị viên (SUPER_ADMIN) mới sử dụng mật khẩu đăng nhập; học sinh xác thực qua Google OAuth hoặc SMS OTP.
              </p>
            </div>

            {passwordSaved && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Đổi mật khẩu quản trị thành công! Hãy dùng mật khẩu mới cho lần đăng nhập tiếp theo.</span>
              </div>
            )}

            {passwordError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{passwordError}</span>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Mật khẩu hiện tại <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Input
                    type={showCurrentPwd ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    leftIcon={<Lock className="w-4 h-4 text-slate-400" />}
                    placeholder="Nhập mật khẩu hiện tại..."
                    className="pr-10"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPwd((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    aria-label={showCurrentPwd ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showCurrentPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Mật khẩu mới <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Input
                    type={showNewPwd ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    leftIcon={<KeyRound className="w-4 h-4 text-[#00B8DD]" />}
                    placeholder="Ít nhất 6 ký tự..."
                    className="pr-10"
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPwd((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    aria-label={showNewPwd ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {passwordStrength && (
                  <div className="mt-2 space-y-1">
                    <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className={`h-full transition-all ${passwordStrength.color} ${passwordStrength.width}`} />
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Độ mạnh mật khẩu: <span className="font-semibold">{passwordStrength.label}</span>
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Xác nhận mật khẩu mới <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Input
                    type={showConfirmPwd ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    leftIcon={<KeyRound className="w-4 h-4 text-[#00B8DD]" />}
                    placeholder="Nhập lại mật khẩu mới..."
                    className="pr-10"
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPwd((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    aria-label={showConfirmPwd ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showConfirmPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                disabled={isSavingPassword}
                className="bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 font-bold px-5 h-10 rounded-xl shadow-sm cursor-pointer disabled:opacity-60"
                leftIcon={
                  isSavingPassword ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <KeyRound className="w-4 h-4" />
                  )
                }
              >
                {isSavingPassword ? 'Đang cập nhật...' : 'Cập Nhật Mật Khẩu'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
