// Typed HTTP client for the Express backend (all routes prefixed /api/v1).
//
// This file is intentionally the ONLY place in apps/web that talks to the
// backend over HTTP. It is infrastructure, not a page: it does not fetch
// anything on its own, it exposes thin typed functions that containers /
// server actions call. See CLAUDE.md's four-layer frontend architecture.
//
// ── Base URL ────────────────────────────────────────────────────────────
//
// The backend origin (e.g. "http://localhost:3001" — WITHOUT the /api/v1
// suffix, this client adds that itself) comes from two different env vars
// depending on where the code runs:
//
//   - Browser (Client Components): only NEXT_PUBLIC_API_URL. Next.js only
//     inlines NEXT_PUBLIC_-prefixed vars into the client bundle — any other
//     env var is simply undefined in browser code, by design.
//   - Server (Server Components / Server Actions / Route Handlers): prefers
//     API_URL, an internal-only var that is never sent to the browser. This
//     matters when the Next.js server and the Express backend talk to each
//     other over a network path the browser can't use — e.g. a Docker
//     Compose service name or an internal load balancer — which is common
//     when NEXT_PUBLIC_API_URL points at a public-facing hostname instead.
//     If API_URL isn't set, the server falls back to NEXT_PUBLIC_API_URL.
//
// Neither path silently falls back to a relative path: a missing base URL
// throws immediately, at request time, in both environments.
//
// ── Cookie forwarding ──────────────────────────────────────────────────
//
// Auth is a JWT in an httpOnly cookie named `token`. The subtle part: a
// plain `fetch` issued from a Next.js Server Component or Server Action
// does NOT automatically forward the browser's cookies to a different
// origin (the Express backend is a separate host/port from the Next.js
// server). If we don't do this explicitly, every "server-side" call would
// silently go out unauthenticated.
//
//   - Server: read the incoming request's cookies via `cookies()` from
//     `next/headers` and re-attach them as a `Cookie` header on the
//     outgoing fetch to the backend. All cookies are forwarded (not just
//     `token`), so this keeps working generically as auth evolves (e.g. the
//     Google OAuth flow being added concurrently) without this file needing
//     to know cookie names.
//   - Browser: cookies are attached by the browser itself, but only if we
//     ask for it — `credentials: 'include'` is required because the
//     backend is cross-origin relative to the Next.js app; without it,
//     fetch will not send the httpOnly `token` cookie.
//
// `next/headers` is a server-only module. It's imported dynamically, gated
// behind an `isServer` check, so this file can still be imported from
// Client Components without breaking the client bundle.

import * as E from 'fp-ts/Either';
import * as t from 'io-ts';
import {
  ApiErrorCodec,
  SafeUserCodec,
  PropertyCodec,
  PropertyWithCountCodec,
  PublicPropertyCodec,
  ApplicationCardCodec,
  LandlordApplicationCardCodec,
  TenantApplicationSummaryCodec,
  SubmitApplicationResultCodec,
  ApplicationDetailCodec,
  GrantSummaryCodec,
  CreatedGrantCodec,
  DocumentUploadUrlCodec,
  DocumentViewUrlCodec,
  ProfileCodec,
  TenantReferenceCodec,
  NotificationCodec,
  GrantedDocumentCodec,
  ShareLinkSummaryCodec,
  CreateShareLinkResultCodec,
  ValidateTokenResultCodec,
} from '@/types/codecs';
import type {
  GrantedDocument,
  ShareLinkSummary,
  CreateShareLinkResult,
  ValidateTokenResult,
  FactCategory,
  Role,
  SafeUser,
  Property,
  PropertyWithCount,
  PropertyStatus,
  PublicProperty,
  ApplicationCard,
  LandlordApplicationCard,
  TenantApplicationSummary,
  SubmitApplicationResult,
  ApplicationDetail,
  GrantSummary,
  CreatedGrant,
  DocumentUploadUrl,
  DocumentViewUrl,
  Profile,
  TenantReference,
  Notification,
} from '@/types/codecs';
import type { ApplicationStatus, DocumentType } from '@rental-trust/types';

const API_PREFIX = '/api/v1';

const isServer = typeof window === 'undefined';

const resolveBaseUrl = (): string => {
  const url = isServer
    ? process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL
    : process.env.NEXT_PUBLIC_API_URL;

  if (!url) {
    throw new Error(
      isServer
        ? 'Missing API base URL: set API_URL (preferred, server-only) or NEXT_PUBLIC_API_URL.'
        : 'Missing API base URL: set NEXT_PUBLIC_API_URL.',
    );
  }
  return url;
};

const buildUrl = (
  baseUrl: string,
  path: string,
  query?: Readonly<Record<string, string | undefined>>,
): string => {
  const base = baseUrl.replace(/\/+$/, '');
  const suffix = path.startsWith('/') ? path : `/${path}`;
  const qs = Object.entries(query ?? {})
    .filter((entry) => entry[1] !== undefined)
    // `value` is known non-undefined by the filter above, but TS can't
    // narrow a plain (non-type-predicate) filter callback's result type.
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value as string)}`)
    .join('&');
  return qs.length > 0 ? `${base}${suffix}?${qs}` : `${base}${suffix}`;
};

/**
 * Reads the current request's cookies (Server Components/Actions only) and
 * serializes them into a `Cookie` header value. Returns undefined if there
 * is nothing to forward.
 */
const getServerCookieHeader = async (): Promise<string | undefined> => {
  const { cookies } = await import('next/headers');
  const store = cookies();
  const all = store.getAll();
  if (all.length === 0) return undefined;
  return all.map((c) => `${c.name}=${c.value}`).join('; ');
};

const withAuthContext = async (init: RequestInit): Promise<RequestInit> => {
  if (!isServer) {
    return { ...init, credentials: 'include' };
  }
  const cookieHeader = await getServerCookieHeader();
  if (!cookieHeader) return init;
  return {
    ...init,
    headers: { ...(init.headers as Record<string, string> | undefined), Cookie: cookieHeader },
  };
};

// ── Typed application errors ────────────────────────────────────────────
//
// HTTP status is mapped to one of these so callers can branch with
// `instanceof` instead of parsing status codes themselves. For 4xx errors,
// the backend's own AppError classes (apps/backend/src/types/errors.ts)
// already produce safe, intentionally user-facing messages (e.g. "Access
// denied", "Email already registered", "Grant already revoked") — those
// are surfaced as `.message`. For 5xx, the body is NEVER trusted: the
// message is always a fixed, generic string, and the raw body is only
// logged (and attached as `.cause` for internal debugging), never exposed.
// The same applies to decode failures — the io-ts validation report is
// logged and attached as `.cause`, never put in `.message`.

export class ApiClientError extends Error {}

export class ApiUnauthorizedError extends ApiClientError {
  readonly status = 401;
}

export class ApiForbiddenError extends ApiClientError {
  readonly status = 403;
}

export class ApiNotFoundError extends ApiClientError {
  readonly status = 404;
}

export class ApiConflictError extends ApiClientError {
  readonly status = 409;
}

export class ApiValidationError extends ApiClientError {
  constructor(message: string, readonly status: number, options?: ErrorOptions) {
    super(message, options);
  }
}

export class ApiServerError extends ApiClientError {
  constructor(message: string, readonly status: number, options?: ErrorOptions) {
    super(message, options);
  }
}

/** fetch() itself threw — offline, DNS failure, connection refused, etc. */
export class ApiNetworkError extends ApiClientError {}

/** The response body did not match the expected codec. */
export class ApiDecodeError extends ApiClientError {}

const GENERIC_SERVER_MESSAGE = 'Something went wrong on our end. Please try again.';
const GENERIC_CLIENT_MESSAGE = 'The request could not be completed.';

const extractErrorMessage = (body: unknown): string | undefined => {
  const decoded = ApiErrorCodec.decode(body);
  return E.isRight(decoded) ? decoded.right.error : undefined;
};

const handleErrorResponse = async (response: Response): Promise<never> => {
  const status = response.status;
  const rawBody: unknown = await response.json().catch(() => undefined);

  if (status >= 500) {
    // eslint-disable-next-line no-console -- intentional: internal-only diagnostic, never shown to the user
    console.error(`API 5xx from ${response.url}:`, rawBody);
    throw new ApiServerError(GENERIC_SERVER_MESSAGE, status, { cause: rawBody });
  }

  const message = extractErrorMessage(rawBody) ?? GENERIC_CLIENT_MESSAGE;

  if (status === 401) throw new ApiUnauthorizedError(message, { cause: rawBody });
  if (status === 403) throw new ApiForbiddenError(message, { cause: rawBody });
  if (status === 404) throw new ApiNotFoundError(message, { cause: rawBody });
  if (status === 409) throw new ApiConflictError(message, { cause: rawBody });
  throw new ApiValidationError(message, status, { cause: rawBody });
};

const decodeOrThrow = <A>(codec: t.Decoder<unknown, A>, json: unknown, path: string): A => {
  const decoded = codec.decode(json);
  if (E.isLeft(decoded)) {
    // eslint-disable-next-line no-console -- intentional: internal-only diagnostic, never shown to the user
    console.error(`API response decode failure for ${path}:`, decoded.left);
    throw new ApiDecodeError('Received an unexpected response from the server.', {
      cause: decoded.left,
    });
  }
  return decoded.right;
};

// ── Request core ─────────────────────────────────────────────────────────

type RequestOptions = {
  readonly method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  readonly body?: unknown;
  readonly query?: Readonly<Record<string, string | undefined>>;
};

const rawRequest = async (path: string, options: RequestOptions = {}): Promise<Response> => {
  const baseUrl = resolveBaseUrl();
  const url = buildUrl(baseUrl, `${API_PREFIX}${path}`, options.query);

  const baseInit: RequestInit = {
    method: options.method ?? 'GET',
    headers: options.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  };

  const init = await withAuthContext(baseInit);

  try {
    return await fetch(url, init);
  } catch (cause) {
    throw new ApiNetworkError('Could not reach the server. Check your connection and try again.', {
      cause,
    });
  }
};

/** GET/POST/PATCH/DELETE that decodes a JSON response body against `codec`. */
const requestJson = async <A>(
  codec: t.Decoder<unknown, A>,
  path: string,
  options?: RequestOptions,
): Promise<A> => {
  const response = await rawRequest(path, options);
  if (!response.ok) {
    return handleErrorResponse(response);
  }
  const json: unknown = await response.json().catch((cause: unknown) => {
    throw new ApiDecodeError('Received an unreadable response from the server.', { cause });
  });
  return decodeOrThrow(codec, json, path);
};

/** POST/PATCH/DELETE for endpoints that respond 204/empty (no body to decode). */
const requestVoid = async (path: string, options?: RequestOptions): Promise<void> => {
  const response = await rawRequest(path, options);
  if (!response.ok) {
    return handleErrorResponse(response);
  }
};

// ── Auth ────────────────────────────────────────────────────────────────

export type RegisterInput = {
  readonly email: string;
  readonly name: string;
  readonly password: string;
  readonly role: Role;
};

export type LoginInput = {
  readonly email: string;
  readonly password: string;
};

export const registerAccount = (input: RegisterInput): Promise<SafeUser> =>
  requestJson(SafeUserCodec, '/auth/register', { method: 'POST', body: input });

export const loginAccount = (input: LoginInput): Promise<SafeUser> =>
  requestJson(SafeUserCodec, '/auth/login', { method: 'POST', body: input });

export const logoutAccount = (): Promise<void> => requestVoid('/auth/logout', { method: 'POST' });

export const fetchCurrentUser = (): Promise<SafeUser> => requestJson(SafeUserCodec, '/auth/me');

/**
 * Like `fetchCurrentUser`, but resolves to `null` when nobody is signed in
 * instead of throwing. Use this where "logged out" is an ordinary state — the
 * public landing page, the top nav — rather than an error. Only a 401 maps to
 * `null`; every other failure still throws, so a real outage is never silently
 * rendered as a signed-out page.
 */
export const fetchCurrentUserOrNull = async (): Promise<SafeUser | null> => {
  try {
    return await fetchCurrentUser();
  } catch (err: unknown) {
    if (err instanceof ApiUnauthorizedError) return null;
    throw err;
  }
};

// ── Properties ─────────────────────────────────────────────────────────

export type CreatePropertyInput = {
  readonly address: string;
  readonly unitNumber?: string;
  readonly city: string;
  readonly rent: number;
  readonly bedrooms: number;
  readonly requiredDocs: readonly DocumentType[];
};

export type UpdatePropertyInput = Partial<CreatePropertyInput> & {
  readonly status?: PropertyStatus;
};

/** PUBLIC — no auth required. */
export const fetchPublicPropertyByApplySlug = (slug: string): Promise<PublicProperty> =>
  requestJson(PublicPropertyCodec, `/properties/apply/${encodeURIComponent(slug)}`);

export const fetchProperties = (): Promise<readonly PropertyWithCount[]> =>
  requestJson(t.array(PropertyWithCountCodec), '/properties');

export const createProperty = (data: CreatePropertyInput): Promise<Property> =>
  requestJson(PropertyCodec, '/properties', { method: 'POST', body: data });

export const fetchPropertyById = (id: string): Promise<Property> =>
  requestJson(PropertyCodec, `/properties/${encodeURIComponent(id)}`);

export const updateProperty = (id: string, data: UpdatePropertyInput): Promise<Property> =>
  requestJson(PropertyCodec, `/properties/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: data,
  });

export const fetchPropertyApplications = (
  propertyId: string,
): Promise<readonly ApplicationCard[]> =>
  requestJson(
    t.array(ApplicationCardCodec),
    `/properties/${encodeURIComponent(propertyId)}/applications`,
  );

// ── Applications ───────────────────────────────────────────────────────

/**
 * Every application across all of this landlord's properties, in one
 * request (TEN-035 Gap 1) — the landlord-wide counterpart to
 * `fetchMyApplications`. Replaces the old N+1 pattern of calling
 * `fetchPropertyApplications` once per property returned by
 * `fetchProperties`.
 */
export const fetchLandlordApplications = (): Promise<readonly LandlordApplicationCard[]> =>
  requestJson(t.array(LandlordApplicationCardCodec), '/applications');

export type SubmitApplicationInput = {
  readonly applySlug: string;
  readonly allowedDocs: readonly DocumentType[];
  readonly requiredDocs: readonly DocumentType[];
  readonly consentGiven: true;
};

export const submitApplication = (
  data: SubmitApplicationInput,
): Promise<SubmitApplicationResult> =>
  requestJson(SubmitApplicationResultCodec, '/applications', { method: 'POST', body: data });

export const fetchMyApplications = (): Promise<readonly TenantApplicationSummary[]> =>
  requestJson(t.array(TenantApplicationSummaryCodec), '/applications/mine');

export const fetchApplicationById = (id: string): Promise<ApplicationDetail> =>
  requestJson(ApplicationDetailCodec, `/applications/${encodeURIComponent(id)}`);

export const updateApplicationStatus = (
  id: string,
  status: ApplicationStatus,
): Promise<ApplicationDetail> =>
  requestJson(ApplicationDetailCodec, `/applications/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { status },
  });

// ── Grants ─────────────────────────────────────────────────────────────

export type CreateGrantInput = {
  readonly allowedDocs: readonly DocumentType[];
  /** ISO 8601 datetime string — backend validates with z.string().datetime() */
  readonly expiresAt: string;
};

export const fetchGrants = (): Promise<readonly GrantSummary[]> =>
  requestJson(t.array(GrantSummaryCodec), '/grants');

export const createGrant = (
  applicationId: string,
  data: CreateGrantInput,
): Promise<CreatedGrant> =>
  requestJson(CreatedGrantCodec, `/applications/${encodeURIComponent(applicationId)}/grants`, {
    method: 'POST',
    body: data,
  });

export const revokeGrant = (applicationId: string, grantId: string): Promise<void> =>
  requestVoid(
    `/applications/${encodeURIComponent(applicationId)}/grants/${encodeURIComponent(grantId)}`,
    { method: 'DELETE' },
  );

// ── Documents ──────────────────────────────────────────────────────────

export type UploadUrlInput = {
  readonly type: DocumentType;
  readonly fileName: string;
  readonly mimeType: 'image/jpeg' | 'image/png' | 'application/pdf';
  readonly sizeBytes: number;
};

/** storageKey is stripped from the decoded result — see DocumentUploadUrlCodec. */
export const requestDocumentUploadUrl = (data: UploadUrlInput): Promise<DocumentUploadUrl> =>
  requestJson(DocumentUploadUrlCodec, '/documents/upload-url', { method: 'POST', body: data });

/**
 * Documents a grant shares with the requesting landlord. The backend runs the
 * same guard chain as the viewer (revocation, expiry, ownership, allowedDocs),
 * so this cannot be used to enumerate documents around the view guard.
 */
// ── Share links ────────────────────────────────────────────────────────

export const fetchShareLinks = (): Promise<readonly ShareLinkSummary[]> =>
  requestJson(t.array(ShareLinkSummaryCodec), '/share-links');

export type CreateShareLinkInput = {
  readonly recipientEmail: string;
  readonly recipientName: string;
  readonly relation: string;
  readonly allowedFacts: readonly FactCategory[];
  readonly expiresAt: string;
};

export const createShareLink = (input: CreateShareLinkInput): Promise<CreateShareLinkResult> =>
  requestJson(CreateShareLinkResultCodec, '/share-links', { method: 'POST', body: input });

export const revokeShareLink = (id: string): Promise<void> =>
  requestVoid(`/share-links/${encodeURIComponent(id)}`, { method: 'DELETE' });

/**
 * Public — no auth. The token goes in the BODY, never the path: the backend
 * logs `${method} ${path}` and a share token is a bearer credential.
 * `clientIp` is forwarded for the audit trail but recorded by the backend as
 * caller-reported, not observed.
 */
export const validateShareToken = (
  token: string,
  clientIp?: string,
): Promise<ValidateTokenResult> =>
  requestJson(ValidateTokenResultCodec, '/share-links/validate', {
    method: 'POST',
    body: { token, ...(clientIp === undefined ? {} : { clientIp }) },
  });

export const fetchGrantDocuments = (grantId: string): Promise<readonly GrantedDocument[]> =>
  requestJson(t.array(GrantedDocumentCodec), `/documents?grantId=${encodeURIComponent(grantId)}`);

export const fetchDocumentViewUrl = (
  documentId: string,
  grantId: string,
): Promise<DocumentViewUrl> =>
  requestJson(DocumentViewUrlCodec, `/documents/${encodeURIComponent(documentId)}/url`, {
    query: { grantId },
  });

// ── Profile ────────────────────────────────────────────────────────────

export type AddReferenceInput = {
  readonly name: string;
  readonly relationship: string;
  readonly phone?: string;
  readonly email?: string;
};

/** documents[].storageKey is stripped from the decoded result — see ProfileDocumentCodec. */
export const fetchProfile = (): Promise<Profile> => requestJson(ProfileCodec, '/profile');

export const addProfileReference = (data: AddReferenceInput): Promise<TenantReference> =>
  requestJson(TenantReferenceCodec, '/profile/references', { method: 'POST', body: data });

export const removeProfileReference = (id: string): Promise<void> =>
  requestVoid(`/profile/references/${encodeURIComponent(id)}`, { method: 'DELETE' });

// ── Notifications ──────────────────────────────────────────────────────

export const fetchNotifications = (): Promise<readonly Notification[]> =>
  requestJson(t.array(NotificationCodec), '/notifications');

export const markNotificationRead = (id: string): Promise<void> =>
  requestVoid(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' });
