import Link from 'next/link';
import { fetchCurrentUserOrNull } from '@/lib/api';
import { signOutAction } from '@/lib/actions/auth';
import { Icon } from '@/components/ui/Icon';
import NavLink from '@/components/ui/NavLink';
import SignOutButton from '@/components/ui/SignOutButton';
import ThemeToggle from '@/components/ui/ThemeToggle';

const LANDLORD_LINKS = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/properties', label: 'Properties' },
  { href: '/applicants', label: 'Applicants' },
] as const;

const TENANT_LINKS = [
  { href: '/profile', label: 'My vault' },
  { href: '/applications', label: 'Applications' },
] as const;

/**
 * Signed-out marketing links. Rooted at "/" (not relative) so they still
 * resolve correctly when this nav renders on a non-landing route, e.g.
 * /auth/signin — clicking one navigates home and then jumps to the anchor.
 */
const MARKETING_LINKS = [
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/#principles', label: 'Principles' },
] as const;

/**
 * TopNav — the `.topnav` / `.brand` header rendered on every page via
 * app/layout.tsx (through Header.tsx). Rendered on public pages too, so a
 * signed-out viewer must not throw — uses fetchCurrentUserOrNull rather
 * than fetchCurrentUser.
 */
const TopNav = async () => {
  const user = await fetchCurrentUserOrNull();

  return (
    <header className="topnav topnav-product">
      <Link href="/" className="brand">
        <span className="brand-mark">
          <Icon name="Logo" size="md" aria-hidden />
        </span>
        Keyring
      </Link>

      <nav className="flex items-center gap-7">
        {user?.role === 'LANDLORD' &&
          LANDLORD_LINKS.map((link) => <NavLink key={link.href} {...link} />)}
        {user?.role === 'TENANT' &&
          TENANT_LINKS.map((link) => <NavLink key={link.href} {...link} />)}
        {user === null &&
          MARKETING_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm text-[var(--fg-2)] transition-colors hover:text-[var(--fg-1)]"
            >
              {link.label}
            </Link>
          ))}
      </nav>

      <div className="flex items-center gap-3">
        <ThemeToggle />

        {user !== null ? (
          <>
            <span
              className="max-w-[160px] truncate text-sm text-[var(--fg-2)]"
              title={user.email}
            >
              {user.name}
            </span>
            <SignOutButton action={signOutAction} />
          </>
        ) : (
          <>
            <Link href="/auth/signin" className="btn btn-ghost" style={{ padding: '10px 16px', fontSize: 13 }}>
              Sign in
            </Link>
            <Link href="/auth/signin" className="btn btn-primary" style={{ padding: '10px 16px', fontSize: 13 }}>
              Get early access <Icon name="Arrow" size="xs" aria-hidden />
            </Link>
          </>
        )}
      </div>
    </header>
  );
};

export default TopNav;
