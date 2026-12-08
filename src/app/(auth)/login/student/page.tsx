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
  normalizeVietnamPhoneToE164,
} from '@/lib/firebase-auth';

const RECAPTCHA_CONTAINER_ID = 'firebase-recaptcha-container';
const OTP_STORAGE_PREFIX = 'schoolify_otp_rl_';
const OTP_MAX_ATTEMPTS = 2;

interface StoredOtpLimit {
  attempts: number;
  blockedUntil: number;
  locked: boolean;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  if (safe <= 60) return `${safe}s`;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function readStoredOtpLimit(phoneInput: string): StoredOtpLimit | null {
  if (typeof window === 'undefined') return null;
  try {
    const { e164 } = normalizeVietnamPhoneToE164(phoneInput);
    const raw = window.localStorage.getItem(`${OTP_STORAGE_PREFIX}${e164}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredOtpLimit;
    if (!parsed || typeof parsed.blockedUntil !== 'number') return null;
    if (Date.now() >= parsed.blockedUntil) {
      if (parsed.locked) {
        window.localStorage.removeItem(`${OTP_STORAGE_PREFIX}${e164}`);
        return null;
      }
      return { attempts: parsed.attempts || 0, blockedUntil: 0, locked: false };
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeStoredOtpLimit(phoneInput: string, state: StoredOtpLimit) {
  if (typeof window === 'undefined') return;
  try {
    const { e164 } = normalizeVietnamPhoneToE164(phoneInput);
    window.localStorage.setItem(`${OTP_STORAGE_PREFIX}${e164}`, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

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
  const [otpAttemptsUsed, setOtpAttemptsUsed] = React.useState(0);
  const [isOtpLocked, setIsOtpLocked] = React.useState(false);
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
      const timer = setTimeout(() => {
        setCountdown((prev) => {
          const next = Math.max(0, prev - 1);
          if (next === 0 && isOtpLocked) {
            setIsOtpLocked(false);
            setOtpAttemptsUsed(0);
          }
          return next;
        });
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown, isOtpLocked]);

  const handlePhoneChange = (value: string) => {
    setPhone(value);
    if (otpSent) {
      setOtpSent(false);
      setOtpCode('');
      setSentPhoneDisplay(null);
      confirmationRef.current = null;
    }
    const stored = readStoredOtpLimit(value);
    if (stored && stored.blockedUntil > Date.now()) {
      const rem = Math.max(1, Math.ceil((stored.blockedUntil - Date.now()) / 1000));
      setCountdown(rem);
      setOtpAttemptsUsed(stored.attempts);
      setIsOtpLocked(stored.locked);
    } else if (stored) {
      setCountdown(0);
      setOtpAttemptsUsed(stored.attempts);
      setIsOtpLocked(false);
    } else {
      setCountdown(0);
      setOtpAttemptsUsed(0);
      setIsOtpLocked(false);
    }
  };

  const handleSendOtp = async () => {
    if (!phone.trim()) {
      setErrorMsg('Vui lòng nhập số điện thoại để nhận mã SMS OTP.');
      return;
    }
    setErrorMsg(null);

    // 1. Validate SĐT trước để lỗi gõ nhầm không tiêu tốn lượt gửi OTP
    let normalizedLocal = phone.trim();
    try {
      const norm = normalizeVietnamPhoneToE164(phone);
      normalizedLocal = norm.local;
    } catch (e: any) {
      const msg = e?.message || 'Số điện thoại không hợp lệ.';
      setErrorMsg(msg);
      toast.error('Số điện thoại không hợp lệ', { description: msg });
      return;
    }

    // 2. Kiểm tra khóa client (chống bấm liên tục)
    const stored = readStoredOtpLimit(phone);
    if (stored && stored.blockedUntil > Date.now()) {
      const rem = Math.max(1, Math.ceil((stored.blockedUntil - Date.now()) / 1000));
      setCountdown(rem);
      setOtpAttemptsUsed(stored.attempts);
      setIsOtpLocked(stored.locked);
      const msg = stored.locked
        ? `Bạn đã gửi OTP quá ${OTP_MAX_ATTEMPTS} lần. Vui lòng đợi ${formatCountdown(rem)} trước khi gửi lại.`
        : `Vui lòng đợi ${rem} giây trước khi gửi lại mã OTP.`;
      setErrorMsg(msg);
      return;
    }

    setIsSendingOtp(true);
    try {
      // 3. Chốt chặn phía server (30s sau lần 1, khóa 10 phút sau lần 2 — chống F5 / ẩn danh)
      const rlRes = await fetch('/api/v1/auth/firebase-phone/can-send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: normalizedLocal }),
      });
      const rlData = await rlRes.json().catch(() => ({}));
      if (!rlRes.ok || !rlData?.allowed) {
        const retrySec = Number(rlData?.retryAfterSeconds || 0);
        const locked = Boolean(rlData?.locked);
        const used = Number(rlData?.attemptsUsed || (locked ? OTP_MAX_ATTEMPTS : otpAttemptsUsed));
        if (retrySec > 0) {
          setCountdown(retrySec);
          setIsOtpLocked(locked);
          setOtpAttemptsUsed(used);
          writeStoredOtpLimit(phone, {
            attempts: used,
            blockedUntil: Date.now() + retrySec * 1000,
            locked,
          });
        }
        const msg =
          rlData?.message ||
          (locked
            ? 'Bạn đã gửi quá 2 lần. Vui lòng đợi 10 phút trước khi thử lại.'
            : 'Vui lòng đợi hết thời gian chờ trước khi gửi lại OTP.');
        setErrorMsg(msg);
        toast.error('Giới hạn gửi OTP', { description: msg });
        return;
      }

      const nextCooldown = Number(rlData.nextCooldownSeconds || 30);
      const attempt = Number(rlData.attempt || 1);
      const lockedForTenMinutes = Boolean(rlData.lockedForTenMinutes);

      // Ghi nhận thời gian chờ ngay trước khi gọi Firebase
      setCountdown(nextCooldown);
      setOtpAttemptsUsed(attempt);
      setIsOtpLocked(lockedForTenMinutes);
      writeStoredOtpLimit(phone, {
        attempts: attempt,
        blockedUntil: Date.now() + nextCooldown * 1000,
        locked: lockedForTenMinutes,
      });

      // 4. Gửi SMS OTP thật qua Google Firebase
      const { confirmationResult, localPhone } = await sendFirebaseSmsOtp(
        phone,
        RECAPTCHA_CONTAINER_ID,
      );
      confirmationRef.current = confirmationResult;
      setSentPhoneDisplay(localPhone);
      setOtpSent(true);
      setOtpCode('');
      toast.success('Đã gửi mã SMS OTP!', {
        description: lockedForTenMinutes
          ? `Đã gửi lần ${attempt}/${OTP_MAX_ATTEMPTS} tới ${localPhone}. Lần gửi lại tiếp theo cần đợi 10 phút.`
          : `Mã xác thực 6 chữ số đã được gửi tới ${localPhone} (đợi 30s nếu cần gửi lại).`,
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
              Đăng nhập an toàn không cần mật khẩu qua SMS OTP hoặc Google
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Primary Action 1: SMS Phone OTP Form */}
        <form onSubmit={handleOtpLogin} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
                <span>Số Điện Thoại Của Bạn</span>
              </label>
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
              {otpSent && (
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={countdown > 0 || isSendingOtp || !phone.trim() || firebaseReady === false}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-all disabled:opacity-50 shrink-0 cursor-pointer inline-flex items-center gap-1.5 font-mono"
                >
                  {isSendingOtp ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span className="font-sans">Đang gửi</span>
                    </>
                  ) : countdown > 0 ? (
                    formatCountdown(countdown)
                  ) : (
                    <span className="font-sans">Gửi lại</span>
                  )}
                </button>
              )}
            </div>
            {countdown > 0 && (
              <p
                className={`mt-1.5 text-[11px] font-medium ${
                  isOtpLocked
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {isOtpLocked
                  ? `Đã gửi ${otpAttemptsUsed}/${OTP_MAX_ATTEMPTS} lần — tạm khóa gửi lại trong ${formatCountdown(countdown)} (10 phút).`
                  : `Đã gửi lần ${otpAttemptsUsed}/${OTP_MAX_ATTEMPTS} — vui lòng đợi ${formatCountdown(countdown)} trước khi gửi lại.`}
              </p>
            )}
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
              * Tính năng SMS OTP đang tạm gián đoạn. Bạn có thể dùng nút Đăng nhập Google ở dưới.
            </p>
          ) : null}

          {otpSent ? (
            <Button
              type="submit"
              isLoading={isLoading}
              disabled={otpCode.length < 6}
              className="w-full justify-center h-11 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white font-black text-sm shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Xác Thực OTP &amp; Đăng Nhập
            </Button>
          ) : (
            <Button
              type="submit"
              isLoading={isSendingOtp}
              disabled={countdown > 0 || !phone.trim() || firebaseReady === false}
              className="w-full justify-center h-11 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white font-black text-sm shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
              rightIcon={countdown === 0 ? <ArrowRight className="w-4 h-4" /> : undefined}
            >
              {isSendingOtp
                ? 'Đang gửi mã OTP...'
                : countdown > 0
                  ? `Gửi lại mã sau ${formatCountdown(countdown)}`
                  : 'Gửi mã OTP'}
            </Button>
          )}
        </form>

        {/* Primary Action 2: Google Login */}
        <div className="space-y-3">
          {/* Divider */}
          <div className="relative flex items-center justify-center my-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-slate-800" />
            </div>
            <span className="relative px-3 bg-white dark:bg-slate-900 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Hoặc đăng nhập bằng Google
            </span>
          </div>

          <GoogleLoginButton
            role="STUDENT"
            returnUrl={returnUrl}
            label="Tiếp tục bằng tài khoản Google (Gmail)"
          />
        </div>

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
