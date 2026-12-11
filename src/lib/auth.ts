// ============================================================================
// Netlify Identity — server-side token verification
//
// API routes call `getIdentityUser(request)` to replace Clerk's `auth()`.
// The browser sends the Identity JWT as `Authorization: Bearer <token>`; we
// verify it against the site's Identity `/user` endpoint (GoTrue rejects
// expired, tampered, or foreign tokens) and map the response onto a small
// record the rest of the server code can consume.
//
// Configuration:
// - NETLIFY_IDENTITY_URL, e.g. https://<site>.netlify.app/.netlify/identity
// - Falls back to Netlify's auto-injected URL env var when present.
// ============================================================================

export type IdentityUserRecord = {
  id: string;
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
};

export function getIdentityEndpoint(): string | null {
  const configured = process.env.NETLIFY_IDENTITY_URL;
  if (configured) return configured.replace(/\/+$/, '');

  // Netlify injects URL (the site's primary domain) into the runtime env.
  const siteUrl = process.env.URL;
  if (siteUrl) return `${siteUrl.replace(/\/+$/, '')}/.netlify/identity`;

  return null;
}

export async function getIdentityUser(
  request: Request
): Promise<IdentityUserRecord | null> {
  const authHeader =
    request.headers.get('authorization') ??
    request.headers.get('Authorization') ??
    '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice('Bearer '.length).trim()
    : '';
  if (!token) return null;

  const endpoint = getIdentityEndpoint();
  if (!endpoint) {
    throw new Error(
      'Netlify Identity is not configured (NETLIFY_IDENTITY_URL or URL env var missing).'
    );
  }

  const response = await fetch(`${endpoint}/user`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!response.ok) return null;

  const user: unknown = await response.json().catch(() => null);
  if (!user || typeof user !== 'object') return null;

  const record = user as {
    id?: unknown;
    email?: unknown;
    user_metadata?: {
      full_name?: unknown;
      name?: unknown;
      avatar_url?: unknown;
    };
  };

  const id = typeof record.id === 'string' ? record.id : null;
  if (!id) return null;

  const metadata = record.user_metadata ?? {};
  return {
    id,
    email: typeof record.email === 'string' ? record.email : null,
    fullName:
      typeof metadata.full_name === 'string'
        ? metadata.full_name
        : typeof metadata.name === 'string'
          ? metadata.name
          : null,
    avatarUrl:
      typeof metadata.avatar_url === 'string' ? metadata.avatar_url : null,
  };
}
