import { type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

/**
 * Root middleware — currently does ONE thing: refresh the Supabase
 * session cookie on each request (see lib/supabase/middleware.ts).
 * No route is blocked or redirected here; page-level and RLS rules
 * stay exactly as they were.
 */
export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Run on all paths except static assets:
     * - _next/static, _next/image (Next.js internals)
     * - favicon and common image files
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
