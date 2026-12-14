'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFirebaseAuth } from '@/components/Auth/FirebaseAuthContext';

export default function SignInPage() {
  const router = useRouter();
  const { isLoaded, isSignedIn, signIn } = useFirebaseAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      router.replace('/projects');
    }
  }, [isLoaded, isSignedIn, router]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await signIn();
      router.push('/projects');
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Sign in could not be completed. Please try again.';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="auth-page-heading">
        <p className="eyebrow">CodeMechanic account</p>
        <h1>Welcome back</h1>
        <p>Sign in with Google to save projects and continue building.</p>
      </div>
      <div className="empty-state">
        {error && (
          <p className="alert alert-error" role="alert">
            {error}
          </p>
        )}
        <button
          className="btn btn-primary btn-large"
          onClick={handleGoogleSignIn}
          disabled={!isLoaded || isSubmitting}
        >
          {isSubmitting ? 'Signing in…' : 'Continue with Google'}
        </button>
      </div>
    </section>
  );
}
