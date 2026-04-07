# CMOS Protectors Reference

Protectors validate engagement and silently record violations during the training session.

---

## Integrity Policy Modes

The behavior of these protectors is governed by the `integrity_mode` set in `cyberModule.configure()`:

- **`silent`**: Violations are ignored/dropped. No blocking or logging.
- **`observe` (Default)**: Violations are logged and reported, but the user is **not blocked** from continuing (e.g., they can click "Next" quickly, and it will still work but be flagged).
- **`engage`**: Violations are logged and the user is **actively blocked**. Clicks will be intercepted, and progress will be gated until requirements are met.

---

## Protector List

### `protectNextClick(selector: string, options: Object)`
Gates navigation based on word-count-derived dwell time.
- **Parameters**: 
    - `selector`: The CSS selector for the "Next" or "Finish" button.
    - `options`:
        - `step_id`: The ID of the current progress milestone.
        - `content`: (Optional) Selector for the text block to measure. Defaults to parent.
        - `on_fail`: (Optional) Callback function called if the user clicks too fast.
- **Violation**: `next_click_too_fast`

### `protectVideo(selector: string, options: Object)`
Monitors watch time, focus, and mute state for video assets.
- **Parameters**: 
    - `selector`: The CSS selector for the `<video>` element.
    - `options`:
        - `step_id`: The ID of the current progress milestone.
        - `min_watch_percent`: (Default: 80) Percentage of video required to be watched.
        - `on_fail`: (Optional) Callback function called if the video is skipped.
- **Violations**: `video_skipped`, `video_muted`, `video_backgrounded`.

### `protectScroll(selector: string, options: Object)`
Ensures the user scrolls through and spends time on specific content blocks.
- **Parameters**: 
    - `selector`: The CSS selector for the scrollable container.
    - `options`:
        - `step_id`: The ID of the current progress milestone.
        - `required_percent`: (Default: 90) Scroll depth required.
        - `min_dwell_time`: (Default: 5000ms) Time spent before allowing progression.
- **Violation**: `scroll_skipped`

---

## Implicit Protectors

### `background_progression`
- **Trigger**: Automatic detection if `progressStep()` is called when `document.visibilityState === 'hidden'`.
- **Purpose**: Prevents "scripting" completions in background tabs.

### `rapid_progression`
- **Trigger**: SDK-wide detection if steps are completed at unrealistic intervals.
- **Status**: Enabled by default in `IntegrityEngine`.
