/**
 * GHOSTBEAT STORAGE
 * =================
 * Netlify Blobs storage for uptime monitoring data.
 */

import { getStore } from '@netlify/blobs';

const STORES = {
  USERS: 'users',
  CHECKS: 'checks',
  INCIDENTS: 'incidents',
  ALERTS: 'alerts',
  CHECK_RESULTS: 'check_results',
  STATUS_PAGES: 'status_pages',
  API_KEYS: 'api_keys',
  PASSWORD_RESET_TOKENS: 'password_reset_tokens'
};

function store(name) {
  return getStore({ name, consistency: 'strong' });
}

// === USER OPERATIONS ===

export async function createUser(email, passwordHash) {
  const users = store(STORES.USERS);
  const userId = 'user_' + Date.now();
  const user = {
    id: userId,
    email,
    passwordHash,
    createdAt: new Date().toISOString(),
    subscription: 'free',
    checksLimit: 3,
    alertChannels: { email: true }
  };
  await users.setJSON(email, user);
  return user;
}

export async function getUser(email) {
  const users = store(STORES.USERS);
  return await users.get(email, { type: 'json' });
}

export async function updateUser(email, updates) {
  const users = store(STORES.USERS);
  const user = await getUser(email);
  if (!user) return null;
  const updated = { ...user, ...updates };
  await users.setJSON(email, updated);
  return updated;
}

// === PASSWORD RESET TOKEN OPERATIONS ===

export async function createPasswordResetToken(email, token) {
  const tokens = store(STORES.PASSWORD_RESET_TOKENS);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 60 * 60 * 1000); // 1 hour

  const tokenData = {
    email,
    createdAt: now.toISOString(),
    expiresAt: expiresAt.toISOString()
  };

  await tokens.setJSON(token, tokenData);
  return tokenData;
}

export async function getPasswordResetToken(token) {
  const tokens = store(STORES.PASSWORD_RESET_TOKENS);
  try {
    const tokenData = await tokens.get(token, { type: 'json' });
    if (!tokenData) return null;

    if (new Date(tokenData.expiresAt) < new Date()) {
      await deletePasswordResetToken(token);
      return null;
    }

    return tokenData;
  } catch (e) {
    return null;
  }
}

export async function deletePasswordResetToken(token) {
  const tokens = store(STORES.PASSWORD_RESET_TOKENS);
  await tokens.delete(token);
  return true;
}

// === CHECK OPERATIONS ===

export async function createCheck(userId, checkData) {
  const checks = store(STORES.CHECKS);
  const check = {
    id: checkData.id,
    userId,
    name: checkData.name,
    url: checkData.url, // Stored encrypted or hashed in production
    method: checkData.method || 'GET',
    interval: checkData.interval || '5m',
    timeout: checkData.timeout || 30000,
    regions: checkData.regions || ['us-east-1'],
    headers: checkData.headers || {},
    expectedStatus: checkData.expectedStatus || [200, 201, 204],
    alertThreshold: checkData.alertThreshold || 1,
    enabled: true,
    createdAt: new Date().toISOString(),
    lastCheckAt: null,
    lastStatus: null
  };

  await checks.setJSON(check.id, check);

  // Add to user's check list
  const userChecksKey = `user_checks_${userId}`;
  let userChecks = [];
  try {
    userChecks = await checks.get(userChecksKey, { type: 'json' }) || [];
  } catch (e) {
    userChecks = [];
  }
  userChecks.push(check.id);
  await checks.setJSON(userChecksKey, userChecks);

  return check;
}

export async function getCheck(checkId) {
  const checks = store(STORES.CHECKS);
  return await checks.get(checkId, { type: 'json' });
}

export async function updateCheck(checkId, updates) {
  const checks = store(STORES.CHECKS);
  const check = await getCheck(checkId);
  if (!check) return null;
  const updated = { ...check, ...updates };
  await checks.setJSON(checkId, updated);
  return updated;
}

export async function deleteCheck(checkId, userId) {
  const checks = store(STORES.CHECKS);
  await checks.delete(checkId);

  // Remove from user's check list
  const userChecksKey = `user_checks_${userId}`;
  let userChecks = [];
  try {
    userChecks = await checks.get(userChecksKey, { type: 'json' }) || [];
  } catch (e) {
    userChecks = [];
  }
  userChecks = userChecks.filter(id => id !== checkId);
  await checks.setJSON(userChecksKey, userChecks);

  return true;
}

export async function getUserChecks(userId) {
  const checks = store(STORES.CHECKS);
  const userChecksKey = `user_checks_${userId}`;
  try {
    return await checks.get(userChecksKey, { type: 'json' }) || [];
  } catch (e) {
    return [];
  }
}

export async function getAllActiveChecks() {
  const checks = store(STORES.CHECKS);
  const { blobs } = await checks.list({ prefix: 'chk_' });

  const activeChecks = [];
  for (const blob of blobs) {
    const check = await checks.get(blob.key, { type: 'json' });
    if (check && check.enabled) {
      activeChecks.push(check);
    }
  }

  return activeChecks;
}

// === CHECK RESULTS ===

export async function recordCheckResult(checkId, result) {
  const results = store(STORES.CHECK_RESULTS);
  const today = new Date().toISOString().split('T')[0];
  const key = `${checkId}:${today}`;

  let dayResults = await results.get(key, { type: 'json' });
  if (!dayResults) {
    dayResults = {
      checkId,
      date: today,
      results: [],
      upCount: 0,
      downCount: 0,
      degradedCount: 0,
      totalLatency: 0,
      checkCount: 0
    };
  }

  // Add result (keep last 100 for the day)
  dayResults.results.push({
    timestamp: result.timestamp,
    status: result.status,
    statusCode: result.status_code,
    latencyMs: result.latency_ms,
    region: result.region,
    errorType: result.error_type
  });

  if (dayResults.results.length > 100) {
    dayResults.results = dayResults.results.slice(-100);
  }

  // Update aggregates
  dayResults.checkCount++;
  dayResults.totalLatency += result.latency_ms || 0;
  if (result.status === 'up') dayResults.upCount++;
  else if (result.status === 'down') dayResults.downCount++;
  else dayResults.degradedCount++;

  await results.setJSON(key, dayResults);
  return dayResults;
}

export async function getCheckResults(checkId, startDate, endDate) {
  const results = store(STORES.CHECK_RESULTS);
  const dates = [];
  const current = new Date(startDate);
  const end = new Date(endDate);

  while (current <= end) {
    dates.push(current.toISOString().split('T')[0]);
    current.setDate(current.getDate() + 1);
  }

  const allResults = await Promise.all(
    dates.map(async (date) => {
      const data = await results.get(`${checkId}:${date}`, { type: 'json' });
      return data || { date, results: [], upCount: 0, downCount: 0, checkCount: 0 };
    })
  );

  return allResults;
}

// === INCIDENT OPERATIONS ===

export async function createIncident(checkId, incidentData) {
  const incidents = store(STORES.INCIDENTS);
  const incident = {
    id: incidentData.id,
    checkId,
    status: 'investigating', // investigating, identified, monitoring, resolved
    severity: incidentData.severity || 'critical',
    errorType: incidentData.errorType,
    startedAt: new Date().toISOString(),
    resolvedAt: null,
    affectedRegions: incidentData.affectedRegions || [],
    updates: [{
      status: 'investigating',
      message: 'Investigating the issue',
      timestamp: new Date().toISOString()
    }]
  };

  await incidents.setJSON(incident.id, incident);

  // Add to check's incident list
  const checkIncidentsKey = `check_incidents_${checkId}`;
  let checkIncidents = [];
  try {
    checkIncidents = await incidents.get(checkIncidentsKey, { type: 'json' }) || [];
  } catch (e) {
    checkIncidents = [];
  }
  checkIncidents.push(incident.id);
  await incidents.setJSON(checkIncidentsKey, checkIncidents);

  return incident;
}

export async function getIncident(incidentId) {
  const incidents = store(STORES.INCIDENTS);
  return await incidents.get(incidentId, { type: 'json' });
}

export async function updateIncident(incidentId, updates) {
  const incidents = store(STORES.INCIDENTS);
  const incident = await getIncident(incidentId);
  if (!incident) return null;

  const updated = { ...incident, ...updates };

  if (updates.status) {
    updated.updates.push({
      status: updates.status,
      message: updates.message || `Status changed to ${updates.status}`,
      timestamp: new Date().toISOString()
    });
  }

  if (updates.status === 'resolved') {
    updated.resolvedAt = new Date().toISOString();
  }

  await incidents.setJSON(incidentId, updated);
  return updated;
}

export async function getActiveIncident(checkId) {
  const incidents = store(STORES.INCIDENTS);
  const checkIncidentsKey = `check_incidents_${checkId}`;

  try {
    const incidentIds = await incidents.get(checkIncidentsKey, { type: 'json' }) || [];

    // Find most recent unresolved incident
    for (let i = incidentIds.length - 1; i >= 0; i--) {
      const incident = await getIncident(incidentIds[i]);
      if (incident && incident.status !== 'resolved') {
        return incident;
      }
    }
  } catch (e) {
    // No incidents
  }

  return null;
}

export async function getCheckIncidents(checkId, limit = 10) {
  const incidents = store(STORES.INCIDENTS);
  const checkIncidentsKey = `check_incidents_${checkId}`;

  try {
    const incidentIds = await incidents.get(checkIncidentsKey, { type: 'json' }) || [];
    const recentIds = incidentIds.slice(-limit).reverse();

    const allIncidents = await Promise.all(
      recentIds.map(id => getIncident(id))
    );

    return allIncidents.filter(Boolean);
  } catch (e) {
    return [];
  }
}

// === ALERT CONFIGURATION ===

export async function updateAlertChannels(userId, channels) {
  return await updateUser(userId, { alertChannels: channels });
}

export async function getAlertChannels(userId) {
  const user = await getUser(userId);
  return user?.alertChannels || { email: true };
}

// === STATUS PAGE OPERATIONS ===

export async function createStatusPage(userId, pageData) {
  const pages = store(STORES.STATUS_PAGES);
  const page = {
    id: pageData.id || 'sp_' + Date.now(),
    userId,
    name: pageData.name,
    slug: pageData.slug,
    description: pageData.description || '',
    checks: pageData.checks || [],
    branding: {
      logo: pageData.logo || null,
      primaryColor: pageData.primaryColor || '#2563eb',
      companyName: pageData.companyName || ''
    },
    createdAt: new Date().toISOString(),
    public: true
  };

  await pages.setJSON(page.id, page);
  await pages.setJSON(`slug_${page.slug}`, page.id);

  return page;
}

export async function getStatusPage(pageId) {
  const pages = store(STORES.STATUS_PAGES);
  return await pages.get(pageId, { type: 'json' });
}

export async function getStatusPageBySlug(slug) {
  const pages = store(STORES.STATUS_PAGES);
  const pageId = await pages.get(`slug_${slug}`, { type: 'json' });
  if (!pageId) return null;
  return await getStatusPage(pageId);
}

// === API KEY OPERATIONS ===

export async function createApiKey(userId, keyData) {
  const keys = store(STORES.API_KEYS);
  const apiKey = {
    id: keyData.id,
    userId,
    name: keyData.name,
    keyHash: keyData.keyHash, // Only store hash
    keyPrefix: keyData.keyPrefix, // Store first 8 chars for identification
    permissions: keyData.permissions || ['read'],
    createdAt: new Date().toISOString(),
    lastUsedAt: null
  };

  await keys.setJSON(apiKey.id, apiKey);

  // Add to user's key list
  const userKeysKey = `user_keys_${userId}`;
  let userKeys = [];
  try {
    userKeys = await keys.get(userKeysKey, { type: 'json' }) || [];
  } catch (e) {
    userKeys = [];
  }
  userKeys.push(apiKey.id);
  await keys.setJSON(userKeysKey, userKeys);

  return apiKey;
}

export async function getUserApiKeys(userId) {
  const keys = store(STORES.API_KEYS);
  const userKeysKey = `user_keys_${userId}`;
  try {
    const keyIds = await keys.get(userKeysKey, { type: 'json' }) || [];
    const allKeys = await Promise.all(
      keyIds.map(id => keys.get(id, { type: 'json' }))
    );
    return allKeys.filter(Boolean);
  } catch (e) {
    return [];
  }
}

export async function deleteApiKey(keyId, userId) {
  const keys = store(STORES.API_KEYS);
  await keys.delete(keyId);

  const userKeysKey = `user_keys_${userId}`;
  let userKeys = [];
  try {
    userKeys = await keys.get(userKeysKey, { type: 'json' }) || [];
  } catch (e) {
    userKeys = [];
  }
  userKeys = userKeys.filter(id => id !== keyId);
  await keys.setJSON(userKeysKey, userKeys);

  return true;
}
