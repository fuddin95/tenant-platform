import type { FactCategory } from '@/types/codecs';

export const FACT_LABELS: Record<FactCategory, string> = {
  IDENTITY: 'Identity',
  INCOME: 'Income',
  RENTAL_HISTORY: 'Rental history',
  REFERENCES: 'References',
  CREDIT: 'Credit summary',
};

export const FACT_DESCRIPTIONS: Record<FactCategory, string> = {
  IDENTITY: 'Name and ID type on file. Never the ID number.',
  INCOME: 'Proof-of-income and pay stub documents you have uploaded.',
  RENTAL_HISTORY: 'Rental history documents you have uploaded.',
  REFERENCES: 'Reference contacts you have added to your vault.',
  CREDIT: 'Credit report documents you have uploaded.',
};

/** Identity is always shared — a landlord viewing a profile needs to know
 * who they are looking at. This is a product constraint on what the tenant
 * may choose, not a claim about the tenant's identity being verified. */
export const REQUIRED_FACT: FactCategory = 'IDENTITY';

export const FACT_OPTIONS: readonly FactCategory[] = [
  'IDENTITY',
  'INCOME',
  'RENTAL_HISTORY',
  'REFERENCES',
  'CREDIT',
];

export type SharePresetId = 'viewing' | 'application' | 'agent' | 'custom';

export type SharePreset = {
  readonly id: SharePresetId;
  readonly label: string;
  readonly hint: string;
  readonly durationLabel: string | null;
  readonly facts: readonly FactCategory[];
  /** Days from today, or null for "custom" — the tenant picks the date. */
  readonly days: number | null;
};

export const SHARE_PRESETS: readonly SharePreset[] = [
  {
    id: 'viewing',
    label: 'Viewing',
    hint: 'For a short apartment viewing.',
    durationLabel: '1 day',
    facts: ['IDENTITY'],
    days: 1,
  },
  {
    id: 'application',
    label: 'Application',
    hint: "When you're applying to rent.",
    durationLabel: '7 days',
    facts: ['IDENTITY', 'INCOME', 'RENTAL_HISTORY'],
    days: 7,
  },
  {
    id: 'agent',
    label: 'Realtor / Agent',
    hint: 'When working with a realtor on your search.',
    durationLabel: '14 days',
    facts: ['IDENTITY', 'INCOME', 'REFERENCES', 'RENTAL_HISTORY'],
    days: 14,
  },
  {
    id: 'custom',
    label: 'Custom',
    hint: 'You choose what is shared and for how long.',
    durationLabel: null,
    facts: [],
    days: null,
  },
];

export const RELATION_OPTIONS: readonly string[] = [
  'Landlord',
  'Realtor',
  'Property mgr',
  'Roommate',
];
