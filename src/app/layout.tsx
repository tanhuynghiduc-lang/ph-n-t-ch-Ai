import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Vovinam AI Analytics — Phân Tích 10 Đòn Đánh & Điểm Mạnh/Yếu',
  description:
    'Tải video Vovinam lên để AI nhận diện 10 đòn đánh phổ biến nhất theo mốc thời gian và phân tích điểm mạnh, điểm yếu của cả Bản thân và Đối thủ.',
  openGraph: {
    title: 'Vovinam AI Analytics — Phân Tích 10 Đòn Đánh & Điểm Mạnh/Yếu',
    description:
      'Ứng dụng AI chuyên biệt cho Vovinam: bóc tách 10 đòn đánh phổ biến nhất và phân tích điểm mạnh/điểm yếu của Bản thân và Đối thủ.',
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
