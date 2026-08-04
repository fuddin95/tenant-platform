import { redirect } from 'next/navigation';
import PropertyForm from '@/components/landlord/PropertyForm';
import { fetchCurrentUser, ApiUnauthorizedError, ApiClientError } from '@/lib/api';

const clientErrorMessage = (err: unknown): string =>
  err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.';

type Result<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly err: unknown };

const attempt = async <T,>(fn: () => Promise<T>): Promise<Result<T>> => {
  try {
    return { ok: true, value: await fn() };
  } catch (err) {
    return { ok: false, err };
  }
};

/**
 * Auth guard for the "list a property" screen. The previous version of this
 * page rendered PropertyForm unconditionally with no session check — a
 * signed-out or tenant visitor could see the form, and only find out it
 * doesn't work when `createPropertyAction` rejects on submit. This container
 * checks role up front, matching every other landlord screen.
 */
export default async function NewPropertyContainer() {
  const userResult = await attempt(fetchCurrentUser);
  if (!userResult.ok) {
    if (userResult.err instanceof ApiUnauthorizedError) redirect('/auth/signin');
    return <ErrorPanel message={clientErrorMessage(userResult.err)} />;
  }
  if (userResult.value.role !== 'LANDLORD') redirect('/auth/signin');

  return (
    <main className="main" style={{ flex: 1, maxWidth: 640 }}>
      <div style={{ marginBottom: 28 }}>
        <h1 className="serif" style={{ fontSize: 40 }}>
          List a new property
        </h1>
        <p style={{ color: 'var(--fg-2)', fontSize: 15, marginTop: 8 }}>
          Tenants apply with a verified Keyring profile — you&apos;ll see documents shared
          directly, without chasing PDFs by email.
        </p>
      </div>
      <div className="card">
        <PropertyForm />
      </div>
    </main>
  );
}

function ErrorPanel({ message }: { readonly message: string }) {
  return (
    <main className="main" style={{ flex: 1 }}>
      <div
        role="alert"
        style={{
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--color-danger)',
          background: 'var(--color-danger-bg)',
          color: 'var(--color-danger)',
          padding: 20,
          fontSize: 14,
        }}
      >
        {message}
      </div>
    </main>
  );
}
