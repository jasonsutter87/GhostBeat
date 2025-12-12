---
title: "API Documentation"
description: "GhostBeat Public API documentation for developers"
css: ['site.css']
cta: false
---

# GhostBeat API Documentation

Welcome to the GhostBeat API. Our REST API allows you to programmatically access your uptime monitoring data.

## Base URL

```
https://ghostbeat.io/api/v1
```

## Authentication

All API requests require an API key. Include it in the `X-API-Key` header:

```bash
curl -H "X-API-Key: gb_your_api_key" https://ghostbeat.io/api/v1/status
```

Or as a query parameter:

```
https://ghostbeat.io/api/v1/status?api_key=gb_your_api_key
```

## Rate Limits

| Plan | Requests/minute |
|------|-----------------|
| Free | 60 |
| Pro | 300 |
| Business | 1000 |

## Endpoints

- [GET /status](/docs/api-status/) - Overall system status
- [GET /checks](/docs/api-checks/) - Check details
- [GET /incidents](/docs/api-incidents/) - Incident history
