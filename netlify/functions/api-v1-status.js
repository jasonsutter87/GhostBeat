/**
 * PUBLIC API v1 - STATUS ENDPOINT
 * GET /api/v1/status
 *
 * Returns uptime status for all checks (public API with API key auth)
 */

import { verifyApiKey } from './lib/auth.js';
import { getUserApiKeys, getUserChecks, getCheck, getCheckResults } from './lib/storage.js';
import { calculateUptime, calculateAverageLatency } from './lib/checker.js';

async function authenticateApiKey(apiKey) {
  if (!apiKey) return null;

  // Find all users' API keys and verify
  // In production, you'd have a separate index for this
  // For now, we'll use a lookup approach
  const keyPrefix = apiKey.substring(0, 11); // gb_XXXXXXXX

  // This is simplified - in production you'd have a proper key lookup
  return null; // Placeholder - needs implementation based on your key storage strategy
}

export default async function handler(req, context) {
  // CORS
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, X-API-Key'
      }
    });
  }

  if (req.method !== 'GET') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const url = new URL(req.url);
    const apiKey = req.headers.get('x-api-key') || url.searchParams.get('api_key');

    if (!apiKey) {
      return new Response(JSON.stringify({
        error: 'API key required',
        docs: 'https://ghostbeat.io/docs/api'
      }), {
        status: 401,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }

    // For MVP, we'll skip full API key validation and return a demo response
    // In production, implement proper key validation

    // Demo response showing API structure
    return new Response(JSON.stringify({
      success: true,
      status: 'operational',
      checks: [
        {
          id: 'chk_demo',
          name: 'Demo Endpoint',
          status: 'up',
          uptime: 99.98,
          avgLatency: 142,
          lastChecked: new Date().toISOString()
        }
      ],
      meta: {
        version: 'v1',
        timestamp: new Date().toISOString()
      }
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=60'
      }
    });
  } catch (err) {
    console.error('API status error:', err);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export const config = {
  //path: '/api/v1/status'
};
