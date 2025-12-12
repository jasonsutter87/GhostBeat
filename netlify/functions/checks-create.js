/**
 * CREATE CHECK ENDPOINT
 * POST /api/checks
 */

import { authenticateRequest } from './lib/auth.js';
import { createCheck, getUserChecks, getUser } from './lib/storage.js';
import { generateCheckId, validateEndpointUrl } from './lib/zero-trust-core.js';

export default async function handler(req, context) {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
      }
    });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Authenticate
  const auth = authenticateRequest(req.headers);
  if (auth.error) {
    return new Response(JSON.stringify({ error: auth.error }), {
      status: auth.status,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const { name, url, method, interval, timeout, expectedStatus, headers } = await req.json();

    // Validation
    if (!name || !url) {
      return new Response(JSON.stringify({ error: 'Name and URL are required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Validate URL
    const urlValidation = validateEndpointUrl(url);
    if (!urlValidation.valid) {
      return new Response(JSON.stringify({ error: urlValidation.error }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check user's limit
    const user = await getUser(auth.user.email);
    const userChecks = await getUserChecks(auth.user.id);

    if (userChecks.length >= (user?.checksLimit || 3)) {
      return new Response(JSON.stringify({
        error: 'Check limit reached',
        limit: user?.checksLimit || 3,
        current: userChecks.length
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Create check
    const check = await createCheck(auth.user.id, {
      id: generateCheckId(),
      name,
      url,
      method: method || 'GET',
      interval: interval || '5m',
      timeout: timeout || 30000,
      expectedStatus: expectedStatus || [200, 201, 204],
      headers: headers || {}
    });

    return new Response(JSON.stringify({
      success: true,
      check: {
        id: check.id,
        name: check.name,
        url: check.url,
        method: check.method,
        interval: check.interval,
        enabled: check.enabled,
        createdAt: check.createdAt
      }
    }), {
      status: 201,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    });
  } catch (err) {
    console.error('Create check error:', err);
    return new Response(JSON.stringify({ error: 'Failed to create check' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export const config = {
  //path: '/api/checks'
};
