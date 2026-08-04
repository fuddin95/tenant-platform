import SignInView from '@/views/auth/SignInView';

const ERROR_MESSAGES: Record<string, string> = {
  SessionExpired: 'Your session expired. Please try again.',
  SetupFailed: 'Something went wrong. Please try again.',
  InvalidRole: 'Invalid role selected.',
  InvalidInput: 'Please check your details and try again.',
  InvalidCredentials: 'Incorrect email or password.',
  EmailTaken: 'An account with that email already exists.',
};

type Props = {
  readonly searchParams: Promise<{ readonly error?: string; readonly mode?: string }>;
};

export default async function SignInPage({ searchParams }: Props) {
  const { error: errorKey, mode } = await searchParams;
  const error = errorKey ? (ERROR_MESSAGES[errorKey] ?? 'Something went wrong. Please try again.') : null;

  return <SignInView error={error} initialMode={mode === 'signup' ? 'signup' : 'signin'} />;
}
