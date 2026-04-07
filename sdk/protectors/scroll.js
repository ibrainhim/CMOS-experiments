/**
 * CMOS Scroll Engagement Protector
 * Monitors scroll depth and dwell time to ensure reading before skipping
 */
export class ScrollProtector {
    constructor(integrityEngine) {
        this.integrityEngine = integrityEngine;
    }

    attach(selector, options) {
        const { step_id, required_percent = 90, min_dwell_time = 5000, on_fail = null } = options;
        const element = document.querySelector(selector);
        if (!element) return;

        let maxScrollPercent = 0;
        const startTime = Date.now();
        let wasScrolled = false;

        element.addEventListener('scroll', () => {
            const scrollPos = element.scrollTop + element.clientHeight;
            const scrollMax = element.scrollHeight;
            const percent = (scrollPos / scrollMax) * 100;

            if (percent > maxScrollPercent) maxScrollPercent = percent;
            wasScrolled = true;
        }, { passive: true });

        // Logic check function for the module developer (e.g., call before allowing next)
        this.checkScrollIntegrity = () => {
            const dwellTime = Date.now() - startTime;
            const description = [];

            if (maxScrollPercent < required_percent) {
                description.push(`User only scrolled through ${Math.floor(maxScrollPercent)}% of policy content.`);
            }
            if (dwellTime < min_dwell_time) {
                description.push(`User "read" the section too quickly (${Math.floor(dwellTime / 1000)}s, required ${Math.floor(min_dwell_time / 1000)}s).`);
            }

            if (description.length > 0) {
                const fullDesc = description.join(" ");
                this.integrityEngine.addViolation('scroll_skipped', step_id, fullDesc);
                if (on_fail) on_fail(fullDesc);
                return false;
            }
            return true;
        };
    }
}
