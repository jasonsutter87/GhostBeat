/**
 * PUBLIC API v1 - CHECKS ENDPOINT
 * GET /api/v1/checks/:id
 *
 * Returns detailed check information (public API with API key auth)
 */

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
    const checkId = url.searchParams.get('id');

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

    if (!checkId) {
      return new Response(JSON.stringify({
        error: 'Check ID required',
        example: '/api/v1/checks?id=chk_xxx'
      }), {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }

    // Demo response
    return new Response(JSON.stringify({
      success: true,
      check: {
        id: checkId,
        name: 'Demo Check',
        status: 'up',
        uptime: {
          day: 100,
          week: 99.98,
          month: 99.95
        },
        latency: {
          current: 142,
          avg: 156,
          p95: 289
        },
        lastChecked: new Date().toISOString(),
        lastIncident: null
      },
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
    console.error('API check error:', err);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export const config = {
  //path: '/api/v1/checks'
};
