// Shared display labels for the vault views. Kept local to views/vault
// rather than a cross-cutting lib/ module — apps/web/src/lib/** sits outside
// this ticket's ownership boundary (see the PR description), and the
// existing GrantManager/DocumentUploadButton components already duplicate
// this same map rather than share one, so this follows the codebase's
// established (if imperfect) convention instead of introducing a new
// shared-lib dependency mid-ticket.

export const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  GOVERNMENT_ID: 'Government ID',
  PROOF_OF_INCOME: 'Proof of Income',
  PAY_STUB: 'Pay Stub',
  EMPLOYMENT_LETTER: 'Employment Letter',
  REFERENCE_CONTACT: 'Reference Contact',
  CREDIT_REPORT: 'Credit Report',
};

export function documentTypeLabel(type: string): string {
  return DOCUMENT_TYPE_LABELS[type] ?? type;
}
