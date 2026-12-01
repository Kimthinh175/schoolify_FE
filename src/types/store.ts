export type StoreItemType = 'VOUCHER' | 'BADGE' | 'THEME' | 'OTHER';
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
  created_at: string;
  updated_at: string;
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
}
