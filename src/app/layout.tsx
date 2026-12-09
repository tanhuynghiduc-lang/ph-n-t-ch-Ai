import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin', 'vietnamese'] });

export const metadata: Metadata = {
  title: 'Võ Thuật AI Analytics — Phân Tích Video Đòn Đánh & Chiến Thuật Khống Chế',
  description:
    'Hệ thống AI phân tích video võ thuật chuyên sâu: bóc tách đòn đánh theo mốc thời gian, thống kê hiệu suất thi đấu và đề xuất chiến thuật khống chế bằng LangGraph & Google Gemini.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="dark">
      <body className={`${inter.className} min-h-screen bg-arena-bg text-slate-100 antialiased`}>
        {children}
      </body>
    </html>
  );
}
