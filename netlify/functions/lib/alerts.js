/**
 * GHOSTBEAT ALERTS
 * ================
 * Multi-channel alert system: Email, Slack, Discord, Webhooks.
 */

import { sendAlertDownEmail, sendAlertRecoveredEmail } from './email.js';

const BASE_URL = process.env.URL || 'https://ghostbeat.io';

/**
 * Send alert to Slack webhook
 */
export async function sendSlackAlert(webhookUrl, alert) {
  const color = alert.type === 'down' ? '#dc2626' : '#16a34a';
  const emoji = alert.type === 'down' ? ':red_circle:' : ':large_green_circle:';

  const payload = {
    attachments: [{
      color,
      blocks: [
        {
          type: 'header',
          text: {
            type: 'plain_text',
            text: `${emoji} ${alert.type === 'down' ? 'ENDPOINT DOWN' : 'RECOVERED'}`,
            emoji: true
          }
        },
        {
          type: 'section',
          fields: [
            {
              type: 'mrkdwn',
              text: `*Check:*\n${alert.checkName}`
            },
            {
              type: 'mrkdwn',
              text: `*Status:*\n${alert.type === 'down' ? 'Down' : 'Up'}`
            },
            {
              type: 'mrkdwn',
              text: `*Region:*\n${alert.region || 'Unknown'}`
            },
            {
              type: 'mrkdwn',
              text: alert.type === 'down'
                ? `*Error:*\n${alert.errorType || 'Unknown'}`
                : `*Downtime:*\n${alert.downtime || 'Unknown'}`
            }
          ]
        },
        {
          type: 'actions',
          elements: [
            {
              type: 'button',
              text: {
                type: 'plain_text',
                text: 'View Dashboard'
              },
              url: `${BASE_URL}/dashboard/`
            }
          ]
        }
      ]
    }]
  };

  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`Slack webhook failed: ${response.status}`);
  }

  return { provider: 'slack', status: 'sent' };
}

/**
 * Send alert to Discord webhook
 */
export async function sendDiscordAlert(webhookUrl, alert) {
  const color = alert.type === 'down' ? 0xdc2626 : 0x16a34a;
  const emoji = alert.type === 'down' ? '🔴' : '🟢';

  const payload = {
    embeds: [{
      title: `${emoji} ${alert.type === 'down' ? 'ENDPOINT DOWN' : 'RECOVERED'}`,
      color,
      fields: [
        {
          name: 'Check',
          value: alert.checkName,
          inline: true
        },
        {
          name: 'Status',
          value: alert.type === 'down' ? 'Down' : 'Up',
          inline: true
        },
        {
          name: 'Region',
          value: alert.region || 'Unknown',
          inline: true
        },
        {
          name: alert.type === 'down' ? 'Error' : 'Downtime',
          value: alert.type === 'down' ? (alert.errorType || 'Unknown') : (alert.downtime || 'Unknown'),
          inline: true
        }
      ],
      footer: {
        text: 'GhostBeat - Zero-Knowledge Uptime Monitoring'
      },
      timestamp: new Date().toISOString()
    }]
  };

  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`Discord webhook failed: ${response.status}`);
  }

  return { provider: 'discord', status: 'sent' };
}

/**
 * Send alert to custom webhook
 */
export async function sendWebhookAlert(webhookUrl, alert) {
  // Minimal payload - no sensitive data
  const payload = {
    event: alert.type === 'down' ? 'endpoint.down' : 'endpoint.recovered',
    checkId: alert.checkId,
    checkName: alert.checkName,
    status: alert.type === 'down' ? 'down' : 'up',
    region: alert.region,
    timestamp: new Date().toISOString(),
    ...(alert.type === 'down' && { errorType: alert.errorType }),
    ...(alert.type !== 'down' && { downtime: alert.downtime })
  };

  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'GhostBeat-Alerts/1.0'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`Custom webhook failed: ${response.status}`);
  }

  return { provider: 'webhook', status: 'sent' };
}

/**
 * Send alert through all configured channels
 */
export async function sendAlert(alert, channels, userEmail) {
  const results = [];
  const errors = [];

  // Email alert
  if (channels.email && userEmail) {
    try {
      if (alert.type === 'down') {
        await sendAlertDownEmail(
          userEmail,
          alert.checkName,
          alert.region,
          alert.errorType,
          `${BASE_URL}/dashboard/`
        );
      } else {
        await sendAlertRecoveredEmail(
          userEmail,
          alert.checkName,
          alert.downtime,
          `${BASE_URL}/dashboard/`
        );
      }
      results.push({ channel: 'email', status: 'sent' });
    } catch (e) {
      errors.push({ channel: 'email', error: e.message });
    }
  }

  // Slack alert
  if (channels.slack) {
    try {
      await sendSlackAlert(channels.slack, alert);
      results.push({ channel: 'slack', status: 'sent' });
    } catch (e) {
      errors.push({ channel: 'slack', error: e.message });
    }
  }

  // Discord alert
  if (channels.discord) {
    try {
      await sendDiscordAlert(channels.discord, alert);
      results.push({ channel: 'discord', status: 'sent' });
    } catch (e) {
      errors.push({ channel: 'discord', error: e.message });
    }
  }

  // Custom webhook
  if (channels.webhook) {
    try {
      await sendWebhookAlert(channels.webhook, alert);
      results.push({ channel: 'webhook', status: 'sent' });
    } catch (e) {
      errors.push({ channel: 'webhook', error: e.message });
    }
  }

  return { results, errors };
}

/**
 * Evaluate alert rules for a check result
 */
export function evaluateAlertRules(checkResult, check, previousStatus) {
  const alerts = [];

  // Endpoint went down
  if (checkResult.status === 'down' && previousStatus !== 'down') {
    alerts.push({
      type: 'down',
      severity: 'critical',
      checkId: check.id,
      checkName: check.name,
      region: checkResult.region,
      errorType: checkResult.error_type
    });
  }

  // Endpoint recovered
  if (checkResult.status === 'up' && previousStatus === 'down') {
    alerts.push({
      type: 'recovered',
      severity: 'info',
      checkId: check.id,
      checkName: check.name,
      region: checkResult.region
    });
  }

  // High latency warning
  if (checkResult.latency_ms > (check.latencyThreshold || 5000)) {
    alerts.push({
      type: 'high_latency',
      severity: 'warning',
      checkId: check.id,
      checkName: check.name,
      latencyMs: checkResult.latency_ms,
      threshold: check.latencyThreshold || 5000
    });
  }

  return alerts;
}
