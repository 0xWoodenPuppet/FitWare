import { auth } from '@/lib/auth';

export async function getSessionUser() {
  const session = await auth();
  if (!session?.user) return null;

  const user = session.user as {
    id?: string;
    name?: string | null;
    email?: string | null;
    role?: string;
    gymId?: string;
  };

  return {
    id: user.id || '',
    name: user.name || '',
    email: user.email || '',
    role: user.role || 'owner',
    gymId: user.gymId || '',
  };
}
