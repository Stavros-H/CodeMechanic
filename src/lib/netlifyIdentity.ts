'use client';

// ============================================================================
// Netlify Identity — client-side auth wrapper
//
// Replaces Clerk with Netlify's built-in Identity service (GoTrue). The
// `netlify-identity-widget` package provides the sign-in / sign-up overlay;
// this module adapts its callback API into small typed helpers that React
// components and the API client can share.
//
// Configuration:
// - On Netlify the widget auto-detects the site's Identity endpoint.
// - In local dev against a deployed site, set
//   NEXT_PUBLIC_NETLIFY_IDENTITY_URL=https://<site>.netlify.app/.netlify/identity
// ============================================================================

import netlifyIdentity from 'netlify-identity-widget';

// The widget ships without bundled typings we can rely on across majors, so
// adapt it through a minimal structural interface. @types/netlify-identity-widget
// is installed for editor support; this cast keeps us version-agnostic.
type WidgetUser = {
  id: string;
  email?: string;
  user_metadata?: {
    full_name?: string;
    name?: string;
    avatar_url?: string;
  };
  token?: {
    access_token?: string;
    expires_at?: number;
    expires_in?: number;
    refresh_token?: string;
  };
  jwt?: (force?: boolean) => Promise<string>;
};

type NetlifyIdentityWidget = {
  init: (options?: { APIUrl?: string; locale?: string }) => void;
  open: (filter?: 'login' | 'signup') => void;
  close: () => void;
  on: (
    event: 'init' | 'login' | 'logout' | 'error' | 'open' | 'close',
    handler: (payload?: unknown) => void
  ) => void;
  currentUser: () => WidgetUser | null;
  logout: (handler?: () => void) => void;
  refresh: () => void;
};

const widget = netlifyIdentity as unknown as NetlifyIdentityWidget;

export type IdentityUser = WidgetUser;

let isInitialised = false;

/**
 * Initialise the widget exactly once. Safe to call from multiple components.
 */
export function initNetlifyIdentity(): void {
  if (isInitialised || typeof window === 'undefined') return;
  isInitialised = true;

  const externalUrl = process.env.NEXT_PUBLIC_NETLIFY_IDENTITY_URL;
  widget.init(
    externalUrl ? { APIUrl: externalUrl } : undefined
  );
}

export function getCurrentIdentityUser(): IdentityUser | null {
  if (typeof window === 'undefined') return null;
  return widget.currentUser();
}

/** Synchronous access token for attaching to API requests (may be stale). */
export function getAccessToken(): string | null {
  return getCurrentIdentityUser()?.token?.access_token ?? null;
}

/** Awaited (refreshed if needed) access token for API requests. */
export async function requireAccessToken(): Promise<string | null> {
  const user = getCurrentIdentityUser();
  if (!user) return null;
  if (typeof user.jwt === 'function') {
    try {
      return await user.jwt();
    } catch {
      return user.token?.access_token ?? null;
    }
  }
  return user.token?.access_token ?? null;
}

export function openLoginWidget(): void {
  widget.open('login');
}

export function openSignupWidget(): void {
  widget.open('signup');
}

export function signOutWidget(handler?: () => void): void {
  widget.logout(handler);
}

export function onIdentityEvent(
  event: 'init' | 'login' | 'logout' | 'error',
  handler: (payload?: unknown) => void
): void {
  widget.on(event, handler);
}
