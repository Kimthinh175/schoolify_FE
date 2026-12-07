import * as React from 'react';
import { Grade12TrackHub } from '@/components/features/student/practice/Grade12TrackHub';

export const metadata = {
  title: 'Đánh Giá Năng Lực 12 (Ôn Luyện & Bài Test ĐGNL) | Schoolify',
  description:
    'Phân hệ độc lập ôn luyện Đánh giá năng lực 12 và làm bài test ĐGNL chuẩn phân hóa Bloom Lớp 12.',
};

export default function DanhGiaNangLuc12Page() {
  return <Grade12TrackHub hubType="DGNL" initialTab="practice" />;
}
