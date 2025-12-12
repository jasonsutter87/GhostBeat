/**
 * GHOSTBEAT EMAIL SERVICE
 * =======================
 * Email notifications with Resend/SendGrid fallback.
 */

import { Resend } from 'resend';
import sgMail from '@sendgrid/mail';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

const FROM_EMAIL = process.env.FROM_EMAIL || 'alerts@ghostbeat.io';
const FROM_NAME = 'GhostBeat';

// Base email styles
const emailStyles = `
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  background-color: #f4f4f5;
`;

// Password reset email
function getPasswordResetEmailHtml(resetUrl) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; ${emailStyles}">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f4f5; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 480px; background-color: #ffffff; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
          <tr>
            <td style="padding: 32px 32px 24px; text-align: center; border-bottom: 1px solid #e4e4e7;">
              <h1 style="margin: 0; font-size: 24px; font-weight: 600; color: #18181b;">GhostBeat</h1>
            </td>
          </tr>
          <tr>
            <td style="padding: 32px;">
              <h2 style="margin: 0 0 16px; font-size: 20px; font-weight: 600; color: #18181b;">Reset your password</h2>
              <p style="margin: 0 0 24px; font-size: 16px; line-height: 24px; color: #52525b;">
                We received a request to reset your password. Click the button below to choose a new password.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="center" style="padding: 0 0 24px;">
                    <a href="${resetUrl}" style="display: inline-block; padding: 12px 32px; font-size: 16px; font-weight: 600; color: #ffffff; background-color: #7c3aed; text-decoration: none; border-radius: 6px;">Reset Password</a>
                  </td>
                </tr>
              </table>
              <p style="margin: 0 0 16px; font-size: 14px; line-height: 22px; color: #71717a;">
                This link will expire in <strong>1 hour</strong>.
              </p>
              <p style="margin: 0; font-size: 14px; line-height: 22px; color: #71717a;">
                If you didn't request a password reset, you can safely ignore this email.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 24px 32px; text-align: center; border-top: 1px solid #e4e4e7; background-color: #fafafa; border-radius: 0 0 8px 8px;">
              <p style="margin: 0; font-size: 12px; color: #a1a1aa;">
                GhostBeat &bull; Zero-Knowledge Uptime Monitoring
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

function getPasswordResetEmailText(resetUrl) {
  return `
Reset your password

We received a request to reset your password for GhostBeat.

Click the link below to choose a new password:
${resetUrl}

This link will expire in 1 hour.

If you didn't request a password reset, you can safely ignore this email.

---
GhostBeat - Zero-Knowledge Uptime Monitoring
  `.trim();
}

// Alert email - endpoint down
function getAlertDownEmailHtml(checkName, region, errorType, dashboardUrl) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; ${emailStyles}">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f4f5; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 480px; background-color: #ffffff; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
          <tr>
            <td style="padding: 32px 32px 24px; text-align: center; background-color: #dc2626; border-radius: 8px 8px 0 0;">
              <h1 style="margin: 0; font-size: 24px; font-weight: 600; color: #ffffff;">ENDPOINT DOWN</h1>
            </td>
          </tr>
          <tr>
            <td style="padding: 32px;">
              <h2 style="margin: 0 0 16px; font-size: 20px; font-weight: 600; color: #18181b;">${checkName}</h2>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 24px;">
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #e4e4e7;">
                    <span style="color: #71717a;">Status</span>
                  </td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #e4e4e7; text-align: right;">
                    <span style="color: #dc2626; font-weight: 600;">Down</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #e4e4e7;">
                    <span style="color: #71717a;">Region</span>
                  </td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #e4e4e7; text-align: right;">
                    <span style="color: #18181b;">${region}</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 8px 0;">
                    <span style="color: #71717a;">Error</span>
                  </td>
                  <td style="padding: 8px 0; text-align: right;">
                    <span style="color: #18181b;">${errorType || 'Unknown'}</span>
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="center">
                    <a href="${dashboardUrl}" style="display: inline-block; padding: 12px 32px; font-size: 16px; font-weight: 600; color: #ffffff; background-color: #18181b; text-decoration: none; border-radius: 6px;">View Dashboard</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding: 24px 32px; text-align: center; border-top: 1px solid #e4e4e7; background-color: #fafafa; border-radius: 0 0 8px 8px;">
              <p style="margin: 0; font-size: 12px; color: #a1a1aa;">
                GhostBeat &bull; Zero-Knowledge Uptime Monitoring
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

function getAlertDownEmailText(checkName, region, errorType, dashboardUrl) {
  return `
ENDPOINT DOWN: ${checkName}

Status: Down
Region: ${region}
Error: ${errorType || 'Unknown'}

View Dashboard: ${dashboardUrl}

---
GhostBeat - Zero-Knowledge Uptime Monitoring
  `.trim();
}

// Alert email - endpoint recovered
function getAlertRecoveredEmailHtml(checkName, downtime, dashboardUrl) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; ${emailStyles}">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f4f5; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 480px; background-color: #ffffff; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
          <tr>
            <td style="padding: 32px 32px 24px; text-align: center; background-color: #16a34a; border-radius: 8px 8px 0 0;">
              <h1 style="margin: 0; font-size: 24px; font-weight: 600; color: #ffffff;">RECOVERED</h1>
            </td>
          </tr>
          <tr>
            <td style="padding: 32px;">
              <h2 style="margin: 0 0 16px; font-size: 20px; font-weight: 600; color: #18181b;">${checkName}</h2>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 24px;">
                <tr>
                  <td style="padding: 8px 0; border-bottom: 1px solid #e4e4e7;">
                    <span style="color: #71717a;">Status</span>
                  </td>
                  <td style="padding: 8px 0; border-bottom: 1px solid #e4e4e7; text-align: right;">
                    <span style="color: #16a34a; font-weight: 600;">Up</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 8px 0;">
                    <span style="color: #71717a;">Downtime</span>
                  </td>
                  <td style="padding: 8px 0; text-align: right;">
                    <span style="color: #18181b;">${downtime}</span>
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="center">
                    <a href="${dashboardUrl}" style="display: inline-block; padding: 12px 32px; font-size: 16px; font-weight: 600; color: #ffffff; background-color: #18181b; text-decoration: none; border-radius: 6px;">View Dashboard</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding: 24px 32px; text-align: center; border-top: 1px solid #e4e4e7; background-color: #fafafa; border-radius: 0 0 8px 8px;">
              <p style="margin: 0; font-size: 12px; color: #a1a1aa;">
                GhostBeat &bull; Zero-Knowledge Uptime Monitoring
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

function getAlertRecoveredEmailText(checkName, downtime, dashboardUrl) {
  return `
RECOVERED: ${checkName}

Status: Up
Downtime: ${downtime}

View Dashboard: ${dashboardUrl}

---
GhostBeat - Zero-Knowledge Uptime Monitoring
  `.trim();
}

// Send via Resend
async function sendViaResend(to, subject, html, text) {
  if (!resend) throw new Error('Resend not configured');

  const { data, error } = await resend.emails.send({
    from: `${FROM_NAME} <${FROM_EMAIL}>`,
    to: [to],
    subject,
    html,
    text
  });

  if (error) throw new Error(`Resend error: ${error.message}`);
  return { provider: 'resend', id: data.id };
}

// Send via SendGrid
async function sendViaSendGrid(to, subject, html, text) {
  if (!process.env.SENDGRID_API_KEY) throw new Error('SendGrid not configured');

  const response = await sgMail.send({
    to,
    from: { email: FROM_EMAIL, name: FROM_NAME },
    subject,
    text,
    html
  });

  return { provider: 'sendgrid', statusCode: response[0].statusCode };
}

// Send email with fallback
async function sendEmail(to, subject, html, text) {
  if (resend) {
    try {
      return await sendViaResend(to, subject, html, text);
    } catch (error) {
      console.error('Resend failed:', error.message);
    }
  }

  if (process.env.SENDGRID_API_KEY) {
    try {
      return await sendViaSendGrid(to, subject, html, text);
    } catch (error) {
      console.error('SendGrid failed:', error.message);
      throw new Error('All email providers failed');
    }
  }

  throw new Error('No email provider configured');
}

// Export functions
export async function sendPasswordResetEmail(email, resetUrl) {
  const subject = 'Reset your password - GhostBeat';
  const html = getPasswordResetEmailHtml(resetUrl);
  const text = getPasswordResetEmailText(resetUrl);
  return await sendEmail(email, subject, html, text);
}

export async function sendAlertDownEmail(email, checkName, region, errorType, dashboardUrl) {
  const subject = `[DOWN] ${checkName} - GhostBeat Alert`;
  const html = getAlertDownEmailHtml(checkName, region, errorType, dashboardUrl);
  const text = getAlertDownEmailText(checkName, region, errorType, dashboardUrl);
  return await sendEmail(email, subject, html, text);
}

export async function sendAlertRecoveredEmail(email, checkName, downtime, dashboardUrl) {
  const subject = `[RECOVERED] ${checkName} - GhostBeat Alert`;
  const html = getAlertRecoveredEmailHtml(checkName, downtime, dashboardUrl);
  const text = getAlertRecoveredEmailText(checkName, downtime, dashboardUrl);
  return await sendEmail(email, subject, html, text);
}
