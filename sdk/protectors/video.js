/**
 * CMOS Video Engagement Protector
 * Monitors watch time, focus, and interaction integrity
 */
export class VideoProtector {
    constructor(integrityEngine) {
        this.integrityEngine = integrityEngine;
    }

    attach(selector, options) {
        const { step_id, min_watch_percent = 80, on_fail = null } = options;
        const element = document.querySelector(selector);
        if (!element) return;

        let totalWatchTime = 0;
        let lastTime = 0;
        let isSeeking = false;
        let totalDuration = 0;

        element.addEventListener('loadedmetadata', () => {
            totalDuration = element.duration;
        });

        element.addEventListener('timeupdate', () => {
            if (isSeeking) return;
            const delta = element.currentTime - lastTime;
            if (delta > 0 && delta < 1) { // Normal playback
                totalWatchTime += delta;
            }
            lastTime = element.currentTime;
        });

        element.addEventListener('seeking', () => { isSeeking = true; });
        element.addEventListener('seeked', () => {
            isSeeking = false;
            lastTime = element.currentTime;
        });

        element.addEventListener('volumechange', () => {
            if (element.muted || element.volume < 0.1) {
                this.integrityEngine.addViolation('video_muted', step_id, 'User muted the training video during playback.');
            }
        });

        element.addEventListener('ended', () => {
            const percent = (totalWatchTime / totalDuration) * 100;
            if (percent < min_watch_percent) {
                const desc = `User finished video but only watched ${Math.floor(percent)}% (required ${min_watch_percent}%).`;
                this.integrityEngine.addViolation('video_skipped', step_id, desc);
                if (on_fail) on_fail(desc);
            }
        });

        // Detect if user backgrounds the tab during video
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden' && !element.paused) {
                this.integrityEngine.addViolation('video_backgrounded', step_id, 'User backgrounded the tab while the video was playing.');
            }
        });
    }
}
