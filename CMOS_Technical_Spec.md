# CMOS Technical Specification (v3.3)

## 1. Overview
The **Cyber Module Open Standard (CMOS)** is a lightweight, frontend-first framework for building and tracking cyber training modules. It prioritizes "clean" compliance signals (verdict + summary) over raw event streams.

## 2. Core Architecture
The system is divided into four main layers:
- **`sdk.js`**: Core library handling configuration, signal delivery, integrity tracking, and protectors.
- **`module.js`**: Developer-written logic for a specific training module.
- **`ui.js`**: Navigation and visibility management.
- **`module.html`**: Semantic structure of the training content.

## 3. SDK API (`cyberModule`)

### 3.1 `configure(config)`
Deep-merges configuration into the SDK state. Can be called multiple times to support async identity resolution.
- **Identity**: `module_id`, `module_version`, `user_id`, `session_id`, `auth_token`.
- **Routing**: `endpoint_module`, `endpoint_feedback`, `endpoint` (fallback).
- **Custom Fields**: Any additional fields are merged into outbound payloads and available for URL templating (e.g., `{user_id}`).

### 3.2 `defineSteps(stepIds: string[])`
Initializes the list of required steps for a "complete" status.

### 3.3 `progressStep(stepId: string)`
Records a step as completed. Only records once per session.

### 3.4 `completeModule(options?)`
Calculates `percent_complete`.
- If all steps are done: Sends `module_complete`.
- If steps are missing: Sends `module_incomplete`.

### 3.5 `submitFeedback(options)`
Sends a `module_feedback` signal containing a 1–5 rating and optional comment.

## 4. Integrity & Protectors
Protectors validate engagement and silently record violations.

### 4.1 Protectors
- **`protectVideo(element, options)`**: Monitors watch time, focus, and mute state.
- **`protectNextClick(selector, options)`**: Gates navigation based on word-count-derived dwell time.
- **`protectScroll(selector, options)`**: Detects rapid scrolling or lack of dwell time (inferred).

### 4.2 Violation Types
- `video_skipped`, `video_backgrounded`, `video_muted`, `video_insufficient`.
- `scroll_skipped`, `scroll_no_dwell`.
- `next_click_too_fast`.
- `rapid_progression`, `background_progression`.

### 4.3 Integrity Policy Modes
The SDK supports three distinct operational modes for handling violations:
- **`silent`**: Violations are completely ignored. No data is recorded or reported to the backend. Interaction is never blocked.
- **`observe` (Static Default)**: Violations are recorded and reported in the final signal, but the user is not actively blocked from proceeding.
- **`engage`**: Violations are recorded, reported, and **actively blocked**. For example, `protectNextClick` will prevent navigation until the dwell time requirement is met.

### 4.4 Integrity Verdict
- **Verdict**: `"clean"` or `"suspicious"`.
- **Summary**: A single plain-language sentence summarizing all violations (e.g., *"User skipped policy scroll and clicked through slide 2 without reading."*).

## 5. Delivery System
- **Guaranteed Delivery**: Uses `navigator.sendBeacon` on page unload.
- **Retry Logic**: 3x exponential backoff for 5xx/network errors.
- **Persistence**: `localStorage` fallback (`cmos_pending_{session_id}`) for failed deliveries.
- **Security**: `completion_token` (SHA-256) for tampering detection.

---
*Derived from CMOS Spec v3.3*
