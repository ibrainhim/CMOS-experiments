/**
 * CMOS ProtectNextClick
 */
export class ClickProtector {
    constructor(integrityEngine) {
        this.integrityEngine = integrityEngine;
    }

    attach(selector, options) {
        const { step_id, content = null, on_fail = null } = options;
        const element = document.querySelector(selector);

        if (!element) return;

        // Calculate dwell time based on word count
        const contentElement = content ? document.querySelector(content) : element.parentElement;
        const words = contentElement ? contentElement.innerText.split(/\s+/).length : 50;
        const requiredDwellTime = Math.max(2, Math.floor(words / 4)) * 1000;

        let startTime = null; // Don't start the clock yet!
        let hasClickedCorrectly = false;

        // Use IntersectionObserver to start the clock only when visible
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting && !startTime) {
                    startTime = Date.now();
                    console.log(`[CMOS] Click timer started for ${step_id}`);
                    observer.disconnect(); // Stop observing once we've started the clock
                }
            });
        }, { threshold: 0.1 }); // 10% visibility is enough to start

        observer.observe(element);

        element.addEventListener('click', (event) => {
            const elapsed = startTime ? (Date.now() - startTime) : 0;
            const mode = this.integrityEngine.configStore?.config.integrity_mode || 'observe';

            if (elapsed < requiredDwellTime && !hasClickedCorrectly) {
                const description = `User clicked through content faster than a fast reader (${Math.floor(elapsed / 1000)}s, required ${Math.floor(requiredDwellTime / 1000)}s)`;
                this.integrityEngine.addViolation('next_click_too_fast', step_id, description);

                if (mode === 'engage') {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    if (on_fail) on_fail(description);
                    return false;
                }
            }
            hasClickedCorrectly = true;
        });
    }
}
