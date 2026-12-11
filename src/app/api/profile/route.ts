import { getIdentityUser } from '@/lib/auth';
import { NextResponse } from 'next/server';
import { syncProfile } from '@/lib/syncProfile';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  let identityUser;
  try {
    identityUser = await getIdentityUser(request);
  } catch (error) {
    console.error('Netlify Identity is not configured.', error);
    return NextResponse.json(
      { error: 'Authentication is not configured on this server.' },
      { status: 500 }
    );
  }

  if (!identityUser) {
    return NextResponse.json(
      { error: 'Sign in is required.' },
      { status: 401 }
    );
  }

  try {
    const profile = await syncProfile(identityUser);
    return NextResponse.json({ profile });
  } catch (error) {
    console.error('Unable to sync the signed-in profile.', error);
    return NextResponse.json(
      { error: 'Your account could not be saved to the database.' },
      { status: 500 }
    );
  }
}
