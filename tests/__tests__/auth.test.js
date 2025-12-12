/**
 * AUTH MODULE TESTS
 * =================
 * TDD tests for authentication functionality.
 */

import { jest } from '@jest/globals';

// Mock dependencies before imports
jest.unstable_mockModule('bcryptjs', () => ({
  default: {
    hash: jest.fn((password) => Promise.resolve(`hashed_${password}`)),
    compare: jest.fn((password, hash) => Promise.resolve(hash === `hashed_${password}`))
  }
}));

jest.unstable_mockModule('jsonwebtoken', () => ({
  default: {
    sign: jest.fn((payload) => `token_${payload.email}`),
    verify: jest.fn((token) => {
      if (token.startsWith('token_')) {
        return { id: 'user_123', email: token.replace('token_', '') };
      }
      throw new Error('Invalid token');
    })
  }
}));

const { __clearAllStores } = await import('../../__mocks__/@netlify/blobs.js');

describe('Auth Module', () => {
  beforeEach(() => {
    __clearAllStores();
  });

  describe('hashPassword', () => {
    it('should hash a password', async () => {
      const { hashPassword } = await import('../../../netlify/functions/lib/auth.js');
      const hash = await hashPassword('testpassword');
      expect(hash).toBe('hashed_testpassword');
    });
  });

  describe('verifyPassword', () => {
    it('should verify correct password', async () => {
      const { verifyPassword } = await import('../../../netlify/functions/lib/auth.js');
      const result = await verifyPassword('testpassword', 'hashed_testpassword');
      expect(result).toBe(true);
    });

    it('should reject incorrect password', async () => {
      const { verifyPassword } = await import('../../../netlify/functions/lib/auth.js');
      const result = await verifyPassword('wrongpassword', 'hashed_testpassword');
      expect(result).toBe(false);
    });
  });

  describe('createToken', () => {
    it('should create a JWT token', async () => {
      const { createToken } = await import('../../../netlify/functions/lib/auth.js');
      const token = createToken({ id: 'user_123', email: 'test@example.com' });
      expect(token).toBe('token_test@example.com');
    });
  });

  describe('verifyToken', () => {
    it('should verify a valid token', async () => {
      const { verifyToken } = await import('../../../netlify/functions/lib/auth.js');
      const decoded = verifyToken('token_test@example.com');
      expect(decoded).toEqual({ id: 'user_123', email: 'test@example.com' });
    });

    it('should return null for invalid token', async () => {
      const { verifyToken } = await import('../../../netlify/functions/lib/auth.js');
      const decoded = verifyToken('invalid_token');
      expect(decoded).toBeNull();
    });
  });

  describe('getTokenFromHeader', () => {
    it('should extract token from Bearer header', async () => {
      const { getTokenFromHeader } = await import('../../../netlify/functions/lib/auth.js');
      const token = getTokenFromHeader({ authorization: 'Bearer mytoken123' });
      expect(token).toBe('mytoken123');
    });

    it('should return null if no authorization header', async () => {
      const { getTokenFromHeader } = await import('../../../netlify/functions/lib/auth.js');
      const token = getTokenFromHeader({});
      expect(token).toBeNull();
    });

    it('should return null if not Bearer format', async () => {
      const { getTokenFromHeader } = await import('../../../netlify/functions/lib/auth.js');
      const token = getTokenFromHeader({ authorization: 'Basic abc123' });
      expect(token).toBeNull();
    });
  });

  describe('authenticateRequest', () => {
    it('should authenticate valid request', async () => {
      const { authenticateRequest } = await import('../../../netlify/functions/lib/auth.js');
      const result = authenticateRequest({ authorization: 'Bearer token_test@example.com' });
      expect(result.user).toEqual({ id: 'user_123', email: 'test@example.com' });
    });

    it('should return error for missing token', async () => {
      const { authenticateRequest } = await import('../../../netlify/functions/lib/auth.js');
      const result = authenticateRequest({});
      expect(result.error).toBe('No token provided');
      expect(result.status).toBe(401);
    });

    it('should return error for invalid token', async () => {
      const { authenticateRequest } = await import('../../../netlify/functions/lib/auth.js');
      const result = authenticateRequest({ authorization: 'Bearer invalid' });
      expect(result.error).toBe('Invalid token');
      expect(result.status).toBe(401);
    });
  });

  describe('generateApiKey', () => {
    it('should generate API key with gb_ prefix', async () => {
      const { generateApiKey } = await import('../../../netlify/functions/lib/auth.js');
      const key = generateApiKey();
      expect(key).toMatch(/^gb_[A-Za-z0-9]{32}$/);
    });

    it('should generate unique keys', async () => {
      const { generateApiKey } = await import('../../../netlify/functions/lib/auth.js');
      const key1 = generateApiKey();
      const key2 = generateApiKey();
      expect(key1).not.toBe(key2);
    });
  });
});
