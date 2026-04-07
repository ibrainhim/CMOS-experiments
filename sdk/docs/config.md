# CMOS SDK Configuration

The CMOS SDK can be configured with a variety of parameters to handle module identification, security, and backend routing.

## Configuration Parameters

### Identity Parameters
| Parameter | Type | Description |
|-----------|------|-------------|
| `module_id` | `string` | **Required**. Unique module identifier (e.g., `audit_compliance_v2`). |
| `module_version` | `string` | Version string for versioning module data. |
| `user_id` | `string` | Unique identifier for the trainee. |
| `session_id` | `string` | UUID for the specific attempt. Defaults to `crypto.randomUUID()`. |
| `integrity_mode` | `string` | **Policy Mode**. One of: `silent`, `engage`, `observe`. Default: `observe`. |

### Backend Routing
| Parameter | Type | Description |
|-----------|------|-------------|
| `endpoint_module` | `string` | Primary collector URL for progress signals. |
| `endpoint_feedback` | `string` | Collector URL for user ratings and feedback. |
| `endpoint` | `string` | Fallback URL for all signals. Supports templates (e.g., `/{module_id}/collect`). |
| `method_module` | `string` | HTTP method for progress signals. Default: `POST`. |
| `method_feedback` | `string` | HTTP method for feedback signals. Default: `POST`. |

### Security & Governance
| Parameter | Type | Description |
|-----------|------|-------------|
| `auth_token` | `string` | Bearer token appended to the `Authorization` header. |
| `auth_required` | `boolean` | If true, `completeModule` will not fire unless `user_id` and `auth_token` are set. |

---

## Example Usage

```javascript
cyberModule.configure({
    module_id: "iso_security_2026",
    user_id: "L-789-Q",
    endpoint: "https://api.cmos-aggregator.net/v1/{module_id}/signals",
    auth_token: "sk_live_...4a21",
    auth_required: true,
    department: "Quality Assurance" // Custom fields are allowed!
});
```
