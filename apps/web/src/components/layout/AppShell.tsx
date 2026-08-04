import React from 'react';
import Sidebar from '@/components/layout/Sidebar';

export type AppShellProps = {
  readonly children: React.ReactNode;
};

/**
 * AppShell — the `.app-shell` grid (sidebar + main content region) that the
 * vault and landlord dashboard designs are built on. Used by both route-group
 * layouts.
 *
 * It deliberately does NOT render the `<main className="main">` element
 * itself. Each view already owns its own main region, because the width and
 * padding differ per screen (`NewPropertyContainer` caps at 640px, the vault
 * runs full-bleed). Emitting one here too would nest `<main>` inside `<main>`
 * — invalid HTML, two competing landmarks, and the `.main` padding applied
 * twice. Children supply the element; this supplies the grid.
 */
export function AppShell({ children }: AppShellProps) {
  return (
    <div className="app-shell">
      <Sidebar />
      {children}
    </div>
  );
}
