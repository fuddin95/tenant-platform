import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import SelectRoleView from '@/views/auth/SelectRoleView';

// Set by the backend during the Google OAuth callback for brand-new users
// (see apps/backend/src/handlers/auth.handlers.ts). It's a signed,
// httpOnly cookie this Next.js server has no secret to verify — so this
// page only checks that it's PRESENT, as a cheap "did you actually just
// come from the OAuth flow" guard. The backend re-verifies it for real
// when the form below submits to POST /auth/complete-registration.
const PENDING_COOKIE_NAME = 'pending_registration';

export default function SelectRolePage() {
  const hasPending = cookies().has(PENDING_COOKIE_NAME);
  if (!hasPending) redirect('/auth/signin?error=SessionExpired');

  return <SelectRoleView />;
}
