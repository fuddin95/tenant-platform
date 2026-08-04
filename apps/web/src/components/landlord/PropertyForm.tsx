'use client';

import { useFormState, useFormStatus } from 'react-dom';
import TextInput from '@/components/ui/TextInput';
import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';
import { createPropertyAction } from '@/lib/actions/property';

/**
 * The landlord "list a property" form. Wired to the existing
 * `createPropertyAction` server action (apps/web/src/lib/actions/property.ts)
 * and its `CreatePropertySchema` — unchanged here. Only the fields that
 * schema actually accepts are collected: address/city/unitNumber/bedrooms/
 * rent/status. The reference design (design-files/landlord-properties.jsx)
 * also asks for photos, amenities, deposit, description, minimum income and
 * a pet policy — none of those exist on the `Property` schema (CLAUDE.md's
 * Database Schema section), so building inputs for them would collect data
 * with nowhere to go. Left out rather than faked.
 */
export default function PropertyForm() {
  const [state, action] = useFormState(createPropertyAction, null);
  const { pending } = useFormStatus();

  return (
    <form action={action} className="space-y-6">
      {state?.error && (
        <div
          role="alert"
          style={{
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--color-danger)',
            background: 'var(--color-danger-bg)',
            color: 'var(--color-danger)',
            padding: '12px 16px',
            fontSize: 14,
          }}
        >
          {state.error}
        </div>
      )}

      <TextInput label="Address" name="address" required placeholder="e.g. 123 Main Street" />

      <TextInput label="City" name="city" required placeholder="e.g. Toronto" />

      <TextInput
        label="Unit number"
        name="unitNumber"
        placeholder="Optional (e.g. Apt 4B)"
        hint="Optional (e.g. Apt 4B)"
      />

      <TextInput label="Bedrooms" name="bedrooms" type="number" required placeholder="e.g. 2" />

      <TextInput
        label="Monthly rent (CAD)"
        name="rent"
        type="number"
        required
        placeholder="Enter amount in dollars (e.g. 1800)"
        hint="Enter amount in dollars (e.g. 1800)"
      />

      <Select
        label="Status"
        name="status"
        options={[
          { value: 'ACTIVE', label: 'Active — accepting applications' },
          { value: 'FILLED', label: 'Filled' },
          { value: 'INACTIVE', label: 'Inactive' },
        ]}
        defaultValue="ACTIVE"
      />

      {/* Button's className prop replaces (not merges with) its own variant
          classes — see components/ui/Button.tsx, out of scope to fix here —
          so full width comes from a wrapping block instead of `className="w-full"`. */}
      <div style={{ display: 'flex' }}>
        <Button variant="primary" type="submit" loading={pending} style={{ flex: 1 }}>
          List this property
        </Button>
      </div>
    </form>
  );
}
