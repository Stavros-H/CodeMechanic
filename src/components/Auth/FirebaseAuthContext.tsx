'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, logOut, signInWithGoogle } from '@/lib/firebase';
import { deriveUsername, syncUserProfile } from '@/lib/firebaseProjects';
import { useGameStore } from '@/store/useGameStore';

type AuthContextValue = {
  isLoaded: boolean;
  isSignedIn: boolean;
  userId: string | null;
  user: User | null;
  signIn: () => Promise<User | null>;
  signOut: () => Promise<void>;
};

const FirebaseAuthContext = createContext<AuthContextValue>({
  isLoaded: false,
  isSignedIn: false,
  userId: null,
  user: null,
  signIn: async () => null,
  signOut: async () => {},
});

export function FirebaseAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let resolved = false;
    const fallbackTimer = window.setTimeout(() => {
      if (!resolved) {
        setIsLoaded(true);
      }
    }, 1500);

    const unsubscribe = onAuthStateChanged(
      auth,
      (nextUser) => {
        resolved = true;
        window.clearTimeout(fallbackTimer);
        setUser(nextUser);
        setIsLoaded(true);

        const store = useGameStore.getState();
        if (nextUser) {
          store.login({
            id: nextUser.uid,
            username: deriveUsername(nextUser),
            avatar_url: nextUser.photoURL ?? undefined,
          });
          void syncUserProfile(nextUser).catch((error: unknown) => {
            console.error('Unable to sync CodeMechanic profile:', error);
          });
        } else if (store.isAuthenticated) {
          store.logout();
        }
      },
      (error) => {
        resolved = true;
        window.clearTimeout(fallbackTimer);
        console.error('Firebase Auth state listener error:', error);
        setIsLoaded(true);
      },
    );

    return () => {
      window.clearTimeout(fallbackTimer);
      unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (): Promise<User | null> => {
    const credential = await signInWithGoogle();
    return credential.user ?? null;
  }, []);

  const signOut = useCallback(async () => {
    await logOut();
  }, []);

  return (
    <FirebaseAuthContext.Provider
      value={{
        isLoaded,
        isSignedIn: Boolean(user),
        userId: user?.uid ?? null,
        user,
        signIn,
        signOut,
      }}
    >
      {children}
    </FirebaseAuthContext.Provider>
  );
}

export function useFirebaseAuth() {
  return useContext(FirebaseAuthContext);
}
