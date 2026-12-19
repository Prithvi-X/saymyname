import { NextRequest } from 'next/server';
import {
  forwardAuthenticatedRequest,
  verifyOriginAndCsrf,
} from '../../../../lib/server-bff';

export async function POST(request: NextRequest) {
  const csrfErr = verifyOriginAndCsrf(request);
  if (csrfErr) return csrfErr;

  const body = await request.text();
  return forwardAuthenticatedRequest(request, '/identity/credentials/set-password', {
    method: 'POST',
    body,
  });
}
