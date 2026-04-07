# CMOS Signal Schemas (v3.4)

CMOS signals are JSON payloads formatted to combine progress and integrity data into a single, clean compliance record.

## 1. Compliance Progress Signals
Sent for the `module_complete` and `module_incomplete` events.

```json
{
  "event": "module_complete | module_incomplete",
  "module_id": "string",
  "module_version": "string",
  "user_id": "string",
  "session_id": "string",
  "timestamp": 172345678,
  "percent_complete": 100,
  "completion_token": "sha256:base64_encoded_token (only on complete)",
  "integrity": {
    "verdict": "clean | suspicious",
    "violations": [
      {
        "type": "string", 
        "step_id": "string", 
        "description": "string"
      }
    ],
    "summary": "Plain language summary of all issues."
  },
  "steps": {
     "defined": ["step_id1", "step_id2"],
     "completed": ["step_id1", "step_id2"],
     "remaining": []
  },
  "custom_field": "Additional parameters from `configure()`"
}
```

## 2. Feedback Aggregator
Sent for the `module_feedback` event.

```json
{
  "event": "module_feedback",
  "module_id": "string",
  "user_id": "string",
  "rating": 5,
  "comment": "Optional feedback comment.",
  "timestamp": 172345678,
  "custom_field": "Additional parameters from `configure()`"
}
```

---

## Technical Details

### Guaranteed Delivery
- **`navigator.sendBeacon`**: Used on session unload to ensure the signal is delivered even if the browser tab is closed midway.
- **Retry Mechanism**: Standard signals retry up to 3 times on `5xx` or network failure.
- **Persistence Fallback**: If delivery fails after retries, it is stored in `localStorage` (`cmos_pending_{session_id}`) and restored on the next initialization.
