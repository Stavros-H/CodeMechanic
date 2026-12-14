'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFirebaseAuth } from '@/components/Auth/FirebaseAuthContext';

export default function SignUpPage() {
  const router = useRouter();
  const { isLoaded, isSignedIn, signIn } = useFirebaseAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      router.replace('/projects');
    }
  }, [isLoaded, isSignedIn, router]);

  const handleGoogleSignUp = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await signIn();
      router.push('/projects');
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Sign up could not be completed. Please try again.';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="auth-page-heading">
        <p className="eyebrow">CodeMechanic account</p>
        <h1>Create your account</h1>
        <p>Sign up with Google to save your games and return anytime.</p>
      </div>
      <div className="empty-state">
        {error && (
          <p className="alert alert-error" role="alert">
            {error}
          </p>
        )}
        <button
          className="btn btn-primary btn-large"
          onClick={handleGoogleSignUp}
          disabled={!isLoaded || isSubmitting}
        >
          {isSubmitting ? 'Creating account…' : 'Continue with Google'}
        </button>
      </div>
    </section>
  );
}
