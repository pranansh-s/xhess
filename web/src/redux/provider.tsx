'use client';

import { useEffect, useRef } from 'react';

import UserService from '@/services/user.service';
import { onAuthStateChanged } from 'firebase/auth';
import { Provider } from 'react-redux';

import { setAccessToken } from '@/lib/utils/auth';

import { auth } from '@/lib/firebase';
import { store } from '@/redux/store';

export function Providers({ children }: { children: React.ReactNode }) {
  const lastSyncedTokenRef = useRef<string | null>(null);

  useEffect(() => {
    const authUnsubscribe = onAuthStateChanged(auth, async user => {
      if (!user || !auth.currentUser) {
        lastSyncedTokenRef.current = null;
        sessionStorage.removeItem('profile');
        return;
      }

      const token = await user.getIdToken();
      if (lastSyncedTokenRef.current !== token) {
        lastSyncedTokenRef.current = token;
        await setAccessToken(token);
      }
      UserService.refreshProfile();
    });

    return () => {
      authUnsubscribe();
    };
  }, []);

  return <Provider store={store}>{children}</Provider>;
}
