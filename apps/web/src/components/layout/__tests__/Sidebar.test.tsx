import { render, screen } from '@testing-library/react';
import type * as ApiModule from '@/lib/api';

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual<typeof ApiModule>('@/lib/api');
  return { ...actual, fetchCurrentUserOrNull: jest.fn() };
});

jest.mock('next/navigation', () => ({ usePathname: () => '/dashboard' }));

// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- default import of the component under test
import Sidebar from '../Sidebar';
import { fetchCurrentUserOrNull } from '@/lib/api';

const mockFetchCurrentUserOrNull = jest.mocked(fetchCurrentUserOrNull);

describe('Sidebar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders landlord nav items for a LANDLORD user', async () => {
    mockFetchCurrentUserOrNull.mockResolvedValue({
      id: '1',
      email: 'lana@example.com',
      name: 'Lana Lord',
      role: 'LANDLORD',
    });

    render(await Sidebar());

    expect(screen.getByRole('link', { name: /dashboard/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /properties/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /applicants/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /my vault/i })).not.toBeInTheDocument();
  });

  it('renders tenant nav items for a TENANT user', async () => {
    mockFetchCurrentUserOrNull.mockResolvedValue({
      id: '2',
      email: 'alex@example.com',
      name: 'Alex Wong',
      role: 'TENANT',
    });

    render(await Sidebar());

    expect(screen.getByRole('link', { name: /my vault/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /applications/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /properties/i })).not.toBeInTheDocument();
  });

  it("shows the signed-in user's name, initials, and role", async () => {
    mockFetchCurrentUserOrNull.mockResolvedValue({
      id: '2',
      email: 'alex@example.com',
      name: 'Alex Wong',
      role: 'TENANT',
    });

    render(await Sidebar());

    expect(screen.getByText('Alex Wong')).toBeInTheDocument();
    expect(screen.getByText('AW')).toBeInTheDocument();
    expect(screen.getByText('Tenant')).toBeInTheDocument();
  });

  it('renders only the brand link and no user footer when signed out', async () => {
    mockFetchCurrentUserOrNull.mockResolvedValue(null);

    render(await Sidebar());

    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('link', { name: /keyring/i })).toBeInTheDocument();
  });
});
