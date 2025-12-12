/**
 * UPDATE CHECK ENDPOINT
 * PUT /api/checks/:id
 */

import { authenticateRequest } from './lib/auth.js';
import { getCheck, updateCheck } from './lib/storage.js';
import { validateEndpointUrl } from './lib/zero-trust-core.js';

export default async function handler(req, context) {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'PUT, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
      }
    });
  }

  if (req.method !== 'PUT') {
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
    const { id, name, url, method, interval, timeout, expectedStatus, enabled, headers } = await req.json();

    if (!id) {
      return new Response(JSON.stringify({ error: 'Check ID is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const check = await getCheck(id);

    if (!check) {
      return new Response(JSON.stringify({ error: 'Check not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Verify ownership
    if (check.userId !== auth.user.id) {
      return new Response(JSON.stringify({ error: 'Access denied' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Validate URL if provided
    if (url) {
      const urlValidation = validateEndpointUrl(url);
      if (!urlValidation.valid) {
        return new Response(JSON.stringify({ error: urlValidation.error }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    // Build updates object
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (url !== undefined) updates.url = url;
    if (method !== undefined) updates.method = method;
    if (interval !== undefined) updates.interval = interval;
    if (timeout !== undefined) updates.timeout = timeout;
    if (expectedStatus !== undefined) updates.expectedStatus = expectedStatus;
    if (enabled !== undefined) updates.enabled = enabled;
    if (headers !== undefined) updates.headers = headers;

    const updated = await updateCheck(id, updates);

    return new Response(JSON.stringify({
      success: true,
      check: {
        id: updated.id,
        name: updated.name,
        url: updated.url,
        method: updated.method,
        interval: updated.interval,
        enabled: updated.enabled
      }
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    });
  } catch (err) {
    console.error('Update check error:', err);
    return new Response(JSON.stringify({ error: 'Failed to update check' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export const config = {
  //path: '/api/checks/update'
};
