// ============================================================================
// Profile sync — Netlify Identity user -> profiles table
//
// Replaces syncClerkProfile. Netlify Identity users are verified upstream in
// lib/auth.ts, so this module receives an already-trusted record and only
// handles the database upsert.
// ============================================================================

import type { IdentityUserRecord } from '@/lib/auth';
import { getDatabasePool } from '@/lib/db';

export async function syncProfile(user: IdentityUserRecord) {
  const username = (
    user.fullName ||
    user.email?.split('@')[0] ||
    user.id
  ).slice(0, 50);

  const result = await getDatabasePool().query(
    `INSERT INTO profiles (id, username, email, avatar_url)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (id) DO UPDATE SET
       username = EXCLUDED.username,
       email = EXCLUDED.email,
       avatar_url = EXCLUDED.avatar_url,
       updated_at = NOW()
     RETURNING id, username, email, avatar_url, created_at`,
    [user.id, username, user.email, user.avatarUrl],
  );

  return result.rows[0];
}
