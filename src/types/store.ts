export type StoreItemType = 'VOUCHER' | 'BADGE' | 'THEME' | 'OTHER' | 'FRAME';
export type StoreItemGroup = 'REAL' | 'VOUCHER' | 'VIRTUAL';

export interface VoucherCondition {
  key: string;
  label: string;
  done: boolean;
  progress?: number;
  target?: number;
}
export type ItemStatus = 'ACTIVE' | 'SOLDOUT';

export interface StoreItem {
  id: string;
  creator_id?: string | null;
  name: string;
  description: string;
  points_required: number;
  type: StoreItemType;
  image_url?: string;
  quantity_available: number;
  status: ItemStatus;
  discount_value_pct?: number;
  package_price?: number;
  slug?: string | null;
  group?: StoreItemGroup;
  /** Slug khung avatar (chỉ với type FRAME). */
  frame?: string | null;
  owned?: boolean;
  conditions?: VoucherCondition[];
  conditions_met?: boolean;
  created_at: string;
}

export interface StudentInventory {
  id: string;
  student_id: string;
  item_id: string;
  item: StoreItem;
  code?: string;
  is_used: boolean;
  acquired_at: string;
  used_at?: string | null;
}
