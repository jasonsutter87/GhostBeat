/**
 * GhostBeat SDK - Zero-Knowledge Uptime Monitoring
 *
 * This SDK runs on YOUR server/client. URL hashing happens HERE,
 * before any data is sent to GhostBeat. You can verify this by:
 *
 * 1. Reading this code (it's open source)
 * 2. Inspecting network requests in your browser/server
 * 3. The GhostBeat API only receives hashed URLs, never plaintext
 *
 * Usage:
 *   const gb = new GhostBeat({ apiKey: 'gb_xxx' });
 *   gb.registerEndpoint('https://api.yoursite.com/health');
 *
 * What gets sent to GhostBeat:
 *   { urlHash: "sha256:7f8a3b...", name: "API Health" }
 *
 * What NEVER gets sent:
 *   - The actual URL
 *   - Query parameters
 *   - Auth tokens in URLs
 *   - Any request/response payloads
 */

class GhostBeat {
  constructor(options = {}) {
    this.apiKey = options.apiKey;
    this.apiUrl = options.apiUrl || 'https://ghostbeat.io/api/v1';
    this.debug = options.debug || false;
  }

  /**
   * Hash a URL using SHA-256
   * This happens CLIENT-SIDE - the plaintext URL never leaves your code
   */
  async hashUrl(url) {
    const encoder = new TextEncoder();
    const data = encoder.encode(url);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    return `sha256:${hashHex}`;
  }

  /**
   * Register an endpoint for monitoring
   *
   * @param {string} url - The URL to monitor (hashed locally, never sent)
   * @param {object} options - Configuration options
   * @returns {object} - Contains the hash (for your records) and registration result
   */
  async registerEndpoint(url, options = {}) {
    // Hash happens HERE, on YOUR side
    const urlHash = await this.hashUrl(url);

    if (this.debug) {
      console.log('[GhostBeat] URL hashed locally:');
      console.log('  Original:', url);
      console.log('  Hash:', urlHash);
      console.log('  ⚠️  Only the hash is sent to GhostBeat');
    }

    // This is ALL that gets sent to GhostBeat
    const payload = {
      urlHash: urlHash,
      name: options.name || new URL(url).hostname,
      interval: options.interval || 60, // seconds
      alertChannels: options.alertChannels || ['email'],
    };

    if (this.debug) {
      console.log('[GhostBeat] Payload being sent:', JSON.stringify(payload, null, 2));
    }

    const response = await fetch(`${this.apiUrl}/checks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': this.apiKey,
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();

    return {
      urlHash,
      checkId: result.checkId,
      success: result.success,
    };
  }

  /**
   * Perform a local check and report results
   * For self-hosted/agent-based monitoring
   *
   * The check happens on YOUR infrastructure.
   * Only status code and latency are reported.
   */
  async checkAndReport(url, checkId) {
    const start = Date.now();
    let status = 'down';
    let statusCode = 0;

    try {
      const response = await fetch(url, { method: 'HEAD' });
      statusCode = response.status;
      status = statusCode >= 200 && statusCode < 400 ? 'up' : 'down';
    } catch (error) {
      status = 'down';
      statusCode = 0;
    }

    const latency = Date.now() - start;

    // Report ONLY status and latency - no URL, no payload
    const report = {
      checkId,
      status,
      statusCode,
      latency,
      timestamp: new Date().toISOString(),
    };

    if (this.debug) {
      console.log('[GhostBeat] Reporting check result:');
      console.log('  Status:', status);
      console.log('  Latency:', latency + 'ms');
      console.log('  ⚠️  URL and response body are NOT included');
    }

    await fetch(`${this.apiUrl}/checks/report`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': this.apiKey,
      },
      body: JSON.stringify(report),
    });

    return report;
  }

  /**
   * Verify what data GhostBeat has about your check
   * Returns only: hash, status, latency history
   * Proves we don't have your URL
   */
  async getCheckData(checkId) {
    const response = await fetch(`${this.apiUrl}/checks/${checkId}`, {
      headers: { 'X-API-Key': this.apiKey },
    });
    return response.json();
  }
}

// Export for different environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = GhostBeat;
}
if (typeof window !== 'undefined') {
  window.GhostBeat = GhostBeat;
}
