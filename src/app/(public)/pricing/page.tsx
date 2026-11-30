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
import { NgocIcon } from '@/components/ui/point-icons';

// Gói cước dành riêng cho học sinh
interface StudentPackage {
  id: string;
  name: string;
  badge?: string;
  tagline: string;
  priceMonthly: number;
  priceYearly: number; // Giá tương đương / tháng khi đóng cả năm
  dailyPoints: number; // Số điểm thưởng cộng mỗi ngày
  yearlyBonusTokens?: number; // Quà tặng Ngọc Tri Thức khi kích hoạt gói năm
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
    badge: 'Khởi Động Miễn Phí',
    tagline: 'Làm quen phương pháp luyện thi thông minh & cấu trúc chuẩn Bộ GD&ĐT 2025.',
    priceMonthly: 0,
    priceYearly: 0,
    dailyPoints: 0,
    features: [
      { text: '9 Tia Sáng mỗi ngày để tạo & làm đề thi (reset 00:00)', isPoints: true },
      { text: 'Đề Cơ bản & Trung bình tốn 3/4 Tia Sáng khi làm đề', isPoints: true },
      { text: 'Thưởng làm đề: Đạt ≥ 8.5đ – 9.9đ thưởng +1 Tia Sáng • Đạt 10đ thưởng +2 Tia Sáng', isPoints: true, highlight: true },
      { text: 'Cấp Khó: Đạt ≥ 8.5đ – 9.9đ thưởng +1 Ngọc Tri Thức • Đạt 10đ thưởng +2 Ngọc', isPoints: true, highlight: true },
      { text: 'Tự do đổi quà trong Cửa Hàng Ngọc Tri Thức', isPoints: true },
      { text: 'Luyện tập trắc nghiệm 3 dạng thức chuẩn Bộ GD&ĐT 2025' },
      { text: 'Xem lại kết quả & lời giải chi tiết sau khi nộp bài' },
      { text: 'Đua top Bảng xếp hạng tuần cùng cộng đồng' },
    ],
    ctaText: 'Đang Sử Dụng Miễn Phí',
  },
  {
    id: 'student-pro',
    name: 'Gói Bứt Phá (50k)',
    badge: 'Phổ Biến Nhất • Bứt Phá 8+',
    tagline: 'Luyện thi chuyên sâu toàn diện, bứt tốc vững chắc từ 6–7 lên 8–9 điểm.',
    priceMonthly: 50000,
    priceYearly: 40000,
    dailyPoints: 5,
    yearlyBonusTokens: 200,
    isPopular: true,
    features: [
      { text: 'Bao gồm toàn bộ quyền lợi của gói Tân Binh (Miễn Phí)', highlight: true },
      { text: '+5 Ngọc Tri Thức MỖI NGÀY tự động tích lũy (150 Ngọc/tháng)', isPoints: true },
      { text: '+9 Tia Sáng thêm mỗi ngày (Tổng 18 Tia Sáng / ngày)', isPoints: true },
      { text: 'Đề Cơ bản & Trung bình tốn 3/4 Tia Sáng khi làm đề', isPoints: true },
      { text: 'Thưởng làm đề điểm cao: Tối đa Tia Sáng và Ngọc Tri Thức', isPoints: true, highlight: true },
      { text: 'Tự do đổi quà trong Cửa Hàng Ngọc Tri Thức', isPoints: true },
      { text: 'Mở khóa Gia Sư AI 24/7 & Sinh đề thi chuẩn Ma trận 2025', isAi: true },
      { text: '100% Không quảng cáo & Phòng thi tập trung chuyên sâu' },
    ],
    ctaText: 'Nâng Cấp Gói Bứt Phá',
  },
  {
    id: 'student-vip',
    name: 'Gói Thủ Khoa VIP (100k)',
    badge: 'Mục Tiêu 9+ • Thủ Khoa VIP',
    tagline: 'Chinh phục Top 1% Thủ khoa, ĐGNL ĐHQG, ĐGTD Bách Khoa và giải HSG.',
    priceMonthly: 100000,
    priceYearly: 80000,
    dailyPoints: 10,
    yearlyBonusTokens: 500,
    isVip: true,
    features: [
      { text: 'Bao gồm toàn bộ quyền lợi của gói Bứt Phá (50k)', highlight: true },
      { text: '+10 Ngọc Tri Thức MỖI NGÀY tự động tích lũy (300 Ngọc/tháng)', isPoints: true },
      { text: '+20 Tia Sáng thêm mỗi ngày (Tổng 29 Tia Sáng / ngày - Luyện thả ga)', isPoints: true },
      { text: 'Thưởng làm đề điểm cao: Tối đa Tia Sáng và Ngọc Tri Thức', isPoints: true, highlight: true },
      { text: 'AI Suy Luận Sâu (Deep-Reasoning): Giải câu Vận Dụng Cao & mẹo Casio', isAi: true },
      { text: 'Server AI Ưu Tiên VIP (Băng thông riêng, phản hồi tức thì)', isAi: true },
    ],
    ctaText: 'Trở Thành Thủ Khoa VIP',
  },
];

// So sánh chi tiết từng tính năng
const COMPARISON_ROWS = [
  {
    category: '⚡ Hệ Thống Tia Sáng & Ngọc Tri Thức',
    items: [
      { title: 'Kế thừa quyền lợi gói trước', free: 'Gói nền tảng', pro: '✓ Toàn bộ gói Tân Binh', vip: '✓ Toàn bộ gói Bứt Phá' },
      { title: 'Tia Sáng mỗi ngày (tạo & làm đề)', free: '9 Tia Sáng / ngày', pro: '18 Tia Sáng / ngày', vip: '29 Tia Sáng / ngày' },
      { title: 'Chi phí Tia Sáng (Đề Cơ bản & TB)', free: '3/4 Tia Sáng / đề', pro: '3/4 Tia Sáng / đề', vip: '3/4 Tia Sáng / đề' },
      { title: 'Thưởng làm đề đạt 8.5đ – 9.9đ', free: '+1 Tia Sáng (Dễ/TB)', pro: '+1 Tia Sáng (Dễ/TB)', vip: '+1 Tia Sáng (Dễ/TB)' },
      { title: 'Thưởng làm đề đạt 10đ tuyệt đối', free: '+2 Tia Sáng (Dễ/TB)', pro: '+2 Tia Sáng (Dễ/TB)', vip: '+2 Tia Sáng (Dễ/TB)' },
      { title: 'Cấp Khó: Thưởng đạt 8.5đ – 9.9đ', free: '+1 Ngọc Tri Thức', pro: '+1 Ngọc Tri Thức', vip: '+1 Ngọc Tri Thức' },
      { title: 'Cấp Khó: Thưởng đạt 10đ tuyệt đối', free: '+2 Ngọc Tri Thức', pro: '+2 Ngọc Tri Thức', vip: '+2 Ngọc Tri Thức' },
      { title: 'Ngọc Tri Thức cấp tự động mỗi ngày', free: '0 / ngày (tích lũy từ bài thi)', pro: '+5 Ngọc / ngày', vip: '+10 Ngọc / ngày' },
      { title: 'Tổng Ngọc Tri Thức tích lũy / tháng', free: 'Theo kết quả bài thi', pro: '150 Ngọc / tháng', vip: '300 Ngọc / tháng' },
      { title: 'Đổi quà Cửa Hàng Ngọc Tri Thức', free: '✓ Đổi quà tự do', pro: '✓ Đổi quà tự do', vip: '✓ Đổi quà tự do' },
      { title: 'Thưởng nạp gói năm', free: '—', pro: '+200 Ngọc ngay', vip: '+500 Ngọc ngay' },
    ],
  },
  {
    category: '🤖 Gia Sư AI & Trợ Lý Học Tập',
    items: [
      { title: 'Gia Sư AI 24/7', free: '— (Không hỗ trợ)', pro: '✓ Hỗ trợ 24/7', vip: '✓ Deep-Reasoning VIP' },
      { title: 'Mô hình AI Suy Luận Sâu (VDC)', free: '—', pro: 'Tiêu chuẩn', vip: '✓ Deep-Reasoning VIP' },
      { title: 'Phân tích lỗi sai từng bước', free: 'Vắn tắt (không AI)', pro: 'Chi tiết từng bước', vip: 'Chi tiết + Bẫy trắc nghiệm' },
      { title: 'Radar AI Quét Lỗ Hổng Kiến Thức', free: '—', pro: '✓ Đầy đủ', vip: '✓ Dự đoán điểm ĐGNL' },
    ],
  },
  {
    category: '📝 Đề Thi & Luyện Tập GDPT 2018',
    items: [
      { title: 'Sinh đề AI theo ma trận GDPT 2018', free: '— (Không hỗ trợ)', pro: '✓ Chuẩn ma trận 2025', vip: '✓ Chuẩn ma trận 2025' },
      { title: 'Phòng thi riêng & không quảng cáo', free: 'Cơ bản', pro: '✓ Hoàn toàn', vip: '✓ Tối đa' },
    ],
  },
];

const FAQS = [
  {
    q: 'Điểm thưởng (Ngọc Tri Thức 💎) mỗi ngày dùng để làm gì?',
    a: 'Điểm thưởng được tự động cộng vào ví của bạn mỗi ngày khi đăng nhập vào Schoolify. Bạn có thể sử dụng điểm để mở khóa các bộ đề thi VIP độc quyền, mua thêm lượt tạo đề ma trận nâng cao, hoặc đổi lấy các phần quà hiện vật thực tế (balo chống gù, áo thun Thủ khoa, sổ tay công thức GDPT 2018) trong Kho Thưởng Schoolify Store.',
  },
  {
    q: 'Gia sư AI Schoolify có thể giải đáp những môn học nào?',
    a: 'Gia sư AI được đào tạo chuyên sâu theo chương trình GDPT 2018 của Bộ GD&ĐT cho các môn: Toán học, Vật lí, Hóa học, Sinh học, Tiếng Anh, Lịch sử, Địa lí, GDKT & Pháp Luật và Tin học từ Lớp 10 đến Lớp 12.',
  },
  {
    q: 'Tôi có thể chuyển đổi giữa thanh toán theo Tháng và theo Năm không?',
    a: 'Hoàn toàn được! Khi chọn thanh toán theo Năm, bạn được tiết kiệm lên tới 25% chi phí kèm quà tặng từ 500 đến 1.000 Ngọc Tri Thức lập tức vào ví.',
  },
  {
    q: 'Mô hình AI Deep-Reasoning trên gói Thủ Khoa VIP có gì đặc biệt?',
    a: 'Mô hình AI Deep-Reasoning được tinh chỉnh riêng để giải quyết các câu hỏi Vận Dụng Cao (mục tiêu 9 - 10 điểm), các đề thi Đánh Giá Năng Lực (ĐHQG HN, ĐHQG HCM) và Đánh Giá Tư Duy Bách Khoa. AI chỉ rõ 4 bước tư duy bản chất, mẹo bấm máy tính Casio fx-880 và các cạm bẫy tâm lý thường gặp trong đề thi.',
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
    let bonusGems = pointsAwarded || 0;
    if (studentPkg) {
      if (!bonusGems) {
        if (studentPkg.id === 'student-pro') {
          bonusGems = isYearly ? 500 : 50;
        } else if (studentPkg.id === 'student-vip') {
          bonusGems = isYearly ? 1000 : 150;
        }
      }

      try {
        const currentBalance = Number(localStorage.getItem('schoolify_user_tokens') || '9');
        const newBalance = currentBalance + bonusGems;
        localStorage.setItem('schoolify_user_tokens', String(newBalance));
        localStorage.setItem('schoolify_active_package', studentPkg.id);
        window.dispatchEvent(new Event('tokens-updated'));
        setAwardedBonus(bonusGems);
      } catch (err) {
        console.error('Failed to update tokens:', err);
      }

      toast.success(
        `Chúc mừng! Bạn đã nâng cấp thành công gói ${studentPkg.name}. Đã cộng +${bonusGems} 💎 vào ví!`,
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

    try {
      const res = await catalogService.createPayosPaymentLink({
        userId: user?.id,
        email: user?.email,
        packageName,
        amount,
        billingCycle: isYearly ? 'YEARLY' : 'MONTHLY',
        cancelUrl: typeof window !== 'undefined' ? `${window.location.origin}/pricing` : undefined,
        returnUrl: typeof window !== 'undefined' ? `${window.location.origin}/pricing` : undefined,
      });

      if (res?.order?.id) {
        setActiveOrderId(res.order.id);
      }
      if (res?.payos) {
        setPayosData(res.payos);
        startPolling(res.payos.orderCode, pkg);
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
  };


  return (
    <div className="relative overflow-hidden py-10 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Background Ambient Glow Lights */}
      <div className="absolute top-10 left-1/2 -translate-x-1/2 w-full max-w-5xl h-[350px] bg-[#00B8DD]/10 blur-[120px] rounded-full pointer-events-none -z-10" />

      {/* Header Selector */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        {/* Monthly / Yearly Billing Toggle */}
        <div className="pt-2 flex items-center justify-center gap-3">
          <div className="inline-flex flex-wrap items-center justify-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900/90 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setIsYearly(false)}
              className={cn(
                'px-3.5 py-1.5 rounded-lg transition-all cursor-pointer',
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
                'flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition-all cursor-pointer',
                isYearly
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs font-bold'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
              )}
            >
              <span>Thanh toán theo Năm</span>
              <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 text-[10px] font-bold">
                Tiết kiệm 20%
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================
          A. GRID CÁC GÓI HỌC SINH (STUDENT PLANS)
      ======================================================== */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 items-stretch">
          {STUDENT_PACKAGES.map((pkg) => {
            const isPopular = pkg.isPopular;
            const isVip = pkg.isVip;
            const price = isYearly ? pkg.priceYearly : pkg.priceMonthly;

            return (
              <motion.div
                key={pkg.id}
                whileHover={{ y: -6 }}
                transition={{ duration: 0.2 }}
                className="flex"
              >
                <Card
                  className={cn(
                    'relative flex flex-col justify-between p-6 sm:p-8 rounded-3xl transition-all w-full',
                    'bg-white dark:bg-slate-900/90 backdrop-blur-sm',
                    isPopular &&
                      'border-2 border-[#00B8DD] shadow-xl shadow-[#00B8DD]/10 ring-2 ring-[#00B8DD]/15 lg:-translate-y-2',
                    isVip &&
                      'border-2 border-slate-700/80 dark:border-slate-700 shadow-xl shadow-slate-950/20 hover:border-amber-400/50',
                    !isPopular && !isVip && 'border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-xs'
                  )}
                >
                  {/* Top Badge: Pure styled span for crisp white text */}
                  {pkg.badge && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap z-10">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 py-1 px-3.5 text-xs font-bold uppercase tracking-wider rounded-full shadow-sm border',
                          isPopular &&
                            'bg-[#00B8DD] text-white border-[#00B8DD] shadow-md shadow-[#00B8DD]/20',
                          isVip &&
                            'bg-slate-900 text-amber-300 dark:bg-slate-900 dark:text-amber-300 border border-amber-400/30 shadow-md',
                          !isPopular &&
                            !isVip &&
                            'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        )}
                      >
                        {pkg.badge}
                      </span>
                    </div>
                  )}

                  <div>
                    {/* Header gói */}
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                        {isVip && <Crown className="w-5 h-5 text-amber-500 fill-amber-400" />}
                        {isPopular && <Flame className="w-5 h-5 text-[#00B8DD] fill-[#00B8DD]" />}
                        <span>{pkg.name}</span>
                      </h3>
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 min-h-[32px] leading-relaxed">
                      {pkg.tagline}
                    </p>

                    {/* Price Section */}
                    <div className="mt-5 mb-5 pb-5 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
                          {price === 0 ? 'Miễn Phí' : formatMoney(price)}
                        </span>
                        {price > 0 && (
                          <span className="text-xs text-slate-500 font-medium">/tháng</span>
                        )}
                      </div>
                      {price > 0 && isYearly && (
                        <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-1">
                          Thanh toán {formatMoney(price * 12)} / năm • Tặng thêm {pkg.yearlyBonusTokens} <NgocIcon className="inline-block w-[1.1em] h-[1.1em] align-[-0.18em]" flat />
                        </p>
                      )}
                    </div>

                    {/* Quota & Daily Bonus Highlights Box */}
                    <div className="mb-6 rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-4 space-y-2.5 text-xs border border-slate-200/80 dark:border-slate-700/80">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                          <NgocIcon className="w-3.5 h-3.5 shrink-0" />
                          Điểm cộng mỗi ngày:
                        </span>
                        <span className="font-bold text-[#007D99] dark:text-[#00B8DD] bg-cyan-100/60 dark:bg-cyan-950/60 px-2 py-0.5 rounded-md">
                          +{pkg.dailyPoints} <NgocIcon className="inline-block w-[1.1em] h-[1.1em] align-[-0.18em]" flat />/ngày
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                          <Bot className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          Gia Sư AI 24/7:
                        </span>
                        <span className={cn(
                          'font-bold',
                          pkg.id === 'student-free' ? 'text-slate-400 font-medium' : 'text-slate-900 dark:text-white'
                        )}>
                          {pkg.id === 'student-free' ? 'Không hỗ trợ' : pkg.id === 'student-vip' ? 'Deep-Reasoning VIP' : 'Hỗ trợ 24/7'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                          <FileCheck2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          Sinh đề ma trận 2025:
                        </span>
                        <span className={cn(
                          'font-bold',
                          pkg.id === 'student-free' ? 'text-slate-400 font-medium' : 'text-slate-900 dark:text-white'
                        )}>
                          {pkg.id === 'student-free' ? 'Không hỗ trợ' : 'Chuẩn ma trận 2025'}
                        </span>
                      </div>
                    </div>

                    {/* Features List */}
                    <div className="space-y-3 mb-8">
                      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Đặc Quyền Gói Bao Gồm:
                      </p>
                      {pkg.features.map((feat, fIdx) => (
                        <div key={fIdx} className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                          <div className={cn(
                            'w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5',
                            feat.highlight
                              ? 'bg-[#00B8DD]/15 text-[#00B8DD]'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                          )}>
                            <Check className="w-2.5 h-2.5 stroke-[2.5]" />
                          </div>
                          <span className={cn('leading-snug', feat.highlight ? 'font-bold text-slate-900 dark:text-white' : 'font-medium text-slate-700 dark:text-slate-300')}>
                            {feat.text}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* CTA Button */}
                  <Button
                    onClick={() => handleSelectStudentPlan(pkg)}
                    variant={isPopular ? 'primary' : 'outline'}
                    className={cn(
                      'w-full justify-center h-12 text-sm font-bold rounded-xl cursor-pointer shadow-sm transition-all',
                      isPopular && 'bg-[#00B8DD] hover:bg-[#009fb0] text-white shadow-[#00B8DD]/20',
                      isVip && 'bg-slate-900 hover:bg-slate-800 text-amber-300 dark:bg-slate-800 dark:hover:bg-slate-750 dark:text-amber-300 border border-slate-700 hover:border-amber-400/40 shadow-sm',
                      !isPopular && !isVip && 'border-slate-200 dark:border-slate-700 hover:border-[#00B8DD] text-slate-800 dark:text-slate-200'
                    )}
                  >
                    <span>{pkg.ctaText}</span>
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </Card>
              </motion.div>
            );
          })}
        </div>

      {/* ========================================================
          B. MÁY TÍNH TÍCH LŨY ĐIỂM & GIÁ TRỊ AI (INTERACTIVE CALCULATOR)
      ======================================================== */}
        <div className="mt-16 rounded-3xl bg-slate-900 text-white p-6 sm:p-10 border border-slate-800 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-[#00B8DD]/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-4xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00B8DD]/15 text-[#00B8DD] text-xs font-bold mb-2">
                  <Calculator className="w-3.5 h-3.5" />
                  <span>Mô Phỏng Lợi Ích & Điểm Thưởng</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  Máy Tính Tích Lũy Điểm & Giá Trị Luyện Thi
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Chọn thời gian bạn dự định đồng hành cùng Schoolify để xem lượng Ngọc Tri Thức tích lũy và đặc quyền nhận được.
                </p>
              </div>

              {/* Selector ngày */}
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-800/80 rounded-2xl border border-slate-700">
                {[
                  { days: 30, label: '30 Ngày (1 Tháng)' },
                  { days: 90, label: '90 Ngày (Luyện Đề)' },
                  { days: 180, label: '180 Ngày (Học Kỳ)' },
                  { days: 365, label: '365 Ngày (Trọn Khóa)' },
                ].map((item) => (
                  <button
                    key={item.days}
                    type="button"
                    onClick={() => setCalcDays(item.days)}
                    className={cn(
                      'px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer',
                      calcDays === item.days
                        ? 'bg-[#00B8DD] text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Calculated Values Grid */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Box 1: Điểm thưởng Bứt Phá */}
              <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80 hover:border-[#00B8DD]/40 transition-all">
                <div className="flex items-center justify-between text-xs text-slate-300 mb-2 font-semibold">
                  <span>Gói Bứt Phá (50k)</span>
                  <Flame className="w-4 h-4 text-[#00B8DD]" />
                </div>
                <div className="text-2xl sm:text-3xl font-black text-white font-mono">
                  +{(calcDays * 5 + (calcDays >= 365 ? 200 : 0)).toLocaleString()} <NgocIcon className="inline-block w-[1.1em] h-[1.1em] align-[-0.18em]" flat />
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Tích lũy tự động từ +5 <NgocIcon className="inline-block w-[1.1em] h-[1.1em] align-[-0.18em]" flat />/ngày {calcDays >= 365 ? '+ 200 💎 thưởng gói năm' : ''}.
                </p>
              </div>

              {/* Box 2: Điểm thưởng VIP */}
              <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80 hover:border-amber-400/40 transition-all">
                <div className="flex items-center justify-between text-xs text-amber-300 mb-2 font-semibold">
                  <span>Gói Thủ Khoa VIP</span>
                  <Crown className="w-4 h-4 text-amber-400" />
                </div>
                <div className="text-2xl sm:text-3xl font-black text-amber-300 font-mono">
                  +{(calcDays * 10 + (calcDays >= 365 ? 500 : 0)).toLocaleString()} <NgocIcon className="inline-block w-[1.1em] h-[1.1em] align-[-0.18em]" flat />
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Tích lũy từ +10 <NgocIcon className="inline-block w-[1.1em] h-[1.1em] align-[-0.18em]" flat />/ngày {calcDays >= 365 ? '+ 500 💎 thưởng gói năm' : ''}.
                </p>
              </div>

              {/* Box 3: Quyền Đổi Quà Store */}
              <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80 hover:border-slate-600 transition-all">
                <div className="flex items-center justify-between text-xs text-slate-300 mb-2 font-semibold">
                  <span>Đổi Quà Hiện Vật</span>
                  <Gift className="w-4 h-4 text-[#00B8DD]" />
                </div>
                <div className="text-base sm:text-lg font-black text-white leading-snug">
                  {calcDays <= 30
                    ? 'Sổ tay GDPT 2018 + 5 Đề VIP'
                    : calcDays <= 90
                    ? 'Balo Schoolify + Khóa ĐGNL'
                    : 'Combo Áo Thủ Khoa + Toàn bộ Quà Store'}
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Gửi bưu điện miễn phí về tận nhà.
                </p>
              </div>

              {/* Box 4: Tiết Kiệm Chi Phí Gia Sư */}
              <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80 hover:border-emerald-500/40 transition-all">
                <div className="flex items-center justify-between text-xs text-slate-300 mb-2 font-semibold">
                  <span>Ước Tính Tiết Kiệm</span>
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono">
                  ~{(Math.round((calcDays / 30) * 2500000)).toLocaleString()}đ
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5">
                  So với chi phí thuê gia sư 1-1 bên ngoài.
                </p>
              </div>
            </div>
          </div>
        </div>

      {/* ========================================================
          C. AI 2026 INTERACTIVE SHOWCASE ("SỨC MẠNH GIA SƯ AI 2026")
      ======================================================== */}
        <div className="mt-20">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="inline-flex items-center gap-1.5 py-1 px-3 text-xs font-bold rounded-full bg-cyan-50 dark:bg-cyan-950/60 text-[#007D99] dark:text-[#00B8DD] border border-cyan-200 dark:border-cyan-800/60 mb-2">
              <Bot className="w-3.5 h-3.5" />
              <span>Công Nghệ Độc Quyền 2026</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              Gia Sư AI Schoolify Có Gì Vượt Trội?
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
              Không chỉ đưa ra đáp án, AI phân tích cặn kẽ bản chất sư phạm, phát hiện bẫy đề thi Bộ GD&ĐT 2025 và bù đắp lỗ hổng kiến thức.
            </p>
          </div>

          {/* Interactive Feature Tabs */}
          <div className="max-w-4xl mx-auto">
            <div className="flex flex-wrap items-center justify-center gap-2 p-1.5 bg-slate-100 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
              {[
                { id: 'REASONING', label: 'AI Suy Luận Sâu VDC', icon: BrainCircuit },
                { id: 'TRAPS', label: 'Gỡ Bẫy Đúng/Sai 2025', icon: Target },
                { id: 'RADAR', label: 'Radar Quét Lỗ Hổng', icon: Compass },
                { id: 'STREAK', label: 'Tích Lũy Đổi Quà Thật', icon: Gift },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = aiShowcaseTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAiShowcaseTab(tab.id as any)}
                    className={cn(
                      'flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer',
                      isActive
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm shadow-slate-900/10'
                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                    )}
                  >
                    <Icon className={cn('w-4 h-4', isActive ? 'text-[#00B8DD]' : 'text-slate-400')} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab Content Display */}
            <div className="mt-6 p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl">
              <AnimatePresence mode="wait">
                {aiShowcaseTab === 'REASONING' && (
                  <motion.div
                    key="reasoning"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-4"
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-xs font-bold uppercase text-[#007D99] dark:text-[#00B8DD] flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4" /> Mô Hình Deep-Reasoning Phân Hóa Vận Dụng Cao (9 - 10 Điểm)
                      </span>
                      <span className="text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-amber-600 dark:text-amber-400 border border-amber-400/30 px-2.5 py-0.5 rounded-full">
                        Đặc quyền gói VIP
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 text-xs sm:text-sm space-y-2">
                      <p className="font-bold text-slate-900 dark:text-white">
                        Đề bài: Cho hàm số y = f(x) liên tục trên R có đạo hàm f'(x) = (x - 1)^2 (x^2 - 2x). Tìm tất cả giá trị thực của tham số m để hàm số g(x) = f(x^2 - 4x + m) có đúng 5 điểm cực trị.
                      </p>
                    </div>

                    <div className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                      <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                        <span className="px-2 py-0.5 rounded bg-[#00B8DD] text-white font-bold text-[10px] shrink-0">
                          BƯỚC 1
                        </span>
                        <span>
                          <strong>Nhận diện bản chất cực trị:</strong> Nghiệm kép (x - 1)^2 không làm đổi dấu đạo hàm. Cực trị chỉ sinh ra tại x = 0 và x = 2.
                        </span>
                      </div>

                      <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                        <span className="px-2 py-0.5 rounded bg-slate-700 text-white font-bold text-[10px] shrink-0">
                          BƯỚC 2
                        </span>
                        <span>
                          <strong>Lập luận hàm hợp:</strong> g'(x) = (2x - 4).f'(x^2 - 4x + m). Đã có 1 cực trị x = 2. Cần thêm 4 nghiệm đơn phân biệt khác 2.
                        </span>
                      </div>

                      <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                        <span className="px-2 py-0.5 rounded bg-slate-700 text-white font-bold text-[10px] shrink-0">
                          BƯỚC 3
                        </span>
                        <span>
                          <strong>Mẹo Casio & Chốt nhanh:</strong> Dùng đồ thị parabol u = x^2 - 4x + m có đỉnh tại (2, m - 4). Kết luận: <strong>m &lt; 4</strong>.
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}

                {aiShowcaseTab === 'TRAPS' && (
                  <motion.div
                    key="traps"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-4"
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-xs font-black uppercase text-[#00B8DD] flex items-center gap-1.5">
                        <Target className="w-4 h-4" /> Gỡ Bẫy Đề Thi Định Dạng Mới (Trắc Nghiệm Đúng/Sai)
                      </span>
                      <span className="text-[11px] font-bold bg-cyan-100 dark:bg-cyan-950 text-[#007D99] dark:text-[#00B8DD] px-2.5 py-0.5 rounded-full">
                        Chuẩn Bộ GD&ĐT 2025
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                      <div className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 space-y-1">
                        <p className="font-bold text-slate-900 dark:text-white">
                          Cảnh báo bẫy tâm lý ra đề:
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          Ở format thi mới, làm đúng 1 ý được 0.1đ, nhưng đúng cả 4 ý được trọn vẹn 1.0đ. AI sẽ chỉ ra chính xác vị trí <strong>74% học sinh toàn quốc làm sai</strong> ở ý (c) và (d) để bạn không bao giờ mất điểm oan!
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                        <span className="font-bold text-rose-500 block mb-1">Sai lầm phổ biến:</span>
                        <p className="text-slate-600 dark:text-slate-400">
                          Học sinh vội vàng lấy logarit 2 vế mà quên đặt điều kiện nghiệm dương x &gt; 0, dẫn đến kết luận thừa nghiệm.
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                        <span className="font-bold text-emerald-500 dark:text-emerald-400 block mb-1">Lời khuyên Gia Sư AI:</span>
                        <p className="text-slate-600 dark:text-slate-400">
                          Ghi nhớ quy tắc: "Đặt điều kiện xác định trước khi biến đổi tương đương". AI tự động tạo bài tập tương tự để rèn phản xạ.
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}

                {aiShowcaseTab === 'RADAR' && (
                  <motion.div
                    key="radar"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-4"
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-xs font-black uppercase text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                        <Compass className="w-4 h-4" /> Radar AI Quét Lỗ Hổng & Cá Nhân Hóa Đề Luyện Cấp Tốc
                      </span>
                      <span className="text-[11px] font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2.5 py-0.5 rounded-full">
                        Tiết kiệm 80% thời gian ôn
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      Thay vì luyện đề tràn lan vô định, Radar AI liên tục theo dõi từng câu hỏi bạn làm sai để lập bản đồ tri thức:
                    </p>

                    <div className="space-y-2.5">
                      {[
                        { topic: 'Hàm số & Khảo sát đạo hàm', score: 94, status: 'Thành thạo (9+)', color: 'bg-emerald-500' },
                        { topic: 'Hình học Oxyz (Khoảng cách & Góc)', score: 58, status: '⚠️ Cần củng cố gấp', color: 'bg-rose-500' },
                        { topic: 'Nguyên hàm & Tích phân ứng dụng', score: 86, status: 'Vững chắc (8+)', color: 'bg-[#00B8DD]' },
                        { topic: 'Xác suất & Biến cố độc lập', score: 72, status: 'Khá', color: 'bg-amber-500' },
                      ].map((item, idx) => (
                        <div key={idx} className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold">
                            <span className="text-slate-900 dark:text-white">{item.topic}</span>
                            <span className="text-slate-500 dark:text-slate-400">{item.status} ({item.score}%)</span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div className={cn('h-full rounded-full transition-all duration-500', item.color)} style={{ width: `${item.score}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="p-3 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 border border-[#00B8DD]/30 text-xs flex items-center justify-between">
                      <span className="font-bold text-[#007D99] dark:text-[#00B8DD]">
                        Gợi ý của AI: "Tự động sinh 1 đề 10 câu Oxyz để bù đắp điểm yếu ngay tối nay"
                      </span>
                      <Button size="sm" className="h-7 text-[11px] bg-[#00B8DD] hover:bg-[#009fb0] text-white">
                        Luyện Ngay
                      </Button>
                    </div>
                  </motion.div>
                )}

                {aiShowcaseTab === 'STREAK' && (
                  <motion.div
                    key="streak"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-4"
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-xs font-black uppercase text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                        <Gift className="w-4 h-4" /> Học Chăm Mỗi Ngày • Nhận Quà Hiện Vật Thật
                      </span>
                      <span className="text-[11px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 px-2.5 py-0.5 rounded-full">
                        Schoolify Store
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      Điểm thưởng <NgocIcon className="inline-block w-[1.1em] h-[1.1em] align-[-0.18em]" flat /> không phải là con số ảo! Khi đạt mốc tích lũy, bạn có thể vào <strong>Kho Quà Store</strong> để đổi các phần thưởng thực tế:
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center space-y-1.5">
                        <div className="w-10 h-10 rounded-full bg-[#00B8DD]/10 text-[#00B8DD] flex items-center justify-center mx-auto">
                          <Award className="w-5 h-5" />
                        </div>
                        <h4 className="font-bold text-slate-900 dark:text-white">Balo Schoolify Pro</h4>
                        <span className="text-[11px] text-slate-500 block">Đổi với 1.200 <NgocIcon className="inline-block w-[1.1em] h-[1.1em] align-[-0.18em]" flat /></span>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center space-y-1.5">
                        <div className="w-10 h-10 rounded-full bg-amber-400/10 text-amber-500 flex items-center justify-center mx-auto">
                          <Crown className="w-5 h-5" />
                        </div>
                        <h4 className="font-bold text-slate-900 dark:text-white">Áo Thun Thủ Khoa VIP</h4>
                        <span className="text-[11px] text-slate-500 block">Đổi với 1.800 <NgocIcon className="inline-block w-[1.1em] h-[1.1em] align-[-0.18em]" flat /></span>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center space-y-1.5">
                        <div className="w-10 h-10 rounded-full bg-[#00B8DD]/10 text-[#00B8DD] flex items-center justify-center mx-auto">
                          <GraduationCap className="w-5 h-5" />
                        </div>
                        <h4 className="font-bold text-slate-900 dark:text-white">Sách Bộ Đề GDPT 2025</h4>
                        <span className="text-[11px] text-slate-500 block">Đổi với 950 <NgocIcon className="inline-block w-[1.1em] h-[1.1em] align-[-0.18em]" flat /></span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

      {/* ========================================================
          E. BẢNG SO SÁNH CHI TIẾT TÍNH NĂNG (FEATURE COMPARISON)
          Responsive for both Mobile (card stacked) & Desktop (table)
      ======================================================== */}
        <div className="mt-20">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="inline-flex items-center gap-1.5 py-1 px-3 text-xs font-bold rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 mb-2">
              So Sánh Trực Quan
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              Bảng So Sánh Quyền Lợi Các Gói
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Xem rõ từng đặc quyền điểm thưởng, công nghệ AI và kho đề chuẩn GDPT 2018.
            </p>
          </div>

          {/* Desktop Table: Hidden on small screens to strictly prevent horizontal overflow */}
          <div className="hidden md:block rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl shadow-slate-900/5 overflow-hidden">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60">
                  <th className="py-4 px-4 sm:px-6 font-bold text-slate-900 dark:text-white w-2/5">Tính Năng / Đặc Quyền</th>
                  <th className="py-4 px-3 sm:px-4 font-bold text-slate-600 dark:text-slate-300 text-center w-1/5">Tân Binh (Miễn Phí)</th>
                  <th className="py-4 px-3 sm:px-4 font-bold text-[#007D99] dark:text-[#00B8DD] text-center w-1/5 bg-cyan-50/50 dark:bg-cyan-950/20">
                    Gói Bứt Phá (50k)
                  </th>
                  <th className="py-4 px-3 sm:px-4 font-bold text-slate-900 dark:text-amber-300 text-center w-1/5">Gói Thủ Khoa VIP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {COMPARISON_ROWS.map((section, sIdx) => (
                  <React.Fragment key={sIdx}>
                    <tr className="bg-slate-100/60 dark:bg-slate-800/40">
                      <td colSpan={4} className="py-2.5 px-4 sm:px-6 font-extrabold text-xs text-slate-700 dark:text-slate-200">
                        {section.category}
                      </td>
                    </tr>
                    {section.items.map((item, iIdx) => (
                      <tr key={iIdx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="py-3 px-4 sm:px-6 font-medium text-slate-800 dark:text-slate-200 text-xs sm:text-sm">
                          {item.title}
                        </td>
                        <td className="py-3 px-3 sm:px-4 text-center text-slate-600 dark:text-slate-400 text-xs sm:text-sm">
                          {item.free}
                        </td>
                        <td className="py-3 px-3 sm:px-4 text-center font-bold text-[#007D99] dark:text-[#00B8DD] bg-cyan-50/30 dark:bg-cyan-950/10 text-xs sm:text-sm">
                          {item.pro}
                        </td>
                        <td className="py-3 px-3 sm:px-4 text-center font-bold text-amber-600 dark:text-amber-400 text-xs sm:text-sm">
                          {item.vip}
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Breakdown: Strictly zero horizontal scroll, wraps naturally */}
          <div className="md:hidden space-y-4">
            {COMPARISON_ROWS.map((section, sIdx) => (
              <div key={sIdx} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                <h4 className="font-black text-sm text-[#007D99] dark:text-[#00B8DD] border-b border-slate-100 dark:border-slate-800 pb-2">
                  {section.category}
                </h4>
                <div className="space-y-3 divide-y divide-slate-100 dark:divide-slate-800/80">
                  {section.items.map((item, iIdx) => (
                    <div key={iIdx} className="pt-2.5 space-y-1.5 text-xs">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 text-center">
                        <div className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                          <span className="text-[10px] text-slate-400 block font-semibold">Tân Binh</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">{item.free}</span>
                        </div>
                        <div className="p-1.5 rounded-lg bg-cyan-50/70 dark:bg-cyan-950/50 border border-cyan-200/60 dark:border-cyan-800/60">
                          <span className="text-[10px] text-[#007D99] dark:text-[#00B8DD] font-bold block">Bứt Phá</span>
                          <span className="font-bold text-[#007D99] dark:text-[#00B8DD]">{item.pro}</span>
                        </div>
                        <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                          <span className="text-[10px] text-slate-700 dark:text-amber-300 font-bold block">VIP</span>
                          <span className="font-bold text-slate-900 dark:text-amber-300">{item.vip}</span>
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
          F. FAQ (CÂU HỎI THƯỜNG GẶP)
      ======================================================== */}
      <div className="mt-20 max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <span className="inline-flex items-center gap-1.5 py-1 px-3 text-xs font-bold rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 mb-2">
            Hỗ Trợ & Thắc Mắc
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            Câu Hỏi Thường Gặp
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((faq, idx) => {
            const isOpen = expandedFaq === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => setExpandedFaq(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between p-4 sm:p-5 text-left text-sm font-bold text-slate-900 dark:text-white hover:text-primary transition-colors cursor-pointer"
                >
                  <span className="pr-4">{faq.q}</span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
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
                      className="px-4 sm:px-5 pb-5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-3"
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
        title={
          selectedStudentPkg
            ? `Nâng Cấp Gói Luyện Thi: ${selectedStudentPkg.name}`
            : 'Nâng Cấp Gói Luyện Thi'
        }
        description="Quét mã VietQR chuyển khoản để kích hoạt tức thì quyền lợi AI và điểm thưởng."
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
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="flex items-center gap-2 mt-2.5 text-[11px] font-bold text-slate-500">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <span>Tự động kích hoạt khi nhận tiền...</span>
                </div>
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
                  <span className="font-black text-indigo-600 dark:text-indigo-400 text-base font-mono">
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
                      <NgocIcon className="w-3.5 h-3.5" /> Điểm thưởng nhận ngay:
                    </span>
                    <span>+{isYearly ? (selectedStudentPkg.yearlyBonusTokens || 500) : selectedStudentPkg.dailyPoints} <NgocIcon className="inline-block w-[1.1em] h-[1.1em] align-[-0.18em]" flat /></span>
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
              <div className="text-center pt-0.5">
                <button
                  type="button"
                  onClick={handleConfirmPayment}
                  className="text-[11px] text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 underline underline-offset-2 transition-colors cursor-pointer"
                >
                  Đã chuyển khoản xong nhưng chưa thấy cập nhật? Bấm để kiểm tra ngay
                </button>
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
