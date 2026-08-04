'use client';
// 'use client' is required here (not on the whole Sidebar): usePathname()
// is the only reason this file exists as its own component — it's the one
// piece of the sidebar that needs to know which route is active.

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from '@/components/ui/Icon';

type IconName = React.ComponentProps<typeof Icon>['name'];

export type SidebarNavItemProps = {
  readonly href: string;
  readonly icon: IconName;
  readonly label: string;
};

/** `.nav-item` driven — highlights itself when the current route matches. */
export function SidebarNavItem({ href, icon, label }: SidebarNavItemProps) {
  const pathname = usePathname();
  const isActive = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link href={href} className={isActive ? 'nav-item active' : 'nav-item'}>
      <Icon name={icon} size="sm" aria-hidden />
      {label}
    </Link>
  );
}
