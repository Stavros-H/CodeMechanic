'use client';

// ============================================================================
// Identity Profile Sync
//
// Replaces ClerkProfileSync: mirrors the signed-in Netlify Identity user into
// the Zustand store (guest vs signed-in state) and upserts the database
// profile through /api/profile. Runs once per signed-in user.
// ============================================================================

import { useEffect, useRef } from 'react';
import { useNetlifyIdentity } from '@/components/Auth/NetlifyIdentityProvider';
import { useGameStore } from '@/store/useGameStore';
import { fetchWithAuth } from '@/lib/apiClient';

export function IdentityProfileSync() {
  const { isLoaded, isSignedIn, user } = useNetlifyIdentity();
  const login = useGameStore((state) => state.login);
  const logout = useGameStore((state) => state.logout);
  const syncedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isLoaded) return;

    if (!isSignedIn || !user) {
      syncedUserIdRef.current = null;
      if (useGameStore.getState().isAuthenticated) logout();
      return;
    }

    const email = user.email ?? '';
    const username = (
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      email.split('@')[0] ||
      user.id ||
      'Player'
    ).slice(0, 50);
    const avatarUrl = user.user_metadata?.avatar_url || undefined;

    login({
      id: user.id,
      username,
      avatar_url: avatarUrl,
    });

    // Upsert the server profile once per user session.
    if (syncedUserIdRef.current === user.id) return;
    syncedUserIdRef.current = user.id;

    void fetchWithAuth('/api/profile', { method: 'POST' })
      .then(async (response) => {
        if (!response.ok) {
          const result = await response.json().catch(() => null);
          console.error(
            'Unable to sync the CodeMechanic profile.',
            result?.error ?? response.statusText
          );
          syncedUserIdRef.current = null;
        }
      })
      .catch((error: unknown) => {
        syncedUserIdRef.current = null;
        console.error('Unable to reach the CodeMechanic profile service.', error);
      });
  }, [isLoaded, isSignedIn, user, login, logout]);

  return null;
}
