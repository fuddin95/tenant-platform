import { render, screen } from '@testing-library/react';
import type * as ApiModule from '@/lib/api';

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual<typeof ApiModule>('@/lib/api');
  return { ...actual, fetchCurrentUserOrNull: jest.fn() };
});

jest.mock('@/lib/actions/auth', () => ({ signOutAction: jest.fn() }));

jest.mock('next/navigation', () => ({ usePathname: () => '/dashboard' }));

// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- default import of the component under test
import TopNav from '../TopNav';
import { fetchCurrentUserOrNull } from '@/lib/api';

const mockFetchCurrentUserOrNull = jest.mocked(fetchCurrentUserOrNull);

describe('TopNav', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // jsdom does not implement matchMedia — ThemeToggle (components/ui,
    // out of this ticket's scope) reads it on mount.
    // eslint-disable-next-line functional/immutable-data
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: jest.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
      })),
    });
  });

  it('shows marketing links and sign-in/get-early-access when signed out', async () => {
    mockFetchCurrentUserOrNull.mockResolvedValue(null);
    render(await TopNav());

    expect(screen.getByRole('link', { name: /how it works/i })).toHaveAttribute('href', '/#how-it-works');
    expect(screen.getByRole('link', { name: /principles/i })).toHaveAttribute('href', '/#principles');
    expect(screen.getByRole('link', { name: /^sign in$/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /get early access/i })).toBeInTheDocument();
  });

  it('shows landlord links and the user name when a LANDLORD is signed in', async () => {
    mockFetchCurrentUserOrNull.mockResolvedValue({
      id: '1',
      email: 'lana@example.com',
      name: 'Lana Lord',
      role: 'LANDLORD',
    });
    render(await TopNav());

    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Properties' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Applicants' })).toBeInTheDocument();
    expect(screen.getByText('Lana Lord')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /how it works/i })).not.toBeInTheDocument();
  });

  it('shows tenant links when a TENANT is signed in', async () => {
    mockFetchCurrentUserOrNull.mockResolvedValue({
      id: '2',
      email: 'alex@example.com',
      name: 'Alex Wong',
      role: 'TENANT',
    });
    render(await TopNav());

    expect(screen.getByRole('link', { name: 'My vault' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Applications' })).toBeInTheDocument();
  });
});
