import type { Metadata } from 'next';
import Script from 'next/script';
import { Sora, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from '@/components/ui/sonner';
import { ChunkLoadErrorHandler } from '@/components/chunk-load-error-handler';
import AppShell from '@/components/qa/app-shell';

export const dynamic = 'force-dynamic';

const sora = Sora({ subsets: ['latin'], weight: ['300', '400', '500', '600'], variable: '--font-sans' });
const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-mono' });

export const metadata: Metadata = {
  title: 'TF1+ QA Cockpit — Dashboard unifié Data & Pub',
  description: 'Dashboard global QA et cockpit de travail TF1+ : flotte multi-devices, builds PRÉPROD, hits Data/Pub, plan de test Xray et anomalies.',
  metadataBase: new URL(process.env.NEXTAUTH_URL ?? 'http://localhost:3000'),
  manifest: '/manifest.webmanifest',
  icons: { icon: '/favicon.svg', shortcut: '/favicon.svg', apple: '/icon-192.png' },
  openGraph: {
    title: 'TF1+ QA Cockpit',
    description: 'Piloter puis agir : le dashboard unifié QA × TF1+.',
    images: ['/og-image.png'],
  },
  appleWebApp: { capable: true, title: 'TF1+ QA Cockpit' },
};

export const viewport = { themeColor: '#202023' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>

      <body className={`${sora.variable} ${mono.variable} font-sans`}>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
          <AppShell>{children}</AppShell>
          <Toaster position="bottom-right" />
          {/* IMPORTANT: Do not remove — handles chunk loading race conditions in the dev server */}
          <ChunkLoadErrorHandler />
          <Script src="https://apps.abacus.ai/chatllm/appllm-lib.js" strategy="afterInteractive" />
        </ThemeProvider>
      </body>
    </html>
  );
}
