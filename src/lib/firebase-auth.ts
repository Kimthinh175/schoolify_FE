import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut,
  type Auth,
  type ConfirmationResult,
} from 'firebase/auth';

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
  messagingSenderId?: string;
}

let cachedConfig: FirebaseWebConfig | null | undefined = undefined;
let activeRecaptcha: RecaptchaVerifier | null = null;

function readBuildTimeConfig(): FirebaseWebConfig | null {
  const apiKey = (process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '').trim();
  const authDomain = (process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || '').trim();
  const projectId = (process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || '').trim();
  const appId = (process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '').trim();
  const messagingSenderId = (process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '').trim();

  if (apiKey && authDomain && projectId && appId) {
    return {
      apiKey,
      authDomain,
      projectId,
      appId,
      ...(messagingSenderId ? { messagingSenderId } : {}),
    };
  }
  return null;
}

export async function getFirebaseWebConfig(): Promise<FirebaseWebConfig | null> {
  if (cachedConfig !== undefined) return cachedConfig;

  const fromBuild = readBuildTimeConfig();
  if (fromBuild) {
    cachedConfig = fromBuild;
    return fromBuild;
  }

  try {
    const res = await fetch('/api/v1/auth/firebase-config', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data?.configured && data?.config?.apiKey) {
        cachedConfig = data.config as FirebaseWebConfig;
        return cachedConfig;
      }
    }
  } catch {
    // ignore and return null below
  }

  cachedConfig = null;
  return null;
}

async function getFirebaseAuthInstance(): Promise<Auth> {
  const config = await getFirebaseWebConfig();
  if (!config) {
    throw new Error(
      'Hệ thống chưa cấu hình Google Firebase Phone Auth (thiếu NEXT_PUBLIC_FIREBASE_*).',
    );
  }

  const app: FirebaseApp = getApps().length > 0 ? getApp() : initializeApp(config);
  const auth = getAuth(app);
  auth.languageCode = 'vi';
  return auth;
}

/**
 * Chuẩn hóa số điện thoại Việt Nam sang định dạng E.164 (+84...) mà Google Firebase yêu cầu.
 */
export function normalizeVietnamPhoneToE164(rawInput: string): {
  e164: string;
  local: string;
} {
  const cleaned = String(rawInput || '').replace(/[\s.-]/g, '').trim();
  if (/^0[35789][0-9]{8}$/.test(cleaned) || /^0[0-9]{8,10}$/.test(cleaned)) {
    return {
      e164: `+84${cleaned.slice(1)}`,
      local: cleaned,
    };
  }
  if (/^\+84[0-9]{8,10}$/.test(cleaned)) {
    return {
      e164: cleaned,
      local: `0${cleaned.slice(3)}`,
    };
  }
  if (/^84[0-9]{8,10}$/.test(cleaned)) {
    return {
      e164: `+${cleaned}`,
      local: `0${cleaned.slice(2)}`,
    };
  }
  if (/^\+[1-9][0-9]{7,14}$/.test(cleaned)) {
    return {
      e164: cleaned,
      local: cleaned,
    };
  }
  throw new Error('Số điện thoại không hợp lệ. Vui lòng nhập số di động Việt Nam (VD: 0987654321).');
}

export function clearFirebaseRecaptcha(containerId = 'firebase-recaptcha-container') {
  if (activeRecaptcha) {
    try {
      activeRecaptcha.clear();
    } catch {
      // ignore cleanup errors
    }
    activeRecaptcha = null;
  }
  if (typeof document !== 'undefined') {
    const el = document.getElementById(containerId);
    if (el) {
      el.innerHTML = '';
    }
  }
}

export async function sendFirebaseSmsOtp(
  rawPhone: string,
  containerId = 'firebase-recaptcha-container',
): Promise<{
  confirmationResult: ConfirmationResult;
  e164Phone: string;
  localPhone: string;
}> {
  const { e164, local } = normalizeVietnamPhoneToE164(rawPhone);
  const auth = await getFirebaseAuthInstance();

  clearFirebaseRecaptcha(containerId);

  const containerEl = typeof document !== 'undefined' ? document.getElementById(containerId) : null;
  if (!containerEl) {
    throw new Error('Không tìm thấy vùng khởi tạo reCAPTCHA để gửi SMS OTP.');
  }

  activeRecaptcha = new RecaptchaVerifier(auth, containerEl, {
    size: 'invisible',
    'expired-callback': () => {
      clearFirebaseRecaptcha(containerId);
    },
  });

  try {
    const confirmationResult = await signInWithPhoneNumber(auth, e164, activeRecaptcha);
    return {
      confirmationResult,
      e164Phone: e164,
      localPhone: local,
    };
  } catch (err) {
    clearFirebaseRecaptcha(containerId);
    throw err;
  }
}

export async function confirmFirebaseSmsOtp(
  confirmationResult: ConfirmationResult,
  otpCode: string,
): Promise<{ idToken: string; phoneNumber: string | null }> {
  const cleanCode = String(otpCode || '').replace(/\s+/g, '').trim();
  if (!/^[0-9]{6}$/.test(cleanCode)) {
    throw new Error('Mã OTP phải gồm đúng 6 chữ số.');
  }

  const credential = await confirmationResult.confirm(cleanCode);
  const idToken = await credential.user.getIdToken(true);
  const phoneNumber = credential.user.phoneNumber;

  // Đăng xuất phiên client Firebase ngay sau khi lấy ID Token (Schoolify dùng HttpOnly JWT Cookie riêng)
  try {
    const auth = await getFirebaseAuthInstance();
    await signOut(auth);
  } catch {
    // non-fatal
  }

  return { idToken, phoneNumber };
}

export function mapFirebasePhoneError(err: any): string {
  const code = String(err?.code || '');
  switch (code) {
    case 'auth/invalid-phone-number':
    case 'auth/missing-phone-number':
      return 'Số điện thoại không hợp lệ. Vui lòng kiểm tra lại (VD: 0987654321).';
    case 'auth/too-many-requests':
      return 'Bạn đã yêu cầu gửi mã OTP quá nhiều lần. Vui lòng thử lại sau vài phút.';
    case 'auth/quota-exceeded':
      return 'Hạn mức gửi SMS OTP trong ngày của Firebase đã hết. Vui lòng thử lại sau hoặc dùng Đăng nhập Google.';
    case 'auth/invalid-verification-code':
      return 'Mã OTP 6 chữ số không chính xác. Vui lòng kiểm tra lại tin nhắn SMS.';
    case 'auth/code-expired':
    case 'auth/session-expired':
      return 'Mã OTP đã hết hạn. Vui lòng bấm "Gửi lại" để nhận mã mới.';
    case 'auth/billing-not-enabled':
      return 'Dự án Firebase chưa bật gói Blaze để gửi SMS OTP thật (hoặc hãy dùng số Test trong Firebase Console).';
    case 'auth/operation-not-allowed':
      return 'Phương thức Phone Sign-In hoặc vùng Việt Nam (+84) chưa được bật trên Firebase Console.';
    case 'auth/unauthorized-domain':
      return 'Tên miền hiện tại chưa được thêm vào Authorized Domains trong Firebase Authentication.';
    case 'auth/captcha-check-failed':
      return 'Xác minh chống bot (reCAPTCHA) chưa thành công. Vui lòng bấm gửi lại.';
    case 'auth/network-request-failed':
      return 'Lỗi kết nối mạng tới Google Firebase. Vui lòng kiểm tra internet và thử lại.';
    default:
      return err?.message || 'Không thể gửi hoặc xác thực mã SMS OTP qua Google Firebase.';
  }
}
