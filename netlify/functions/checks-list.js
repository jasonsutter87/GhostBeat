/**
 * LIST CHECKS ENDPOINT
 * GET /api/checks
 */

import { authenticateRequest } from './lib/auth.js';
import { getUserChecks, getCheck } from './lib/storage.js';

export default async function handler(req, context) {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
      }
    });
  }

  if (req.method !== 'GET') {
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
    const checkIds = await getUserChecks(auth.user.id);

    // Fetch all checks
    const checks = await Promise.all(
      checkIds.map(async (id) => {
        const check = await getCheck(id);
        if (!check) return null;

        return {
          id: check.id,
          name: check.name,
          url: check.url,
          method: check.method,
          interval: check.interval,
          enabled: check.enabled,
          lastCheckAt: check.lastCheckAt,
          lastStatus: check.lastStatus,
          createdAt: check.createdAt
        };
      })
    );

    return new Response(JSON.stringify({
      success: true,
      checks: checks.filter(Boolean)
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    });
  } catch (err) {
    console.error('List checks error:', err);
    return new Response(JSON.stringify({ error: 'Failed to list checks' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export const config = {
  //path: '/api/checks/list'
};
