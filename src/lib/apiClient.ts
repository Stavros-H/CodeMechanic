'use client';

// ============================================================================
// Authenticated API client
//
// Attaches the signed-in Netlify Identity JWT to API requests. Guests
// (unsigned-in creators) fall through unchanged so local-draft workflows
// keep working exactly as before.
// ============================================================================

import { getAccessToken } from './netlifyIdentity';

export async function fetchWithAuth(
  input: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> {
  const token = getAccessToken();
  if (!token) return fetch(input, init);

  const headers = new Headers(init.headers ?? {});
  if (!headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  return fetch(input, { ...init, headers });
}
