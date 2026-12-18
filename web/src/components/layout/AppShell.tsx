'use client';

import dynamic from 'next/dynamic';

import { ToastContainer } from 'react-toastify';

import { Providers } from '@/redux/provider';

const BackgroundScene = dynamic(() => import('@/components/landing/BackgroundScene'), { ssr: false });
const ProfileBubble = dynamic(() => import('@/components/profile-menu/ProfileBubble'), { ssr: false });

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <Providers>
      <ToastContainer />
      <ProfileBubble />
      {children}
      <BackgroundScene />
    </Providers>
  );
}
