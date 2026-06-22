export { auth as default, auth as proxy } from '@/lib/auth';

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/members/:path*',
    '/check-in/:path*',
    '/plans/:path*',
    '/billing/:path*',
    '/reminders/:path*',
    '/settings/:path*',
  ],
};
