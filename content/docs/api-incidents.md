---
title: "GET /incidents"
description: "Get incident history for your monitored endpoints"
css: ['site.css']
cta: false
---

# GET /api/v1/incidents

Returns incident history for your monitored endpoints.

## Request

```bash
curl -X GET \
  -H "X-API-Key: gb_your_api_key" \
  "https://ghostbeat.io/api/v1/incidents?limit=10"
```

## Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `check_id` | string | No | Filter by check ID |
| `limit` | number | No | Number of incidents (default: 10, max: 100) |
| `offset` | number | No | Pagination offset (default: 0) |

## Response

```json
{
  "success": true,
  "incidents": [
    {
      "id": "inc_abc123",
      "checkId": "chk_xyz789",
      "checkName": "API Server",
      "status": "resolved",
      "severity": "critical",
      "startedAt": "2025-01-10T14:00:00Z",
      "resolvedAt": "2025-01-10T14:45:00Z",
      "duration": "45m",
      "errorType": "timeout",
      "updates": [
        {
          "status": "investigating",
          "message": "Investigating the issue",
          "timestamp": "2025-01-10T14:00:00Z"
        },
        {
          "status": "identified",
          "message": "Root cause identified: database connection pool exhausted",
          "timestamp": "2025-01-10T14:15:00Z"
        },
        {
          "status": "resolved",
          "message": "Issue resolved, monitoring for stability",
          "timestamp": "2025-01-10T14:45:00Z"
        }
      ]
    }
  ],
  "pagination": {
    "limit": 10,
    "offset": 0,
    "total": 5
  },
  "meta": {
    "version": "v1",
    "timestamp": "2025-01-15T10:30:05Z"
  }
}
```

## Incident Status Values

| Status | Description |
|--------|-------------|
| `investigating` | Issue detected, investigating |
| `identified` | Root cause identified |
| `monitoring` | Fix deployed, monitoring |
| `resolved` | Issue resolved |

## Severity Values

| Severity | Description |
|----------|-------------|
| `critical` | Complete outage |
| `warning` | Degraded performance |
| `info` | Minor issue |

## Error Type Values

| Error Type | Description |
|------------|-------------|
| `timeout` | Request timed out |
| `dns_failure` | DNS resolution failed |
| `connection_refused` | Connection refused |
| `connection_reset` | Connection reset |
| `tls_error` | TLS/SSL error |
| `unknown` | Unknown error |
