import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { validatePublicEnvVarsSafe } from '@/lib/supabase/env-validation';
import { checkAuthRateLimit } from '@/lib/ratelimit-redis';
import { logger } from '@/lib/logger';

export async function middleware(request: NextRequest) {
  const startTime = Date.now();
  const requestId = crypto.randomUUID();

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  // Add request ID to response headers for tracing
  response.headers.set('x-request-id', requestId);

  // Generate CSP nonce for XSS protection
  const nonce = crypto.randomUUID().replace(/-/g, '');
  response.headers.set('x-nonce', nonce);

  // Add Content-Security-Policy header with nonce
  response.headers.set(
    'Content-Security-Policy',
    `default-src 'self'; script-src 'self' 'nonce-${nonce}' 'unsafe-inline' https://vercel.live; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob:; font-src 'self' https://fonts.gstatic.com; connect-src 'self' https://*.supabase.co https://*.upstash.io https://vercel.live wss://*.vercel.live; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`
  );

  // Validate environment variables - returns 503 if misconfigured instead of crashing
  const envValidation = validatePublicEnvVarsSafe();
  if (!envValidation.valid) {
    logger.warn('Middleware: Invalid environment configuration', {
      requestId,
      error: envValidation.error,
      path: request.nextUrl.pathname,
    });
    return NextResponse.json(
      { error: 'Supabase is not properly configured. ' + envValidation.error },
      { status: 503 }
    );
  }

  // Log incoming request
  logger.info('Middleware: Request received', {
    requestId,
    method: request.method,
    path: request.nextUrl.pathname,
    ip: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
        request.headers.get('x-real-ip') ||
        'unknown',
  });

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
    envValidation.anonKey,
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

  // Rate limiting for auth endpoints (login, register, forgot-password)
  if (isAuth && ['POST', 'PUT', 'PATCH'].includes(request.method)) {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
               request.headers.get('x-real-ip') ||
               'unknown';
    const action = pathname.includes('login') ? 'login' :
                   pathname.includes('register') ? 'signup' :
                   'password-reset';
    const rl = await checkAuthRateLimit(ip, action);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many attempts. Try again in ${rl.retryAfter}s.` },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } }
      );
    }
  }

  // If not logged in and accessing protected route -> redirect to login
  if (isProtected && !user) {
    return NextResponse.redirect(new URL('/auth/login', request.url));
  }

  // If already logged in and visiting login/register -> redirect to dashboard
  if (isAuth && user) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Log response
  const durationMs = Date.now() - startTime;
  logger.info('Middleware: Response sent', {
    requestId,
    status: response.status,
    durationMs,
  });

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
