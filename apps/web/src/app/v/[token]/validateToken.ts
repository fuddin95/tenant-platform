import { validateShareToken as validateViaApi } from '@/lib/api'

export type FactCategory = 'IDENTITY' | 'INCOME' | 'RENTAL_HISTORY' | 'REFERENCES' | 'CREDIT'

export type TokenValidationResult =
  | {
      readonly status: 'valid'
      readonly shareLink: {
        readonly id:             string
        readonly recipientName:  string
        readonly recipientEmail: string
        readonly allowedFacts:   readonly FactCategory[]
        readonly expiresAt:      Date
        readonly viewedAt:       Date | null
      }
    }
  | { readonly status: 'not_found' }
  | { readonly status: 'revoked' }
  | { readonly status: 'expired' }

/**
 * Validates a public share token against the backend.
 *
 * All of the access logic — hash lookup, revocation and expiry checks, the
 * LINK_VIEWED audit write — now lives server-side in the backend, so it cannot
 * be bypassed by anything that reaches this page (Rules 3 and 4). This function
 * only adapts the wire shape.
 *
 * `clientIp` is forwarded for the audit trail but the backend records it as
 * caller-reported rather than observed: /validate is public, so a claimed IP is
 * not evidence (Rule 9).
 */
export async function validateShareToken(
  token:    string,
  clientIp: string,
): Promise<TokenValidationResult> {
  const result = await validateViaApi(token, clientIp)

  if (result.status !== 'valid') return { status: result.status }

  return {
    status: 'valid',
    shareLink: {
      id:             result.shareLink.id,
      recipientName:  result.shareLink.recipientName,
      recipientEmail: result.shareLink.recipientEmail,
      allowedFacts:   result.shareLink.allowedFacts,
      expiresAt:      new Date(result.shareLink.expiresAt),
      viewedAt:       result.shareLink.viewedAt === null ? null : new Date(result.shareLink.viewedAt),
    },
  }
}
