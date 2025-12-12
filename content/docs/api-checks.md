---
title: "GET /checks"
description: "Get detailed information about a specific check"
css: ['site.css']
cta: false
---

# GET /api/v1/checks

Returns detailed information about a specific monitored endpoint.

## Request

```bash
curl -X GET \
  -H "X-API-Key: gb_your_api_key" \
  "https://ghostbeat.io/api/v1/checks?id=chk_abc123"
```

## Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | The check ID (e.g., `chk_abc123`) |

## Response

```json
{
  "success": true,
  "check": {
    "id": "chk_abc123",
    "name": "API Server",
    "status": "up",
    "uptime": {
      "day": 100,
      "week": 99.98,
      "month": 99.95
    },
    "latency": {
      "current": 142,
      "avg": 156,
      "p95": 289
    },
    "lastChecked": "2025-01-15T10:30:00Z",
    "lastIncident": {
      "id": "inc_xyz789",
      "startedAt": "2025-01-10T14:00:00Z",
      "resolvedAt": "2025-01-10T14:45:00Z",
      "duration": "45m"
    }
  },
  "meta": {
    "version": "v1",
    "timestamp": "2025-01-15T10:30:05Z"
  }
}
```

## Uptime Object

| Field | Type | Description |
|-------|------|-------------|
| `day` | number | Uptime percentage for last 24 hours |
| `week` | number | Uptime percentage for last 7 days |
| `month` | number | Uptime percentage for last 30 days |

## Latency Object

| Field | Type | Description |
|-------|------|-------------|
| `current` | number | Most recent latency in ms |
| `avg` | number | Average latency in ms |
| `p95` | number | 95th percentile latency in ms |

## Error Responses

### 400 Bad Request

```json
{
  "error": "Check ID required",
  "example": "/api/v1/checks?id=chk_xxx"
}
```

### 404 Not Found

```json
{
  "error": "Check not found"
}
```
