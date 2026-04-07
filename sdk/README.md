# CMOS SDK (v3.3) Core Library

The **Cyber Module Open Standard (CMOS)** SDK is the engine that drives engagement and integrity tracking.

## SDK Folder Structure
- `core/`: Fundamental logic.
    - `config.js`: Configuration store, URL resolution, and identity.
    - `steps.js`: Tracking step progress and completion status.
    - `integrity.js`: Violation tracking and verdict engine.
    - `delivery.js`: Network communication, retries, and `sendBeacon` handling.
- `protectors/`: Interaction monitoring logic.
    - `click.js`: Click-gating based on reading dwell time.
    - `video.js`: (Skeleton) Video engagement tracking.
    - `scroll.js`: (Upcoming) Scroll engagement tracking.
- `index.js`: The primary entry point. Exposes the `cyberModule` global interface.

## Quick Start
```javascript
import cyberModule from './sdk/index.js';

// Deep-merge config
cyberModule.configure({
    module_id: '...',
    endpoint: 'https://lrs.example.com/{user_id}/module/{module_id}'
});

// Configure steps
cyberModule.defineSteps(['read_intro', 'watched_video']);

// Attach a protector
cyberModule.protectNextClick('#btn-next', { step_id: 'read_intro' });

// Track progress
cyberModule.progressStep('watched_video');
```

---
*Derived from CMOS Spec v3.3*
