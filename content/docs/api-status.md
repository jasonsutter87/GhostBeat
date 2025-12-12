---
title: "GET /status"
description: "Get overall uptime status for all monitored endpoints"
css: ['site.css']
cta: false
---

# GET /api/v1/status

Returns the current status of all your monitored endpoints.

## Request

```bash
curl -X GET \
  -H "X-API-Key: gb_your_api_key" \
  https://ghostbeat.io/api/v1/status
```

## Response

```json
{
  "success": true,
  "status": "operational",
  "checks": [
    {
      "id": "chk_abc123",
      "name": "API Server",
      "status": "up",
      "uptime": 99.98,
      "avgLatency": 142,
      "lastChecked": "2025-01-15T10:30:00Z"
    },
    {
      "id": "chk_def456",
      "name": "Database",
      "status": "up",
      "uptime": 100,
      "avgLatency": 23,
      "lastChecked": "2025-01-15T10:30:00Z"
    }
  ],
  "meta": {
    "version": "v1",
    "timestamp": "2025-01-15T10:30:05Z"
  }
}
```

## Status Values

| Status | Description |
|--------|-------------|
| `operational` | All checks passing |
| `degraded` | Some checks failing or slow |
| `outage` | Critical checks failing |

## Check Status Values

| Status | Description |
|--------|-------------|
| `up` | Endpoint responding normally |
| `down` | Endpoint not responding |
| `degraded` | Endpoint slow or returning errors |

## Error Responses

### 401 Unauthorized

```json
{
  "error": "API key required",
  "docs": "https://ghostbeat.io/docs/api"
}
```

### 500 Internal Server Error

```json
{
  "error": "Internal server error"
}
```
