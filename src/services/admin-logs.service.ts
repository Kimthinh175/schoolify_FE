export interface AdminLogItem {
  id: string;
  admin_id?: string | null;
  admin_email: string;
  admin_name: string;
  action: string;
  module: string;
  method: string;
  path: string;
  target_type?: string | null;
  target_id?: string | null;
  status_code: number;
  summary: string;
  details?: Record<string, any> | null;
  ip_address?: string | null;
  user_agent?: string | null;
  duration_ms?: number | null;
  created_at: string;
}

export interface AdminLogAdminOption {
  admin_id?: string | null;
  admin_email: string;
  admin_name: string;
}

export interface AdminLogsSummary {
  totalLogs: number;
  todayLogs: number;
  activeAdminsCount: number;
  failedActionsCount: number;
  moduleBreakdown: Array<{ module: string; count: number }>;
  distinctAdmins: AdminLogAdminOption[];
}

export interface AdminLogsResponse {
  summary: AdminLogsSummary;
  items: AdminLogItem[];
  pagination: {
    totalItems: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  if (typeof window === 'undefined') return headers;
  try {
    const raw = window.localStorage.getItem('schoolify-auth-storage');
    if (!raw) return headers;
    const parsed = JSON.parse(raw);
    const token = parsed?.state?.token;
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  } catch {}
  return headers;
}

export const adminLogsService = {
  async getLogs(params?: {
    page?: number;
    limit?: number;
    search?: string;
    module?: string;
    action?: string;
    adminId?: string;
    statusGroup?: 'ALL' | 'SUCCESS' | 'ERROR';
    from?: string;
    to?: string;
  }): Promise<AdminLogsResponse> {
    const qs = new URLSearchParams();
    qs.set('page', String(params?.page || 1));
    qs.set('limit', String(params?.limit || 15));
    if (params?.search) qs.set('search', params.search);
    if (params?.module && params.module !== 'ALL') qs.set('module', params.module);
    if (params?.action && params.action !== 'ALL') qs.set('action', params.action);
    if (params?.adminId && params.adminId !== 'ALL') qs.set('adminId', params.adminId);
    if (params?.statusGroup && params.statusGroup !== 'ALL') {
      qs.set('statusGroup', params.statusGroup);
    }
    if (params?.from) qs.set('from', params.from);
    if (params?.to) qs.set('to', params.to);

    const res = await fetch(`/api/v1/admin/logs?${qs.toString()}`, {
      method: 'GET',
      headers: getAuthHeaders(),
      credentials: 'include',
      cache: 'no-store',
    });

    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.success) {
      const msg = Array.isArray(json?.message)
        ? json.message.join(', ')
        : json?.message || `Không thể tải nhật ký Admin (HTTP ${res.status})`;
      throw new Error(msg);
    }

    return {
      summary: json.summary || {
        totalLogs: 0,
        todayLogs: 0,
        activeAdminsCount: 0,
        failedActionsCount: 0,
        moduleBreakdown: [],
        distinctAdmins: [],
      },
      items: Array.isArray(json.items) ? json.items : [],
      pagination: json.pagination || {
        totalItems: 0,
        page: 1,
        limit: 15,
        totalPages: 1,
      },
    };
  },
};
