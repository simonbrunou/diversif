import { beforeEach, describe, expect, it, mock } from 'bun:test';
import { testDb, resetTestDb } from '../../test/db';

mock.module('#lib/server/db/index.js', () => ({ db: testDb }));

const mocks = {
  generateRegistrationOptions: mock(),
  verifyRegistrationResponse: mock(),
  generateAuthenticationOptions: mock(),
  verifyAuthenticationResponse: mock()
};

mock.module('@simplewebauthn/server', () => mocks);

import {
  RP_NAME,
  buildAuthenticationOptions,
  buildRegistrationOptions,
  deletePasskey,
  findPasskey,
  finishAuthentication,
  finishRegistration,
  listPasskeys,
  PASSKEY_AUTH_FAILED_MESSAGE,
  renamePasskey
} from './passkeys';
import { users } from './db/schema';
import { eq } from 'drizzle-orm';
import { cose } from '@simplewebauthn/server/helpers';
import { seedPasskey, seedUser } from './passkeys-test-fixtures';

beforeEach(async () => {
  await resetTestDb();
  mocks.generateRegistrationOptions.mockReset();
  mocks.verifyRegistrationResponse.mockReset();
  mocks.generateAuthenticationOptions.mockReset();
  mocks.verifyAuthenticationResponse.mockReset();
});

describe('listPasskeys / findPasskey / deletePasskey / renamePasskey', () => {
  it('lists, finds, renames, and deletes', async () => {
    const u = await seedUser();
    const other = await testDb
      .insert(users)
      .values({
        email: 'b@example.com',
        passwordHash: 'h',
        displayName: 'B',
        createdAt: new Date()
      })
      .returning();
    await seedPasskey(u.id, { id: 'a' });
    await seedPasskey(u.id, { id: 'b', name: 'Other Key' });
    await seedPasskey(other[0].id, { id: 'c' });

    expect((await listPasskeys(u.id)).map((p) => p.id).sort()).toEqual(['a', 'b']);
    expect((await findPasskey('a'))?.id).toBe('a');
    expect(await findPasskey('missing')).toBeUndefined();

    expect(await renamePasskey(u.id, 'a', '  My Phone  ')).toBe(true);
    expect((await findPasskey('a'))?.name).toBe('My Phone');

    // Empty name rejected.
    expect(await renamePasskey(u.id, 'a', '   ')).toBe(false);

    // Wrong owner cannot rename or delete.
    expect(await renamePasskey(other[0].id, 'a', 'Hijack')).toBe(false);
    expect(await deletePasskey(other[0].id, 'a')).toBe(false);

    // Unknown id.
    expect(await renamePasskey(u.id, 'nope', 'X')).toBe(false);
    expect(await deletePasskey(u.id, 'nope')).toBe(false);

    expect(await deletePasskey(u.id, 'a')).toBe(true);
    expect(await findPasskey('a')).toBeUndefined();
  });

  it('truncates very long names on rename', async () => {
    const u = await seedUser();
    await seedPasskey(u.id, { id: 'a' });
    const long = 'x'.repeat(200);
    expect(await renamePasskey(u.id, 'a', long)).toBe(true);
    expect((await findPasskey('a'))?.name.length).toBe(80);
  });
});

// ES384 stays out of the algorithms registration offers and verifies, to keep
// the decoy's timing match (#816); the rest of SimpleWebAuthn's default list
// stays, in its order. ML-DSA-44 heads that list only where the runtime
// supports it, so the order check leaves it out.
function expectAlgorithmsWithoutES384(ids: number[]) {
  expect(ids).not.toContain(cose.COSEALG.ES384);
  expect(ids.filter((id) => id !== cose.COSEALG.ML_DSA_44)).toEqual([
    cose.COSEALG.EdDSA,
    cose.COSEALG.ES256,
    cose.COSEALG.RS256
  ]);
}

describe('buildRegistrationOptions', () => {
  it('passes the right RP context and excludes existing credentials', async () => {
    const u = await seedUser();
    await seedPasskey(u.id, { id: 'existing', transports: ['usb', 'internal'] });

    mocks.generateRegistrationOptions.mockResolvedValue({ challenge: 'ch' });

    await buildRegistrationOptions({
      userId: u.id,
      email: u.email,
      displayName: u.displayName,
      rpID: 'example.com'
    });

    expect(mocks.generateRegistrationOptions).toHaveBeenCalledTimes(1);
    const args = mocks.generateRegistrationOptions.mock.calls[0][0];
    expect(args.rpName).toBe(RP_NAME);
    expect(args.rpID).toBe('example.com');
    expect(args.userName).toBe(u.email);
    expect(args.userDisplayName).toBe(u.displayName);
    expect(args.excludeCredentials).toEqual([{ id: 'existing', transports: ['usb', 'internal'] }]);
    expectAlgorithmsWithoutES384(args.supportedAlgorithmIDs);
  });

  // The defensive parseTransports() helper used to swallow malformed text-
  // encoded JSON in the column; the column is now jsonb-typed and Postgres
  // enforces the array shape at write time, so the malformed-input branches
  // are unreachable from production code paths and no longer tested.
});

describe('buildAuthenticationOptions', () => {
  it('forwards the rpID and prefers user verification', async () => {
    mocks.generateAuthenticationOptions.mockResolvedValue({ challenge: 'ch' });
    await buildAuthenticationOptions({ rpID: 'example.com' });
    expect(mocks.generateAuthenticationOptions).toHaveBeenCalledWith({
      rpID: 'example.com',
      userVerification: 'preferred'
    });
  });
});

describe('finishRegistration', () => {
  function makeResponse(transports?: string[]) {
    return {
      id: 'cred-id',
      response: { transports }
    } as unknown as Parameters<typeof finishRegistration>[0]['response'];
  }

  it('persists a verified credential', async () => {
    const u = await seedUser();
    mocks.verifyRegistrationResponse.mockResolvedValue({
      verified: true,
      registrationInfo: {
        credential: {
          id: 'new-cred',
          publicKey: new Uint8Array([1, 2, 3]),
          counter: 7
        },
        credentialDeviceType: 'multiDevice',
        credentialBackedUp: true
      }
    });

    const result = await finishRegistration({
      userId: u.id,
      response: { id: 'new-cred', response: { transports: ['internal'] } } as never,
      expectedChallenge: 'ch',
      expectedOrigin: 'https://example.com',
      expectedRPID: 'example.com',
      name: '  '
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.passkey.id).toBe('new-cred');
    expect(result.passkey.counter).toBe(7);
    expect(result.passkey.deviceType).toBe('multiDevice');
    expect(result.passkey.backedUp).toBe(true);
    // Empty name falls back to "Passkey".
    expect(result.passkey.name).toBe('Passkey');
    expect(result.passkey.transports).toEqual(['internal']);
    // The challenge/origin/RP ID passed into finishRegistration must actually
    // reach the crypto verifier, not just be accepted and ignored.
    expect(mocks.verifyRegistrationResponse).toHaveBeenCalledWith(
      expect.objectContaining({
        expectedChallenge: 'ch',
        expectedOrigin: 'https://example.com',
        expectedRPID: 'example.com'
      })
    );
    expectAlgorithmsWithoutES384(
      mocks.verifyRegistrationResponse.mock.calls[0][0].supportedAlgorithmIDs
    );
  });

  it('defaults transports to []', async () => {
    const u = await seedUser();
    mocks.verifyRegistrationResponse.mockResolvedValue({
      verified: true,
      registrationInfo: {
        credential: {
          id: 'new-cred',
          publicKey: new Uint8Array([1]),
          counter: 0
        },
        credentialDeviceType: 'singleDevice',
        credentialBackedUp: false
      }
    });
    const result = await finishRegistration({
      userId: u.id,
      response: makeResponse(),
      expectedChallenge: 'ch',
      expectedOrigin: 'https://example.com',
      expectedRPID: 'example.com',
      name: 'My Key'
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.passkey.transports).toEqual([]);
    expect(result.passkey.name).toBe('My Key');
  });

  it('rejects duplicate credential ids', async () => {
    const u = await seedUser();
    await seedPasskey(u.id, { id: 'dup' });
    mocks.verifyRegistrationResponse.mockResolvedValue({
      verified: true,
      registrationInfo: {
        credential: { id: 'dup', publicKey: new Uint8Array([1]), counter: 0 },
        credentialDeviceType: 'singleDevice',
        credentialBackedUp: false
      }
    });
    const result = await finishRegistration({
      userId: u.id,
      response: makeResponse(),
      expectedChallenge: 'ch',
      expectedOrigin: 'https://example.com',
      expectedRPID: 'example.com',
      name: 'Dup'
    });
    expect(result.ok).toBe(false);
  });

  it('returns the verifier error message', async () => {
    const u = await seedUser();
    mocks.verifyRegistrationResponse.mockRejectedValue(new Error('boom'));
    const result = await finishRegistration({
      userId: u.id,
      response: makeResponse(),
      expectedChallenge: 'ch',
      expectedOrigin: 'https://example.com',
      expectedRPID: 'example.com',
      name: 'X'
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe('boom');
  });

  it('returns a fallback message when the thrown value is not an Error', async () => {
    const u = await seedUser();
    mocks.verifyRegistrationResponse.mockRejectedValue('nope');
    const result = await finishRegistration({
      userId: u.id,
      response: makeResponse(),
      expectedChallenge: 'ch',
      expectedOrigin: 'https://example.com',
      expectedRPID: 'example.com',
      name: 'X'
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe('Verification failed');
  });

  it('returns an error when not verified', async () => {
    const u = await seedUser();
    mocks.verifyRegistrationResponse.mockResolvedValue({ verified: false });
    const result = await finishRegistration({
      userId: u.id,
      response: makeResponse(),
      expectedChallenge: 'ch',
      expectedOrigin: 'https://example.com',
      expectedRPID: 'example.com',
      name: 'X'
    });
    expect(result.ok).toBe(false);
  });
});

describe('finishAuthentication', () => {
  function authResponse(id = 'cred-id') {
    return { id } as unknown as Parameters<typeof finishAuthentication>[0]['response'];
  }

  it('updates counter, lastUsedAt, and backedUp on success', async () => {
    const u = await seedUser();
    await seedPasskey(u.id);
    mocks.verifyAuthenticationResponse.mockResolvedValue({
      verified: true,
      authenticationInfo: {
        credentialID: 'cred-id',
        newCounter: 12,
        userVerified: true,
        credentialDeviceType: 'singleDevice',
        credentialBackedUp: true,
        origin: 'https://example.com',
        rpID: 'example.com'
      }
    });

    const result = await finishAuthentication({
      response: authResponse(),
      expectedChallenge: 'ch',
      expectedOrigin: 'https://example.com',
      expectedRPID: 'example.com'
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.passkey.counter).toBe(12);
    expect(result.passkey.backedUp).toBe(true);
    expect(result.passkey.lastUsedAt).toBeInstanceOf(Date);
    expect(result.userId).toBe(u.id);
    // The challenge/origin/RP ID passed into finishAuthentication must
    // actually reach the crypto verifier, not just be accepted and ignored.
    expect(mocks.verifyAuthenticationResponse).toHaveBeenCalledWith(
      expect.objectContaining({
        expectedChallenge: 'ch',
        expectedOrigin: 'https://example.com',
        expectedRPID: 'example.com'
      })
    );
  });

  it('succeeds when the authenticator reports no user verification (documented requireUserVerification:false policy)', async () => {
    const u = await seedUser();
    await seedPasskey(u.id);
    mocks.verifyAuthenticationResponse.mockResolvedValue({
      verified: true,
      authenticationInfo: {
        credentialID: 'cred-id',
        newCounter: 1,
        userVerified: false,
        credentialDeviceType: 'singleDevice',
        credentialBackedUp: false,
        origin: 'https://example.com',
        rpID: 'example.com'
      }
    });

    const result = await finishAuthentication({
      response: authResponse(),
      expectedChallenge: 'ch',
      expectedOrigin: 'https://example.com',
      expectedRPID: 'example.com'
    });

    // finishAuthentication passes requireUserVerification: false to the
    // verifier by design (possession-only proof is accepted); a userVerified:
    // false authenticationInfo must still result in success.
    expect(result.ok).toBe(true);
    expect(mocks.verifyAuthenticationResponse).toHaveBeenCalledWith(
      expect.objectContaining({ requireUserVerification: false })
    );
  });

  it('rejects unknown credentials', async () => {
    const result = await finishAuthentication({
      response: authResponse('missing'),
      expectedChallenge: 'ch',
      expectedOrigin: 'https://example.com',
      expectedRPID: 'example.com'
    });
    expect(result.ok).toBe(false);
  });

  it('runs the verifier on an unknown credential and still fails when it verifies', async () => {
    const u = await seedUser();
    await seedPasskey(u.id);
    mocks.verifyAuthenticationResponse.mockResolvedValue({
      verified: true,
      authenticationInfo: { newCounter: 1, credentialBackedUp: false }
    });
    const response = authResponse('missing');

    const result = await finishAuthentication({
      response,
      expectedChallenge: 'ch',
      expectedOrigin: 'https://example.com',
      expectedRPID: 'example.com'
    });

    expect(result).toEqual({ ok: false, error: PASSKEY_AUTH_FAILED_MESSAGE });
    expect(mocks.verifyAuthenticationResponse).toHaveBeenCalledTimes(1);
    const args = mocks.verifyAuthenticationResponse.mock.calls[0][0];
    expect(args).toMatchObject({
      expectedChallenge: 'ch',
      expectedOrigin: 'https://example.com',
      expectedRPID: 'example.com',
      requireUserVerification: false
    });
    expect(args.response).toBe(response);
    expect(await findPasskey(args.credential.id)).toBeUndefined();
  });

  it('returns the uniform failure message on an unknown credential when the verifier throws', async () => {
    mocks.verifyAuthenticationResponse.mockRejectedValue(new Error('bad'));
    const result = await finishAuthentication({
      response: authResponse('missing'),
      expectedChallenge: 'ch',
      expectedOrigin: 'https://example.com',
      expectedRPID: 'example.com'
    });
    expect(mocks.verifyAuthenticationResponse).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ ok: false, error: PASSKEY_AUTH_FAILED_MESSAGE });
  });

  it('cascades deletion when the owning user is removed', async () => {
    const u = await seedUser();
    await seedPasskey(u.id);
    await testDb.delete(users).where(eq(users.id, u.id));
    // FK cascade should have removed the passkey row.
    const result = await finishAuthentication({
      response: authResponse(),
      expectedChallenge: 'ch',
      expectedOrigin: 'https://example.com',
      expectedRPID: 'example.com'
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe(PASSKEY_AUTH_FAILED_MESSAGE);
  });

  it('returns the uniform failure message when the verifier throws', async () => {
    const u = await seedUser();
    await seedPasskey(u.id);
    mocks.verifyAuthenticationResponse.mockRejectedValue(new Error('bad'));
    const result = await finishAuthentication({
      response: authResponse(),
      expectedChallenge: 'ch',
      expectedOrigin: 'https://example.com',
      expectedRPID: 'example.com'
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe(PASSKEY_AUTH_FAILED_MESSAGE);
  });

  it('returns the uniform failure message when the verifier throws a non-Error', async () => {
    const u = await seedUser();
    await seedPasskey(u.id);
    mocks.verifyAuthenticationResponse.mockRejectedValue('nope');
    const result = await finishAuthentication({
      response: authResponse(),
      expectedChallenge: 'ch',
      expectedOrigin: 'https://example.com',
      expectedRPID: 'example.com'
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe(PASSKEY_AUTH_FAILED_MESSAGE);
  });

  it('rejects when not verified', async () => {
    const u = await seedUser();
    await seedPasskey(u.id);
    mocks.verifyAuthenticationResponse.mockResolvedValue({ verified: false });
    const result = await finishAuthentication({
      response: authResponse(),
      expectedChallenge: 'ch',
      expectedOrigin: 'https://example.com',
      expectedRPID: 'example.com'
    });
    expect(result.ok).toBe(false);
  });

  it('passes the stored transports to the verifier', async () => {
    const u = await seedUser();
    await seedPasskey(u.id, { transports: ['usb'] });
    mocks.verifyAuthenticationResponse.mockResolvedValue({
      verified: true,
      authenticationInfo: {
        credentialID: 'cred-id',
        newCounter: 1,
        userVerified: true,
        credentialDeviceType: 'singleDevice',
        credentialBackedUp: false,
        origin: 'https://example.com',
        rpID: 'example.com'
      }
    });
    await finishAuthentication({
      response: authResponse(),
      expectedChallenge: 'ch',
      expectedOrigin: 'https://example.com',
      expectedRPID: 'example.com'
    });
    expect(mocks.verifyAuthenticationResponse.mock.calls[0][0].credential.transports).toEqual([
      'usb'
    ]);
  });

  // The verifier gets counter 0 so a stored counter above 0 does not make it
  // stop at its counter check before the signature check (#816);
  // finishAuthentication applies the counter rule after it.
  describe('signature counter', () => {
    async function authenticate(storedCounter: number, newCounter: number) {
      const u = await seedUser();
      const lastUsedAt = new Date('2026-01-01T00:00:00Z');
      await seedPasskey(u.id, { counter: storedCounter, backedUp: false, lastUsedAt });
      mocks.verifyAuthenticationResponse.mockResolvedValue({
        verified: true,
        authenticationInfo: { newCounter, credentialBackedUp: true }
      });
      const result = await finishAuthentication({
        response: authResponse(),
        expectedChallenge: 'ch',
        expectedOrigin: 'https://example.com',
        expectedRPID: 'example.com'
      });
      return { result, lastUsedAt, row: await findPasskey('cred-id') };
    }

    it('passes counter 0 to the verifier when the stored counter is 5', async () => {
      await authenticate(5, 6);
      expect(mocks.verifyAuthenticationResponse.mock.calls[0][0].credential.counter).toBe(0);
    });

    it.each([3, 5])(
      'refuses a response counter of %i against a stored counter of 5 and keeps the row',
      async (newCounter) => {
        const { result, lastUsedAt, row } = await authenticate(5, newCounter);
        expect(result).toEqual({ ok: false, error: PASSKEY_AUTH_FAILED_MESSAGE });
        expect(row).toMatchObject({ counter: 5, backedUp: false, lastUsedAt });
      }
    );

    it('accepts a response counter above the stored one and stores it', async () => {
      const { result, row } = await authenticate(5, 6);
      expect(result.ok).toBe(true);
      expect(row?.counter).toBe(6);
    });

    it('accepts counter 0 against a stored counter of 0 (a passkey that does not count)', async () => {
      const { result, row } = await authenticate(0, 0);
      expect(result.ok).toBe(true);
      expect(row?.counter).toBe(0);
    });
  });
});
