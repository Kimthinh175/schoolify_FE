import * as React from 'react';
import { Grade12TrackHub } from '@/components/features/student/practice/Grade12TrackHub';

export const metadata = {
  title: 'Ôn Tập & Luyện Thi Tốt Nghiệp THPT 12 (Chuẩn 2025) | Schoolify',
  description:
    'Phân hệ độc lập ôn tập chuyên đề tốt nghiệp 12 theo 3 dạng thức và luyện đề thi thử Tốt nghiệp THPT chuẩn Bộ GD&ĐT 2025.',
};

export default function TotNghiepThpt12Page() {
  return <Grade12TrackHub hubType="GRADUATION" initialTab="practice" />;
}
