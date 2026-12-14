import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { validateEnvVarsSafe } from '@/lib/supabase/env-validation';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  // Validate environment variables - returns 503 if misconfigured instead of crashing
  const envValidation = validateEnvVarsSafe();
  if (!envValidation.valid) {
    return NextResponse.json(
      { error: 'Supabase is not properly configured. ' + envValidation.error },
      { status: 503 }
    );
  }

  // CSRF: cookie-auth API mutations must be same-origin.
  // Skip when caller uses Authorization / x-api-key (not cookie auth, CSRF N/A).
  const pathname2 = request.nextUrl.pathname;
  const method = request.method;
  const isApiMutation = pathname2.startsWith("/api/") && ["POST","PUT","PATCH","DELETE"].includes(method);
  if (isApiMutation) {
    const hasAuthHeader = request.headers.has("authorization") || request.headers.has("x-api-key");
    if (!hasAuthHeader) {
      const origin = request.headers.get("origin");
      if (origin) {
        try {
          const originHost = new URL(origin).host;
          const host = request.headers.get("host") || request.nextUrl.host;
          if (originHost !== host) {
            return NextResponse.json({ error: "CSRF: Origin mismatch" }, { status: 403 });
          }
        } catch {
          return NextResponse.json({ error: "CSRF: Invalid Origin" }, { status: 403 });
        }
      }
    }
  }

  const supabase = createServerClient(
    envValidation.supabaseUrl,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({ name, value, ...options });
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: '', ...options });
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          response.cookies.set({ name, value: '', ...options });
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const protectedRoutes = [
    '/dashboard', '/projects', '/organizations', '/profile', '/settings',
    '/requirements', '/test-cases', '/test-plans', '/test-runs', '/defects', '/reports',
  ];
  const authRoutes = ['/auth/login', '/auth/register', '/auth/forgot-password'];

  const isProtected = protectedRoutes.some(route => pathname.startsWith(route));
  const isAuth = authRoutes.some(route => pathname.startsWith(route));

  // If not logged in and accessing protected route -> redirect to login
  if (isProtected && !user) {
    return NextResponse.redirect(new URL('/auth/login', request.url));
  }

  // If already logged in and visiting login/register -> redirect to dashboard
  if (isAuth && user) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
