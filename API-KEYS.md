# GhostBeat - Required API Keys & Environment Variables

## Required Environment Variables

### Authentication
```bash
# JWT Secret - Generate with: openssl rand -hex 32
JWT_SECRET=your-secure-jwt-secret-here

# Hash Secret - For ZK identity hashing (daily rotation)
HASH_SECRET=your-secure-hash-secret-here
```

### Email Service (Required - At least one)

#### Option 1: Resend (Recommended)
```bash
# Get from: https://resend.com/api-keys
RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxxxxxxx

# Sender email (must be verified domain in Resend)
FROM_EMAIL=alerts@ghostbeat.io
```

#### Option 2: SendGrid (Fallback)
```bash
# Get from: https://app.sendgrid.com/settings/api_keys
SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxxxxxxxxxx

# Sender email (must be verified in SendGrid)
FROM_EMAIL=alerts@ghostbeat.io
```

### Slack Integration
```bash
# Create Slack App: https://api.slack.com/apps
# Enable Incoming Webhooks
# Get webhook URL from "Incoming Webhooks" section
SLACK_WEBHOOK_URL=your-slack-webhook-url-here

# Optional: Bot Token for rich interactions
# Scopes needed: chat:write, channels:read
SLACK_BOT_TOKEN=your-slack-bot-token-here
```

### Discord Integration
```bash
# Server Settings > Integrations > Webhooks > New Webhook
# Copy webhook URL
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/000000000000000000/xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

### Stripe (Payments)
```bash
# Get from: https://dashboard.stripe.com/apikeys
STRIPE_SECRET_KEY=your-stripe-secret-key-here
STRIPE_PUBLISHABLE_KEY=your-stripe-publishable-key-here

# Webhooks: https://dashboard.stripe.com/webhooks
# Events to listen: customer.subscription.created, customer.subscription.updated,
#                   customer.subscription.deleted, invoice.payment_failed
STRIPE_WEBHOOK_SECRET=your-stripe-webhook-secret-here

# Product/Price IDs (create in Stripe Dashboard)
STRIPE_PRICE_PRO=your-stripe-price-id-pro
STRIPE_PRICE_BUSINESS=your-stripe-price-id-business
```

### Tinybird (Time-Series Analytics)
```bash
# Get from: https://ui.tinybird.co/tokens
TINYBIRD_TOKEN=p.xxxxxxxxxxxxxxxxxxxxxxxxxx
TINYBIRD_HOST=api.us-west-2.tinybird.co
```

### Optional: PagerDuty (Enterprise)
```bash
# Get from: https://support.pagerduty.com/docs/api-access-keys
PAGERDUTY_API_KEY=u+xxxxxxxxxxxxxxxxxxxxxxxxxx
PAGERDUTY_SERVICE_ID=PXXXXXX
```

### Optional: OpsGenie (Enterprise)
```bash
# Get from: https://support.atlassian.com/opsgenie/docs/api-key-management/
OPSGENIE_API_KEY=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```

---

## Netlify Environment Setup

1. Go to: https://app.netlify.com/sites/ghostbeat/settings/env
2. Add each variable above
3. For sensitive keys, enable "Secret" option

### Development (.env.local)
```bash
# Copy this template to .env.local for local development
# NEVER commit .env.local to git

JWT_SECRET=dev-jwt-secret-change-in-production
HASH_SECRET=dev-hash-secret-change-in-production

# Use test keys for development
RESEND_API_KEY=re_test_xxxxxxxxxx
STRIPE_SECRET_KEY=sk_test_xxxxxxxxxx
STRIPE_WEBHOOK_SECRET=whsec_test_xxxxxxxxxx

# Local URL
URL=http://localhost:8888
```

---

## Service Setup Guides

### Resend Setup
1. Sign up at https://resend.com
2. Verify your domain (DNS records)
3. Create API key with "Sending access"
4. Copy to `RESEND_API_KEY`

### Slack App Setup
1. Go to https://api.slack.com/apps
2. Click "Create New App" > "From scratch"
3. Name: "GhostBeat Alerts"
4. Select your workspace
5. Go to "Incoming Webhooks" > Enable
6. Click "Add New Webhook to Workspace"
7. Select channel for alerts
8. Copy webhook URL to `SLACK_WEBHOOK_URL`

### Discord Webhook Setup
1. Open Discord server settings
2. Go to Integrations > Webhooks
3. Click "New Webhook"
4. Name: "GhostBeat"
5. Select channel
6. Copy webhook URL to `DISCORD_WEBHOOK_URL`

### Tinybird Setup
1. Sign up at https://tinybird.co
2. Create workspace "ghostbeat"
3. Go to Tokens > Create token
4. Scopes: DATASOURCES:CREATE, DATASOURCES:APPEND, PIPES:READ
5. Copy token to `TINYBIRD_TOKEN`

---

## Security Notes

- Never commit API keys to git
- Rotate keys every 90 days
- Use different keys for dev/staging/production
- Monitor API usage for anomalies
- Enable 2FA on all service accounts
