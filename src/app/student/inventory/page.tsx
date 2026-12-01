'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { RewardsPageSkeleton } from '@/components/skeletons/page-skeletons';

/**
 * Đường dẫn `/student/inventory` tự động chuyển hướng sang tab Túi Đồ
 * trong trang gộp Cửa Hàng & Túi Đồ (`/student/rewards?tab=INVENTORY`).
 */
export default function StudentInventoryRedirectPage() {
  const router = useRouter();

  React.useEffect(() => {
    router.replace('/student/rewards?tab=INVENTORY');
  }, [router]);

  return <RewardsPageSkeleton />;
}
