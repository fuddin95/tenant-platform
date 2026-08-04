'use client';

import { useState } from 'react';
import { DocumentsView, type DocumentsLayout } from '@/views/vault/DocumentsView';
import type { ProfileDocument } from '@/types/codecs';

export type DocumentsContainerProps = {
  readonly documents: readonly ProfileDocument[];
  readonly profileCreatedAt: string;
  readonly accountEmail: string;
};

/**
 * DocumentsContainer — owns the cards/list/timeline layout toggle. This is
 * local UI state, not fetched data (the documents themselves come from
 * containers/vault/VaultDataContainer.tsx), but it's still the one place
 * `'use client'` is justified in the documents section — DocumentsView
 * itself stays a plain function of props so it's trivial to test each
 * layout in isolation.
 */
export function DocumentsContainer({ documents, profileCreatedAt, accountEmail }: DocumentsContainerProps) {
  const [layout, setLayout] = useState<DocumentsLayout>('cards');

  return (
    <DocumentsView
      documents={documents}
      layout={layout}
      onLayoutChange={setLayout}
      profileCreatedAt={profileCreatedAt}
      accountEmail={accountEmail}
    />
  );
}
