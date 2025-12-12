/**
 * RUN CHECKS - SCHEDULED FUNCTION
 * Runs all due checks and processes alerts
 */

import { getAllActiveChecks, getCheck, updateCheck, recordCheckResult, getActiveIncident, createIncident, updateIncident, getUser } from './lib/storage.js';
import { performCheck, formatDowntime } from './lib/checker.js';
import { evaluateAlertRules, sendAlert } from './lib/alerts.js';
import { generateIncidentId } from './lib/zero-trust-core.js';

const INTERVALS = {
  '1m': 60 * 1000,
  '5m': 5 * 60 * 1000,
  '15m': 15 * 60 * 1000,
  '30m': 30 * 60 * 1000,
  '1h': 60 * 60 * 1000
};

export default async function handler(req, context) {
  // Only allow scheduled invocation or internal calls
  const isScheduled = req.headers.get('x-netlify-scheduled') === 'true';
  const isInternal = req.headers.get('x-internal-key') === process.env.INTERNAL_KEY;

  if (!isScheduled && !isInternal && process.env.NODE_ENV === 'production') {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const now = Date.now();
    const checks = await getAllActiveChecks();

    console.log(`Running checks: ${checks.length} active checks found`);

    const results = [];

    for (const check of checks) {
      // Check if due
      const interval = INTERVALS[check.interval] || INTERVALS['5m'];
      const lastRun = check.lastCheckAt ? new Date(check.lastCheckAt).getTime() : 0;

      if (now - lastRun < interval) {
        continue; // Not due yet
      }

      console.log(`Checking: ${check.name} (${check.id})`);

      // Perform the check
      const result = await performCheck(check);

      if (!result) {
        console.error(`Check failed for ${check.id} - PII detected`);
        continue;
      }

      // Record result
      await recordCheckResult(check.id, result);

      // Update check with last status
      await updateCheck(check.id, {
        lastCheckAt: result.timestamp,
        lastStatus: result.status
      });

      // Get previous status for alert evaluation
      const previousStatus = check.lastStatus;

      // Evaluate alert rules
      const alerts = evaluateAlertRules(result, check, previousStatus);

      // Process incidents and alerts
      for (const alert of alerts) {
        if (alert.type === 'down') {
          // Check for existing incident
          let incident = await getActiveIncident(check.id);

          if (!incident) {
            // Create new incident
            incident = await createIncident(check.id, {
              id: generateIncidentId(),
              severity: alert.severity,
              errorType: alert.errorType,
              affectedRegions: [result.region]
            });

            console.log(`Created incident ${incident.id} for ${check.name}`);

            // Send alert
            const user = await getUser(check.userId);
            if (user) {
              await sendAlert(alert, user.alertChannels || { email: true }, user.email);
            }
          } else {
            // Update existing incident with new region if different
            if (!incident.affectedRegions.includes(result.region)) {
              await updateIncident(incident.id, {
                affectedRegions: [...incident.affectedRegions, result.region]
              });
            }
          }
        } else if (alert.type === 'recovered') {
          // Resolve incident
          const incident = await getActiveIncident(check.id);

          if (incident) {
            await updateIncident(incident.id, {
              status: 'resolved',
              message: 'Endpoint recovered'
            });

            // Calculate downtime
            const downtime = formatDowntime(incident.startedAt);
            alert.downtime = downtime;

            console.log(`Resolved incident ${incident.id} for ${check.name} (downtime: ${downtime})`);

            // Send recovery alert
            const user = await getUser(check.userId);
            if (user) {
              await sendAlert(alert, user.alertChannels || { email: true }, user.email);
            }
          }
        }
      }

      results.push({
        checkId: check.id,
        status: result.status,
        latencyMs: result.latency_ms,
        alerts: alerts.length
      });
    }

    return new Response(JSON.stringify({
      success: true,
      checksRun: results.length,
      results
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    console.error('Run checks error:', err);
    return new Response(JSON.stringify({ error: 'Failed to run checks' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

// Netlify Scheduled Function config
export const config = {
  //path: '/api/internal/run-checks',
  schedule: '* * * * *' // Every minute
};
