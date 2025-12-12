/**
 * GHOSTBEAT ZERO TRUST CORE
 * ==========================
 * Privacy-first uptime monitoring primitives.
 * Adapted from ZTAS.io for uptime check records.
 */

import crypto from 'crypto';

// Daily salt rotates at midnight UTC
export function getDailySalt(secret) {
  const today = new Date().toISOString().split('T')[0];
  return crypto.createHmac('sha256', secret).update(today).digest('hex');
}

/**
 * Hash an endpoint URL for storage
 * Never stores the actual URL - only the hash
 */
export function hashEndpoint(url, secret) {
  const salt = getDailySalt(secret);
  return crypto.createHash('sha256').update(`${url}|${salt}`).digest('hex');
}

/**
 * Generate a unique check ID
 */
export function generateCheckId() {
  return 'chk_' + crypto.randomBytes(8).toString('hex');
}

/**
 * Generate an incident ID
 */
export function generateIncidentId() {
  return 'inc_' + crypto.randomBytes(8).toString('hex');
}

/**
 * Create a ZK uptime check record
 * Only stores: status, latency, statusCode - NEVER payloads/headers
 */
export function createUptimeRecord({
  checkId,
  endpointHash,
  status,
  statusCode,
  latencyMs,
  region,
  errorType = null,
  tlsCertExpiry = null,
  tlsVersion = null
}) {
  return {
    timestamp: new Date().toISOString(),
    check_id: checkId,
    endpoint_hash: endpointHash,
    status, // 'up' | 'down' | 'degraded'
    status_code: statusCode,
    latency_ms: latencyMs,
    region: region || 'unknown',
    error_type: errorType,
    tls_cert_expiry: tlsCertExpiry,
    tls_version: tlsVersion
  };
}

/**
 * Validate that a record contains no PII or sensitive data
 */
export function validateNoPII(record) {
  const piiPatterns = [
    /\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/, // IPv4
    /\b[A-Fa-f0-9:]{7,}\b/, // IPv6
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/, // Email
    /\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/, // Phone
    /Bearer\s+[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+/i, // JWT tokens
    /api[_-]?key[=:]\s*\S+/i, // API keys
    /password[=:]\s*\S+/i, // Passwords
  ];

  const recordStr = JSON.stringify(record);
  return !piiPatterns.some(pattern => pattern.test(recordStr));
}

/**
 * Validate that a URL is safe to check (no internal/private IPs)
 */
export function validateEndpointUrl(url) {
  try {
    const parsed = new URL(url);

    // Must be http or https
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { valid: false, error: 'Only HTTP/HTTPS URLs allowed' };
    }

    // Block private/internal IPs
    const hostname = parsed.hostname;
    const privatePatterns = [
      /^localhost$/i,
      /^127\./,
      /^10\./,
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
      /^192\.168\./,
      /^0\./,
      /^169\.254\./, // Link-local
      /^::1$/,
      /^fc00:/i,
      /^fe80:/i,
    ];

    if (privatePatterns.some(p => p.test(hostname))) {
      return { valid: false, error: 'Private/internal URLs not allowed' };
    }

    return { valid: true };
  } catch (e) {
    return { valid: false, error: 'Invalid URL format' };
  }
}

/**
 * Categorize errors without leaking sensitive details
 */
export function categorizeError(error) {
  if (!error) return null;

  const name = error.name || '';
  const code = error.code || '';
  const message = (error.message || '').toLowerCase();

  if (name === 'AbortError' || message.includes('timeout')) return 'timeout';
  if (code === 'ENOTFOUND' || message.includes('getaddrinfo')) return 'dns_failure';
  if (code === 'ECONNREFUSED') return 'connection_refused';
  if (code === 'ECONNRESET') return 'connection_reset';
  if (code === 'CERT_HAS_EXPIRED' || message.includes('certificate')) return 'tls_error';
  if (message.includes('ssl') || message.includes('tls')) return 'tls_error';

  return 'unknown';
}
