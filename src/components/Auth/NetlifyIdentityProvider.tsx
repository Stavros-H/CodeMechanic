'use client';

// ============================================================================
// Netlify Identity Provider
//
// Wraps the app once (root layout) and exposes auth state + actions through
// `useNetlifyIdentity()`. Replaces Clerk's provider/hooks (useAuth, useUser,
// useClerk) with the same conceptual surface so call sites stay readable.
// ============================================================================

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  IdentityUser,
  initNetlifyIdentity,
  onIdentityEvent,
  openLoginWidget,
  openSignupWidget,
  signOutWidget,
} from '@/lib/netlifyIdentity';

type IdentityContextValue = {
  /** True once the widget has initialised and the session state is known. */
  isLoaded: boolean;
  isSignedIn: boolean;
  userId: string | null;
  user: IdentityUser | null;
  openLogin: () => void;
  openSignup: () => void;
  signOut: (afterSignOut?: () => void) => void;
};

const IdentityContext = createContext<IdentityContextValue | null>(null);

export function NetlifyIdentityProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<IdentityUser | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    initNetlifyIdentity();

    const handleUser = (next: unknown) => {
      setUser((next as IdentityUser | null) ?? null);
      setIsLoaded(true);
    };

    onIdentityEvent('init', handleUser);
    onIdentityEvent('login', handleUser);
    onIdentityEvent('logout', () => handleUser(null));
    onIdentityEvent('error', () => setIsLoaded(true));
  }, []);

  const value = useMemo<IdentityContextValue>(
    () => ({
      isLoaded,
      isSignedIn: Boolean(user),
      userId: user?.id ?? null,
      user,
      openLogin: openLoginWidget,
      openSignup: openSignupWidget,
      signOut: (afterSignOut?: () => void) => {
        signOutWidget(() => {
          setUser(null);
          afterSignOut?.();
        });
      },
    }),
    [isLoaded, user]
  );

  return (
    <IdentityContext.Provider value={value}>
      {children}
    </IdentityContext.Provider>
  );
}

export function useNetlifyIdentity(): IdentityContextValue {
  const context = useContext(IdentityContext);
  if (!context) {
    throw new Error(
      'useNetlifyIdentity must be used inside <NetlifyIdentityProvider>.'
    );
  }
  return context;
}
