/**
 * CMOS Integrity Engine
 */
export class IntegrityEngine {
    constructor(configStore) {
        this.configStore = configStore;
        this.violations = [];
        this.startTime = Date.now();
    }

    addViolation(type, step_id, description) {
        // Drop violations if in silent mode
        if (this.configStore?.config.integrity_mode === 'silent') return;

        this.violations.push({ type, step_id, description });
    }

    getVerdict() {
        return this.violations.length > 0 ? "suspicious" : "clean";
    }

    getSummary() {
        if (this.violations.length === 0) return null;

        // Aggregate descriptions into a sentence
        const uniqueDescriptions = Array.from(new Set(this.violations.map(v => v.description)));
        if (uniqueDescriptions.length === 1) return uniqueDescriptions[0];

        // Basic logic for multi-violation summary
        const summaryParts = uniqueDescriptions.slice(0, 3); // Max 3 for brevity
        let summary = summaryParts.join(", ");
        if (uniqueDescriptions.length > 3) summary += "...and further violations.";

        return summary.charAt(0).toUpperCase() + summary.slice(1);
    }

    getIntegrityBlock() {
        return {
            verdict: this.getVerdict(),
            violations: this.violations,
            summary: this.getSummary()
        };
    }

    // Detect rapid progression/background progression locally
    checkSessionIntegrity() {
        // In actual SDK, this would track page visibility changes etc.
        if (document.visibilityState === 'hidden') {
            this.addViolation('background_progression', null, 'Step recorded while tab was hidden');
        }
    }
}
