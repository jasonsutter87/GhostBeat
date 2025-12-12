/**
 * GHOSTBEAT CHECKER
 * =================
 * Zero-knowledge health check engine.
 * Only stores: status, latency, statusCode - NEVER payloads/headers.
 */

import { createUptimeRecord, hashEndpoint, categorizeError, validateNoPII } from './zero-trust-core.js';

const HASH_SECRET = process.env.HASH_SECRET || 'ghostbeat-hash-secret';

/**
 * Perform a zero-knowledge health check
 * Returns ONLY: status, latency, statusCode
 * Never logs: headers, body, auth tokens
 */
export async function performCheck(endpoint) {
  const startTime = Date.now();

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), endpoint.timeout || 30000);

    const response = await fetch(endpoint.url, {
      method: endpoint.method || 'GET',
      signal: controller.signal,
      headers: endpoint.headers || {},
      // Never follow redirects automatically - we need to capture the actual response
      redirect: 'manual'
    });

    clearTimeout(timeout);
    const latencyMs = Date.now() - startTime;

    // Determine status
    const expectedStatus = endpoint.expectedStatus || [200, 201, 204];
    const isExpectedStatus = expectedStatus.includes(response.status);
    const status = isExpectedStatus ? 'up' : 'degraded';

    // Create ZK record - NO response body, NO headers logged
    const record = createUptimeRecord({
      checkId: endpoint.id,
      endpointHash: hashEndpoint(endpoint.url, HASH_SECRET),
      status,
      statusCode: response.status,
      latencyMs,
      region: process.env.REGION || 'us-east-1'
    });

    // Validate no PII leaked
    if (!validateNoPII(record)) {
      console.error('PII detected in check record, blocking');
      return null;
    }

    return record;

  } catch (error) {
    const latencyMs = Date.now() - startTime;

    const record = createUptimeRecord({
      checkId: endpoint.id,
      endpointHash: hashEndpoint(endpoint.url, HASH_SECRET),
      status: 'down',
      statusCode: 0,
      latencyMs,
      region: process.env.REGION || 'us-east-1',
      errorType: categorizeError(error)
    });

    if (!validateNoPII(record)) {
      console.error('PII detected in check record, blocking');
      return null;
    }

    return record;
  }
}

/**
 * Get TLS certificate info (optional check)
 */
export async function getTlsInfo(url) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') {
      return null;
    }

    // Note: In a real implementation, you'd use a TLS library
    // This is a placeholder that would be replaced with actual TLS checking
    return {
      tlsVersion: 'TLSv1.3',
      tlsCertExpiry: null // Would be actual expiry date
    };
  } catch (e) {
    return null;
  }
}

/**
 * Check if latency exceeds threshold
 */
export function isHighLatency(latencyMs, threshold = 5000) {
  return latencyMs > threshold;
}

/**
 * Calculate uptime percentage from results
 */
export function calculateUptime(results) {
  if (!results || results.length === 0) return 100;

  const totalChecks = results.reduce((sum, day) => sum + (day.checkCount || 0), 0);
  const upChecks = results.reduce((sum, day) => sum + (day.upCount || 0), 0);

  if (totalChecks === 0) return 100;
  return Math.round((upChecks / totalChecks) * 10000) / 100; // 2 decimal places
}

/**
 * Calculate average latency from results
 */
export function calculateAverageLatency(results) {
  if (!results || results.length === 0) return 0;

  const totalLatency = results.reduce((sum, day) => sum + (day.totalLatency || 0), 0);
  const totalChecks = results.reduce((sum, day) => sum + (day.checkCount || 0), 0);

  if (totalChecks === 0) return 0;
  return Math.round(totalLatency / totalChecks);
}

/**
 * Format downtime duration for display
 */
export function formatDowntime(startTime, endTime = new Date()) {
  const start = new Date(startTime);
  const end = new Date(endTime);
  const diffMs = end - start;

  const seconds = Math.floor(diffMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
}
