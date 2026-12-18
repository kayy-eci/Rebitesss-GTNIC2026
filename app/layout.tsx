import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, Be_Vietnam_Pro } from 'next/font/google';
import { ChatbotMount } from '@/app/components/chatbot/chatbot-mount';
import { VisitorTracker } from '@/app/components/analytics/visitor-tracker';
import { Toaster } from '@/app/components/ui/toaster';

// Font utama + pendukung. preload false: next/font muat semua face,
// hemat bila dimuat saat diperlukan.
const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
  weight: ['200', '300', '400', '500', '600', '700', '800'],
  style: ['normal', 'italic'],
  preload: false,
});

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin'],
  variable: '--font-secondary',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
  style: ['normal'],
  preload: false,
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() ?? 'http://localhost:3000'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'ReBites',
  description:
    'Marketplace yang mempertemukan pelaku UMKM kuliner dengan pembeli untuk menyelamatkan makanan surplus yang masih layak konsumsi. Dari dapur UMKM, ke piring yang butuh.',
  applicationName: 'ReBites',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'ReBites',
  },
  icons: {
    icon: [{ url: '/icon.png', sizes: '192x192', type: 'image/png' }],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    title: 'ReBites - Selamatkan Makanan Surplus',
    description:
      'Marketplace makanan surplus untuk UMKM kuliner. Kurangi food waste, hemat pengeluaran.',
    type: 'website',
  },
};

// Warna bilah status saat dipasang sebagai aplikasi (PWA).
export const viewport: Viewport = {
  themeColor: '#247A4E',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

const noJsCss = `
  [style*="opacity:0"], [style*="opacity: 0"] {
    opacity: 1 !important;
    transform: none !important;
  }
  [class~="z-[200]"] {
    display: none !important;
  }
`;

const installPromptScript = `
  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    window.__rebitesInstallPrompt = event;
  });
  window.addEventListener('appinstalled', function () {
    window.__rebitesInstallPrompt = null;
  });
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="id"
      className={`${plusJakartaSans.variable} ${beVietnamPro.variable}`}
    >
      <body className="font-sans antialiased"><script dangerouslySetInnerHTML={{ __html: installPromptScript }} /><noscript><style dangerouslySetInnerHTML={{ __html: noJsCss }} /></noscript>{children}<VisitorTracker /><ChatbotMount /><Toaster /></body>
    </html>
  );
}
