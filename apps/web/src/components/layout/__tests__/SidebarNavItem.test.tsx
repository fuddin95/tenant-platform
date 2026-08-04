import React from 'react';
import { render, screen } from '@testing-library/react';
import { SidebarNavItem } from '../SidebarNavItem';

const mockUsePathname = jest.fn();

jest.mock('next/navigation', () => ({
  usePathname: () => (mockUsePathname as () => string)(),
}));

describe('SidebarNavItem', () => {
  it('renders the label as a link to href', () => {
    mockUsePathname.mockReturnValue('/properties');
    render(<SidebarNavItem href="/dashboard" icon="Home" label="Dashboard" />);

    const link = screen.getByRole('link', { name: /dashboard/i });
    expect(link).toHaveAttribute('href', '/dashboard');
  });

  it('is not marked active when the current route does not match', () => {
    mockUsePathname.mockReturnValue('/properties');
    render(<SidebarNavItem href="/dashboard" icon="Home" label="Dashboard" />);

    expect(screen.getByRole('link', { name: /dashboard/i })).toHaveClass('nav-item');
    expect(screen.getByRole('link', { name: /dashboard/i })).not.toHaveClass('active');
  });

  it('is marked active on an exact route match', () => {
    mockUsePathname.mockReturnValue('/dashboard');
    render(<SidebarNavItem href="/dashboard" icon="Home" label="Dashboard" />);

    expect(screen.getByRole('link', { name: /dashboard/i })).toHaveClass('nav-item', 'active');
  });

  it('is marked active on a nested route match', () => {
    mockUsePathname.mockReturnValue('/properties/new');
    render(<SidebarNavItem href="/properties" icon="Building" label="Properties" />);

    expect(screen.getByRole('link', { name: /properties/i })).toHaveClass('nav-item', 'active');
  });
});
