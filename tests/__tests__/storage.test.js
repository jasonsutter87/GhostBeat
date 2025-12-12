/**
 * STORAGE MODULE TESTS
 * ====================
 * TDD tests for Netlify Blobs storage.
 */

import { jest } from '@jest/globals';
import { __clearAllStores } from '../../__mocks__/@netlify/blobs.js';

describe('Storage Module', () => {
  beforeEach(() => {
    __clearAllStores();
  });

  describe('User Operations', () => {
    it('should create a user', async () => {
      const { createUser } = await import('../../../netlify/functions/lib/storage.js');
      const user = await createUser('test@example.com', 'hashedpassword');

      expect(user.email).toBe('test@example.com');
      expect(user.passwordHash).toBe('hashedpassword');
      expect(user.id).toMatch(/^user_\d+$/);
      expect(user.subscription).toBe('free');
      expect(user.checksLimit).toBe(3);
    });

    it('should get a user by email', async () => {
      const { createUser, getUser } = await import('../../../netlify/functions/lib/storage.js');
      await createUser('test@example.com', 'hashedpassword');

      const user = await getUser('test@example.com');
      expect(user.email).toBe('test@example.com');
    });

    it('should return null for non-existent user', async () => {
      const { getUser } = await import('../../../netlify/functions/lib/storage.js');
      const user = await getUser('nonexistent@example.com');
      expect(user).toBeNull();
    });

    it('should update a user', async () => {
      const { createUser, updateUser, getUser } = await import('../../../netlify/functions/lib/storage.js');
      await createUser('test@example.com', 'hashedpassword');

      await updateUser('test@example.com', { subscription: 'pro' });

      const user = await getUser('test@example.com');
      expect(user.subscription).toBe('pro');
      expect(user.email).toBe('test@example.com'); // Original data preserved
    });
  });

  describe('Password Reset Token Operations', () => {
    it('should create a password reset token', async () => {
      const { createPasswordResetToken } = await import('../../../netlify/functions/lib/storage.js');
      const tokenData = await createPasswordResetToken('test@example.com', 'resettoken123');

      expect(tokenData.email).toBe('test@example.com');
      expect(tokenData.expiresAt).toBeDefined();
    });

    it('should get a valid token', async () => {
      const { createPasswordResetToken, getPasswordResetToken } = await import('../../../netlify/functions/lib/storage.js');
      await createPasswordResetToken('test@example.com', 'resettoken123');

      const tokenData = await getPasswordResetToken('resettoken123');
      expect(tokenData.email).toBe('test@example.com');
    });

    it('should return null for non-existent token', async () => {
      const { getPasswordResetToken } = await import('../../../netlify/functions/lib/storage.js');
      const tokenData = await getPasswordResetToken('nonexistent');
      expect(tokenData).toBeNull();
    });

    it('should delete a token', async () => {
      const { createPasswordResetToken, deletePasswordResetToken, getPasswordResetToken } = await import('../../../netlify/functions/lib/storage.js');
      await createPasswordResetToken('test@example.com', 'resettoken123');
      await deletePasswordResetToken('resettoken123');

      const tokenData = await getPasswordResetToken('resettoken123');
      expect(tokenData).toBeNull();
    });
  });

  describe('Check Operations', () => {
    it('should create a check', async () => {
      const { createCheck } = await import('../../../netlify/functions/lib/storage.js');
      const check = await createCheck('user_123', {
        id: 'chk_abc123',
        name: 'API Health',
        url: 'https://api.example.com/health'
      });

      expect(check.id).toBe('chk_abc123');
      expect(check.name).toBe('API Health');
      expect(check.userId).toBe('user_123');
      expect(check.enabled).toBe(true);
    });

    it('should get a check by ID', async () => {
      const { createCheck, getCheck } = await import('../../../netlify/functions/lib/storage.js');
      await createCheck('user_123', {
        id: 'chk_abc123',
        name: 'API Health',
        url: 'https://api.example.com/health'
      });

      const check = await getCheck('chk_abc123');
      expect(check.name).toBe('API Health');
    });

    it('should update a check', async () => {
      const { createCheck, updateCheck, getCheck } = await import('../../../netlify/functions/lib/storage.js');
      await createCheck('user_123', {
        id: 'chk_abc123',
        name: 'API Health',
        url: 'https://api.example.com/health'
      });

      await updateCheck('chk_abc123', { enabled: false });

      const check = await getCheck('chk_abc123');
      expect(check.enabled).toBe(false);
      expect(check.name).toBe('API Health'); // Original data preserved
    });

    it('should get user checks', async () => {
      const { createCheck, getUserChecks } = await import('../../../netlify/functions/lib/storage.js');
      await createCheck('user_123', { id: 'chk_1', name: 'Check 1', url: 'https://a.com' });
      await createCheck('user_123', { id: 'chk_2', name: 'Check 2', url: 'https://b.com' });

      const checkIds = await getUserChecks('user_123');
      expect(checkIds).toContain('chk_1');
      expect(checkIds).toContain('chk_2');
    });

    it('should delete a check', async () => {
      const { createCheck, deleteCheck, getCheck, getUserChecks } = await import('../../../netlify/functions/lib/storage.js');
      await createCheck('user_123', { id: 'chk_abc123', name: 'API Health', url: 'https://a.com' });

      await deleteCheck('chk_abc123', 'user_123');

      const check = await getCheck('chk_abc123');
      expect(check).toBeNull();

      const userChecks = await getUserChecks('user_123');
      expect(userChecks).not.toContain('chk_abc123');
    });
  });

  describe('Check Results', () => {
    it('should record check result', async () => {
      const { recordCheckResult } = await import('../../../netlify/functions/lib/storage.js');
      const dayResults = await recordCheckResult('chk_123', {
        timestamp: new Date().toISOString(),
        status: 'up',
        status_code: 200,
        latency_ms: 150,
        region: 'us-east-1'
      });

      expect(dayResults.checkCount).toBe(1);
      expect(dayResults.upCount).toBe(1);
      expect(dayResults.results.length).toBe(1);
    });

    it('should aggregate multiple results', async () => {
      const { recordCheckResult } = await import('../../../netlify/functions/lib/storage.js');

      await recordCheckResult('chk_123', {
        timestamp: new Date().toISOString(),
        status: 'up',
        status_code: 200,
        latency_ms: 100
      });

      await recordCheckResult('chk_123', {
        timestamp: new Date().toISOString(),
        status: 'down',
        status_code: 0,
        latency_ms: 30000
      });

      const dayResults = await recordCheckResult('chk_123', {
        timestamp: new Date().toISOString(),
        status: 'up',
        status_code: 200,
        latency_ms: 150
      });

      expect(dayResults.checkCount).toBe(3);
      expect(dayResults.upCount).toBe(2);
      expect(dayResults.downCount).toBe(1);
    });
  });

  describe('Incident Operations', () => {
    it('should create an incident', async () => {
      const { createIncident } = await import('../../../netlify/functions/lib/storage.js');
      const incident = await createIncident('chk_123', {
        id: 'inc_abc',
        severity: 'critical',
        errorType: 'timeout',
        affectedRegions: ['us-east-1']
      });

      expect(incident.id).toBe('inc_abc');
      expect(incident.checkId).toBe('chk_123');
      expect(incident.status).toBe('investigating');
      expect(incident.updates.length).toBe(1);
    });

    it('should update incident status', async () => {
      const { createIncident, updateIncident, getIncident } = await import('../../../netlify/functions/lib/storage.js');
      await createIncident('chk_123', { id: 'inc_abc', severity: 'critical' });

      await updateIncident('inc_abc', {
        status: 'identified',
        message: 'Root cause identified'
      });

      const incident = await getIncident('inc_abc');
      expect(incident.status).toBe('identified');
      expect(incident.updates.length).toBe(2);
    });

    it('should mark incident resolved', async () => {
      const { createIncident, updateIncident, getIncident } = await import('../../../netlify/functions/lib/storage.js');
      await createIncident('chk_123', { id: 'inc_abc', severity: 'critical' });

      await updateIncident('inc_abc', { status: 'resolved' });

      const incident = await getIncident('inc_abc');
      expect(incident.status).toBe('resolved');
      expect(incident.resolvedAt).toBeDefined();
    });

    it('should get active incident for check', async () => {
      const { createIncident, getActiveIncident } = await import('../../../netlify/functions/lib/storage.js');
      await createIncident('chk_123', { id: 'inc_abc', severity: 'critical' });

      const activeIncident = await getActiveIncident('chk_123');
      expect(activeIncident.id).toBe('inc_abc');
    });

    it('should return null if no active incident', async () => {
      const { createIncident, updateIncident, getActiveIncident } = await import('../../../netlify/functions/lib/storage.js');
      await createIncident('chk_123', { id: 'inc_abc', severity: 'critical' });
      await updateIncident('inc_abc', { status: 'resolved' });

      const activeIncident = await getActiveIncident('chk_123');
      expect(activeIncident).toBeNull();
    });
  });
});
