# CMOS Implementation Plan

## 1. Phase 1: SDK Foundation
- Define the `cyberModule` global object.
- Implement the configuration store with basic deep-merge support.
- Implement step tracking and percent_complete calculation.
- Implement basic `completeModule()` and `submitFeedback()` calls.

## 2. Phase 2: Signal Delivery & Reliability
- Create a `DeliveryAgent` class to handle outgoing requests.
- Implement URL templating (e.g., replace `{user_id}` with actual value).
- Implement `navigator.sendBeacon` and retry logic (3x backoff).
- Implement `localStorage` fallback for failed deliveries.

## 3. Phase 3: Integrity & Protectors
- Create a `ViolationStore` to collect silent violations.
- Implement the `VerdictEngine` to generate plain-language summaries.
- Core Protectors:
    - **`protectVideo`**: Video element listeners (timeupdate, play, pause, seeked).
    - **`protectNextClick`**: Word-count calculator and event-blocking logic.
    - **`protectScroll`**: (Deducted) Intersection Observer or scroll event listener for dwell time.

## 4. Phase 4: Developer SDK (Experiments)
- Create a `modules/` folder with a sample module.
- `module.html`: Simple slide-based structure.
- `module.js`: Uses the SDK to track progress.
- `ui.js`: Basic visibility controller.

## 5. Phase 5: Verification & Testing
- Unit tests for URL templating.
- Mock server for signal verification.
- Simulation of "suspicious" user behavior to test integrity summaries.

---
## Project Structure
```text
CMOS/
├── sdk/
│   ├── core/
│   │   ├── config.js
│   │   ├── delivery.js
│   │   ├── integrity.js
│   │   └── steps.js
│   ├── protectors/
│   │   ├── video.js
│   │   ├── click.js
│   │   └── scroll.js
│   └── index.js (Main SDK Entry)
├── modules/
│   └── phishing_awareness_v1/
│       ├── module.html
│       ├── module.js
│       └── ui.js
├── CMOS_Technical_Spec.md
└── Implementation_Plan.md
```
