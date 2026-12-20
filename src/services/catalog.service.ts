import { SubscriptionPackage } from '@/types';

function getCatalogAuthHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem('schoolify-auth-storage');
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const state = parsed?.state || {};
    const token = state.token || '';
    const userId = state.user?.id || '';
    const role = state.currentRole || state.user?.role || 'STUDENT';
    return {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(userId ? { 'x-user-id': String(userId) } : {}),
      ...(role ? { 'x-user-role': String(role) } : {}),
    };
  } catch {
    return {};
  }
}

export interface OrderItem {
  id: string;
  code: string;
  user_id: string;
  buyer_name: string;
  buyer_email?: string;
  buyer_phone?: string | null;
  reference_type: 'SUBSCRIPTION' | 'COURSE';
  subscription_id?: string;
  billing_cycle?: 'MONTHLY' | 'YEARLY' | 'LIFETIME' | string;
  duration_days?: number | null;
  item_name_snapshot: string;
  item_price_snapshot: number;
  original_price?: number | null;
  voucher_code?: string | null;
  discount_pct?: number | null;
  payos_order_code?: string | null;
  status: 'PENDING' | 'PAID' | 'CANCELLED';
  payment_method: 'BANK' | 'COD';
  cancel_reason?: string | null;
  created_at: string;
  updated_at?: string | null;
  pending_payos?: PayOSLinkData | null;
}

export interface CreateOrderResult {
  order: OrderItem;
  vietQrPayload: {
    bankId: string;
    accountNo: string;
    accountName: string;
    amount: number;
    transferContent: string;
  };
}

export interface PayOSLinkData {
  isLivePayOS: boolean;
  orderCode: number;
  amount: number;
  description: string;
  accountNumber: string;
  accountName: string;
  bin: string;
  qrCode: string;
  checkoutUrl?: string | null;
  paymentLinkId?: string | null;
  status: string;
  reused?: boolean;
  error?: string | null;
}

export interface CreatePayosOrderResult {
  order: OrderItem;
  payos: PayOSLinkData;
}

export interface PayosOrderStatusResult {
  status: 'PENDING' | 'PAID' | 'CANCELLED';
  orderCode: number;
  order?: OrderItem | null;
  bonusPointsAwarded?: number;
  message?: string;
}


export interface LeaderboardEntry {
  rank: number;
  studentId: string;
  userId: string;
  fullname: string;
  email: string;
  avatarUrl?: string | null;
  schoolName?: string;
  gradeLevel: string;
  grade?: number;
  points: number;
  examPoints?: number;
  totalExams: number;
  avgScore: number;
  streakDays: number;
}

export interface MonthlyRevenueStat {
  month: string;
  monthLabel: string;
  monthNumber: number;
  practiceRevenue: number;
  courseRevenue: number;
  totalRevenue: number;
  ordersCount: number;
  submissionsCount: number;
  growthPct: number;
}

export interface SystemStats {
  totalUsers: number;
  totalStudents: number;
  totalQuestions: number;
  totalQuestionBanks?: number;
  totalSubmissions: number;
  totalPackages: number;
  totalOrders: number;
  paidOrdersCount?: number;
  pendingOrdersCount?: number;
  totalRevenue: number;
  practiceRevenue: number;
  courseRevenue: number;
  monthlyRevenueStats?: MonthlyRevenueStat[];
  recentOrders: OrderItem[];
  aiMetrics: {
    semanticCacheEntries: number;
  };
  bloomDistribution: Record<string, number>;
  subjectDistribution?: Record<string, number>;
  formatDistribution?: Record<string, number>;
  levelDistribution?: {
    primary: number;
    middle: number;
    high: number;
  };
  submissionMetrics?: {
    avgScore: number;
    passRate: number;
    under5: number;
    from5to6_9: number;
    from7to8_4: number;
    from8_5to10: number;
  };
  recentSubmissions: any[];
  recentUsers?: {
    id: string;
    fullname: string;
    email: string;
    role: string;
    status: boolean;
    gradeLevel?: string | null;
    examPoints?: number | null;
    created_at: string;
  }[];
  topStudents?: LeaderboardEntry[];
  recentPointLogs?: any[];
}

export interface MyOrdersResponse {
  items: OrderItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  counts: {
    ALL: number;
    PAID: number;
    PENDING: number;
    CANCELLED: number;
  };
  summary: {
    totalSpent: number;
    totalSaved: number;
    paidCount: number;
    pendingCount: number;
  };
}

export const catalogService = {
  /** Lấy danh sách gói cước từ PostgreSQL (`GET /api/v1/catalog/packages`) */
  async getPackages(): Promise<SubscriptionPackage[]> {
    try {
      const res = await fetch('/api/v1/catalog/packages', {
        method: 'GET',
        cache: 'no-store',
      });
      if (!res.ok) return [];
      const json = await res.json();
      return Array.isArray(json?.data) ? json.data : [];
    } catch (err) {
      console.warn('[catalogService.getPackages] Failed:', err);
      return [];
    }
  },

  /** Tạo gói đăng ký mới trên PostgreSQL (`POST /api/v1/catalog/packages`) */
  async createPackage(payload: Partial<SubscriptionPackage>): Promise<SubscriptionPackage | null> {
    try {
      const res = await fetch('/api/v1/catalog/packages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json?.data || null;
    } catch (err) {
      console.warn('[catalogService.createPackage] Failed:', err);
      return null;
    }
  },

  /** Cập nhật gói đăng ký trên PostgreSQL (`PATCH /api/v1/catalog/packages/:id`) */
  async updatePackage(
    id: string,
    payload: Partial<SubscriptionPackage>
  ): Promise<SubscriptionPackage | null> {
    try {
      const res = await fetch(`/api/v1/catalog/packages/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json?.data || null;
    } catch (err) {
      console.warn('[catalogService.updatePackage] Failed:', err);
      return null;
    }
  },

  /** Xóa gói đăng ký trên PostgreSQL (`DELETE /api/v1/catalog/packages/:id`) */
  async deletePackage(id: string): Promise<{ ok: boolean; message?: string }> {
    try {
      const res = await fetch(`/api/v1/catalog/packages/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        return {
          ok: false,
          message:
            (Array.isArray(json?.message) ? json.message[0] : json?.message) ||
            'Không thể xóa gói đăng ký.',
        };
      }
      return { ok: true, message: json?.message };
    } catch (err) {
      console.warn('[catalogService.deletePackage] Failed:', err);
      return { ok: false, message: 'Không thể kết nối máy chủ để xóa gói.' };
    }
  },

  /** Tạo đơn hàng mua gói & sinh mã VietQR (`POST /api/v1/catalog/orders`) */
  async createOrder(payload: {
    userId?: string;
    email?: string;
    packageId?: string;
    packageName?: string;
    amount?: number;
    billingCycle?: string;
  }): Promise<CreateOrderResult | null> {
    try {
      const res = await fetch('/api/v1/catalog/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json?.data || null;
    } catch (err) {
      console.warn('[catalogService.createOrder] Failed:', err);
      return null;
    }
  },

  /** Xác nhận thanh toán VietQR & kích hoạt gói (`PATCH /api/v1/catalog/orders/:id/pay`) */
  async confirmOrderPayment(orderId: string): Promise<{
    order: OrderItem;
    bonusPointsAwarded: number;
  } | null> {
    try {
      const res = await fetch(`/api/v1/catalog/orders/${encodeURIComponent(orderId)}/pay`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json?.data || null;
    } catch (err) {
      console.warn('[catalogService.confirmOrderPayment] Failed:', err);
      return null;
    }
  },

  /** Hủy đơn hàng & lưu lý do hủy (`PATCH /api/v1/catalog/orders/:id/cancel`) */
  async cancelOrder(
    orderId: string,
    reason?: string
  ): Promise<{ order: OrderItem } | null> {
    try {
      const res = await fetch(`/api/v1/catalog/orders/${encodeURIComponent(orderId)}/cancel`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json?.data || null;
    } catch (err) {
      console.warn('[catalogService.cancelOrder] Failed:', err);
      return null;
    }
  },

  /** Tạo link thanh toán PayOS VietQR (`POST /api/v1/catalog/payos/create-payment-link`) */
  async createPayosPaymentLink(payload: {
    userId?: string;
    email?: string;
    packageId?: string;
    packageName?: string;
    amount?: number;
    billingCycle?: string;
    /** Mã voucher nhận từ Cửa hàng đổi quà (chỉ gói tháng 50K / 100K) */
    voucherCode?: string;
    cancelUrl?: string;
    returnUrl?: string;
  }): Promise<CreatePayosOrderResult | null> {
    try {
      const res = await fetch('/api/v1/catalog/payos/create-payment-link', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json?.data || null;
    } catch (err) {
      console.warn('[catalogService.createPayosPaymentLink] Failed:', err);
      return null;
    }
  },

  /** Kiểm tra voucher ở ô nhập mã trang gói đăng ký (`POST /api/v1/catalog/vouchers/validate`) */
  async validateVoucher(
    code: string,
    packagePrice: number
  ): Promise<{
    ok: boolean;
    message?: string;
    data?: { code: string; name: string; discountPct: number; originalPrice: number; finalPrice: number };
  }> {
    try {
      const res = await fetch('/api/v1/catalog/vouchers/validate', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, packagePrice }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = Array.isArray(json?.message) ? json.message.join(', ') : json?.message;
        return { ok: false, message: msg || 'Voucher không hợp lệ' };
      }
      return { ok: true, data: json?.data };
    } catch {
      return { ok: false, message: 'Không thể kết nối máy chủ' };
    }
  },

  /** Kiểm tra trạng thái thanh toán PayOS real-time (`GET /api/v1/catalog/payos/order-status/:orderCode`) */
  async getPayosOrderStatus(orderCode: number): Promise<PayosOrderStatusResult | null> {
    try {
      const res = await fetch(`/api/v1/catalog/payos/order-status/${encodeURIComponent(orderCode)}`, {
        method: 'GET',
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json?.data || null;
    } catch (err) {
      console.warn('[catalogService.getPayosOrderStatus] Failed:', err);
      return null;
    }
  },


  /** Lấy danh sách đơn hàng của chính user đang đăng nhập (`GET /api/v1/catalog/orders/me`) */
  async getMyOrders(params?: {
    page?: number;
    limit?: number;
    status?: 'ALL' | 'PAID' | 'PENDING' | 'CANCELLED';
    search?: string;
    fromDate?: string;
    toDate?: string;
    packageType?: 'ALL' | 'VIP' | 'PRO';
  }): Promise<MyOrdersResponse> {
    const fallback: MyOrdersResponse = {
      items: [],
      pagination: { page: params?.page || 1, limit: params?.limit || 10, total: 0, totalPages: 1 },
      counts: { ALL: 0, PAID: 0, PENDING: 0, CANCELLED: 0 },
      summary: { totalSpent: 0, totalSaved: 0, paidCount: 0, pendingCount: 0 },
    };
    try {
      const qs = new URLSearchParams();
      if (params?.page) qs.set('page', String(params.page));
      if (params?.limit) qs.set('limit', String(params.limit));
      if (params?.status && params.status !== 'ALL') qs.set('status', params.status);
      if (params?.search?.trim()) qs.set('search', params.search.trim());
      if (params?.fromDate?.trim()) qs.set('fromDate', params.fromDate.trim());
      if (params?.toDate?.trim()) qs.set('toDate', params.toDate.trim());
      if (params?.packageType && params.packageType !== 'ALL') {
        qs.set('packageType', params.packageType);
      }
      const queryStr = qs.toString();

      const res = await fetch(`/api/v1/catalog/orders/me${queryStr ? `?${queryStr}` : ''}`, {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) return fallback;
      const json = await res.json();
      const data = json?.data;
      if (data && Array.isArray(data.items)) {
        return {
          items: data.items,
          pagination: data.pagination || fallback.pagination,
          counts: data.counts || fallback.counts,
          summary: data.summary || fallback.summary,
        };
      }
      if (Array.isArray(data)) {
        const paidList = data.filter((o: OrderItem) => o.status === 'PAID');
        return {
          items: data,
          pagination: { page: 1, limit: data.length || 10, total: data.length, totalPages: 1 },
          counts: {
            ALL: data.length,
            PAID: paidList.length,
            PENDING: data.filter((o: OrderItem) => o.status === 'PENDING').length,
            CANCELLED: data.filter((o: OrderItem) => o.status === 'CANCELLED').length,
          },
          summary: {
            totalSpent: paidList.reduce((acc, o) => acc + Number(o.item_price_snapshot || 0), 0),
            totalSaved: 0,
            paidCount: paidList.length,
            pendingCount: data.filter((o: OrderItem) => o.status === 'PENDING').length,
          },
        };
      }
      return fallback;
    } catch (err) {
      console.warn('[catalogService.getMyOrders] Failed:', err);
      return fallback;
    }
  },

  /** Lấy danh sách đơn hàng từ PostgreSQL (`GET /api/v1/catalog/orders`) */
  async getOrders(): Promise<OrderItem[]> {
    try {
      const res = await fetch('/api/v1/catalog/orders', {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) return [];
      const json = await res.json();
      return Array.isArray(json?.data) ? json.data : [];
    } catch (err) {
      console.warn('[catalogService.getOrders] Failed:', err);
      return [];
    }
  },

  /** Lấy bảng xếp hạng học sinh từ PostgreSQL (`GET /api/v1/catalog/leaderboard`) */
  async getLeaderboard(params?: {
    timeframe?: string;
    grade?: string;
    subject?: string;
    search?: string;
  }): Promise<LeaderboardEntry[]> {
    try {
      const qs = new URLSearchParams();
      if (params?.timeframe) qs.set('timeframe', params.timeframe);
      if (params?.grade && params.grade !== 'ALL') qs.set('grade', params.grade);
      if (params?.subject && params.subject !== 'ALL') qs.set('subject', params.subject);
      if (params?.search?.trim()) qs.set('search', params.search.trim());
      const queryStr = qs.toString() ? `?${qs.toString()}` : '';

      const res = await fetch(`/api/v1/catalog/leaderboard${queryStr}`, {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) return [];
      const json = await res.json().catch(() => null);
      return Array.isArray(json?.data) ? json.data : [];
    } catch (err) {
      console.warn('[catalogService.getLeaderboard] Failed:', err);
      return [];
    }
  },

  /** Lấy danh sách mùa giải BXH từ PostgreSQL (`GET /api/v1/catalog/seasons`) */
  async getSeasons(): Promise<any[]> {
    try {
      const res = await fetch('/api/v1/catalog/seasons', {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) return [];
      const json = await res.json();
      return Array.isArray(json?.data) ? json.data : [];
    } catch (err) {
      console.warn('[catalogService.getSeasons] Failed:', err);
      return [];
    }
  },

  /** Tạo mùa giải BXH mới (`POST /api/v1/catalog/seasons`) */
  async createSeason(payload: any): Promise<any | null> {
    const res = await fetch('/api/v1/catalog/seasons', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.message || 'Không thể tạo mùa giải mới');
    return json?.data || null;
  },

  /** Đóng băng / Mở khóa BXH mùa giải (`POST /api/v1/catalog/seasons/:id/freeze`) */
  async toggleSeasonFreeze(id: string): Promise<any | null> {
    const res = await fetch(`/api/v1/catalog/seasons/${encodeURIComponent(id)}/freeze`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.message || 'Không thể thay đổi trạng thái đóng băng');
    return json?.data || null;
  },

  /** Phát thưởng Ngọc Tri Thức cuối mùa giải (`POST /api/v1/catalog/seasons/:id/distribute`) */
  async distributeSeasonRewards(id: string): Promise<any | null> {
    const res = await fetch(`/api/v1/catalog/seasons/${encodeURIComponent(id)}/distribute`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.message || 'Không thể phát thưởng mùa giải');
    return json?.data || null;
  },

  /** Lịch sử phát thưởng mùa giải (`GET /api/v1/catalog/seasons/distribution-logs`) */
  async getDistributionLogs(): Promise<any[]> {
    try {
      const res = await fetch('/api/v1/catalog/seasons/distribution-logs', {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) return [];
      const json = await res.json();
      return Array.isArray(json?.data) ? json.data : [];
    } catch (err) {
      console.warn('[catalogService.getDistributionLogs] Failed:', err);
      return [];
    }
  },

  /** Lấy thống kê toàn hệ thống từ PostgreSQL (`GET /api/v1/catalog/stats`) */
  async getSystemStats(): Promise<SystemStats | null> {
    try {
      const res = await fetch('/api/v1/catalog/stats', {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json?.data || null;
    } catch (err) {
      console.warn('[catalogService.getSystemStats] Failed:', err);
      return null;
    }
  },

  /** Lấy danh sách vật phẩm Cửa hàng Đổi quà từ PostgreSQL (`GET /api/v1/catalog/store-items`) */
  async getStoreItems(personalized = false): Promise<any[]> {
    try {
      // Đã đăng nhập: lấy bản kèm trạng thái sở hữu + điều kiện voucher; lỗi/401 thì rơi về bản công khai
      if (personalized) {
        const me = await fetch('/api/v1/catalog/store-items/me', {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
        }).catch(() => null);
        if (me?.ok) {
          const meJson = await me.json();
          if (Array.isArray(meJson?.data)) return meJson.data;
        }
      }
      const res = await fetch('/api/v1/catalog/store-items', {
        method: 'GET',
        cache: 'no-store',
      });
      if (!res.ok) return [];
      const json = await res.json();
      return Array.isArray(json?.data) ? json.data : [];
    } catch (err) {
      console.warn('[catalogService.getStoreItems] Failed:', err);
      return [];
    }
  },

  /** Đổi quà bằng Ngọc Tri Thức (`POST /api/v1/catalog/store-items/:id/redeem`) */
  async redeemStoreItem(itemId: string, userId?: string): Promise<any> {
    const authHeaders = getCatalogAuthHeaders();
    const effectiveUserId = userId || authHeaders['x-user-id'] || undefined;
    const res = await fetch(`/api/v1/catalog/store-items/${encodeURIComponent(itemId)}/redeem`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ userId: effectiveUserId }),
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, ...json };
  },

  /** Tạo mới vật phẩm Cửa hàng (`POST /api/v1/catalog/store-items`) */
  async createStoreItem(payload: Record<string, any>): Promise<any> {
    const res = await fetch('/api/v1/catalog/store-items', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...getCatalogAuthHeaders() },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json?.message || 'Không thể tạo vật phẩm');
    }
    return json?.data ?? json;
  },

  /** Cập nhật vật phẩm Cửa hàng (`PATCH /api/v1/catalog/store-items/:id`) */
  async updateStoreItem(id: string, payload: Record<string, any>): Promise<any> {
    const res = await fetch(`/api/v1/catalog/store-items/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...getCatalogAuthHeaders() },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json?.message || 'Không thể cập nhật vật phẩm');
    }
    return json?.data ?? json;
  },

  /** Xóa vật phẩm Cửa hàng (`DELETE /api/v1/catalog/store-items/:id`) */
  async deleteStoreItem(id: string): Promise<boolean> {
    const res = await fetch(`/api/v1/catalog/store-items/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: { ...getCatalogAuthHeaders() },
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      throw new Error(json?.message || 'Không thể xóa vật phẩm');
    }
    return true;
  },

  /** Trang bị / gỡ khung avatar đã sở hữu (`POST /api/v1/catalog/inventory/equip-frame`), frame = null để gỡ */
  async equipAvatarFrame(frame: string | null): Promise<{ ok: boolean; message?: string; equippedAvatarFrame: string | null }> {
    try {
      const res = await fetch('/api/v1/catalog/inventory/equip-frame', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ frame }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, message: json?.message, equippedAvatarFrame: null };
      return { ok: true, message: json?.message, equippedAvatarFrame: json?.data?.equippedAvatarFrame ?? null };
    } catch {
      return { ok: false, message: 'Không thể kết nối máy chủ', equippedAvatarFrame: null };
    }
  },

  /** Lấy danh sách quà trong Túi đồ học sinh từ PostgreSQL (`GET /api/v1/catalog/inventory`) */
  async getInventory(userId?: string): Promise<any[]> {
    try {
      const authHeaders = getCatalogAuthHeaders();
      const effectiveUserId = userId || authHeaders['x-user-id'] || '';
      const q = effectiveUserId ? `?userId=${encodeURIComponent(effectiveUserId)}` : '';
      const res = await fetch(`/api/v1/catalog/inventory${q}`, {
        method: 'GET',
        headers: authHeaders,
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) return [];
      const json = await res.json();
      return Array.isArray(json?.data) ? json.data : [];
    } catch (err) {
      console.warn('[catalogService.getInventory] Failed:', err);
      return [];
    }
  },

  /** Ghi nhận lượt truy cập trang web vào PostgreSQL (`POST /api/v1/catalog/analytics/visit`) */
  async recordWebVisit(payload: {
    path: string;
    pageTitle?: string;
    userId?: string | null;
    userRole?: string;
    sessionId?: string;
    deviceType?: string;
    screenResolution?: string;
    timezone?: string;
    language?: string;
    platform?: string;
    referrer?: string;
    userAgent?: string;
  }): Promise<boolean> {
    try {
      const res = await fetch('/api/v1/catalog/analytics/visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  /** Lấy dữ liệu Thống kê Hành vi & Toàn diện Web từ PostgreSQL (`GET /api/v1/catalog/analytics/behavior`) */
  async getBehaviorAnalytics(): Promise<BehaviorAnalyticsData | null> {
    try {
      const res = await fetch('/api/v1/catalog/analytics/behavior', {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json?.data || null;
    } catch (err) {
      console.warn('[catalogService.getBehaviorAnalytics] Failed:', err);
      return null;
    }
  },
};

export interface BehaviorAnalyticsData {
  generatedAt: string;
  trackingSince?: string;
  webTraffic: {
    totalVisits: number;
    todayVisits: number;
    last7DaysVisits: number;
    uniqueVisitors: number;
    loggedInVisits: number;
    guestVisits: number;
    deviceBreakdown: {
      desktop: number;
      mobile: number;
      tablet: number;
      bot?: number;
    };
    byDeviceType?: Array<{
      type: string;
      label: string;
      visits: number;
      uniqueVisitors: number;
      percentage: number;
    }>;
    byOs?: Array<{
      name: string;
      visits: number;
      uniqueVisitors: number;
      percentage: number;
    }>;
    byBrowser?: Array<{
      name: string;
      visits: number;
      uniqueVisitors: number;
      percentage: number;
    }>;
    byLocation?: Array<{
      locationKey: string;
      city: string;
      region: string | null;
      country: string;
      countryCode: string;
      visits: number;
      uniqueVisitors: number;
      percentage: number;
    }>;
    byCountry?: Array<{
      country: string;
      countryCode: string;
      visits: number;
      uniqueVisitors: number;
      percentage: number;
    }>;
    recentVisits?: Array<{
      id: string;
      path: string;
      pageTitle: string;
      sessionId: string;
      userRole: string;
      userName: string | null;
      deviceType: string;
      osName: string;
      browserName: string;
      deviceModel: string;
      screenResolution: string | null;
      ipAddress: string | null;
      locationLabel: string;
      cityName: string;
      countryName: string;
      countryCode: string;
      ispName: string | null;
      timezone: string | null;
      createdAt: string;
    }>;
    topPages: Array<{
      path: string;
      pageTitle: string;
      visits: number;
      uniqueVisitors: number;
      percentage: number;
    }>;
    dailyTrend: Array<{
      date: string;
      label: string;
      visits: number;
      uniqueVisitors: number;
      examsCreated: number;
    }>;
  };
  studentExams: {
    totalCreated: number;
    completedCount: number;
    abandonedOrBlankCount: number;
    abandonedBreakdown: {
      zeroAnswersCount: number;
      under3AnswersCount: number;
    };
    completionRate: number;
    abandonRate: number;
    avgCompletedScore: number;
    completedOverview: {
      aboveOrEqual5Count: number;
      under5Count: number;
    };
    scoreDistribution: {
      under5: { label: string; range: string; count: number; percentage: number };
      from5to6_5: { label: string; range: string; count: number; percentage: number };
      from6_5to8_5: { label: string; range: string; count: number; percentage: number };
      from8_5to10: { label: string; range: string; count: number; percentage: number };
    };
    recentAttempts: Array<{
      id: string;
      attemptToken: string | null;
      studentName: string;
      studentEmail: string;
      grade: number;
      examTitle: string;
      subjectSlug: string;
      subjectName: string;
      level: string;
      answeredCount: number;
      totalQuestions: number;
      completionStatus: 'COMPLETED' | 'BLANK_0' | 'UNDER_3';
      completionLabel: string;
      score: number;
      scoreBucket: string;
      timeSpentSeconds: number;
      createdAt: string;
    }>;
  };
  questionBank: {
    totalQuestions: number;
    totalQuestionBanks: number;
    totalSubjects: number;
    bySubject: Array<{
      slug: string;
      name: string;
      color: string;
      group: string;
      count: number;
      percentage: number;
      byBloom: Record<string, number>;
      byFormat: Record<string, number>;
    }>;
    byGrade: Array<{
      grade: number;
      count: number;
    }>;
  };
  packageSales: {
    totalSold: number;
    totalRevenue: number;
    totalPendingOrders: number;
    package1: {
      code: string;
      label: string;
      shortName: string;
      unitPrice: number;
      soldCount: number;
      paidOrdersCount: number;
      pendingOrdersCount: number;
      activeSubscribersCount: number;
      revenue: number;
      buyers: string[];
    };
    package2: {
      code: string;
      label: string;
      shortName: string;
      unitPrice: number;
      soldCount: number;
      paidOrdersCount: number;
      pendingOrdersCount: number;
      activeSubscribersCount: number;
      revenue: number;
      buyers: string[];
    };
    recentSubscriptionOrders: Array<{
      id: string;
      buyerName: string;
      buyerEmail: string;
      packageCode: string;
      packageLabel: string;
      amount: number;
      status: string;
      createdAt: string;
    }>;
  };
  platformEverything: {
    users: {
      totalUsers: number;
      studentsCount: number;
      grade12Count?: number;
      grade11Count?: number;
      grade10Count?: number;
      otherGradesCount?: number;
      incompleteProfileCount?: number;
      adminsCount: number;
    };
    contentAndCourses: {
      totalQuestionBanks: number;
      totalQuestions: number;
    };
    pointsAndEconomy: {
      totalTiaSangInCirculation: number;
      totalDiamondsInCirculation: number;
      totalExamStartsLogged: number;
      totalCheckins: number;
      totalRewardsGranted: number;
      totalPenalties: number;
      storeRedemptionsCount: number;
    };
    aiAndAdaptiveLearning: {
      totalAiChatSessions: number;
      totalAiChatMessages: number;
      totalAiTokens?: number;
      totalDrill3Sessions: number;
      usedAiExampleCount: number;
      topicMasteriesCount: number;
      roadmapStepsCount: number;
      spiritBreakdown: {
        highGrit: number;
        moderateInitiative: number;
        lowPatience: number;
        avoidanceSkipped: number;
      };
      recentDrillBehaviors: Array<{
        id: string;
        studentName: string;
        subject: string;
        grade: number;
        topicTag: string;
        completedTurns: number;
        totalTurns: number;
        correctTurns: number;
        usedAiExample: boolean;
        totalTokens?: number;
        spiritTag: string;
        spiritLabel: string;
        intelligenceLabel: string;
        timeSeconds: number;
        createdAt: string;
      }>;
    };
  };
}

