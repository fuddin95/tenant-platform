import React from 'react';
import Sidebar from '@/components/layout/Sidebar';

export type AppShellProps = {
  readonly children: React.ReactNode;
};

/**
 * AppShell — the `.app-shell` grid (sidebar + main) that the vault and
 * landlord dashboard designs use. Composes `Sidebar` with a `.main` content
 * region.
 *
 * Not wired into app/(tenant)/layout.tsx or app/(landlord)/layout.tsx yet —
 * those route-group layouts belong to other agents working concurrently
 * (see TICKET-039 scope fence). app/(landlord)/layout.tsx currently renders
 * `<Sidebar />` directly inside its own flex wrapper rather than this
 * component; swapping it to `<AppShell>` is a one-line follow-up for
 * whoever owns that file.
 */
export function AppShell({ children }: AppShellProps) {
  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main">{children}</main>
    </div>
  );
}
