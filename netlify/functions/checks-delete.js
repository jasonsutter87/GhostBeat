/**
 * DELETE CHECK ENDPOINT
 * DELETE /api/checks/:id
 */

import { authenticateRequest } from './lib/auth.js';
import { getCheck, deleteCheck } from './lib/storage.js';

export default async function handler(req, context) {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
      }
    });
  }

  if (req.method !== 'DELETE') {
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

    await deleteCheck(checkId, auth.user.id);

    return new Response(JSON.stringify({
      success: true,
      message: 'Check deleted'
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    });
  } catch (err) {
    console.error('Delete check error:', err);
    return new Response(JSON.stringify({ error: 'Failed to delete check' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export const config = {
  //path: '/api/checks/delete'
};
