/**
 * ZERO TRUST CORE TESTS
 * =====================
 * TDD tests for ZK uptime monitoring primitives.
 */

import { jest } from '@jest/globals';

describe('Zero Trust Core', () => {
  describe('hashEndpoint', () => {
    it('should hash endpoint URL', async () => {
      const { hashEndpoint } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const hash = hashEndpoint('https://api.example.com/health', 'secret');
      expect(hash).toMatch(/^[a-f0-9]{64}$/);
    });

    it('should produce different hashes for different URLs', async () => {
      const { hashEndpoint } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const hash1 = hashEndpoint('https://api1.example.com', 'secret');
      const hash2 = hashEndpoint('https://api2.example.com', 'secret');
      expect(hash1).not.toBe(hash2);
    });

    it('should produce same hash for same URL and secret', async () => {
      const { hashEndpoint } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const hash1 = hashEndpoint('https://api.example.com', 'secret');
      const hash2 = hashEndpoint('https://api.example.com', 'secret');
      expect(hash1).toBe(hash2);
    });
  });

  describe('generateCheckId', () => {
    it('should generate check ID with chk_ prefix', async () => {
      const { generateCheckId } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const id = generateCheckId();
      expect(id).toMatch(/^chk_[a-f0-9]{16}$/);
    });

    it('should generate unique IDs', async () => {
      const { generateCheckId } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const id1 = generateCheckId();
      const id2 = generateCheckId();
      expect(id1).not.toBe(id2);
    });
  });

  describe('generateIncidentId', () => {
    it('should generate incident ID with inc_ prefix', async () => {
      const { generateIncidentId } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const id = generateIncidentId();
      expect(id).toMatch(/^inc_[a-f0-9]{16}$/);
    });
  });

  describe('createUptimeRecord', () => {
    it('should create valid uptime record', async () => {
      const { createUptimeRecord } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const record = createUptimeRecord({
        checkId: 'chk_123',
        endpointHash: 'abc123',
        status: 'up',
        statusCode: 200,
        latencyMs: 150,
        region: 'us-east-1'
      });

      expect(record.check_id).toBe('chk_123');
      expect(record.endpoint_hash).toBe('abc123');
      expect(record.status).toBe('up');
      expect(record.status_code).toBe(200);
      expect(record.latency_ms).toBe(150);
      expect(record.region).toBe('us-east-1');
      expect(record.timestamp).toBeDefined();
    });

    it('should include error type for down status', async () => {
      const { createUptimeRecord } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const record = createUptimeRecord({
        checkId: 'chk_123',
        endpointHash: 'abc123',
        status: 'down',
        statusCode: 0,
        latencyMs: 30000,
        region: 'us-east-1',
        errorType: 'timeout'
      });

      expect(record.status).toBe('down');
      expect(record.error_type).toBe('timeout');
    });
  });

  describe('validateNoPII', () => {
    it('should pass for valid record without PII', async () => {
      const { validateNoPII } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const result = validateNoPII({
        check_id: 'chk_123',
        status: 'up',
        latency_ms: 150
      });
      expect(result).toBe(true);
    });

    it('should fail for record with IPv4', async () => {
      const { validateNoPII } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const result = validateNoPII({
        check_id: 'chk_123',
        ip: '192.168.1.1'
      });
      expect(result).toBe(false);
    });

    it('should fail for record with email', async () => {
      const { validateNoPII } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const result = validateNoPII({
        check_id: 'chk_123',
        email: 'test@example.com'
      });
      expect(result).toBe(false);
    });

    it('should fail for record with JWT token', async () => {
      const { validateNoPII } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const result = validateNoPII({
        check_id: 'chk_123',
        header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U'
      });
      expect(result).toBe(false);
    });

    it('should fail for record with API key', async () => {
      const { validateNoPII } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const result = validateNoPII({
        check_id: 'chk_123',
        data: 'api_key=sk_live_12345'
      });
      expect(result).toBe(false);
    });
  });

  describe('validateEndpointUrl', () => {
    it('should accept valid HTTPS URL', async () => {
      const { validateEndpointUrl } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const result = validateEndpointUrl('https://api.example.com/health');
      expect(result.valid).toBe(true);
    });

    it('should accept valid HTTP URL', async () => {
      const { validateEndpointUrl } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const result = validateEndpointUrl('http://api.example.com/health');
      expect(result.valid).toBe(true);
    });

    it('should reject localhost', async () => {
      const { validateEndpointUrl } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const result = validateEndpointUrl('http://localhost:3000/health');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Private');
    });

    it('should reject private IP 192.168.x.x', async () => {
      const { validateEndpointUrl } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const result = validateEndpointUrl('http://192.168.1.1/health');
      expect(result.valid).toBe(false);
    });

    it('should reject private IP 10.x.x.x', async () => {
      const { validateEndpointUrl } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const result = validateEndpointUrl('http://10.0.0.1/health');
      expect(result.valid).toBe(false);
    });

    it('should reject invalid URL', async () => {
      const { validateEndpointUrl } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const result = validateEndpointUrl('not-a-url');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Invalid');
    });

    it('should reject FTP protocol', async () => {
      const { validateEndpointUrl } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const result = validateEndpointUrl('ftp://ftp.example.com');
      expect(result.valid).toBe(false);
    });
  });

  describe('categorizeError', () => {
    it('should categorize timeout error', async () => {
      const { categorizeError } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const result = categorizeError({ name: 'AbortError' });
      expect(result).toBe('timeout');
    });

    it('should categorize DNS failure', async () => {
      const { categorizeError } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const result = categorizeError({ code: 'ENOTFOUND' });
      expect(result).toBe('dns_failure');
    });

    it('should categorize connection refused', async () => {
      const { categorizeError } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const result = categorizeError({ code: 'ECONNREFUSED' });
      expect(result).toBe('connection_refused');
    });

    it('should categorize TLS error', async () => {
      const { categorizeError } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const result = categorizeError({ message: 'SSL certificate problem' });
      expect(result).toBe('tls_error');
    });

    it('should return unknown for unrecognized error', async () => {
      const { categorizeError } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const result = categorizeError({ message: 'Something weird happened' });
      expect(result).toBe('unknown');
    });

    it('should return null for no error', async () => {
      const { categorizeError } = await import('../../../netlify/functions/lib/zero-trust-core.js');
      const result = categorizeError(null);
      expect(result).toBeNull();
    });
  });
});
