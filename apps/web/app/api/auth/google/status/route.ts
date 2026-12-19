import { NextResponse } from 'next/server';
import { getBackendBaseUrl } from '../../../../../lib/server-bff';

export async function GET() {
  try {
    const res = await fetch(`${getBackendBaseUrl()}/identity/google/status`, {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) {
      return NextResponse.json({ enabled: false, provider: 'google' }, { status: 200 });
    }
    const data = await res.json().catch(() => ({ enabled: false }));
    return NextResponse.json(
      { enabled: Boolean(data?.enabled), provider: 'google' },
      {
        status: 200,
        headers: {
          'Cache-Control': 'private, no-store, no-cache, must-revalidate, max-age=0',
        },
      },
    );
  } catch {
    return NextResponse.json({ enabled: false, provider: 'google' }, { status: 200 });
  }
}
