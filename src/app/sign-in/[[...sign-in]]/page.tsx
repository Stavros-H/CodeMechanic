'use client';

// ============================================================================
// View: Sign In
//
// Opens the Netlify Identity widget's login overlay. The widget handles the
// full flow (email/password, confirmation, password recovery); signed-in
// users are redirected to /projects.
// ============================================================================

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useNetlifyIdentity } from '@/components/Auth/NetlifyIdentityProvider';
import { openLoginWidget } from '@/lib/netlifyIdentity';

export default function SignInPage() {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useNetlifyIdentity();

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      router.replace('/projects');
    }
  }, [isLoaded, isSignedIn, router]);

  return (
    <section className="auth-page">
      <div className="auth-page-heading">
        <p className="eyebrow">CodeMechanic account</p>
        <h1>Welcome back</h1>
        <p>Sign in to save projects and continue building.</p>
        <button
          className="btn btn-primary"
          onClick={() => openLoginWidget()}
          disabled={!isLoaded || isSignedIn}
        >
          Sign In with Netlify Identity
        </button>
        {!isLoaded && <p aria-live="polite">Loading your account&hellip;</p>}
      </div>
    </section>
  );
}
