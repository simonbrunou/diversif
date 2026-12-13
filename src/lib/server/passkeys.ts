import { error } from '@sveltejs/kit';
import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { and, eq, lt } from 'drizzle-orm';
import {
  generateRegistrationOptions,
  getDefaultSupportedAlgorithmIDs,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse
} from '@simplewebauthn/server';
import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
  AuthenticationResponseJSON,
  WebAuthnCredential
} from '@simplewebauthn/server';
import { cose, isoCBOR } from '@simplewebauthn/server/helpers';
import { db } from './db';
import { passkeys, webauthnChallenges, type Passkey } from './db/schema';

export const RP_NAME = 'Diversif';
/**
 * Stable WebAuthn Relying Party ID — a bare registrable domain, not a full
 * origin. The default keeps prod + `*.diversif.app` previews in one passkey
 * scope; self-hosted deployments must set WEBAUTHN_RP_ID to their own host
 * (for local Docker, `localhost`).
 */
const DEFAULT_RP_ID = 'diversif.app';

function resolveRPID(): string {
  const raw = process.env.WEBAUTHN_RP_ID?.trim();
  if (!raw) return DEFAULT_RP_ID;
  const rpID = raw.toLowerCase();
  if (
    rpID.includes('://') ||
    rpID.includes('/') ||
    rpID.includes(':') ||
    rpID.startsWith('.') ||
    rpID.endsWith('.')
  ) {
    throw new Error('WEBAUTHN_RP_ID must be a bare hostname such as diversif.app');
  }
  return rpID;
}

export const RP_ID = resolveRPID();

export function isOriginAllowedForRPID(origin: string, rpID: string = RP_ID): boolean {
  try {
    const host = new URL(origin).hostname.toLowerCase();
    return host === rpID || host.endsWith(`.${rpID}`);
  } catch {
    return false;
  }
}

/**
 * Guard shared by both WebAuthn verify endpoints: refuse a request whose origin
 * is outside the RP ID scope (a 500 — it means the host is misconfigured, not
 * that the user did anything wrong).
 */
export function assertRpidOrigin(origin: string): void {
  if (!isOriginAllowedForRPID(origin)) {
    throw error(500, 'Configuration WebAuthn invalide pour cet hôte.');
  }
}

/**
 * Parse + validate the JSON body shared by both verify endpoints. Returns the
 * ceremony `response` object (and the optional `name`, used only by
 * registration). Throws a 400 on malformed JSON or a missing response.
 */
export async function parsePasskeyResponseBody(
  request: Request
): Promise<{ response: object; name?: unknown }> {
  let body: { response?: unknown; name?: unknown };
  try {
    body = await request.json();
  } catch {
    throw error(400, 'JSON invalide');
  }
  if (!body.response || typeof body.response !== 'object') {
    throw error(400, 'Réponse manquante');
  }
  return { response: body.response, name: body.name };
}
export const PASSKEY_CHALLENGE_COOKIE = 'wa_challenge';
// Conditional-UI ceremonies fire automatically on page load and would otherwise
// stomp on an in-flight registration/authentication challenge in another tab;
// they get their own cookie so the two flows can coexist.
export const PASSKEY_CHALLENGE_AUTOFILL_COOKIE = 'wa_challenge_autofill';
export const PASSKEY_CHALLENGE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function newToken(): string {
  return randomBytes(32).toString('hex');
}

function bufferToBase64Url(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('base64url');
}

function base64UrlToBuffer(value: string): Uint8Array<ArrayBuffer> {
  const src = Buffer.from(value, 'base64url');
  const buf = new ArrayBuffer(src.byteLength);
  const out = new Uint8Array(buf);
  out.set(src);
  return out;
}

// COSE public key of an ES256 (P-256) key pair made once at module load and
// never stored. finishAuthentication verifies a response whose credential id
// matches no stored passkey against this key, so that branch runs the same
// verifier as a stored ES256 passkey given a wrong signature.
const DECOY_PUBLIC_KEY = buildDecoyPublicKey();

function buildDecoyPublicKey(): Uint8Array<ArrayBuffer> {
  const jwk = generateKeyPairSync('ec', { namedCurve: 'P-256' }).publicKey.export({
    format: 'jwk'
  });
  if (!jwk.x || !jwk.y) throw new Error('P-256 public key without x or y');
  const key = new Map<number, number | Uint8Array>([
    [cose.COSEKEYS.kty, cose.COSEKTY.EC2],
    [cose.COSEKEYS.alg, cose.COSEALG.ES256],
    [cose.COSEKEYS.crv, cose.COSECRV.P256],
    [cose.COSEKEYS.x, base64UrlToBuffer(jwk.x)],
    [cose.COSEKEYS.y, base64UrlToBuffer(jwk.y)]
  ]);
  return isoCBOR.encode(key);
}

type StoredChallenge = {
  token: string;
  challenge: string;
  expiresAt: Date;
};

export async function purgeExpiredChallenges(now: Date = new Date()): Promise<void> {
  await db.delete(webauthnChallenges).where(lt(webauthnChallenges.expiresAt, now));
}

export async function createChallenge(opts: {
  challenge: string;
  purpose: 'registration' | 'authentication';
  userId?: number | null;
}): Promise<StoredChallenge> {
  await purgeExpiredChallenges();
  const token = newToken();
  const expiresAt = new Date(Date.now() + PASSKEY_CHALLENGE_TTL_MS);
  await db.insert(webauthnChallenges).values({
    token,
    challenge: opts.challenge,
    purpose: opts.purpose,
    userId: opts.userId ?? null,
    expiresAt
  });
  return { token, challenge: opts.challenge, expiresAt };
}

export async function consumeChallenge(
  token: string,
  purpose: 'registration' | 'authentication'
): Promise<{ challenge: string; userId: number | null } | null> {
  if (!token) return null;
  // Atomic single-use consume: DELETE … RETURNING is the one operation, so two
  // concurrent verifies with the same token can never both walk away with a
  // valid challenge : exactly one request receives a row, the other gets none.
  // We DELETE on the bare token (mirrors prior "always remove if it exists,
  // even if expired" behaviour) and post-filter purpose / expiry in JS.
  const rows = await db
    .delete(webauthnChallenges)
    .where(eq(webauthnChallenges.token, token))
    .returning({
      challenge: webauthnChallenges.challenge,
      userId: webauthnChallenges.userId,
      purpose: webauthnChallenges.purpose,
      expiresAt: webauthnChallenges.expiresAt
    });
  const row = rows[0];
  if (!row) return null;
  if (row.purpose !== purpose) return null;
  if (row.expiresAt <= new Date()) return null;
  return { challenge: row.challenge, userId: row.userId ?? null };
}

export async function listPasskeys(userId: number): Promise<Passkey[]> {
  return db.select().from(passkeys).where(eq(passkeys.userId, userId));
}

export async function findPasskey(credentialId: string): Promise<Passkey | undefined> {
  const rows = await db.select().from(passkeys).where(eq(passkeys.id, credentialId)).limit(1);
  return rows[0];
}

export async function deletePasskey(userId: number, credentialId: string): Promise<boolean> {
  // The returned array's length tells us whether the row existed (bun:sqlite's
  // delete builder doesn't expose an affected-rows count).
  const deleted = await db
    .delete(passkeys)
    .where(and(eq(passkeys.id, credentialId), eq(passkeys.userId, userId)))
    .returning({ id: passkeys.id });
  return deleted.length > 0;
}

export async function renamePasskey(
  userId: number,
  credentialId: string,
  name: string
): Promise<boolean> {
  const trimmed = name.trim();
  if (!trimmed) return false;
  const updated = await db
    .update(passkeys)
    .set({ name: trimmed.slice(0, 80) })
    .where(and(eq(passkeys.id, credentialId), eq(passkeys.userId, userId)))
    .returning({ id: passkeys.id });
  return updated.length > 0;
}

/**
 * The public key algorithms a new passkey may use, offered at registration
 * and enforced when its response is verified. SimpleWebAuthn 14.2 put ES384
 * first after ML-DSA-44 in its default list. A failed P-384 verify costs
 * about ten times a P-256 one (500 us against 48 us under Bun 1.4.5), so an
 * ES384 passkey would widen the timing gap that finishAuthentication's ES256
 * decoy closes (#816). This is the default list minus ES384, the list 14.1
 * used.
 */
function supportedAlgorithmIDs(): number[] {
  return getDefaultSupportedAlgorithmIDs().filter((id) => id !== cose.COSEALG.ES384);
}

export async function buildRegistrationOptions(opts: {
  userId: number;
  email: string;
  displayName: string;
  rpID: string;
}): Promise<PublicKeyCredentialCreationOptionsJSON> {
  const existing = await listPasskeys(opts.userId);
  // The WebAuthn user handle should be a stable, opaque identifier : we use
  // the numeric user id encoded as bytes.
  const userIdBytes = new TextEncoder().encode(String(opts.userId));
  return generateRegistrationOptions({
    rpName: RP_NAME,
    rpID: opts.rpID,
    userID: userIdBytes,
    userName: opts.email,
    userDisplayName: opts.displayName,
    attestationType: 'none',
    supportedAlgorithmIDs: supportedAlgorithmIDs(),
    excludeCredentials: existing.map((c) => ({
      id: c.id,
      transports: c.transports
    })),
    authenticatorSelection: {
      // The login flow is username-less and does not send `allowCredentials`,
      // so only discoverable (resident) credentials can be used to sign in.
      // Force the authenticator to create a discoverable credential, otherwise
      // some keys downgrade and the resulting credential is unusable.
      residentKey: 'required',
      requireResidentKey: true,
      userVerification: 'preferred'
    }
  });
}

export async function buildAuthenticationOptions(opts: {
  rpID: string;
}): Promise<PublicKeyCredentialRequestOptionsJSON> {
  return generateAuthenticationOptions({
    rpID: opts.rpID,
    userVerification: 'preferred'
  });
}

type RegistrationResult = { ok: true; passkey: Passkey } | { ok: false; error: string };

export async function finishRegistration(opts: {
  userId: number;
  response: RegistrationResponseJSON;
  expectedChallenge: string;
  expectedOrigin: string;
  expectedRPID: string;
  name: string;
}): Promise<RegistrationResult> {
  let verification;
  try {
    verification = await verifyRegistrationResponse({
      response: opts.response,
      expectedChallenge: opts.expectedChallenge,
      expectedOrigin: opts.expectedOrigin,
      expectedRPID: opts.expectedRPID,
      supportedAlgorithmIDs: supportedAlgorithmIDs(),
      // Deliberate downgrade. We request `userVerification: 'preferred'` at
      // options-generation time but accept responses without UV here, so
      // hardware authenticators that don't surface a PIN/biometric (e.g.
      // basic security keys) can still be used. Passkeys with platform
      // biometrics will perform UV anyway. The trade-off: a stolen unlocked
      // device could authenticate without a re-prompt : which is the same
      // threat model as a stolen unlocked browser session, since we already
      // gate sensitive flows (account deletion, password change) behind
      // their own confirmation steps.
      requireUserVerification: false
    });
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Verification failed' };
  }

  if (!verification.verified || !verification.registrationInfo) {
    return { ok: false, error: 'Registration could not be verified' };
  }

  const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;

  const existing = await findPasskey(credential.id);
  if (existing) {
    return { ok: false, error: 'Cette clé est déjà enregistrée.' };
  }

  const trimmedName = opts.name.trim().slice(0, 80) || 'Passkey';

  const inserted = await db
    .insert(passkeys)
    .values({
      id: credential.id,
      userId: opts.userId,
      publicKey: bufferToBase64Url(credential.publicKey),
      counter: credential.counter,
      transports: opts.response.response.transports ?? [],
      deviceType: credentialDeviceType,
      backedUp: credentialBackedUp,
      name: trimmedName,
      createdAt: new Date(),
      lastUsedAt: null
    })
    .returning();

  return { ok: true, passkey: inserted[0] };
}

type AuthenticationResult =
  { ok: true; passkey: Passkey; userId: number } | { ok: false; error: string };

// Single error string returned for every failure mode in finishAuthentication
// (unknown credential, bad signature, unverified). Distinct messages would
// give an unauthenticated probe a content oracle for credential existence.
export const PASSKEY_AUTH_FAILED_MESSAGE = "Échec de l'authentification.";

export async function finishAuthentication(opts: {
  response: AuthenticationResponseJSON;
  expectedChallenge: string;
  expectedOrigin: string;
  expectedRPID: string;
}): Promise<AuthenticationResult> {
  const stored = await findPasskey(opts.response.id);
  // A credential id that matches no stored passkey still goes through the
  // verifier, against the decoy key. On both branches the verifier runs the
  // same checks in the same order and stops at the first that fails. A
  // response that passes every check before the signature check reaches it,
  // so with an unknown id it costs about what it costs against a stored ES256
  // passkey with a wrong signature. The costs differ for a stored key of
  // another algorithm (ML-DSA-44, EdDSA, RS256).
  //
  // The verifier gets counter 0 on both branches. It checks the counter before
  // the signature, so a stored counter above 0, against a response counter at
  // or below it, would make a known id fail there, sooner than the decoy, and
  // tell the caller that the id exists (#816). The counter rule runs below
  // instead, once the verifier has checked the signature.
  const credential: WebAuthnCredential = stored
    ? {
        id: stored.id,
        publicKey: base64UrlToBuffer(stored.publicKey),
        counter: 0,
        transports: stored.transports
      }
    : { id: opts.response.id, publicKey: DECOY_PUBLIC_KEY, counter: 0 };

  let verification;
  try {
    verification = await verifyAuthenticationResponse({
      response: opts.response,
      expectedChallenge: opts.expectedChallenge,
      expectedOrigin: opts.expectedOrigin,
      expectedRPID: opts.expectedRPID,
      credential,
      // Mirrors the registration choice : see finishRegistration above for
      // the full rationale.
      requireUserVerification: false
    });
  } catch {
    return { ok: false, error: PASSKEY_AUTH_FAILED_MESSAGE };
  }

  // An unknown credential fails here even when the verifier reports success,
  // with the same message as a wrong signature: a distinct message would
  // tell the caller which branch ran.
  if (!stored || !verification.verified) {
    return { ok: false, error: PASSKEY_AUTH_FAILED_MESSAGE };
  }

  // The verifier's counter rule, which never fails against counter 0: once
  // either counter is above 0, the response counter must exceed the stored
  // one. A response that fails it leaves the stored row as it was.
  const { newCounter } = verification.authenticationInfo;
  if ((newCounter > 0 || stored.counter > 0) && newCounter <= stored.counter) {
    return { ok: false, error: PASSKEY_AUTH_FAILED_MESSAGE };
  }

  const updated = await db
    .update(passkeys)
    .set({
      counter: newCounter,
      backedUp: verification.authenticationInfo.credentialBackedUp,
      lastUsedAt: new Date()
    })
    .where(eq(passkeys.id, stored.id))
    .returning();

  return { ok: true, passkey: updated[0], userId: stored.userId };
}

export function publicPasskey(p: Passkey) {
  return {
    id: p.id,
    name: p.name,
    deviceType: p.deviceType,
    backedUp: p.backedUp,
    createdAt: p.createdAt.getTime(),
    lastUsedAt: p.lastUsedAt ? p.lastUsedAt.getTime() : null
  };
}
