import Link from 'next/link';
import { fetchCurrentUserOrNull } from '@/lib/api';
import { Icon } from '@/components/ui/Icon';
import { SidebarNavItem } from '@/components/layout/SidebarNavItem';
import type { SidebarNavItemProps } from '@/components/layout/SidebarNavItem';

// Kept in sync with the route groups under app/(landlord) and app/(tenant).
// Only routes that actually exist today are listed — the design also shows
// a "Tools" section (Settings / Help) but those pages don't exist yet in
// this app, so linking to them would ship a dead nav item.
const LANDLORD_NAV: readonly SidebarNavItemProps[] = [
  { href: '/dashboard', icon: 'Home', label: 'Dashboard' },
  { href: '/properties', icon: 'Building', label: 'Properties' },
  { href: '/applicants', icon: 'Users', label: 'Applicants' },
];

const TENANT_NAV: readonly SidebarNavItemProps[] = [
  { href: '/profile', icon: 'Vault', label: 'My vault' },
  { href: '/applications', icon: 'Doc', label: 'Applications' },
];

/** First letter of up to the first two words of a name, e.g. "Alex Wong" -> "AW". */
const initialsOf = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

/**
 * Sidebar — the `.app-shell` left rail for signed-in dashboard-style pages.
 * Consumed with zero props (`<Sidebar />`) by app/(landlord)/layout.tsx, so
 * it resolves the current user itself rather than taking a `role` prop —
 * same pattern the old TopNav used for role-aware nav.
 */
const Sidebar = async () => {
  const user = await fetchCurrentUserOrNull();
  const navItems = user?.role === 'LANDLORD' ? LANDLORD_NAV : user?.role === 'TENANT' ? TENANT_NAV : [];

  return (
    <aside className="sidebar">
      <Link href="/" className="brand">
        <span className="brand-mark">
          <Icon name="Logo" size="md" aria-hidden />
        </span>
        Keyring
      </Link>

      {navItems.map((item) => (
        <SidebarNavItem key={item.href} {...item} />
      ))}

      {user !== null && (
        <div className="sidebar-foot">
          <span
            className="avatar"
            aria-hidden
            style={{
              background: 'linear-gradient(135deg, var(--liq-1), var(--liq-2))',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--fg-1)',
            }}
          >
            {initialsOf(user.name)}
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: 13,
                fontWeight: 500,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {user.name}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--fg-3)' }}>
              {user.role === 'TENANT' ? 'Tenant' : 'Landlord'}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;
