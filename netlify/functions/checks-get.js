/**
 * GET CHECK ENDPOINT
 * GET /api/checks/:id
 */

import { authenticateRequest } from './lib/auth.js';
import { getCheck, getCheckResults, getCheckIncidents } from './lib/storage.js';
import { calculateUptime, calculateAverageLatency } from './lib/checker.js';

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
    const url = new URL(req.url);
    const checkId = url.searchParams.get('id');

    if (!checkId) {
      return new Response(JSON.stringify({ error: 'Check ID is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const check = await getCheck(checkId);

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

    // Get last 7 days of results
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);

    const results = await getCheckResults(
      checkId,
      startDate.toISOString().split('T')[0],
      endDate.toISOString().split('T')[0]
    );

    // Get recent incidents
    const incidents = await getCheckIncidents(checkId, 5);

    return new Response(JSON.stringify({
      success: true,
      check: {
        id: check.id,
        name: check.name,
        url: check.url,
        method: check.method,
        interval: check.interval,
        timeout: check.timeout,
        expectedStatus: check.expectedStatus,
        enabled: check.enabled,
        lastCheckAt: check.lastCheckAt,
        lastStatus: check.lastStatus,
        createdAt: check.createdAt
      },
      stats: {
        uptime: calculateUptime(results),
        avgLatency: calculateAverageLatency(results),
        totalChecks: results.reduce((sum, d) => sum + (d.checkCount || 0), 0)
      },
      results: results.map(day => ({
        date: day.date,
        upCount: day.upCount,
        downCount: day.downCount,
        checkCount: day.checkCount,
        avgLatency: day.checkCount > 0 ? Math.round(day.totalLatency / day.checkCount) : 0
      })),
      incidents: incidents.map(inc => ({
        id: inc.id,
        status: inc.status,
        severity: inc.severity,
        startedAt: inc.startedAt,
        resolvedAt: inc.resolvedAt,
        errorType: inc.errorType
      }))
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    });
  } catch (err) {
    console.error('Get check error:', err);
    return new Response(JSON.stringify({ error: 'Failed to get check' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export const config = {
  //path: '/api/checks/get'
};
