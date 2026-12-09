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
  user_id?: string | null;
  type: StoreItemType;
  name: string;
  description: string;
  points: number;
  stock: number;
  image_url?: string;
  status: ItemStatus;
  expired?: string | null;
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
  updated_at: string;
}

export interface PhysicalGiftPickupInfo {
  method: 'CAMPUS' | 'DELIVERY';
  location: string;
  phone: string;
  size?: string;
  note?: string;
  ticketCode: string;
  submittedAt: string;
}

export interface StudentInventory {
  id: string;
  student_id: string;
  item_id: string;
  type: StoreItemType;
  points: number;
  buy_at: string;
  active: boolean;
  item: StoreItem;
  code?: string;
  used_at?: string | null;
  pickup_info?: PhysicalGiftPickupInfo;
}
