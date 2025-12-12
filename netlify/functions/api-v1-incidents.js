/**
 * PUBLIC API v1 - INCIDENTS ENDPOINT
 * GET /api/v1/incidents
 *
 * Returns incident history (public API with API key auth)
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
    const checkId = url.searchParams.get('check_id');
    const limit = parseInt(url.searchParams.get('limit') || '10', 10);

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

    // Demo response
    return new Response(JSON.stringify({
      success: true,
      incidents: [
        {
          id: 'inc_demo1',
          checkId: checkId || 'chk_demo',
          checkName: 'API Server',
          status: 'resolved',
          severity: 'critical',
          startedAt: new Date(Date.now() - 86400000).toISOString(),
          resolvedAt: new Date(Date.now() - 82800000).toISOString(),
          duration: '1h 0m',
          errorType: 'timeout',
          updates: [
            {
              status: 'investigating',
              message: 'Investigating the issue',
              timestamp: new Date(Date.now() - 86400000).toISOString()
            },
            {
              status: 'resolved',
              message: 'Issue resolved',
              timestamp: new Date(Date.now() - 82800000).toISOString()
            }
          ]
        }
      ],
      pagination: {
        limit,
        offset: 0,
        total: 1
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
    console.error('API incidents error:', err);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export const config = {
  //path: '/api/v1/incidents'
};
