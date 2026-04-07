# CMOS SDK API Reference (v3.4)

The `cyberModule` global object provides the core interface for module developers to register progress, track integrity, and deliver compliance signals.

## Core Methods

### `configure(config: Object)`
Deep-merges configuration into the SDK state. Can be called multiple times.
- **Parameters**: 
    - `module_id`: Unique identifier for the module (e.g., `"password_security_v1"`).
    - `user_id`: Unique identifier for the trainee.
    - `endpoint_module`: The URL where completion/incomplete signals are sent.
    - `endpoint_feedback`: The URL where user feedback is sent.
    - `auth_token`: Bearer token for authorized requests.

### `defineSteps(stepIds: string[])`
Initializes the list of required steps/milestones for a "complete" status.
- **Example**: `cyberModule.defineSteps(['intro_read', 'video_watched', 'certified']);`

### `progressStep(stepId: string)`
Records a step as completed. Only records once per session.
- **Triggers**: If all steps are completed and authorization is present, it will automatically call `completeModule()`.

### `completeModule(options?: Object)`
Calculates completion percentage and sends the final signal.
- **Event**: Sends `module_complete` if 100% done, otherwise `module_incomplete`.
- **Integrity**: Bundles all violations into the payload.

### `submitFeedback(options: Object)`
Sends a separate feedback signal.
- **Schema**: `{ rating: number (1-5), comment: string }`

---

## Signals & Delivery

### `module_complete` / `module_incomplete`
- **When**: Triggered manually via `completeModule()` or automatically on tab close/unload.
- **Format**: JSON via POST or `navigator.sendBeacon`.

### Data Integrity Payload
```json
{
  "verdict": "clean | suspicious",
  "violations": [
    { "type": "string", "step_id": "string", "description": "string" }
  ],
  "summary": "Plain language summary of all issues."
}
```
