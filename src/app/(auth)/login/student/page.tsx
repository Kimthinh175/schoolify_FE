'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import type { ConfirmationResult } from 'firebase/auth';
import { AuthCardSkeleton } from '@/components/skeletons/page-skeletons';
import {
  GraduationCap,
  Phone,
  ArrowRight,
  Sparkles,
  MessageSquare,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuthStore } from '@/store/auth.store';
import { GoogleLoginButton } from '@/components/features/auth/GoogleLoginButton';
import { toast } from 'sonner';
import { initAuthPopupSession, notifyAuthSuccessAndKillPopup } from '@/lib/auth-popup';
import {
  getFirebaseWebConfig,
  sendFirebaseSmsOtp,
  confirmFirebaseSmsOtp,
  clearFirebaseRecaptcha,
  mapFirebasePhoneError,
} from '@/lib/firebase-auth';

const RECAPTCHA_CONTAINER_ID = 'firebase-recaptcha-container';

function StudentLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawReturnUrl = searchParams.get('returnUrl') || '/luyen-thi';
  const returnUrl = rawReturnUrl.startsWith('/admin') ? '/luyen-thi' : rawReturnUrl;
  const isRedirectedFromExam =
    returnUrl.includes('exam-room') ||
    returnUrl.includes('olympiad') ||
    returnUrl.includes('practice');

  const { login } = useAuthStore();

  // Firebase Phone Auth state
  const [phone, setPhone] = React.useState('');
  const [sentPhoneDisplay, setSentPhoneDisplay] = React.useState<string | null>(null);
  const [otpCode, setOtpCode] = React.useState('');
  const [otpSent, setOtpSent] = React.useState(false);
  const [countdown, setCountdown] = React.useState(0);
  const [firebaseReady, setFirebaseReady] = React.useState<boolean | null>(null);
  const [isSendingOtp, setIsSendingOtp] = React.useState(false);
  const confirmationRef = React.useRef<ConfirmationResult | null>(null);

  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    initAuthPopupSession();
    let mounted = true;
    getFirebaseWebConfig()
      .then((cfg) => {
        if (mounted) setFirebaseReady(Boolean(cfg));
      })
      .catch(() => {
        if (mounted) setFirebaseReady(false);
      });
    return () => {
      mounted = false;
      clearFirebaseRecaptcha(RECAPTCHA_CONTAINER_ID);
    };
  }, []);

  React.useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handlePhoneChange = (value: string) => {
    setPhone(value);
    if (otpSent) {
      setOtpSent(false);
      setOtpCode('');
      setSentPhoneDisplay(null);
      confirmationRef.current = null;
    }
  };

  const handleSendOtp = async () => {
    if (!phone.trim()) {
      setErrorMsg('Vui lòng nhập số điện thoại để nhận mã SMS OTP.');
      return;
    }
    setErrorMsg(null);
    setIsSendingOtp(true);
    try {
      const { confirmationResult, localPhone } = await sendFirebaseSmsOtp(
        phone,
        RECAPTCHA_CONTAINER_ID,
      );
      confirmationRef.current = confirmationResult;
      setSentPhoneDisplay(localPhone);
      setOtpSent(true);
      setOtpCode('');
      setCountdown(60);
      toast.success('Đã gửi mã SMS OTP!', {
        description: `Mã xác thực 6 chữ số đã được Google Firebase gửi tới số ${localPhone}.`,
        duration: 6000,
      });
    } catch (err: any) {
      const msg = mapFirebasePhoneError(err);
      setErrorMsg(msg);
      toast.error('Gửi SMS OTP thất bại', { description: msg });
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleOtpLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpSent) {
      if (phone.trim() && countdown === 0 && !isSendingOtp && firebaseReady !== false) {
        await handleSendOtp();
      }
      return;
    }
    setErrorMsg(null);
    if (!confirmationRef.current) {
      setErrorMsg('Phiên OTP đã hết hạn. Vui lòng bấm "Gửi mã OTP" để nhận mã mới.');
      return;
    }
    if (!otpCode.trim()) {
      setErrorMsg('Vui lòng nhập mã OTP 6 chữ số từ tin nhắn SMS.');
      return;
    }
    setIsLoading(true);
    try {
      // 1. Xác thực mã SMS 6 số trực tiếp với Google Firebase -> lấy ID Token có chữ ký RS256
      const { idToken } = await confirmFirebaseSmsOtp(confirmationRef.current, otpCode);

      if (typeof document !== 'undefined') {
        document.cookie = 'access_token=; path=/; max-age=0; SameSite=Lax';
      }

      // 2. Gửi Firebase ID Token về BE để kiểm tra chữ ký X.509 của Google & cấp HttpOnly JWT Cookie
      const res = await fetch('/api/v1/auth/firebase-phone', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      const data = await res.json();
      if (!res.ok || !data?.user) {
        const msg = data?.message || 'Xác thực phiên đăng nhập thất bại.';
        setErrorMsg(msg);
        toast.error('Đăng nhập OTP thất bại', { description: msg });
        return;
      }

      confirmationRef.current = null;
      login(data.user, data.accessToken || '', 'STUDENT');

      // Nếu đang trong subtab/popup: phát tín hiệu về tab cha và KILL ngay lập tức!
      const killed = notifyAuthSuccessAndKillPopup({
        user: data.user,
        token: data.accessToken,
        role: 'STUDENT',
      });
      if (killed) return;

      toast.success('Xác thực SMS OTP thành công!', {
        id: 'schoolify-auth-success',
        description: `Chào mừng ${data.user.fullname} đến với Schoolify!`,
      });

      router.push(returnUrl);
    } catch (err: any) {
      const msg = mapFirebasePhoneError(err);
      setErrorMsg(msg);
      toast.error('Xác thực OTP thất bại', { description: msg });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md w-full my-auto">
      <Card className="p-6 sm:p-8 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xl space-y-5">
        {isRedirectedFromExam && (
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-bold">Yêu cầu đăng nhập để vào phòng thi!</p>
              <p className="text-[11px] text-amber-700/80 dark:text-amber-300/80 mt-0.5">
                Kỳ thi Nâng cao &amp; HSG yêu cầu tài khoản để ghi nhận kết quả và mở khóa đầy đủ tính năng.
              </p>
            </div>
          </div>
        )}

        {/* Form Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex h-12 w-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 items-center justify-center shadow-xs">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <Badge className="mb-2 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px] font-bold">
              CỔNG DÀNH CHO NGƯỜI LUYỆN THI
            </Badge>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Đăng Nhập Người Luyện Thi
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Đăng nhập an toàn không cần mật khẩu qua Google hoặc SMS OTP
            </p>
          </div>
        </div>

        {/* Primary Action 1: Google Login */}
        <div className="space-y-3">
          <GoogleLoginButton
            role="STUDENT"
            returnUrl={returnUrl}
            label="Tiếp tục bằng tài khoản Google (Gmail)"
          />

          {/* Divider */}
          <div className="relative flex items-center justify-center my-3">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-slate-800" />
            </div>
            <span className="relative px-3 bg-white dark:bg-slate-900 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Hoặc đăng nhập bằng SMS OTP
            </span>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Primary Action 2: Firebase Real SMS Phone OTP Form */}
        <form onSubmit={handleOtpLogin} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
                <span>Số Điện Thoại Của Bạn</span>
              </label>
              {firebaseReady && (
                <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                  Firebase SMS Auth
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Input
                type="tel"
                value={phone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                placeholder="Nhập SĐT (VD: 0987654321)"
                leftIcon={<Phone className="w-4 h-4 text-emerald-500" />}
                className="bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-mono flex-1"
                required
              />
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={countdown > 0 || isSendingOtp || !phone.trim() || firebaseReady === false}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white font-bold text-xs transition-all disabled:opacity-50 shrink-0 cursor-pointer shadow-xs inline-flex items-center gap-1.5"
              >
                {isSendingOtp ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang gửi</span>
                  </>
                ) : countdown > 0 ? (
                  `${countdown}s`
                ) : otpSent ? (
                  'Gửi lại'
                ) : (
                  'Gửi mã OTP'
                )}
              </button>
            </div>
          </div>

          {/* Invisible reCAPTCHA anchor required by Google Firebase Phone Auth */}
          <div id={RECAPTCHA_CONTAINER_ID} />

          {otpSent ? (
            <div className="space-y-2 animate-in fade-in duration-200">
              <div className="flex items-center justify-between text-xs">
                <label className="font-bold text-slate-700 dark:text-slate-300">
                  Nhập Mã SMS OTP (6 Chữ Số)
                </label>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Đã gửi tới {sentPhoneDisplay || phone}
                </span>
              </div>
              <Input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Nhập 6 chữ số từ tin nhắn SMS"
                leftIcon={<ShieldCheck className="w-4 h-4 text-emerald-500" />}
                className="bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-mono text-center tracking-widest text-base font-bold"
                required
                autoFocus
              />
            </div>
          ) : firebaseReady === false ? (
            <p className="text-[11px] text-amber-600 dark:text-amber-400">
              * Tính năng SMS OTP đang chờ cấu hình khóa Google Firebase trên máy chủ. Bạn có thể dùng nút Đăng nhập Google ở trên.
            </p>
          ) : (
            <p className="text-[11px] text-slate-400 dark:text-slate-500 italic">
              * Bấm &quot;Gửi mã OTP&quot; để nhận tin nhắn SMS chứa mã xác thực 6 chữ số từ Google Firebase.
            </p>
          )}

          <Button
            type="submit"
            isLoading={isLoading}
            disabled={!otpSent || otpCode.length < 6}
            className="w-full justify-center h-11 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white font-black text-sm shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            Xác Thực OTP &amp; Đăng Nhập
          </Button>
        </form>

        {/* Footer */}
        <div className="text-center text-xs text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-1.5">
          <p className="text-[11px] text-slate-400">
            Hệ thống đăng nhập tự động kích hoạt tài khoản ngay lần đầu xác thực SMS OTP / Google.
          </p>
        </div>
      </Card>
    </div>
  );
}

export default function StudentLoginPage() {
  return (
    <React.Suspense fallback={<AuthCardSkeleton />}>
      <StudentLoginForm />
    </React.Suspense>
  );
}
