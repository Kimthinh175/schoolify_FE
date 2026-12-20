'use client';

import * as React from 'react';
import {
  Image as ImageIcon,
  X,
  Edit3,
  AlertCircle,
  CheckCircle2,
  Send,
  Sigma,
  PenLine,
  Plus,
} from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/auth.store';
import {
  CreateForumPostPayload,
  ForumPost,
  forumService,
} from '@/services/forum.service';
import {
  LiveKatexEditor,
  type LiveKatexEditorHandle,
} from '@/components/features/forum/LiveKatexEditor';
import {
  FORUM_TOPICS,
  FORUM_TOPIC_MAP,
  type ForumTopicKey,
  normalizeTagToken,
  resolveForumPostTopic,
  isGeneralChatSubject,
} from '@/components/features/forum/forum-topics';

export interface ForumAskQuestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPostCreated?: (post: ForumPost) => void;
  editingPost?: ForumPost | null;
  onPostUpdated?: (post: ForumPost) => void;
  defaultSubject?: string;
  defaultGrade?: number;
  defaultTopic?: ForumTopicKey;
  defaultTitle?: string;
}

export interface MathToolbarSnippet {
  id: string;
  label: string;
  name: string;
  latex: string;
  minGrade: 10 | 11 | 12; // Khối lớp bắt đầu học công thức này (VD: 10 -> Lớp 10, 11, 12 đều thấy; 12 -> Chỉ Lớp 12 thấy)
  subjects: string[];     // Môn học áp dụng
}

/**
 * Ngân hàng công thức & ký hiệu chuyên biệt theo từng Môn học và luỹ tiến theo Khối lớp (10 -> 11 -> 12) chuẩn GDPT 2018
 * - Chọn Khối 10: Chỉ hiện kiến thức tới Lớp 10 (minGrade <= 10)
 * - Chọn Khối 11: Hiện kiến thức Lớp 10 + 11 (minGrade <= 11)
 * - Chọn Khối 12: Hiện đầy đủ Lớp 10 + 11 + 12 (minGrade <= 12)
 */
export const FORUM_LATEX_TOOLBAR_ITEMS: MathToolbarSnippet[] = [
  // ======================== 1. TOÁN HỌC ========================
  // Toán Lớp 10 (Đại số cơ bản, Tập hợp, Bất phương trình bậc 2, Vectơ, Tổ hợp)
  {
    id: 'math-fraction',
    label: 'a/b',
    name: 'Phân số',
    latex: '$\\frac{a}{b}$',
    minGrade: 10,
    subjects: ['Toán Học'],
  },
  {
    id: 'math-sqrt',
    label: '√x',
    name: 'Căn bậc hai',
    latex: '$\\sqrt{x}$',
    minGrade: 10,
    subjects: ['Toán Học'],
  },
  {
    id: 'math-nth-root',
    label: 'ⁿ√x',
    name: 'Căn bậc n',
    latex: '$\\sqrt[n]{x}$',
    minGrade: 10,
    subjects: ['Toán Học'],
  },
  {
    id: 'math-power',
    label: 'x²',
    name: 'Lũy thừa / Mũ',
    latex: '$x^2$',
    minGrade: 10,
    subjects: ['Toán Học'],
  },
  {
    id: 'math-delta',
    label: 'Δ = b²-4ac',
    name: 'Biệt thức Delta',
    latex: '$\\Delta = b^2 - 4ac \\ge 0$',
    minGrade: 10,
    subjects: ['Toán Học'],
  },
  {
    id: 'math-system-eq',
    label: '{ Hệ PT',
    name: 'Hệ phương trình',
    latex: '\n$$\\begin{cases} x + y = 2 \\\\ 2x - y = 1 \\end{cases}$$\n',
    minGrade: 10,
    subjects: ['Toán Học'],
  },
  {
    id: 'math-vector',
    label: 'v⃗',
    name: 'Vectơ & Tích vô hướng',
    latex: '$\\vec{a} \\cdot \\vec{b} = |\\vec{a}|\\cdot|\\vec{b}|\\cos(\\vec{a}, \\vec{b})$',
    minGrade: 10,
    subjects: ['Toán Học'],
  },
  {
    id: 'math-set',
    label: '∀x ∈ ℝ',
    name: 'Tập hợp & Mệnh đề',
    latex: '$\\forall x \\in [a; b],\\; A \\cap B = \\varnothing$',
    minGrade: 10,
    subjects: ['Toán Học'],
  },
  {
    id: 'math-comb',
    label: 'Cₙᵏ / Aₙᵏ',
    name: 'Tổ hợp - Chỉnh hợp (L10)',
    latex: '$C_n^k = \\frac{n!}{k!(n-k)!}$',
    minGrade: 10,
    subjects: ['Toán Học'],
  },

  // Toán Lớp 11 (Lượng giác, Dãy số, Giới hạn lim, Đạo hàm, Mũ & Logarit)
  {
    id: 'math-trig',
    label: 'sin / cos',
    name: 'Phương trình Lượng giác (L11)',
    latex: '$\\sin 2x = 2\\sin x\\cos x,\\; x = \\alpha + k2\\pi$',
    minGrade: 11,
    subjects: ['Toán Học'],
  },
  {
    id: 'math-sequence',
    label: 'uₙ = u₁+(n-1)d',
    name: 'Cấp số cộng / nhân (L11)',
    latex: '$u_n = u_1 + (n - 1)d,\\; S_n = \\frac{n(u_1 + u_n)}{2}$',
    minGrade: 11,
    subjects: ['Toán Học'],
  },
  {
    id: 'math-limit',
    label: 'lim',
    name: 'Giới hạn hàm số (L11)',
    latex: '$\\lim_{x \\to +\\infty} f(x)$',
    minGrade: 11,
    subjects: ['Toán Học'],
  },
  {
    id: 'math-derivative',
    label: "f'(x) ≥ 0",
    name: 'Đạo hàm (L11)',
    latex: "$f'(x) \\ge 0, \\forall x \\in (a; b)$",
    minGrade: 11,
    subjects: ['Toán Học'],
  },
  {
    id: 'math-log',
    label: 'logₐx',
    name: 'Logarit & Mũ (L11)',
    latex: '$\\log_{a}(xy) = \\log_{a}x + \\log_{a}y$',
    minGrade: 11,
    subjects: ['Toán Học'],
  },

  // Toán Lớp 12 (Nguyên hàm, Tích phân, Tọa độ Oxyz, Xác suất có điều kiện Bayes)
  {
    id: 'math-integral',
    label: '∫ f(x)dx',
    name: 'Tích phân xác định (L12)',
    latex: '$\\int_{a}^{b} f(x)\\,dx$',
    minGrade: 12,
    subjects: ['Toán Học'],
  },
  {
    id: 'math-primitive',
    label: '∫ f(x)',
    name: 'Nguyên hàm (L12)',
    latex: '$\\int f(x)\\,dx = F(x) + C$',
    minGrade: 12,
    subjects: ['Toán Học'],
  },
  {
    id: 'math-oxyz',
    label: 'Oxyz (mp)',
    name: 'Hình học Oxyz (L12)',
    latex: '$(P): Ax + By + Cz + D = 0,\\; \\vec{n} = (A; B; C)$',
    minGrade: 12,
    subjects: ['Toán Học'],
  },
  {
    id: 'math-bayes',
    label: 'P(A|B)',
    name: 'Xác suất điều kiện Bayes (L12)',
    latex: '$P(A|B) = \\frac{P(A \\cap B)}{P(B)}$',
    minGrade: 12,
    subjects: ['Toán Học'],
  },

  // ======================== 2. VẬT LÝ ========================
  // Vật Lý 10 (Động học, Định luật Newton, Công - Động năng - Thế năng, Động lượng)
  {
    id: 'phys-kinematics',
    label: 'v² - v₀² = 2as',
    name: 'Chuyển động biến đổi đều (L10)',
    latex: '$v^2 - v_0^2 = 2as,\\; s = v_0 t + \\frac{1}{2}at^2$',
    minGrade: 10,
    subjects: ['Vật Lý'],
  },
  {
    id: 'phys-newton',
    label: 'F⃗ = ma⃗',
    name: 'Định luật II Newton (L10)',
    latex: '$\\vec{F}_{hl} = m\\vec{a}$',
    minGrade: 10,
    subjects: ['Vật Lý'],
  },
  {
    id: 'phys-energy',
    label: 'Wđ = ½mv²',
    name: 'Động năng & Cơ năng (L10)',
    latex: '$W = W_đ + W_t = \\frac{1}{2}mv^2 + mgh$',
    minGrade: 10,
    subjects: ['Vật Lý'],
  },
  {
    id: 'phys-momentum',
    label: 'p⃗ = mv⃗',
    name: 'Bảo toàn Động lượng (L10)',
    latex: '$\\vec{p}_1 + \\vec{p}_2 = \\vec{p}_1\' + \\vec{p}_2\'$',
    minGrade: 10,
    subjects: ['Vật Lý'],
  },
  // Vật Lý 11 (Dao động điều hòa, Sóng cơ, Định luật Coulomb, Định luật Ohm)
  {
    id: 'phys-shm',
    label: 'x = Acos(ωt+φ)',
    name: 'Dao động điều hòa (L11)',
    latex: '$x = A\\cos(\\omega t + \\varphi),\\; \\omega = \\sqrt{\\frac{k}{m}} = \\frac{2\\pi}{T}$',
    minGrade: 11,
    subjects: ['Vật Lý'],
  },
  {
    id: 'phys-wave',
    label: 'λ = v·T = v/f',
    name: 'Bước sóng & Giao thoa (L11)',
    latex: '$\\lambda = vT = \\frac{v}{f},\\; d_2 - d_1 = k\\lambda$',
    minGrade: 11,
    subjects: ['Vật Lý'],
  },
  {
    id: 'phys-coulomb',
    label: 'F = k|q₁q₂|/r²',
    name: 'Lực tĩnh điện Coulomb (L11)',
    latex: '$F = k\\frac{|q_1 q_2|}{\\varepsilon r^2}$',
    minGrade: 11,
    subjects: ['Vật Lý'],
  },
  {
    id: 'phys-ohm',
    label: 'I = E/(R+r)',
    name: 'Định luật Ohm toàn mạch (L11)',
    latex: '$I = \\frac{\\mathcal{E}}{R_N + r},\\; U = I\\cdot R$',
    minGrade: 11,
    subjects: ['Vật Lý'],
  },
  // Vật Lý 12 (Vật lý nhiệt, Khí lý tưởng, Từ trường - Cảm ứng điện từ, Hạt nhân)
  {
    id: 'phys-thermal',
    label: 'ΔU = A + Q',
    name: 'Nguyên lý I Nhiệt động lực học (L12)',
    latex: '$\\Delta U = A + Q,\\; Q = mc\\Delta t$',
    minGrade: 12,
    subjects: ['Vật Lý'],
  },
  {
    id: 'phys-gas',
    label: 'pV = nRT',
    name: 'Phương trình Khí lý tưởng (L12)',
    latex: '$\\frac{pV}{T} = nR = \\text{const}$',
    minGrade: 12,
    subjects: ['Vật Lý'],
  },
  {
    id: 'phys-flux',
    label: 'Φ = BScosα',
    name: 'Từ thông & Cảm ứng điện từ (L12)',
    latex: '$\\Phi = NBS\\cos\\alpha,\\; e_c = -\\frac{\\Delta \\Phi}{\\Delta t}$',
    minGrade: 12,
    subjects: ['Vật Lý'],
  },
  {
    id: 'phys-nuclear',
    label: 'ΔE = Δm·c²',
    name: 'Vật lý Hạt nhân & Phóng xạ (L12)',
    latex: '$_{Z}^{A}X,\\; \\Delta E = \\Delta m \\cdot c^2,\\; N = N_0 \\cdot 2^{-t/T}$',
    minGrade: 12,
    subjects: ['Vật Lý'],
  },

  // ======================== 3. HÓA HỌC ========================
  // Hóa Học 10 (Số mol, Cấu tạo nguyên tử, Phản ứng Oxi hóa - khử, Biến thiên Enthalpy)
  {
    id: 'chem-mol',
    label: 'n = m/M = CₘV',
    name: 'Công thức Số mol & Nồng độ (L10)',
    latex: '$n = \\frac{m}{M} = C_M \\cdot V = \\frac{V_{đkc}}{24,79}$',
    minGrade: 10,
    subjects: ['Hóa Học'],
  },
  {
    id: 'chem-arrow',
    label: 'A + B → C + D',
    name: 'Mũi tên Phản ứng hóa học (L10)',
    latex: '$\\text{Chất tham gia} \\xrightarrow{t^\\circ, xt} \\text{Sản phẩm} \\downarrow \\uparrow$',
    minGrade: 10,
    subjects: ['Hóa Học'],
  },
  {
    id: 'chem-redox',
    label: 'Fe²⁺ → Fe³⁺ + 1e',
    name: 'Quá trình Oxi hóa - Khử (L10)',
    latex: '$\\stackrel{+2}{\\text{Fe}} \\longrightarrow \\stackrel{+3}{\\text{Fe}} + 1e$',
    minGrade: 10,
    subjects: ['Hóa Học'],
  },
  {
    id: 'chem-enthalpy',
    label: 'ΔᵣH°₂₉₈',
    name: 'Biến thiên Enthalpy chuẩn (L10)',
    latex: '$\\Delta_r H^\\circ_{298} = \\sum \\Delta_f H^\\circ_{298}(\\text{sp}) - \\sum \\Delta_f H^\\circ_{298}(\\text{cđ})$',
    minGrade: 10,
    subjects: ['Hóa Học'],
  },
  // Hóa Học 11 (Cân bằng hóa học Kc, pH dung dịch, Hữu cơ Hydrocarbon - Dẫn xuất)
  {
    id: 'chem-equilibrium',
    label: '⇌ Kc',
    name: 'Hằng số Cân bằng Kc (L11)',
    latex: '$aA + bB \\rightleftharpoons cC + dD,\\; K_C = \\frac{[C]^c[D]^d}{[A]^a[B]^b}$',
    minGrade: 11,
    subjects: ['Hóa Học'],
  },
  {
    id: 'chem-ph',
    label: 'pH = -lg[H⁺]',
    name: 'Độ pH dung dịch (L11)',
    latex: '$\\text{pH} = -\\log[\\text{H}^+],\\; \\text{pH} + \\text{pOH} = 14$',
    minGrade: 11,
    subjects: ['Hóa Học'],
  },
  {
    id: 'chem-organic',
    label: 'CₙH₂ₙ₊₂O',
    name: 'Công thức phân tử Hữu cơ (L11)',
    latex: '$\\text{C}_n\\text{H}_{2n+1}\\text{OH},\\; \\text{R-CHO} \\xrightarrow{+\\text{AgNO}_3/\\text{NH}_3} 2\\text{Ag}\\downarrow$',
    minGrade: 11,
    subjects: ['Hóa Học'],
  },
  // Hóa Học 12 (Ester - Lipid, Điện phân Faraday, Thế điện cực chuẩn)
  {
    id: 'chem-ester',
    label: 'RCOOR\' + NaOH',
    name: 'Thủy phân Ester (L12)',
    latex: '$\\text{RCOOR\'} + \\text{NaOH} \\xrightarrow{t^\\circ} \\text{RCOONa} + \\text{R\'OH}$',
    minGrade: 12,
    subjects: ['Hóa Học'],
  },
  {
    id: 'chem-faraday',
    label: 'm = AIt / nF',
    name: 'Định luật Faraday Điện phân (L12)',
    latex: '$m = \\frac{A \\cdot I \\cdot t}{n \\cdot F}\\; (F = 96500)$',
    minGrade: 12,
    subjects: ['Hóa Học'],
  },
  {
    id: 'chem-potential',
    label: 'E°pin = E°(+) - E°(-)',
    name: 'Sức điện động Pin Galvani (L12)',
    latex: '$E^\\circ_{\\text{pin}} = E^\\circ_{\\text{cathode}} - E^\\circ_{\\text{anode}}$',
    minGrade: 12,
    subjects: ['Hóa Học'],
  },

  // ======================== 4. TIN HỌC ========================
  // Tin Học 10 (Biểu thức logic, Hệ nhị phân/thập lục phân, Khối lệnh Python/C++)
  {
    id: 'cs-code-inline',
    label: '`code`',
    name: 'Khối lệnh / Biến (L10)',
    latex: '`for i in range(1, n + 1):`',
    minGrade: 10,
    subjects: ['Tin Học'],
  },
  {
    id: 'cs-logic',
    label: 'AND / OR / XOR',
    name: 'Phép toán Logic mệnh đề (L10)',
    latex: '$(A \\land B) \\lor (\\neg C),\\; A \\oplus B$',
    minGrade: 10,
    subjects: ['Tin Học'],
  },
  {
    id: 'cs-binary',
    label: '1011₂ = 11₁₀',
    name: 'Hệ đếm Nhị phân - Hexa (L10)',
    latex: '$101101_2 = 1\\cdot 2^5 + 0\\cdot 2^4 + 1\\cdot 2^3 + 1\\cdot 2^2 + 0\\cdot 2^1 + 1\\cdot 2^0 = 45_{10}$',
    minGrade: 10,
    subjects: ['Tin Học'],
  },
  {
    id: 'cs-mod',
    label: 'a mod b',
    name: 'Chia lấy nguyên & lấy dư (L10)',
    latex: '$a \\bmod b = r,\\; \\lfloor a / b \\rfloor$',
    minGrade: 10,
    subjects: ['Tin Học'],
  },
  // Tin Học 11 (Độ phức tạp thuật toán Big-O, Mảng 1D/2D, Truy vấn SQL)
  {
    id: 'cs-bigo',
    label: 'O(n log n)',
    name: 'Độ phức tạp Thuật toán (L11)',
    latex: '$\\mathcal{O}(n \\log n),\\; \\mathcal{O}(n^2),\\; \\mathcal{O}(1)$',
    minGrade: 11,
    subjects: ['Tin Học'],
  },
  {
    id: 'cs-recurrence',
    label: 'dp[i] = dp[i-1] + a[i]',
    name: 'Công thức Đệ quy / Quy hoạch động (L11)',
    latex: '$F[i] = \\max(F[i - 1],\\; F[i - 2] + A[i])$',
    minGrade: 11,
    subjects: ['Tin Học'],
  },
  {
    id: 'cs-sql',
    label: 'SELECT ... JOIN',
    name: 'Truy vấn CSDL SQL (L11)',
    latex: '`SELECT hs.HoTen, diem.SoDiem FROM HocSinh hs INNER JOIN BangDiem diem ON hs.MaHS = diem.MaHS WHERE diem.SoDiem >= 8.0;`',
    minGrade: 11,
    subjects: ['Tin Học'],
  },
  // Tin Học 12 (Thẻ HTML/CSS, Đồ thị & Cây, Trí tuệ nhân tạo AI)
  {
    id: 'cs-html-css',
    label: '<div class="...">',
    name: 'Cấu trúc HTML / CSS (L12)',
    latex: '`<div class="container"><h1>Tiêu đề trang web</h1></div>`',
    minGrade: 12,
    subjects: ['Tin Học'],
  },
  {
    id: 'cs-graph',
    label: 'G = (V, E)',
    name: 'Lý thuyết Đồ thị & Cây (L12)',
    latex: '$G = (V, E),\\; |E| = |V| - 1,\\; d[v] = \\min(d[v], d[u] + w(u, v))$',
    minGrade: 12,
    subjects: ['Tin Học'],
  },

  // ======================== 5. SINH HỌC ========================
  // Sinh Học 10 (Cấu trúc ADN, Nguyên phân & Giảm phân)
  {
    id: 'bio-dna',
    label: 'N = 2A + 2G',
    name: 'Cấu trúc phân tử ADN (L10)',
    latex: '$N = 2A + 2G,\\; L = \\frac{N}{2} \\cdot 3,4\\,\\text{\\AA},\\; H = 2A + 3G$',
    minGrade: 10,
    subjects: ['Sinh Học'],
  },
  {
    id: 'bio-mitosis',
    label: '2n · (2ᵏ - 1)',
    name: 'Nguyên phân & Giảm phân (L10)',
    latex: '$\\text{Số TB con} = 2^k,\\; N_{\\text{mt}} = 2n \\cdot (2^k - 1)$',
    minGrade: 10,
    subjects: ['Sinh Học'],
  },
  // Sinh Học 11 (Trao đổi chất, Quang hợp - Hô hấp tế bào)
  {
    id: 'bio-photosynthesis',
    label: '6CO₂ + 6H₂O → C₆H₁₂O₆',
    name: 'Phương trình Quang hợp (L11)',
    latex: '$6\\text{CO}_2 + 12\\text{H}_2\\text{O} \\xrightarrow{\\text{Ánh sáng, Diệp lục}} \\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2\\uparrow + 6\\text{H}_2\\text{O}$',
    minGrade: 11,
    subjects: ['Sinh Học'],
  },
  // Sinh Học 12 (Quy luật di truyền Mendel, Quần thể Hardy-Weinberg)
  {
    id: 'bio-mendel',
    label: 'AaBb × AaBb',
    name: 'Phép lai Di truyền học (L12)',
    latex: '$P:\\; \\text{AaBb} \\times \\text{AaBb} \\longrightarrow F_1:\\; (3:1)(3:1) = 9:3:3:1$',
    minGrade: 12,
    subjects: ['Sinh Học'],
  },
  {
    id: 'bio-hardy',
    label: 'p² + 2pq + q² = 1',
    name: 'Cân bằng Hardy-Weinberg (L12)',
    latex: '$p^2(\\text{AA}) + 2pq(\\text{Aa}) + q^2(\\text{aa}) = 1\\; (p + q = 1)$',
    minGrade: 12,
    subjects: ['Sinh Học'],
  },

  // ======================== 6. TIẾNG ANH ========================
  {
    id: 'eng-tense',
    label: 'S + V(s/es) + O',
    name: 'Cấu trúc Thì (Tenses - L10)',
    latex: '`S + have/has + V3/ed + since/for + ...`',
    minGrade: 10,
    subjects: ['Tiếng Anh'],
  },
  {
    id: 'eng-passive',
    label: 'S + be + V3/ed',
    name: 'Câu Bị động (Passive Voice - L10)',
    latex: '`S + be + V3/ed + (by O)`',
    minGrade: 10,
    subjects: ['Tiếng Anh'],
  },
  {
    id: 'eng-underline',
    label: '<u>gạch chân</u>',
    name: 'Từ gạch chân phát âm / Sửa lỗi (L10)',
    latex: '<u>ed</u>',
    minGrade: 10,
    subjects: ['Tiếng Anh'],
  },
  {
    id: 'eng-conditional',
    label: 'If + S + V2/ed...',
    name: 'Câu Điều kiện & Cleft Sentences (L11)',
    latex: '`If + S + had + V3/ed, S + would have + V3/ed`',
    minGrade: 11,
    subjects: ['Tiếng Anh'],
  },
  {
    id: 'eng-inversion',
    label: 'Hardly had S + V3...',
    name: 'Đảo ngữ nâng cao (Inversion - L12)',
    latex: '`Hardly had + S + V3/ed + when + S + V2/ed`',
    minGrade: 12,
    subjects: ['Tiếng Anh'],
  },

  // ======================== 7. NGỮ VĂN / LỊCH SỬ / ĐỊA LÝ ========================
  {
    id: 'lit-quote',
    label: '“Trích dẫn”',
    name: 'Trích dẫn tác phẩm / Nhận định (L10)',
    latex: '“...” (Trích *Tên tác phẩm* - Tác giả)',
    minGrade: 10,
    subjects: ['Ngữ Văn', 'Lịch Sử', 'Địa Lý'],
  },
  {
    id: 'lit-outline',
    label: 'Luận điểm 1, 2, 3',
    name: 'Khung Dàn ý Nghị luận (L10)',
    latex: '\n- **Luận điểm 1:** Giải thích vấn đề\n- **Luận điểm 2:** Phân tích & Chứng minh\n- **Luận điểm 3:** Đánh giá & Liên hệ bản thân\n',
    minGrade: 10,
    subjects: ['Ngữ Văn', 'Lịch Sử', 'Địa Lý'],
  },
  {
    id: 'geo-formula',
    label: 'Mật độ = Dân số / S',
    name: 'Công thức Địa lý (Mật độ / Cơ cấu %)',
    latex: '$\\text{Mật độ dân số} = \\frac{\\text{Số dân (người)}}{\\text{Diện tích (km}^2\\text{)}}$',
    minGrade: 10,
    subjects: ['Địa Lý'],
  },
];

const SUBJECT_OPTIONS = [
  'Chuyện chung',
  'Toán Học',
  'Tin Học',
  'Ngữ Văn',
  'Tiếng Anh',
  'Vật Lý',
  'Hóa Học',
  'Sinh Học',
  'Lịch Sử',
  'Địa Lý',
];

const GRADE_OPTIONS = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

const SUGGESTED_TAGS = [
  'muathi',
  'chuyenlop',
  'onthivao10',
  'toan12',
  'tinhoc',
  'meohoc',
];

const QUICK_DEFAULT_LATEX: Array<{ id: string; label: string; name: string; latex: string }> = [
  { id: 'quick-frac', label: 'a/b', name: 'Phân số', latex: '$\\frac{a}{b}$' },
  { id: 'quick-sqrt', label: '√x', name: 'Căn bậc hai', latex: '$\\sqrt{x}$' },
  { id: 'quick-int', label: '∫', name: 'Tích phân', latex: '$\\int_a^b f(x)\\,dx$' },
  {
    id: 'quick-lim',
    label: 'lim',
    name: 'Giới hạn',
    latex: '$\\lim_{x \\to 0} \\frac{\\sin x}{x} = 1$',
  },
  { id: 'quick-big-o', label: 'O(n log n)', name: 'Độ phức tạp', latex: '$O(n \\log n)$' },
];

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
const MAX_IMAGES_COUNT = 4;
const MAX_TAGS_COUNT = 5;

interface AttachedImageItem {
  id: string;
  name: string;
  sizeBytes: number;
  dataUrl: string;
  file?: File;
}

async function uploadForumImageToCloud(item: AttachedImageItem): Promise<string> {
  if (item.file) {
    const uploadRes = await forumService.uploadImage(item.file);
    if (uploadRes.ok && uploadRes.url) {
      return uploadRes.url;
    }
  }
  return item.dataUrl;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function parsePendingTags(raw: string): string[] {
  return (raw || '')
    .split(/[\s,;]+/)
    .map((part) => normalizeTagToken(part))
    .filter(Boolean);
}

export function ForumAskQuestionModal({
  isOpen,
  onClose,
  onPostCreated,
  editingPost = null,
  onPostUpdated,
  defaultSubject = 'Chuyện chung',
  defaultGrade = 12,
  defaultTopic = 'CHAT',
  defaultTitle = '',
}: ForumAskQuestionModalProps) {
  const isEditMode = Boolean(editingPost);
  const [title, setTitle] = React.useState('');
  const [topic, setTopic] = React.useState<ForumTopicKey>(defaultTopic);
  const [subject, setSubject] = React.useState(defaultSubject);
  const [grade, setGrade] = React.useState<number>(defaultGrade);
  const [tags, setTags] = React.useState<string[]>([]);
  const [tagDraft, setTagDraft] = React.useState('');
  const [content, setContent] = React.useState('');
  const [showKatexBar, setShowKatexBar] = React.useState(false);
  const [images, setImages] = React.useState<AttachedImageItem[]>([]);
  const [isDraggingOver, setIsDraggingOver] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [uploadErrorMsg, setUploadErrorMsg] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const editorRef = React.useRef<LiveKatexEditorHandle | null>(null);
  const tagInputRef = React.useRef<HTMLInputElement | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setUploadErrorMsg(null);
    setTagDraft('');

    if (editingPost) {
      const detectedTopic = resolveForumPostTopic(editingPost);
      setTitle(editingPost.title || '');
      setTopic(detectedTopic);
      setSubject(
        isGeneralChatSubject(editingPost.subject)
          ? 'Chuyện chung'
          : SUBJECT_OPTIONS.includes(editingPost.subject)
            ? editingPost.subject
            : 'Chuyện chung'
      );
      setGrade(Number(editingPost.grade) || 12);
      setTags(
        Array.isArray(editingPost.tags)
          ? editingPost.tags
              .map((t) => normalizeTagToken(t) || t.trim().replace(/^#/, ''))
              .filter(Boolean)
              .slice(0, MAX_TAGS_COUNT)
          : []
      );
      setContent(editingPost.content || '');
      setShowKatexBar(detectedTopic === 'QA' || Boolean(editingPost.hasMath));
      const existingAttachments = Array.isArray(editingPost.attachments)
        ? editingPost.attachments
        : [];
      setImages(
        existingAttachments.map((url, idx) => ({
          id: `existing-img-${idx}-${url.slice(-12)}`,
          name: `Ảnh đính kèm ${idx + 1}`,
          sizeBytes: 0,
          dataUrl: url,
        }))
      );
    } else {
      const nextTopic = defaultTopic || 'CHAT';
      setTitle(defaultTitle || '');
      setTopic(nextTopic);
      setSubject(
        nextTopic === 'QA'
          ? SUBJECT_OPTIONS.includes(defaultSubject) && defaultSubject !== 'Chuyện chung'
            ? defaultSubject
            : 'Toán Học'
          : 'Chuyện chung'
      );
      setGrade(Number(defaultGrade) || 12);
      setTags(nextTopic === 'QA' ? ['hoibai'] : nextTopic === 'STRESS' ? ['muathi'] : []);
      setContent('');
      setShowKatexBar(nextTopic === 'QA');
      setImages([]);
    }
  }, [isOpen, editingPost, defaultSubject, defaultGrade, defaultTopic, defaultTitle]);

  const isChatTopic = topic === 'CHAT';

  // Thanh công thức nhanh theo môn (nếu là Chuyện chung / Tám chuyện thì hiện 5 công thức thông dụng nhất)
  const visibleToolbarItems = React.useMemo(() => {
    if (isChatTopic || subject === 'Chuyện chung') {
      return QUICK_DEFAULT_LATEX;
    }
    const effectiveGrade = Math.max(10, Number(grade || 12));
    const matched = FORUM_LATEX_TOOLBAR_ITEMS.filter(
      (item) => item.subjects.includes(subject) && item.minGrade <= effectiveGrade
    );
    return matched.length > 0 ? matched.slice(0, 10) : QUICK_DEFAULT_LATEX;
  }, [isChatTopic, subject, grade]);

  const pendingDraftTags = React.useMemo(
    () => parsePendingTags(tagDraft).filter((t) => !tags.includes(t)),
    [tagDraft, tags]
  );

  const displayedTagCount = Math.min(MAX_TAGS_COUNT, tags.length + pendingDraftTags.length);

  const addTagsFromString = React.useCallback((raw: string) => {
    const parts = parsePendingTags(raw);
    if (parts.length === 0) return;
    let hitLimit = false;
    setTags((prev) => {
      const next = [...prev];
      for (const token of parts) {
        if (next.includes(token)) continue;
        if (next.length >= MAX_TAGS_COUNT) {
          hitLimit = true;
          break;
        }
        next.push(token);
      }
      return next;
    });
    if (hitLimit) {
      toast.info(`Tối đa ${MAX_TAGS_COUNT} thẻ từ khóa mỗi bài viết.`);
    }
  }, []);

  const commitPendingTagDraft = React.useCallback(() => {
    if (!tagDraft.trim()) return;
    addTagsFromString(tagDraft);
    setTagDraft('');
  }, [tagDraft, addTagsFromString]);

  const handleTagInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',' || e.key === ' ' || e.key === ';') {
      if (tagDraft.trim()) {
        e.preventDefault();
        commitPendingTagDraft();
      } else if (e.key === ' ' || e.key === ',') {
        e.preventDefault();
      }
    } else if (e.key === 'Tab' && tagDraft.trim()) {
      commitPendingTagDraft();
    } else if (e.key === 'Backspace' && !tagDraft && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
    }
  };

  const handleTagInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (/[\s,;]/.test(val)) {
      addTagsFromString(val);
      setTagDraft('');
    } else {
      setTagDraft(val);
    }
  };

  const handleRemoveTag = (target: string) => {
    setTags((prev) => prev.filter((t) => t !== target));
  };

  const processFiles = React.useCallback(
    (fileList: FileList | File[]) => {
      setErrorMsg(null);
      setUploadErrorMsg(null);
      const filesArray = Array.from(fileList);
      if (filesArray.length === 0) return;

      if (images.length + filesArray.length > MAX_IMAGES_COUNT) {
        const msg = `Chỉ được đính kèm tối đa ${MAX_IMAGES_COUNT} ảnh.`;
        setUploadErrorMsg(msg);
        toast.error(msg);
        return;
      }

      for (const file of filesArray) {
        if (!file.type.startsWith('image/')) {
          const msg = `Tệp "${file.name}" không phải định dạng ảnh hợp lệ (JPG, PNG, WEBP).`;
          setUploadErrorMsg(msg);
          toast.error(msg);
          continue;
        }
        if (file.size > MAX_FILE_SIZE_BYTES) {
          const msg = `Ảnh "${file.name}" (${formatFileSize(file.size)}) vượt quá giới hạn 5MB.`;
          setUploadErrorMsg(msg);
          toast.error(msg);
          continue;
        }

        const reader = new FileReader();
        reader.onload = (ev) => {
          const result = ev.target?.result;
          if (typeof result === 'string') {
            setImages((prev) => [
              ...prev,
              {
                id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                name: file.name,
                sizeBytes: file.size,
                dataUrl: result,
                file,
              },
            ]);
          }
        };
        reader.readAsDataURL(file);
      }
    },
    [images.length]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processFiles(e.target.files);
      e.target.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  };

  const handleRemoveImage = (id: string) => {
    setImages((prev) => prev.filter((item) => item.id !== id));
  };

  const resetForm = () => {
    setTitle('');
    setContent('');
    setTags([]);
    setTagDraft('');
    setImages([]);
    setErrorMsg(null);
    setUploadErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setUploadErrorMsg(null);

    const authState = useAuthStore.getState();
    if (!authState.isAuthenticated || !authState.user?.id) {
      const msg = isEditMode
        ? 'Vui lòng đăng nhập để chỉnh sửa bài viết.'
        : 'Vui lòng đăng nhập để viết bài mới.';
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    const mergedTags = Array.from(
      new Set([...tags, ...parsePendingTags(tagDraft)])
    ).slice(0, MAX_TAGS_COUNT);
    if (tagDraft.trim()) {
      setTags(mergedTags);
      setTagDraft('');
    }

    if (!title.trim() || title.trim().length < 5) {
      setErrorMsg('Vui lòng nhập tiêu đề bài viết (tối thiểu 5 ký tự).');
      return;
    }

    if ((!content.trim() || content.trim().length < 10) && images.length === 0) {
      setErrorMsg('Vui lòng nhập nội dung bài viết (tối thiểu 10 ký tự) hoặc đính kèm ảnh.');
      return;
    }

    setIsSubmitting(true);

    const uploadedUrls = await Promise.all(
      images.map((imgItem) => uploadForumImageToCloud(imgItem))
    );

    const topicMeta = FORUM_TOPIC_MAP[topic];
    const effectiveSubject = isChatTopic ? 'Tám Chuyện' : subject;
    const effectiveGrade = isChatTopic ? 12 : grade;
    const finalContent =
      content.trim().length >= 10
        ? content.trim()
        : `${content.trim() || title.trim()} (đính kèm hình ảnh)`;

    const finalTags =
      mergedTags.length > 0
        ? mergedTags
        : [
            topic === 'QA'
              ? 'hoibai'
              : topic === 'STRESS'
                ? 'muathi'
                : topic === 'SHARE'
                  ? 'chiase'
                  : 'tamchuyen',
          ];

    const payload: CreateForumPostPayload = {
      title: title.trim(),
      content: finalContent,
      subject: effectiveSubject,
      grade: effectiveGrade,
      chapter_name: topicMeta.chapterValue,
      tags: finalTags,
      attachments: uploadedUrls,
    };

    if (isEditMode && editingPost) {
      const targetPostId = editingPost.id || editingPost.slug || '';
      const result = await forumService.updatePost(targetPostId, payload, editingPost);
      setIsSubmitting(false);

      if (!result.ok) {
        setErrorMsg(result.message || 'Không thể cập nhật bài viết. Vui lòng thử lại sau.');
        return;
      }

      toast.success('Đã cập nhật bài viết thành công!');
      if (result.post && onPostUpdated) {
        onPostUpdated(result.post);
      }
      resetForm();
      onClose();
      return;
    }

    const result = await forumService.createPost(payload);
    setIsSubmitting(false);

    if (!result.ok) {
      setErrorMsg(
        result.message || 'Không thể đăng bài viết lên máy chủ. Vui lòng thử lại sau.'
      );
      return;
    }

    toast.success('Đã đăng bài vào Góc Tám Chuyện!');
    if (result.post && onPostCreated) {
      onPostCreated(result.post);
    }

    resetForm();
    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="2xl"
      className="bg-white dark:bg-[#131B27] border-slate-200 dark:border-slate-800 rounded-3xl"
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#00A8CC]/12 text-[#0C7C98] dark:text-[#22C3E6] flex items-center justify-center">
            {isEditMode ? <Edit3 className="w-4 h-4" /> : <PenLine className="w-4 h-4" />}
          </div>
          <span className="text-base sm:text-lg font-extrabold text-[#1D2B3A] dark:text-[#F2EEE6] tracking-tight">
            {isEditMode ? 'Chỉnh sửa bài viết' : 'Viết bài mới vào Góc Tám Chuyện'}
          </span>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4 py-1 px-0.5 text-xs">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 flex items-start gap-2.5 font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* 1. Tiêu đề bài viết */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="forum-post-title"
              className="font-bold text-[#475569] dark:text-slate-300 text-[12.5px]"
            >
              Tiêu đề bài viết <span className="text-rose-500">*</span>
            </label>
            <span className="text-[11px] font-semibold text-[#727E8C] dark:text-slate-400 tabular-nums">
              {title.length} / 200 ký tự
            </span>
          </div>
          <input
            id="forum-post-title"
            type="text"
            required
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-[#17202E] text-[#1D2B3A] dark:text-[#F2EEE6] text-sm font-semibold focus:outline-none focus:border-[#00A8CC] focus:ring-2 focus:ring-[#00A8CC]/20 transition-all"
          />
        </div>

        {/* 2. Chủ đề (+ Môn / Khối lớp khi không phải Tám chuyện) */}
        <div
          className={cn(
            'grid gap-3',
            isChatTopic ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'
          )}
        >
          <div>
            <label
              htmlFor="forum-post-topic"
              className="block font-bold text-[#475569] dark:text-slate-300 text-[12.5px] mb-1.5"
            >
              Chủ đề <span className="text-rose-500">*</span>
            </label>
            <select
              id="forum-post-topic"
              value={topic}
              onChange={(e) => {
                const next = e.target.value as ForumTopicKey;
                setTopic(next);
                if (next === 'QA') {
                  setShowKatexBar(true);
                  if (subject === 'Chuyện chung') setSubject('Toán Học');
                }
              }}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-[#17202E] text-[#1D2B3A] dark:text-[#F2EEE6] text-[13px] font-semibold focus:outline-none focus:border-[#00A8CC] focus:ring-2 focus:ring-[#00A8CC]/20 cursor-pointer transition-all"
            >
              {FORUM_TOPICS.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.composerLabel}
                </option>
              ))}
            </select>
          </div>

          {!isChatTopic && (
            <>
              <div>
                <label
                  htmlFor="forum-post-subject"
                  className="block font-bold text-[#475569] dark:text-slate-300 text-[12.5px] mb-1.5"
                >
                  Môn / Lĩnh vực
                </label>
                <select
                  id="forum-post-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-[#17202E] text-[#1D2B3A] dark:text-[#F2EEE6] text-[13px] font-semibold focus:outline-none focus:border-[#00A8CC] focus:ring-2 focus:ring-[#00A8CC]/20 cursor-pointer transition-all"
                >
                  {SUBJECT_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="forum-post-grade"
                  className="block font-bold text-[#475569] dark:text-slate-300 text-[12.5px] mb-1.5"
                >
                  Khối lớp
                </label>
                <select
                  id="forum-post-grade"
                  value={grade}
                  onChange={(e) => setGrade(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-[#17202E] text-[#1D2B3A] dark:text-[#F2EEE6] text-[13px] font-semibold focus:outline-none focus:border-[#00A8CC] focus:ring-2 focus:ring-[#00A8CC]/20 cursor-pointer transition-all"
                >
                  {GRADE_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      Lớp {g}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
        </div>

        {/* 3. Thẻ từ khóa (#tag) tương tác chuẩn SEO */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="forum-post-tags"
              className="font-bold text-[#475569] dark:text-slate-300 text-[12.5px]"
            >
              Thẻ từ khóa (#tag) <span className="text-rose-500">*</span>
            </label>
            <span className="text-[11px] font-semibold text-[#727E8C] dark:text-slate-400 tabular-nums">
              {displayedTagCount} / {MAX_TAGS_COUNT} thẻ
            </span>
          </div>

          <div
            onClick={() => tagInputRef.current?.focus()}
            className="flex flex-wrap items-center gap-1.5 px-2.5 py-2 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-[#17202E] focus-within:border-[#00A8CC] focus-within:ring-2 focus-within:ring-[#00A8CC]/20 transition-all cursor-text"
          >
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#00A8CC]/10 dark:bg-[#22C3E6]/15 border border-[#00A8CC]/25 text-[#0C7C98] dark:text-[#67E0FA] text-xs font-bold"
              >
                <span>#{tag}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveTag(tag);
                  }}
                  aria-label={`Xóa tag ${tag}`}
                  className="opacity-70 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}

            <input
              ref={tagInputRef}
              id="forum-post-tags"
              type="text"
              value={tagDraft}
              onChange={handleTagInputChange}
              onKeyDown={handleTagInputKeyDown}
              onBlur={commitPendingTagDraft}
              placeholder={
                tags.length === 0
                  ? 'Nhập tag rồi Space / Enter (vd: #drama, #muathi)...'
                  : 'Thêm tag...'
              }
              className="flex-1 min-w-[120px] bg-transparent border-none outline-none text-[13px] text-[#1D2B3A] dark:text-[#F2EEE6] placeholder:text-[#727E8C] dark:placeholder:text-slate-500 px-1 py-0.5"
            />

            {pendingDraftTags.length > 0 && tags.length < MAX_TAGS_COUNT && (
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  commitPendingTagDraft();
                  tagInputRef.current?.focus();
                }}
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-[#00A8CC] hover:bg-[#0092B3] text-white text-[11.5px] font-bold cursor-pointer shrink-0 transition-colors"
              >
                <Plus className="w-3 h-3" />
                <span>Thêm</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            <span className="text-[11px] font-semibold text-[#727E8C] dark:text-slate-400">
              Gợi ý nhanh:
            </span>
            {SUGGESTED_TAGS.map((sug) => {
              const alreadyAdded = tags.includes(sug);
              return (
                <button
                  key={sug}
                  type="button"
                  disabled={alreadyAdded}
                  onClick={() => addTagsFromString(sug)}
                  className={cn(
                    'px-2 py-0.5 rounded-md text-[11px] font-semibold border border-dashed transition-colors cursor-pointer',
                    alreadyAdded
                      ? 'border-[#00A8CC]/30 bg-[#00A8CC]/10 text-[#0C7C98] dark:text-[#67E0FA] opacity-60 cursor-default'
                      : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131B27] text-[#727E8C] dark:text-slate-400 hover:border-[#00A8CC] hover:text-[#0C7C98] dark:hover:text-[#67E0FA]'
                  )}
                >
                  + #{sug}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Nội dung bài viết + Live Inline KaTeX Editor */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingOver(true);
          }}
          onDragLeave={() => setIsDraggingOver(false)}
          onDrop={handleDrop}
          className="space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                onClick={() => editorRef.current?.focus()}
                className="font-bold text-[#475569] dark:text-slate-300 text-[12.5px] cursor-pointer"
              >
                Nội dung <span className="text-rose-500">*</span>
              </span>

              <button
                type="button"
                onClick={() => setShowKatexBar((prev) => !prev)}
                className={cn(
                  'inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-xs font-bold transition-all cursor-pointer',
                  showKatexBar
                    ? 'border-[#00A8CC]/35 bg-[#00A8CC]/12 text-[#0C7C98] dark:text-[#67E0FA]'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#17202E] text-[#475569] dark:text-slate-300 hover:border-[#00A8CC]/45 hover:text-[#0C7C98]'
                )}
              >
                <Sigma className="w-3.5 h-3.5" />
                <span>KaTeX</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#17202E] text-[#475569] dark:text-slate-300 hover:border-[#00A8CC]/45 hover:text-[#0C7C98] dark:hover:text-[#67E0FA] text-xs font-bold transition-all cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Đính ảnh</span>
                {images.length > 0 && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[#00A8CC]/15 text-[#0C7C98] dark:text-[#67E0FA]">
                    {images.length}/{MAX_IMAGES_COUNT}
                  </span>
                )}
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                multiple
                className="hidden"
                onChange={handleFileChange}
              />
            </div>

            <span className="text-[11px] text-[#727E8C] dark:text-slate-500 hidden sm:inline">
              Hỗ trợ dán ảnh (Ctrl+V) · Kéo thả ảnh (&lt;= 5MB)
            </span>
          </div>

          {showKatexBar && (
            <div className="rounded-xl bg-[#00A8CC]/8 dark:bg-[#22C3E6]/10 border border-[#00A8CC]/25 p-2.5 space-y-2">
              <p className="text-[11.5px] font-semibold text-[#0C7C98] dark:text-[#67E0FA]">
                Bấm chèn công thức — nhấn dấu cách để hiện bản hoàn chỉnh, đưa con trỏ quay lại để sửa:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {visibleToolbarItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    title={`${item.name}: ${item.latex}`}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      editorRef.current?.insertLatex(item.latex);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-[#131B27] border border-[#00A8CC]/25 text-[#0C7C98] dark:text-[#67E0FA] hover:bg-[#00A8CC] hover:text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <span className="font-mono">{item.label}</span>
                    <span className="font-semibold opacity-80">{item.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <LiveKatexEditor
            ref={editorRef}
            value={content}
            onChange={setContent}
            onPasteImages={processFiles}
            className={cn(isDraggingOver && 'border-[#00A8CC] ring-2 ring-[#00A8CC]/25')}
          />

          {uploadErrorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2 text-xs font-semibold">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{uploadErrorMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setUploadErrorMsg(null)}
                className="p-1 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-900/50 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {images.length > 0 && (
            <div className="flex flex-wrap gap-2.5 pt-1">
              {images.map((img) => (
                <div
                  key={img.id}
                  className="relative w-24 h-18 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 shrink-0"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.dataUrl}
                    alt={img.name}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(img.id)}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-900/80 text-white flex items-center justify-center hover:bg-rose-600 transition-colors cursor-pointer"
                    title="Xóa ảnh"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="rounded-xl border-slate-300 dark:border-slate-700 text-xs font-bold"
          >
            Hủy
          </Button>
          <Button
            type="submit"
            isLoading={isSubmitting}
            leftIcon={
              isEditMode ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )
            }
            className="bg-gradient-to-br from-[#00B8DD] to-[#0092B3] hover:opacity-95 text-white font-bold rounded-xl text-xs px-5 shadow-md shadow-[#00A8CC]/25"
          >
            {isEditMode ? 'Lưu thay đổi' : 'Đăng bài ngay'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
