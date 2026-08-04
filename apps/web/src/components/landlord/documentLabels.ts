import type { DocumentType } from '@rental-trust/types';

/**
 * Human-readable labels for DocumentType, shared across every landlord
 * screen that lists document types (property requirements, applicant
 * documents). Previously duplicated inline in
 * app/(landlord)/applications/[applicationId]/page.tsx — centralized here
 * per docs/FRONTEND_ENGINEERING.md's DRY checklist ("writing the same map
 * in multiple files? extract it").
 */
export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  GOVERNMENT_ID: 'Government ID',
  PROOF_OF_INCOME: 'Proof of Income',
  PAY_STUB: 'Pay Stub',
  EMPLOYMENT_LETTER: 'Employment Letter',
  REFERENCE_CONTACT: 'Reference Contact',
  CREDIT_REPORT: 'Credit Report',
};
