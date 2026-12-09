import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Taekwondo AI Analytics — Phân Tích Đòn Đánh Taekwondo Bằng AI',
  description:
    'Tải video Taekwondo lên để AI tự động nhận diện và bóc tách từng đòn đánh theo mốc thời gian (chế độ Phân tích nhanh & Phân tích sâu).',
  openGraph: {
    title: 'Taekwondo AI Analytics — Phân Tích Đòn Đánh Taekwondo Bằng AI',
    description:
      'Ứng dụng AI nhận diện đòn đánh Taekwondo theo mốc thời gian với chế độ Phân tích nhanh & Phân tích sâu.',
    type: 'website',
    locale: 'vi_VN',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="dark">
      <body className="min-h-screen bg-arena-bg font-sans text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
