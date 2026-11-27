import { describe, it, expect } from 'vitest';
import jwt from 'jsonwebtoken';
import { generateAccessToken, generateRefreshToken, tokenBlacklist } from '../../src/middleware/auth.js';
import { config } from '../../src/config/index.js';
import { UserPayload } from '../../src/types/index.js';

describe('Authentication & Token Security Layer', () => {
  const dummyPayload: UserPayload = {
    id: 'user-test-123',
    email: 'test@fortressqa.dev',
    organizationId: 'org-test-456',
    role: 'standard_user',
    fullName: 'Test User',
  };

  it('generates valid JWT access tokens with proper claims', () => {
    const token = generateAccessToken(dummyPayload);
    expect(token).toBeDefined();

    const decoded = jwt.verify(token, config.jwtSecret) as UserPayload;
    expect(decoded.id).toBe(dummyPayload.id);
    expect(decoded.email).toBe(dummyPayload.email);
    expect(decoded.organizationId).toBe(dummyPayload.organizationId);
    expect(decoded.role).toBe(dummyPayload.role);
  });

  it('generates distinct refresh tokens with separate signing secrets', () => {
    const refreshToken = generateRefreshToken(dummyPayload);
    expect(refreshToken).toBeDefined();

    // Verification with access token secret should fail
    expect(() => jwt.verify(refreshToken, config.jwtSecret)).toThrow();

    // Verification with refresh secret should succeed
    const decoded = jwt.verify(refreshToken, config.refreshSecret) as { id: string };
    expect(decoded.id).toBe(dummyPayload.id);
  });

  it('rejects tampered or forged JWT signatures', () => {
    const token = generateAccessToken(dummyPayload);
    const tampered = token.slice(0, -6) + 'abc123';

    expect(() => jwt.verify(tampered, config.jwtSecret)).toThrow();
  });

  it('enforces token revocation via blacklist', () => {
    const token = generateAccessToken(dummyPayload);
    expect(tokenBlacklist.has(token)).toBe(false);

    tokenBlacklist.add(token);
    expect(tokenBlacklist.has(token)).toBe(true);
  });
});
