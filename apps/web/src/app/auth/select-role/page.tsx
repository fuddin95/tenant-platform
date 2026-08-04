import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import SelectRoleForm from './SelectRoleForm';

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

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg-1 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="font-serif text-2xl text-fg-1">RentalTrust</h1>
        </div>

        <div className="rounded-lg bg-surface-1 border border-border-1 p-8 space-y-6">
          <div className="text-center">
            <h2 className="text-lg font-semibold text-fg-1">How will you use RentalTrust?</h2>
            <p className="mt-1 text-sm text-fg-2">One more step to finish signing in.</p>
          </div>

          <SelectRoleForm />
        </div>
      </div>
    </main>
  );
}
