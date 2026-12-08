'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  Sparkles,
  Zap,
  Building2,
  HelpCircle,
  QrCode,
  CheckCircle2,
  Gem,
  Bot,
  Flame,
  Crown,
  FileCheck2,
  TrendingUp,
  BrainCircuit,
  Gift,
  ArrowRight,
  ShieldCheck,
  Clock,
  Star,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  Users,
  Copy,
  Target,
  Compass,
  Award,
  ExternalLink,
  Lightbulb,
  AlertTriangle,
  RefreshCw,
  Sliders,
  Calculator,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { catalogService, PayOSLinkData } from '@/services/catalog.service';
import { useAuthStore } from '@/store/auth.store';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { NgocIcon, TiaSangIcon } from '@/components/ui/point-icons';

// Gói cước dành riêng cho học sinh
interface StudentPackage {
  id: string;
  name: string;
  badge?: string;
  tagline: string;
  priceMonthly: number;
  priceYearly: number; // Giá tương đương / tháng khi đóng cả năm
  dailyTiaSang: number; // Tia Sáng cấp mỗi ngày
  dailyPoints: number; // Số Ngọc Tri Thức cộng mỗi ngày
  gemCap: number; // Giới hạn trên tích lũy Ngọc Tri Thức từ gói
  isPopular?: boolean;
  isVip?: boolean;
  features: {
    text: string;
    isAi?: boolean;
    isPoints?: boolean;
    highlight?: boolean;
  }[];
  ctaText: string;
}

const STUDENT_PACKAGES: StudentPackage[] = [
  {
    id: 'student-free',
    name: 'Tân Binh',
    badge: 'Khởi động miễn phí',
    tagline: 'Làm quen phương pháp luyện đề ma trận & cày Ngọc Tri Thức miễn phí từ bài thi.',
    priceMonthly: 0,
    priceYearly: 0,
    dailyTiaSang: 9,
    dailyPoints: 0,
    gemCap: 0,
    features: [
      { text: '9 Tia Sáng / ngày để tạo & làm đề (reset 00:00)', isPoints: true },
      { text: 'Đề Cơ bản & Trung bình tốn 3/4 Tia Sáng', isPoints: true },
      { text: 'Đạt ≥ 8.5đ – 9.9đ thưởng +1 Tia Sáng • Đạt 10đ thưởng +2 Tia Sáng', isPoints: true },
      { text: 'Cấp Khó: Đạt ≥ 8.5đ – 9.9đ thưởng +1 Ngọc • Đạt 10đ thưởng +2 Ngọc', isPoints: true },
      { text: 'Tự do đổi quà trong Cửa Hàng Ngọc Tri Thức', isPoints: true },
      { text: 'Xem lời giải chi tiết & Đua top Bảng xếp hạng tuần' },
    ],
    ctaText: 'Bắt Đầu Miễn Phí',
  },
  {
    id: 'student-pro',
    name: 'Gói Bứt Phá',
    badge: 'Phổ biến nhất • Bứt phá 8+',
    tagline: 'Luyện thi chuyên sâu hàng ngày, bứt tốc vững chắc từ 6–7 lên 8–9 điểm.',
    priceMonthly: 50000,
    priceYearly: 40000,
    dailyTiaSang: 18,
    dailyPoints: 5,
    gemCap: 50,
    isPopular: true,
    features: [
      { text: 'Bao gồm toàn bộ quyền lợi của gói Tân Binh (Miễn Phí)', highlight: true },
      { text: 'Tổng 18 Tia Sáng / ngày (+9 Tia Sáng cộng thêm mỗi ngày)', isPoints: true },
      { text: 'Tích lũy tự động +5 Ngọc Tri Thức / ngày (giới hạn trên 50 Ngọc)', isPoints: true },
      { text: 'Mở khóa Gia Sư AI 24/7 & Sinh đề thi ma trận 2025', isAi: true },
    ],
    ctaText: 'Nâng Cấp Gói Bứt Phá',
  },
  {
    id: 'student-vip',
    name: 'Gói Thủ Khoa VIP',
    badge: 'Mục tiêu 9+ • Thủ khoa VIP',
    tagline: 'Chinh phục câu Vận dụng cao, ĐGNL ĐHQG, ĐGTD Bách Khoa & kỳ thi Học sinh giỏi.',
    priceMonthly: 100000,
    priceYearly: 80000,
    dailyTiaSang: 29,
    dailyPoints: 10,
    gemCap: 100,
    isVip: true,
    features: [
      { text: 'Bao gồm toàn bộ quyền lợi của gói Tân Binh & Gói Bứt Phá', highlight: true },
      { text: 'Tổng 29 Tia Sáng / ngày (+20 Tia Sáng thêm — luyện thả ga)', isPoints: true },
      { text: 'Tích lũy tự động +10 Ngọc Tri Thức / ngày (giới hạn trên 100 Ngọc)', isPoints: true },
      { text: 'AI Suy Luận Sâu (Deep-Reasoning giải câu VDC & mẹo Casio)', isAi: true },
    ],
    ctaText: 'Trở Thành Thủ Khoa VIP',
  },
];

// So sánh chi tiết từng tính năng
const COMPARISON_ROWS = [
  {
    category: 'Tia Sáng & Ngọc Tri Thức',
    items: [
      { title: 'Kế thừa toàn bộ quyền lợi gói trước', free: 'Gói nền tảng', pro: '✓ Toàn bộ gói Tân Binh', vip: '✓ Toàn bộ Tân Binh & Bứt Phá' },
      { title: 'Tia Sáng mỗi ngày (tạo & làm đề)', free: '9 Tia Sáng / ngày', pro: '18 Tia Sáng / ngày', vip: '29 Tia Sáng / ngày' },
      { title: 'Chi phí Tia Sáng (Đề Cơ bản & TB)', free: '3/4 Tia Sáng / đề', pro: '3/4 Tia Sáng / đề', vip: '3/4 Tia Sáng / đề' },
      { title: 'Thưởng làm đề Dễ/TB đạt 8.5đ – 9.9đ', free: '+1 Tia Sáng', pro: '+1 Tia Sáng', vip: '+1 Tia Sáng' },
      { title: 'Thưởng làm đề Dễ/TB đạt 10đ', free: '+2 Tia Sáng', pro: '+2 Tia Sáng', vip: '+2 Tia Sáng' },
      { title: 'Thưởng cấp Khó đạt 8.5đ – 9.9đ', free: '+1 Ngọc Tri Thức', pro: '+1 Ngọc Tri Thức', vip: '+1 Ngọc Tri Thức' },
      { title: 'Thưởng cấp Khó đạt 10đ', free: '+2 Ngọc Tri Thức', pro: '+2 Ngọc Tri Thức', vip: '+2 Ngọc Tri Thức' },
      { title: 'Ngọc Tri Thức cộng tự động mỗi ngày', free: '—', pro: '+5 Ngọc / ngày (trần 50 Ngọc)', vip: '+10 Ngọc / ngày (trần 100 Ngọc)' },
      { title: 'Ngọc từ đề thi, điểm danh, thành tựu & BXH', free: '✓ Không giới hạn trần gói', pro: '✓ Không giới hạn trần gói', vip: '✓ Không giới hạn trần gói' },
      { title: 'Đổi quà trong Cửa Hàng Ngọc Tri Thức', free: '✓ Tự do đổi quà', pro: '✓ Tự do đổi quà', vip: '✓ Tự do đổi quà' },
      { title: 'Ưu đãi khi thanh toán theo Năm', free: '—', pro: 'Tiết kiệm 20% (480k/năm)', vip: 'Tiết kiệm 20% (960k/năm)' },
    ],
  },
  {
    category: 'Gia Sư AI & Luyện Đề',
    items: [
      { title: 'Xem lời giải chi tiết & Đua top tuần', free: '✓ Có sẵn', pro: '✓ Có sẵn', vip: '✓ Có sẵn' },
      { title: 'Gia Sư AI 24/7', free: 'Không hỗ trợ', pro: '✓ Đầy đủ', vip: '✓ Đầy đủ' },
      { title: 'Sinh đề thi theo ma trận 2025', free: 'Không hỗ trợ', pro: '✓ Chuẩn ma trận 2025', vip: '✓ Chuẩn ma trận 2025' },
      { title: 'AI Suy Luận Sâu (VDC & mẹo Casio)', free: 'Không hỗ trợ', pro: '—', vip: '✓ Deep-Reasoning' },
    ],
  },
];

const FAQS = [
  {
    q: 'Tia Sáng dùng để làm gì và làm sao để nhận thêm?',
    a: 'Mỗi ngày vào lúc 00:00 hệ thống tự động cấp Tia Sáng để bạn làm đề (9 Tia Sáng với gói Tân Binh, 18 với Bứt Phá và 29 với Thủ Khoa VIP). Đề Cơ bản & Trung bình tốn 3/4 Tia Sáng. Khi làm đạt từ 8.5đ đến 9.9đ bạn được thưởng +1 Tia Sáng, đạt 10 điểm được thưởng +2 Tia Sáng.',
  },
  {
    q: 'Ngọc Tri Thức tích lũy như thế nào và giới hạn trên hoạt động ra sao?',
    a: 'Gói Bứt Phá (50k) tự động cộng +5 Ngọc/ngày với giới hạn trên 50 Ngọc; Gói Thủ Khoa VIP (100k) cộng +10 Ngọc/ngày với giới hạn trên 100 Ngọc (nếu cộng thêm vượt trần thì hệ thống chỉ cộng tròn chạm 50 hoặc 100, ví dụ đang có 47 Ngọc ở gói 50k sẽ được cộng +3 để tròn 50). Giới hạn trên này CHỈ áp dụng cho nguồn +Ngọc hàng ngày của gói — Ngọc bạn cày từ làm đề đạt điểm cao, điểm danh, thành tựu và BXH vẫn được cộng bình thường và có thể vượt trần.',
  },
  {
    q: 'Gói Miễn Phí có dùng được Gia Sư AI không?',
    a: 'Gói Tân Binh (Miễn Phí) tập trung vào luyện đề, xem lời giải chi tiết, tích lũy Tia Sáng / Ngọc và đổi quà, chưa bao gồm Gia Sư AI. Khi nâng cấp lên Gói Bứt Phá (50k) hoặc Thủ Khoa VIP (100k), bạn sẽ giữ nguyên toàn bộ quyền lợi gói Miễn Phí và mở khóa thêm Gia Sư AI 24/7 cùng sinh đề ma trận 2025.',
  },
  {
    q: 'Thanh toán theo Năm có lợi ích gì so với theo Tháng?',
    a: 'Khi chọn thanh toán theo Năm, bạn được giảm ngay 20% chi phí so với đóng từng tháng và duy trì liên tục toàn bộ quyền lợi Tia Sáng, tích lũy Ngọc hằng ngày và Gia Sư AI trong suốt 365 ngày.',
  },
];

// SVG VietQR Matrix Generator Component
function VietQRVector({ code }: { code: string }) {
  // Generate consistent pseudo-random pattern for QR data matrix based on code
  const size = 25;
  const cells: boolean[][] = React.useMemo(() => {
    const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
    let seed = 0;
    for (let i = 0; i < code.length; i++) {
      seed = (seed * 31 + code.charCodeAt(i)) % 1000000;
    }

    const nextRand = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };

    // Mark finder patterns (7x7) at (0,0), (0, 18), (18, 0)
    const drawFinder = (startX: number, startY: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          if (
            r === 0 ||
            r === 6 ||
            c === 0 ||
            c === 6 ||
            (r >= 2 && r <= 4 && c >= 2 && c <= 4)
          ) {
            grid[startY + r][startX + c] = true;
          }
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(size - 7, 0);
    drawFinder(0, size - 7);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      grid[6][i] = i % 2 === 0;
      grid[i][6] = i % 2 === 0;
    }

    // Fill other cells
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        // Skip finder areas
        const inTL = r < 8 && c < 8;
        const inTR = r < 8 && c >= size - 8;
        const inBL = r >= size - 8 && c < 8;
        // Skip center logo area
        const inCenter = r >= 10 && r <= 14 && c >= 10 && c <= 14;

        if (!inTL && !inTR && !inBL && !inCenter && r !== 6 && c !== 6) {
          grid[r][c] = nextRand() > 0.45;
        }
      }
    }

    return grid;
  }, [code]);

  return (
    <div className="relative w-48 h-48 bg-white p-2.5 rounded-2xl shadow-inner border border-slate-200">
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full shape-rendering-crispEdges">
        {cells.map((row, r) =>
          row.map((filled, c) =>
            filled ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#090D16" /> : null
          )
        )}
      </svg>
      {/* Center Schoolify Brand Gem Badge */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-9 h-9 rounded-xl bg-white border-2 border-[#00B8DD] shadow-md flex items-center justify-center p-1">
          <NgocIcon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

export default function PricingPage() {
  const [isYearly, setIsYearly] = React.useState(false);
  const [studentPackages, setStudentPackages] = React.useState<StudentPackage[]>(STUDENT_PACKAGES);

  // Tải danh sách gói cước thật từ PostgreSQL để đồng bộ mọi chỉnh sửa từ /admin/packages
  React.useEffect(() => {
    let active = true;
    (async () => {
      const dbPackages = await catalogService.getPackages();
      if (!active || !Array.isArray(dbPackages) || dbPackages.length === 0) return;

      const visible = dbPackages
        .filter((p) => p.is_active !== false)
        .sort((a, b) => Number(a.price || 0) - Number(b.price || 0));

      if (visible.length === 0) return;

      const mapped: StudentPackage[] = visible.map((p) => {
        const priceNum = Math.max(0, Number(p.price || 0));
        const nameLower = String(p.name || '').toLowerCase();
        const isFree = priceNum === 0;
        const isVip = !isFree && (nameLower.includes('vip') || nameLower.includes('thủ khoa'));
        const isPopular = !isFree && !isVip;

        const fallbackTemplate = isFree
          ? STUDENT_PACKAGES[0]
          : isVip
          ? STUDENT_PACKAGES[2]
          : STUDENT_PACKAGES[1];

        const featuresUnknown: unknown = p.features;
        const rawFeatures: string[] = Array.isArray(featuresUnknown)
          ? featuresUnknown.map((f) => String(f)).filter(Boolean)
          : typeof featuresUnknown === 'string' && featuresUnknown.trim()
          ? featuresUnknown.split('\n').map((f: string) => f.trim()).filter(Boolean)
          : [];

        const mappedFeatures =
          rawFeatures.length > 0
            ? rawFeatures.map((text) => ({
                text,
                highlight: text.toLowerCase().includes('bao gồm toàn bộ'),
              }))
            : fallbackTemplate.features;

        return {
          id: p.id,
          name: p.name || fallbackTemplate.name,
          badge: fallbackTemplate.badge,
          tagline: p.description || fallbackTemplate.tagline,
          priceMonthly: priceNum,
          priceYearly: isFree ? 0 : Math.round(priceNum * 0.8),
          dailyTiaSang: fallbackTemplate.dailyTiaSang,
          dailyPoints: fallbackTemplate.dailyPoints,
          gemCap: fallbackTemplate.gemCap,
          isPopular,
          isVip,
          features: mappedFeatures,
          ctaText: isFree
            ? 'Bắt Đầu Miễn Phí'
            : isVip
            ? `Trở Thành ${p.name || 'Thủ Khoa VIP'}`
            : `Nâng Cấp ${p.name || 'Gói Bứt Phá'}`,
        };
      });

      setStudentPackages(mapped);
    })();
    return () => {
      active = false;
    };
  }, []);

  // State Modal thanh toán & Cổng PayOS
  const { user } = useAuthStore();
  const [activeOrderId, setActiveOrderId] = React.useState<string | null>(null);
  const [selectedStudentPkg, setSelectedStudentPkg] = React.useState<StudentPackage | null>(null);
  const [payosData, setPayosData] = React.useState<PayOSLinkData | null>(null);
  const [isCreatingPayment, setIsCreatingPayment] = React.useState(false);
  const [isPollingStatus, setIsPollingStatus] = React.useState(false);
  const pollingRef = React.useRef<NodeJS.Timeout | null>(null);
  const [isPaidSuccess, setIsPaidSuccess] = React.useState(false);
  const [awardedBonus, setAwardedBonus] = React.useState<number>(0);
  const [expandedFaq, setExpandedFaq] = React.useState<number | null>(null);
  const [qrExpiresAtMs, setQrExpiresAtMs] = React.useState<number | null>(null);
  const [qrRemainingSec, setQrRemainingSec] = React.useState<number | null>(null);

  // Đếm ngược thời hạn 15 phút của mã QR dựa trên mốc tuyệt đối (chính xác kể cả khi rớt mạng/chuyển tab)
  React.useEffect(() => {
    if (!qrExpiresAtMs || !selectedStudentPkg || isPaidSuccess) {
      setQrRemainingSec(null);
      return;
    }
    const tick = () => {
      const left = Math.max(0, Math.ceil((qrExpiresAtMs - Date.now()) / 1000));
      setQrRemainingSec(left);
      if (left <= 0) {
        stopPolling();
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [qrExpiresAtMs, selectedStudentPkg, isPaidSuccess]);

  const formatCountdown = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };
  const [userPlan, setUserPlan] = React.useState<{
    activePackage: 'FREE' | 'STUDENT_50K' | 'STUDENT_100K';
    expiresAt: string | null;
    queuedPackages: Array<{
      tier: 'STUDENT_50K' | 'STUDENT_100K';
      remaining_ms: number | null;
      package_name: string;
      paused_at: string;
    }>;
  }>({ activePackage: 'FREE', expiresAt: null, queuedPackages: [] });

  // Đồng bộ trạng thái gói hiện tại + gói bảo lưu của user đang đăng nhập
  React.useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch('/api/v1/auth/me', { credentials: 'include', cache: 'no-store' });
        if (!res.ok || !alive) {
          if (alive) setUserPlan({ activePackage: 'FREE', expiresAt: null, queuedPackages: [] });
          return;
        }
        const json = await res.json();
        const u = json?.user || json?.data?.user || json?.data || json || {};
        const sp = u?.student_profile || {};
        const rawPkg = String(
          u?.active_package || u?.activePackage || sp?.active_package || 'FREE'
        ).toUpperCase();
        const expIso: string | null =
          u?.package_expires_at || u?.packageExpiresAt || sp?.package_expires_at || null;
        const rawQueued = u?.queued_packages || u?.queuedPackages || sp?.queued_packages || [];
        const queuedPackages = Array.isArray(rawQueued) ? rawQueued : [];
        const isExpired = expIso ? new Date(expIso).getTime() <= Date.now() : false;
        if (!isExpired && (rawPkg === 'STUDENT_50K' || rawPkg === 'STUDENT_100K')) {
          setUserPlan({ activePackage: rawPkg, expiresAt: expIso, queuedPackages });
        } else {
          setUserPlan({ activePackage: 'FREE', expiresAt: null, queuedPackages });
        }
      } catch {
        // Bỏ qua nếu chưa đăng nhập
      }
    })();
    return () => {
      alive = false;
    };
  }, [user?.id, isPaidSuccess]);

  const formatExpiryShort = (iso: string | null) => {
    if (!iso) return 'Trọn đời';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const getDaysRemaining = (iso: string | null) => {
    if (!iso) return null;
    const ms = new Date(iso).getTime() - Date.now();
    if (isNaN(ms) || ms <= 0) return 0;
    return Math.ceil(ms / (24 * 60 * 60 * 1000));
  };

  // Voucher (nhận từ Cửa hàng đổi quà) cho gói tháng 50K / 100K
  const [voucherInputs, setVoucherInputs] = React.useState<Record<string, string>>({});
  const [appliedVouchers, setAppliedVouchers] = React.useState<
    Record<string, { code: string; discountPct: number; finalPrice: number }>
  >({});
  const [checkingVoucherId, setCheckingVoucherId] = React.useState<string | null>(null);

  // State cho Máy Tính Tích Lũy Điểm (Calculator)
  const [calcDays, setCalcDays] = React.useState<number>(30);

  // State cho AI Showcase Tab
  const [aiShowcaseTab, setAiShowcaseTab] = React.useState<'REASONING' | 'TRAPS' | 'RADAR' | 'STREAK'>('REASONING');

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);

  // Copy helper
  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`Đã sao chép ${label}!`);
  };

  const stopPolling = () => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
    setIsPollingStatus(false);
  };

  React.useEffect(() => {
    return () => {
      stopPolling();
    };
  }, []);

  const onPaymentSuccess = (
    studentPkg: StudentPackage | null,
    pointsAwarded?: number
  ) => {
    setIsPaidSuccess(true);
    const bonusGems = Number(pointsAwarded || 0);
    if (studentPkg) {
      try {
        if (bonusGems > 0) {
          const currentBalance = Number(localStorage.getItem('schoolify_user_tokens') || '0');
          localStorage.setItem('schoolify_user_tokens', String(currentBalance + bonusGems));
        }
        localStorage.setItem('schoolify_active_package', studentPkg.id);
        window.dispatchEvent(new Event('tokens-updated'));
        setAwardedBonus(bonusGems);
      } catch (err) {
        console.error('Failed to update tokens:', err);
      }

      toast.success(
        `Chúc mừng! Bạn đã nâng cấp thành công ${studentPkg.name}. Đã kích hoạt ${studentPkg.dailyTiaSang} Tia Sáng/ngày và tích lũy +${studentPkg.dailyPoints} Ngọc/ngày (tối đa ${studentPkg.gemCap} Ngọc)!`,
        { duration: 5000 }
      );
    }
  };

  const startPolling = (
    orderCode: number,
    studentPkg: StudentPackage | null
  ) => {
    stopPolling();
    setIsPollingStatus(true);

    pollingRef.current = setInterval(async () => {
      try {
        const result = await catalogService.getPayosOrderStatus(orderCode);
        if (result?.status === 'PAID') {
          stopPolling();
          onPaymentSuccess(studentPkg, result.bonusPointsAwarded);
        }
      } catch (err) {
        console.warn('[PayOS Polling] Error checking status:', err);
      }
    }, 1500);
  };

  const handleApplyVoucher = async (pkg: StudentPackage) => {
    const code = (voucherInputs[pkg.id] || '').trim();
    if (!code) {
      toast.error('Vui lòng nhập mã voucher.');
      return;
    }
    if (!user?.id) {
      toast.error('Vui lòng đăng nhập để dùng voucher.');
      return;
    }
    setCheckingVoucherId(pkg.id);
    const res = await catalogService.validateVoucher(code, pkg.priceMonthly);
    setCheckingVoucherId(null);
    if (res.ok && res.data) {
      const d = res.data;
      setAppliedVouchers((prev) => ({
        ...prev,
        [pkg.id]: { code: d.code, discountPct: d.discountPct, finalPrice: d.finalPrice },
      }));
      toast.success(`Đã áp dụng voucher giảm ${d.discountPct}%.`);
    } else {
      toast.error(res.message || 'Voucher không hợp lệ.');
    }
  };

  const removeVoucher = (pkgId: string) => {
    setAppliedVouchers((prev) => {
      const next = { ...prev };
      delete next[pkgId];
      return next;
    });
  };

  const handleSelectStudentPlan = async (pkg: StudentPackage) => {
    if (pkg.priceMonthly === 0) {
      toast.info('Bạn đang sử dụng gói Tân Binh Miễn Phí của Schoolify!');
      return;
    }
    setSelectedStudentPkg(pkg);
    setIsPaidSuccess(false);
    setAwardedBonus(0);
    setIsCreatingPayment(true);
    setPayosData(null);

    const amount = isYearly ? pkg.priceYearly * 12 : pkg.priceMonthly;
    const packageName = `${pkg.name} (${isYearly ? '1 Năm' : '1 Tháng'})`;
    const voucher = !isYearly ? appliedVouchers[pkg.id] : undefined;

    try {
      const res = await catalogService.createPayosPaymentLink({
        userId: user?.id,
        email: user?.email,
        packageId: !pkg.id.startsWith('student-') ? pkg.id : undefined,
        packageName,
        amount,
        billingCycle: isYearly ? 'YEARLY' : 'MONTHLY',
        voucherCode: voucher?.code,
        cancelUrl: typeof window !== 'undefined' ? `${window.location.origin}/pricing` : undefined,
        returnUrl: typeof window !== 'undefined' ? `${window.location.origin}/pricing` : undefined,
      });

      if (res?.order?.id) {
        setActiveOrderId(res.order.id);
      }
      if (!res) {
        toast.error(
          voucher
            ? 'Không thể áp dụng voucher này. Vui lòng kiểm tra lại mã hoặc bỏ voucher.'
            : 'Không thể tạo link thanh toán PayOS. Vui lòng thử lại sau.'
        );
        return;
      }
      if (res.payos) {
        setPayosData(res.payos);
        // Voucher giảm 100%: gói đã được kích hoạt ngay, không cần quét QR
        if (voucher && (res.payos as { status?: string }).status === 'PAID') {
          setQrExpiresAtMs(null);
          removeVoucher(pkg.id);
          onPaymentSuccess(pkg, (res as { bonusPointsAwarded?: number }).bonusPointsAwarded);
        } else {
          const createdTs = res.order?.created_at ? new Date(res.order.created_at).getTime() : NaN;
          const baseTs = !isNaN(createdTs) ? createdTs : Date.now();
          setQrExpiresAtMs(baseTs + 15 * 60 * 1000);
          startPolling(res.payos.orderCode, pkg);
        }
      }
    } catch (err) {
      console.error('Failed to create PayOS link:', err);
      toast.error('Không thể tạo link thanh toán PayOS. Vui lòng thử lại sau.');
    } finally {
      setIsCreatingPayment(false);
    }
  };

  // Xử lý xác nhận thanh toán thủ công (nút backup)
  const handleConfirmPayment = async () => {
    stopPolling();
    if (activeOrderId) {
      const confirmed = await catalogService.confirmOrderPayment(activeOrderId).catch(() => null);
      onPaymentSuccess(selectedStudentPkg, confirmed?.bonusPointsAwarded);
    } else {
      onPaymentSuccess(selectedStudentPkg);
    }
  };

  const handleCloseModal = () => {
    stopPolling();
    setSelectedStudentPkg(null);
    setPayosData(null);
    setIsPaidSuccess(false);
    setAwardedBonus(0);
    setQrExpiresAtMs(null);
    setQrRemainingSec(null);
  };


  return (
    <div className="relative overflow-hidden pt-4 pb-12 sm:pt-6 sm:pb-16 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Subtle Brand Ambient Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-[240px] bg-[#00B8DD]/8 blur-[110px] rounded-full pointer-events-none -z-10" />

      {/* Header gọn gàng */}
      <div className="text-center max-w-4xl mx-auto space-y-2.5">
        <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#007D99] dark:text-[#00B8DD]">
          Gói học &amp; Đặc quyền
        </span>

        {/* Monthly / Yearly Billing Toggle */}
        <div className="pt-1 flex items-center justify-center">
          <div className="inline-flex flex-wrap items-center justify-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setIsYearly(false)}
              className={cn(
                'px-4 py-2 rounded-lg transition-all cursor-pointer',
                !isYearly
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs font-bold'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
              )}
            >
              Thanh toán theo Tháng
            </button>
            <button
              type="button"
              onClick={() => setIsYearly(true)}
              className={cn(
                'flex items-center gap-1.5 px-4 py-2 rounded-lg transition-all cursor-pointer',
                isYearly
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs font-bold'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
              )}
            >
              <span>Thanh toán theo Năm</span>
              <span className="px-1.5 py-0.5 rounded bg-[#00B8DD]/15 text-[#007D99] dark:text-[#00B8DD] text-[10px] font-bold">
                Tiết kiệm 20%
              </span>
            </button>
          </div>
        </div>
        {/* Thanh trạng thái gói hiện tại & gói bảo lưu */}
        {userPlan.activePackage !== 'FREE' && (
          <div className="pt-4 flex flex-col items-center gap-2">
            <div className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 px-4 py-2.5 rounded-2xl bg-[#00B8DD]/8 dark:bg-[#00B8DD]/12 border border-[#00B8DD]/25 text-xs sm:text-[13px] text-slate-700 dark:text-slate-200">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#007D99] dark:text-[#00B8DD]">
                <Crown className="w-4 h-4 shrink-0" />
                <span>
                  Đang sử dụng:{' '}
                  {userPlan.activePackage === 'STUDENT_100K' ? 'Gói Thủ Khoa VIP' : 'Gói Bứt Phá'}
                </span>
              </span>
              <span className="text-slate-300 dark:text-slate-600 hidden sm:inline">•</span>
              <span>
                Hạn đến <strong className="text-slate-900 dark:text-white">{formatExpiryShort(userPlan.expiresAt)}</strong>
                {getDaysRemaining(userPlan.expiresAt) !== null && (
                  <span className="text-[#007D99] dark:text-[#00B8DD] font-semibold">
                    {' '}
                    (còn {getDaysRemaining(userPlan.expiresAt)} ngày)
                  </span>
                )}
              </span>
            </div>

            {userPlan.queuedPackages.length > 0 && (
              <div className="inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 px-3.5 py-2 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-300">
                <span className="font-bold">Đang bảo lưu:</span>
                {userPlan.queuedPackages.map((q) => {
                  const days =
                    q.remaining_ms === null
                      ? null
                      : Math.max(1, Math.ceil(q.remaining_ms / (24 * 60 * 60 * 1000)));
                  return (
                    <span key={q.tier} className="font-semibold">
                      {q.package_name || (q.tier === 'STUDENT_50K' ? 'Gói Bứt Phá' : 'Gói Thủ Khoa VIP')}{' '}
                      ({days === null ? 'Vĩnh viễn' : `còn ${days} ngày`})
                    </span>
                  );
                })}
                <span className="text-amber-700/80 dark:text-amber-400/80">
                  — tự kích hoạt ngay khi gói hiện tại hết hạn
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ========================================================
          A. GRID 3 GÓI HỌC SINH — ĐỒNG NHẤT 100% VỚI TRANG CHỦ
      ======================================================== */}
      <div className="mt-6 sm:mt-7 grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {studentPackages.map((pkg) => {
          const isPopular = pkg.isPopular;
          const isVip = pkg.isVip;
          const isFree = pkg.priceMonthly === 0;
          const price = isYearly ? pkg.priceYearly : pkg.priceMonthly;
          const isCurrentVip = userPlan.activePackage === 'STUDENT_100K';
          const isCurrentPro = userPlan.activePackage === 'STUDENT_50K';
          const isCurrentPlan = (isVip && isCurrentVip) || (isPopular && isCurrentPro);
          const isIncludedInHigherPlan = isFree && (isCurrentVip || isCurrentPro);
          const isQueueUnderVip = isCurrentVip && isPopular;
          const isUpgradeFromProToVip = isCurrentPro && isVip;
          const queuedEntryForCard = isPopular
            ? userPlan.queuedPackages.find((q) => q.tier === 'STUDENT_50K')
            : isVip
            ? userPlan.queuedPackages.find((q) => q.tier === 'STUDENT_100K')
            : undefined;
          const queuedDaysForCard = queuedEntryForCard
            ? queuedEntryForCard.remaining_ms === null
              ? null
              : Math.max(1, Math.ceil(queuedEntryForCard.remaining_ms / (24 * 60 * 60 * 1000)))
            : undefined;
          const appliedVoucher =
            !isYearly && pkg.priceMonthly > 0 && !isIncludedInHigherPlan
              ? appliedVouchers[pkg.id]
              : undefined;

          const resolvedCtaText = isIncludedInHigherPlan
            ? isCurrentVip
              ? 'Đã bao gồm trong gói VIP'
              : 'Đã bao gồm trong gói Bứt Phá'
            : isCurrentPlan
            ? `Gia hạn ${pkg.name}`
            : isQueueUnderVip
            ? queuedEntryForCard
              ? 'Mua thêm bảo lưu'
              : 'Mua dự phòng (Bảo lưu)'
            : pkg.ctaText;

          return (
            <motion.div
              key={pkg.id}
              whileHover={{ y: -4 }}
              transition={{ duration: 0.2 }}
              className="flex"
            >
              <div
                className={cn(
                  'relative flex flex-col justify-between p-6 sm:p-7 rounded-2xl transition-all w-full',
                  isVip
                    ? 'bg-[linear-gradient(155deg,#00B8DD_0%,#0095B6_56%,#007999_100%)] text-white border border-[#009BBD]/50 shadow-xl shadow-[#009BBD]/25'
                    : isPopular
                    ? 'bg-white dark:bg-slate-900 border-2 border-[#00B8DD] shadow-lg shadow-[#00B8DD]/10'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs'
                )}
              >
                <div>
                  {/* Top Badge + Nhãn Đang sử dụng */}
                  <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
                    {pkg.badge && (
                      <span
                        className={cn(
                          'inline-block px-3 py-1 rounded-full text-[11px] font-bold tracking-wide',
                          isVip
                            ? 'bg-white/20 text-white border border-white/25'
                            : isPopular
                            ? 'bg-[#00B8DD]/12 text-[#007D99] dark:text-[#00B8DD]'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        )}
                      >
                        {pkg.badge}
                      </span>
                    )}
                    {isCurrentPlan && (
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold',
                          isVip
                            ? 'bg-white text-[#007999] shadow-xs'
                            : 'bg-[#00B8DD] text-white shadow-xs'
                        )}
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                        Đang sử dụng
                      </span>
                    )}
                    {!isCurrentPlan && queuedEntryForCard && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                        Đang bảo lưu ({queuedDaysForCard === null ? 'Vĩnh viễn' : `${queuedDaysForCard} ngày`})
                      </span>
                    )}
                  </div>

                  {/* Plan Name & Description */}
                  <h2
                    className={cn(
                      'text-xl sm:text-2xl font-extrabold tracking-tight',
                      isVip ? 'text-white' : 'text-slate-900 dark:text-white'
                    )}
                  >
                    {pkg.name}
                  </h2>

                  <p
                    className={cn(
                      'text-xs sm:text-[13px] mt-1.5 leading-relaxed min-h-[38px]',
                      isVip ? 'text-white/90' : 'text-slate-500 dark:text-slate-400'
                    )}
                  >
                    {pkg.tagline}
                  </p>

                  {/* Price */}
                  <div
                    className={cn(
                      'mt-5 mb-6 pb-5 border-b',
                      isVip ? 'border-white/25' : 'border-slate-100 dark:border-slate-800'
                    )}
                  >
                    <div className="flex items-baseline gap-1.5">
                      <span
                        className={cn(
                          'text-3xl sm:text-4xl font-black tracking-tight',
                          isVip ? 'text-white' : 'text-slate-900 dark:text-white'
                        )}
                      >
                         {price === 0 ? 'Miễn Phí' : formatMoney(appliedVoucher ? appliedVoucher.finalPrice : price)}
                       </span>
                      {price > 0 && (
                        <span className={cn('text-xs font-medium', isVip ? 'text-white/85' : 'text-slate-500')}>
                          / tháng
                        </span>
                      )}
                    </div>
                     {appliedVoucher && (
                       <p className={cn('text-[11px] font-semibold mt-1.5', isVip ? 'text-white/95' : 'text-[#007D99] dark:text-[#00B8DD]')}>
                         <span className="line-through opacity-70 mr-1.5">{formatMoney(price)}</span>
                         Voucher giảm {appliedVoucher.discountPct}%
                       </p>
                     )}
                     {price > 0 && isYearly && (
                      <p className={cn('text-[11px] font-semibold mt-1.5', isVip ? 'text-white/95' : 'text-[#007D99] dark:text-[#00B8DD]')}>
                        Thanh toán {formatMoney(price * 12)}/năm • Tiết kiệm 20%
                      </p>
                    )}
                  </div>

                  {/* Features List (giống hệt trang chủ) */}
                  <ul className="space-y-3 mb-7">
                    {pkg.features.map((feat, fIdx) => (
                      <li key={fIdx} className="flex items-start gap-2.5 text-[13px] leading-snug">
                        <span
                          className={cn(
                            'w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5',
                            isVip
                              ? 'bg-white/20 text-white'
                              : feat.highlight
                              ? 'bg-[#00B8DD]/15 text-[#007D99] dark:text-[#00B8DD]'
                              : 'bg-slate-100 dark:bg-slate-800 text-[#00B8DD]'
                          )}
                        >
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                        <span
                          className={cn(
                            feat.highlight
                              ? isVip
                                ? 'font-bold text-white'
                                : 'font-bold text-slate-900 dark:text-white'
                              : isVip
                              ? 'text-white/95'
                              : 'text-slate-700 dark:text-slate-300'
                          )}
                        >
                          {feat.text}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                 {/* Ghi chú trạng thái gói đang sử dụng / nâng cấp / bảo lưu */}
                 {isCurrentPlan && (
                   <p className={cn('text-[11px] font-semibold mb-3', isVip ? 'text-white/95' : 'text-[#007D99] dark:text-[#00B8DD]')}>
                     Đang sử dụng (hạn: {formatExpiryShort(userPlan.expiresAt)}) • Gia hạn sẽ cộng dồn thêm ngày
                   </p>
                 )}
                 {isUpgradeFromProToVip && (
                   <p className="text-[11px] font-medium mb-3 text-white/90">
                     Chuyển lên VIP ngay • Thời gian còn lại của Gói Bứt Phá sẽ được bảo lưu và chạy tiếp khi VIP hết hạn
                   </p>
                 )}
                 {isQueueUnderVip && (
                   <p className="text-[11px] font-medium mb-3 text-amber-700 dark:text-amber-300">
                     Đang dùng VIP: mua thêm gói này sẽ được bảo lưu và tự động kích hoạt ngay khi gói VIP hết hạn
                   </p>
                 )}

                 {/* Ô nhập voucher (chỉ gói trả phí và không bị khóa bởi gói cao hơn) */}
                 {pkg.priceMonthly > 0 && !isIncludedInHigherPlan && (
                   <div className="mb-3">
                     {isYearly ? (
                       <p className={cn('text-[11px]', isVip ? 'text-white/80' : 'text-slate-500 dark:text-slate-400')}>
                         Voucher chỉ áp dụng khi chọn gói theo tháng.
                       </p>
                     ) : appliedVoucher ? (
                       <div
                         className={cn(
                           'flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold',
                           isVip ? 'bg-white/15 text-white' : 'bg-[#00B8DD]/10 text-[#007D99] dark:text-[#00B8DD]'
                         )}
                       >
                         <span className="flex items-center gap-1.5 min-w-0">
                           <Check className="w-3.5 h-3.5 shrink-0" />
                           <span className="truncate font-mono">{appliedVoucher.code}</span>
                         </span>
                         <button
                           type="button"
                           onClick={() => removeVoucher(pkg.id)}
                           className="shrink-0 underline underline-offset-2 opacity-80 hover:opacity-100 cursor-pointer"
                         >
                           Gỡ
                         </button>
                       </div>
                     ) : (
                       <form
                         className="flex items-center gap-2"
                         onSubmit={(e) => {
                           e.preventDefault();
                           handleApplyVoucher(pkg);
                         }}
                       >
                         <input
                           type="text"
                           value={voucherInputs[pkg.id] || ''}
                           onChange={(e) => setVoucherInputs((prev) => ({ ...prev, [pkg.id]: e.target.value }))}
                           placeholder="Nhập mã voucher"
                           aria-label={`Mã voucher cho ${pkg.name}`}
                           autoComplete="off"
                           className={cn(
                             'flex-1 min-w-0 h-9 rounded-xl px-3 text-xs font-mono uppercase tracking-wide outline-none border transition-colors',
                             isVip
                               ? 'bg-white/15 border-white/30 text-white placeholder:text-white/70 placeholder:normal-case placeholder:font-sans focus:border-white'
                               : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 placeholder:normal-case placeholder:font-sans focus:border-[#00B8DD]'
                           )}
                         />
                         <button
                           type="submit"
                           disabled={checkingVoucherId === pkg.id}
                           className={cn(
                             'h-9 px-3.5 rounded-xl text-xs font-bold shrink-0 transition-colors cursor-pointer disabled:opacity-60',
                             isVip
                               ? 'bg-white/20 hover:bg-white/30 text-white'
                               : 'bg-slate-100 dark:bg-slate-800 hover:bg-[#00B8DD]/10 hover:text-[#007D99] text-slate-700 dark:text-slate-200'
                           )}
                         >
                           {checkingVoucherId === pkg.id ? '...' : 'Áp dụng'}
                         </button>
                       </form>
                     )}
                   </div>
                 )}

                 {/* CTA Button */}
                 <Button
                   onClick={() => {
                     if (isIncludedInHigherPlan) {
                       const activeLabel = isCurrentVip ? 'Gói Thủ Khoa VIP' : 'Gói Bứt Phá';
                       toast.info(
                         `Bạn đang dùng ${activeLabel} (hạn đến ${formatExpiryShort(userPlan.expiresAt)}) — đã bao gồm toàn bộ quyền lợi của ${pkg.name}. Hệ thống không hỗ trợ hạ gói khi gói cao hơn còn hiệu lực.`,
                         { duration: 5000 }
                       );
                       return;
                     }
                     handleSelectStudentPlan(pkg);
                   }}
                   variant={isPopular && !isIncludedInHigherPlan ? 'primary' : 'outline'}
                   className={cn(
                     'w-full justify-center h-11 text-sm font-bold rounded-xl transition-all cursor-pointer',
                     isIncludedInHigherPlan &&
                       'bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-800',
                     !isIncludedInHigherPlan &&
                       isPopular &&
                       'bg-[#00B8DD] hover:bg-[#009FC0] text-white border-transparent shadow-sm',
                     !isIncludedInHigherPlan &&
                       isVip &&
                       'bg-white hover:bg-cyan-50 text-[#007999] font-extrabold border-transparent shadow-sm',
                     !isIncludedInHigherPlan &&
                       !isPopular &&
                       !isVip &&
                       'border-slate-300 dark:border-slate-700 hover:border-[#00B8DD] hover:text-[#007D99] text-slate-800 dark:text-slate-200 bg-transparent'
                   )}
                 >
                   <span>{resolvedCtaText}</span>
                   {!isIncludedInHigherPlan && <ArrowRight className="w-4 h-4 ml-1.5" />}
                 </Button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* ========================================================
          B. ƯỚC TÍNH NĂNG LƯỢNG TIA SÁNG & TRẦN NGỌC TRI THỨC
      ======================================================== */}
      <div className="mt-16 rounded-2xl bg-gradient-to-br from-[#F0FBFE] via-white to-[#E6F8FC] dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 p-6 sm:p-8 border border-[#00B8DD]/25 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#00B8DD]/15 dark:border-slate-800">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#007D99] dark:text-[#00B8DD] mb-1">
              <Calculator className="w-3.5 h-3.5" />
              <span>Tính nhanh năng lượng luyện đề &amp; hạn mức Ngọc</span>
            </span>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
              Tổng Tia Sáng &amp; giới hạn tích lũy Ngọc theo gói
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white dark:bg-slate-800 rounded-xl border border-[#00B8DD]/20 dark:border-slate-700">
            {[
              { days: 30, label: '1 Tháng' },
              { days: 90, label: '3 Tháng' },
              { days: 180, label: '6 Tháng' },
              { days: 365, label: '1 Năm' },
            ].map((item) => (
              <button
                key={item.days}
                type="button"
                onClick={() => setCalcDays(item.days)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer',
                  calcDays === item.days
                    ? 'bg-[#00B8DD] text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#007D99] dark:hover:text-[#00B8DD]'
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(() => {
            const proPkg = studentPackages.find((p) => p.isPopular) || STUDENT_PACKAGES[1];
            const vipPkg = studentPackages.find((p) => p.isVip) || STUDENT_PACKAGES[2];
            return (
              <>
                <div className="p-5 rounded-xl bg-white dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {proPkg.name} ({formatMoney(proPkg.priceMonthly)}/tháng)
                    </p>
                    <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">
                      {(calcDays * proPkg.dailyTiaSang).toLocaleString()}{' '}
                      <TiaSangIcon className="inline-block w-[0.95em] h-[0.95em] align-[-0.14em]" />
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {proPkg.dailyTiaSang} Tia Sáng/ngày • Tích lũy +{proPkg.dailyPoints} <NgocIcon className="inline-block w-[1.05em] h-[1.05em] align-[-0.16em]" flat />/ngày (giới hạn trên <strong>{proPkg.gemCap} Ngọc</strong>)
                    </p>
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-[linear-gradient(155deg,#00B8DD_0%,#0095B6_60%,#007999_100%)] text-white shadow-md shadow-[#00B8DD]/20 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-white/90">
                      {vipPkg.name} ({formatMoney(vipPkg.priceMonthly)}/tháng)
                    </p>
                    <p className="text-2xl sm:text-3xl font-black text-white mt-1">
                      {(calcDays * vipPkg.dailyTiaSang).toLocaleString()}{' '}
                      <TiaSangIcon className="inline-block w-[0.95em] h-[0.95em] align-[-0.14em]" />
                    </p>
                    <p className="text-xs text-white/85 mt-1">
                      {vipPkg.dailyTiaSang} Tia Sáng/ngày • Tích lũy +{vipPkg.dailyPoints} <NgocIcon className="inline-block w-[1.05em] h-[1.05em] align-[-0.16em]" flat />/ngày (giới hạn trên <strong>{vipPkg.gemCap} Ngọc</strong>)
                    </p>
                  </div>
                </div>
              </>
            );
          })()}
        </div>
      </div>

      {/* ========================================================
          C. BẢNG SO SÁNH QUYỀN LỢI (ĐƠN GIẢN, DỄ HIỂU, ĐỒNG NHẤT MÀU)
      ======================================================== */}
      <div className="mt-16">
        <div className="text-center max-w-xl mx-auto mb-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            So sánh quyền lợi các gói
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5">
            Tổng quan rõ ràng sự khác biệt giữa gói Miễn Phí và các gói nâng cấp.
          </p>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                <th className="py-4 px-5 font-bold text-slate-900 dark:text-white w-2/5">Quyền lợi</th>
                <th className="py-4 px-4 font-bold text-slate-600 dark:text-slate-300 text-center w-1/5">
                  Tân Binh (Miễn Phí)
                </th>
                <th className="py-4 px-4 font-bold text-[#007D99] dark:text-[#00B8DD] text-center w-1/5 bg-[#00B8DD]/5">
                  Gói Bứt Phá (50k)
                </th>
                <th className="py-4 px-4 font-bold text-[#006880] dark:text-[#00D4FF] text-center w-1/5 bg-[#00B8DD]/12">
                  Thủ Khoa VIP (100k)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {COMPARISON_ROWS.map((section, sIdx) => (
                <React.Fragment key={sIdx}>
                  <tr className="bg-slate-50/80 dark:bg-slate-800/30">
                    <td colSpan={4} className="py-2.5 px-5 font-bold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {section.category}
                    </td>
                  </tr>
                  {section.items.map((item, iIdx) => (
                    <tr key={iIdx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors">
                      <td className="py-3 px-5 font-medium text-slate-800 dark:text-slate-200 text-xs sm:text-sm">
                        {item.title}
                      </td>
                      <td className="py-3 px-4 text-center text-slate-500 dark:text-slate-400 text-xs sm:text-sm">
                        {item.free}
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-[#007D99] dark:text-[#00B8DD] bg-[#00B8DD]/5 text-xs sm:text-sm">
                        {item.pro}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-[#006880] dark:text-[#00D4FF] bg-[#00B8DD]/10 text-xs sm:text-sm">
                        {item.vip}
                      </td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Stacked Cards */}
        <div className="md:hidden space-y-4">
          {COMPARISON_ROWS.map((section, sIdx) => (
            <div key={sIdx} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
              <h3 className="font-bold text-xs uppercase tracking-wider text-[#007D99] dark:text-[#00B8DD] border-b border-slate-100 dark:border-slate-800 pb-2">
                {section.category}
              </h3>
              <div className="space-y-3 divide-y divide-slate-100 dark:divide-slate-800/80">
                {section.items.map((item, iIdx) => (
                  <div key={iIdx} className="pt-2.5 space-y-1.5 text-xs">
                    <div className="font-semibold text-slate-900 dark:text-white">{item.title}</div>
                    <div className="grid grid-cols-3 gap-1.5 text-center">
                      <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                        <span className="text-[10px] text-slate-400 block font-semibold">Tân Binh</span>
                        <span className="text-slate-600 dark:text-slate-300">{item.free}</span>
                      </div>
                      <div className="p-2 rounded-lg bg-[#00B8DD]/8 border border-[#00B8DD]/25">
                        <span className="text-[10px] text-[#007D99] dark:text-[#00B8DD] font-bold block">Bứt Phá</span>
                        <span className="font-semibold text-[#007D99] dark:text-[#00B8DD]">{item.pro}</span>
                      </div>
                      <div className="p-2 rounded-lg bg-[#00B8DD] text-white">
                        <span className="text-[10px] text-white/85 font-bold block">VIP</span>
                        <span className="font-bold">{item.vip}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ========================================================
          D. CÂU HỎI THƯỜNG GẶP (NGẮN GỌN, DỄ HIỂU)
      ======================================================== */}
      <div className="mt-16 max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Câu hỏi thường gặp
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((faq, idx) => {
            const isOpen = expandedFaq === idx;
            return (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedFaq(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between p-4 sm:p-5 text-left text-sm font-bold text-slate-900 dark:text-white hover:text-[#007D99] dark:hover:text-[#00B8DD] transition-colors cursor-pointer"
                >
                  <span className="pr-4">{faq.q}</span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#00B8DD] shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </button>
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="px-4 sm:px-5 pb-4 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-3"
                    >
                      {faq.a}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================
          G. CHECKOUT MODAL (VIETQR CHUẨN & KÍCH HOẠT TỨC THÌ)
      ======================================================== */}
      <Dialog
        isOpen={!!selectedStudentPkg}
        onClose={handleCloseModal}
        title={(() => {
          if (!selectedStudentPkg) return 'Thanh Toán Gói Luyện Thi';
          const isRenew =
            (selectedStudentPkg.isVip && userPlan.activePackage === 'STUDENT_100K') ||
            (selectedStudentPkg.isPopular && userPlan.activePackage === 'STUDENT_50K');
          const isQueue =
            selectedStudentPkg.isPopular && userPlan.activePackage === 'STUDENT_100K';
          if (isRenew) return `Gia Hạn Gói: ${selectedStudentPkg.name}`;
          if (isQueue) return `Mua Bảo Lưu: ${selectedStudentPkg.name}`;
          return `Nâng Cấp Gói: ${selectedStudentPkg.name}`;
        })()}
        description={(() => {
          if (!selectedStudentPkg) {
            return 'Quét mã VietQR chuyển khoản để kích hoạt tức thì quyền lợi AI và điểm thưởng.';
          }
          const isRenew =
            (selectedStudentPkg.isVip && userPlan.activePackage === 'STUDENT_100K') ||
            (selectedStudentPkg.isPopular && userPlan.activePackage === 'STUDENT_50K');
          const isQueue =
            selectedStudentPkg.isPopular && userPlan.activePackage === 'STUDENT_100K';
          if (isRenew) {
            return 'Quét mã VietQR để cộng dồn thêm thời gian sử dụng cho gói hiện tại của bạn.';
          }
          if (isQueue) {
            return 'Quét mã VietQR để bảo lưu gói vào hàng chờ — tự động kích hoạt ngay khi gói VIP hết hạn.';
          }
          return 'Quét mã VietQR chuyển khoản để kích hoạt tức thì quyền lợi AI và điểm thưởng.';
        })()}
      >
        <div className="py-2 flex flex-col items-center text-center space-y-4">
          {isCreatingPayment ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-3">
              <Loader2 className="w-10 h-10 text-[#00B8DD] animate-spin" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Đang kết nối cổng thanh toán PayOS & tạo mã VietQR...
              </p>
            </div>
          ) : !isPaidSuccess ? (
            <>
              {/* Authentic VietQR Card Box */}
              <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-lg relative flex flex-col items-center max-w-[290px] w-full">
                {/* VietQR Header */}
                <div className="w-full flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-black tracking-tight text-blue-900 dark:text-blue-400">Viet</span>
                    <span className="text-sm font-black tracking-tight text-red-600 dark:text-red-500">QR</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 font-bold ml-1">
                      PayOS Pro
                    </span>
                  </div>
                  <div className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-[10px] font-black text-blue-700 dark:text-blue-300">
                    NAPAS 247
                  </div>
                </div>

                {/* Vector SVG / Image QR */}
                <div className="relative w-52 h-52 bg-white p-2 rounded-2xl border border-slate-100 shadow-inner flex items-center justify-center overflow-hidden">
                  <img
                    src={
                      payosData?.qrCode?.startsWith('http')
                        ? payosData.qrCode
                        : `https://img.vietqr.io/image/${payosData?.bin || '970422'}-${payosData?.accountNumber || '0903888899'}-compact2.png?amount=${payosData?.amount || (selectedStudentPkg ? (isYearly ? selectedStudentPkg.priceYearly * 12 : selectedStudentPkg.priceMonthly) : 0)}&addInfo=${encodeURIComponent(payosData?.description || `SCH ${payosData?.orderCode || 'PRO'}`)}&accountName=${encodeURIComponent(payosData?.accountName || 'CONG TY CO PHAN SCHOOLIFY')}`
                    }
                    alt="VietQR PayOS"
                    className={cn(
                      'w-full h-full object-contain transition-all',
                      qrRemainingSec === 0 && 'opacity-20 blur-[2px]'
                    )}
                  />
                  {qrRemainingSec === 0 && selectedStudentPkg && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/85 p-3 text-center gap-2">
                      <span className="text-xs font-bold text-slate-800">
                        Mã QR đã hết hạn (15 phút)
                      </span>
                      <Button
                        size="sm"
                        onClick={() => handleSelectStudentPlan(selectedStudentPkg)}
                        className="h-8 px-3 text-xs font-bold bg-[#00B8DD] hover:bg-[#009FC0] text-white rounded-lg cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                        Tạo mã QR mới
                      </Button>
                    </div>
                  )}
                </div>

                {qrRemainingSec === 0 ? (
                  <div className="flex items-center gap-1.5 mt-2.5 text-[11px] font-bold text-rose-600 dark:text-rose-400">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>Hết thời gian thanh toán — bấm tạo mã mới</span>
                  </div>
                ) : (
                  <div className="mt-2.5 flex flex-col items-center gap-1.5">
                    {qrRemainingSec !== null && (
                      <div
                        className={cn(
                          'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold font-mono',
                          qrRemainingSec <= 120
                            ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                            : 'bg-[#00B8DD]/10 text-[#007D99] dark:text-[#00B8DD]'
                        )}
                      >
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>Còn hiệu lực: {formatCountdown(qrRemainingSec)}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-[11px] font-bold text-slate-500">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                      </span>
                      <span>Tự động kích hoạt khi nhận tiền...</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Thông tin chuyển khoản chi tiết */}
              <div className="w-full rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4 text-xs space-y-2.5 text-left border border-slate-200/80 dark:border-slate-700">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Gói cước:</span>
                  <span className="font-extrabold text-slate-900 dark:text-white">
                    {selectedStudentPkg?.name} ({isYearly ? 'Gói 1 Năm' : 'Gói 1 Tháng'})
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Số tiền thanh toán:</span>
                  <span className="font-black text-[#007D99] dark:text-[#00B8DD] text-base font-mono">
                    {formatMoney(
                      payosData?.amount ||
                        (selectedStudentPkg
                          ? isYearly
                            ? selectedStudentPkg.priceYearly * 12
                            : selectedStudentPkg.priceMonthly
                          : 0)
                    )}
                  </span>
                </div>

                {selectedStudentPkg && (
                  <div className="flex justify-between items-center text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/40 p-2 rounded-lg">
                    <span className="flex items-center gap-1">
                      <NgocIcon className="w-3.5 h-3.5" /> Quyền lợi hằng ngày:
                    </span>
                    <span>
                      {selectedStudentPkg.dailyTiaSang} Tia Sáng • +{selectedStudentPkg.dailyPoints} <NgocIcon className="inline-block w-[1.1em] h-[1.1em] align-[-0.18em]" flat /> (tối đa {selectedStudentPkg.gemCap})
                    </span>
                  </div>
                )}

                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Ngân hàng thụ hưởng:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    MB Bank (Ngân hàng Quân Đội)
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Số tài khoản:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold font-mono text-slate-900 dark:text-white bg-slate-200/60 dark:bg-slate-700/60 px-2 py-0.5 rounded">
                      {payosData?.accountNumber || '0903888899'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(payosData?.accountNumber || '0903888899', 'Số tài khoản')}
                      className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      title="Sao chép số tài khoản"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Chủ tài khoản:</span>
                  <span className="font-medium text-slate-900 dark:text-white">
                    {payosData?.accountName || 'CONG TY CO PHAN SCHOOLIFY'}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Nội dung CK:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold font-mono text-slate-900 dark:text-white bg-slate-200/60 dark:bg-slate-700/60 px-2 py-0.5 rounded">
                      {payosData?.description || `SCH ${payosData?.orderCode || 'PRO'}`}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          payosData?.description || `SCH ${payosData?.orderCode || 'PRO'}`,
                          'Nội dung chuyển khoản'
                        )
                      }
                      className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      title="Sao chép nội dung"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Trạng thái lắng nghe tự động (Real-time Auto-Detection) */}
              <div className="w-full rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 p-3.5 flex items-center gap-3">
                <div className="relative flex h-3 w-3 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                </div>
                <div className="text-left flex-1 min-w-0">
                  <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                    Đang tự động nhận diện giao dịch...
                  </p>
                  <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 leading-tight mt-0.5">
                    Hệ thống sẽ tự động kích hoạt ngay khi bạn chuyển tiền xong trên App ngân hàng. Không cần gửi ảnh biên lai!
                  </p>
                </div>
              </div>

              {payosData?.checkoutUrl && (
                <a
                  href={payosData.checkoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
                >
                  <span>Mở Cổng Thanh Toán PayOS (Trình duyệt)</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}

              {/* Nút phụ kiểm tra thủ công nếu mạng ngân hàng chậm */}
              <div className="text-center pt-0.5 space-y-2">
                <button
                  type="button"
                  onClick={handleConfirmPayment}
                  className="text-[11px] text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 underline underline-offset-2 transition-colors cursor-pointer"
                >
                  Đã chuyển khoản xong nhưng chưa thấy cập nhật? Bấm để kiểm tra ngay
                </button>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-relaxed">
                  Giao dịch tuân thủ{' '}
                  <a
                    href="/chinh-sach/chinh-sach-gia"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#007D99] dark:text-[#00B8DD] hover:underline"
                  >
                    Chính sách giá
                  </a>
                  ,{' '}
                  <a
                    href="/chinh-sach/thanh-toan"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#007D99] dark:text-[#00B8DD] hover:underline"
                  >
                    Thanh toán
                  </a>{' '}
                  và{' '}
                  <a
                    href="/chinh-sach/cham-dut-dich-vu-va-hoan-tien"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#007D99] dark:text-[#00B8DD] hover:underline"
                  >
                    Hoàn tiền
                  </a>
                  .
                </p>
              </div>
            </>
          ) : (
            <div className="py-6 flex flex-col items-center space-y-3">
              <div className="h-16 w-16 rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400 flex items-center justify-center animate-bounce">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                Kích Hoạt Thành Công!
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
                Tài khoản của bạn đã được nâng cấp lên <strong>{selectedStudentPkg?.name}</strong>.
                {selectedStudentPkg && (
                  <span className="block mt-1 text-emerald-600 dark:text-emerald-400 font-bold">
                    Đã kích hoạt {selectedStudentPkg.dailyTiaSang} Tia Sáng/ngày và tích lũy +{selectedStudentPkg.dailyPoints} <NgocIcon className="inline-block w-[1.1em] h-[1.1em] align-[-0.18em]" flat />/ngày (tối đa {selectedStudentPkg.gemCap} Ngọc)!
                  </span>
                )}
                {awardedBonus > 0 && (
                  <span className="block mt-1 text-emerald-600 dark:text-emerald-400 font-bold">
                    Đã cộng trực tiếp +{awardedBonus} <NgocIcon className="inline-block w-[1.1em] h-[1.1em] align-[-0.18em]" flat /> vào Ví Điểm của bạn!
                  </span>
                )}
              </p>
              <div className="pt-2 flex gap-2">
                <Button onClick={handleCloseModal} className="px-6 font-bold">
                  Bắt Đầu Học Ngay
                </Button>
              </div>
            </div>
          )}
        </div>
      </Dialog>
    </div>
  );
}
