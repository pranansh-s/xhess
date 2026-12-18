import type { Metadata, Viewport } from 'next';

import { frederickatheGreat, merriweatherSans } from '@/lib/fonts';

import AppShell from '@/components/layout/AppShell';

import './globals.css';

export const metadata: Metadata = {
  title: 'Xhess',
  description: 'Play real-time multiplayer chess with a sleek 3D interface, live clocks, and instant room sharing.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="bg-black">
      <body
        className={`${frederickatheGreat.variable} ${merriweatherSans.variable} relative h-screen w-screen overflow-clip antialiased`}
      >
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
