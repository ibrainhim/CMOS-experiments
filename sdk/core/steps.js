/**
 * CMOS Step Tracker
 */
export class StepTracker {
    constructor() {
        this.definedSteps = new Set();
        this.completedSteps = new Set();
    }

    defineSteps(stepIds) {
        if (!Array.isArray(stepIds)) {
            throw new Error("stepIds must be an array");
        }
        stepIds.forEach(id => this.definedSteps.add(id));
    }

    progressStep(stepId) {
        if (this.definedSteps.has(stepId)) {
            this.completedSteps.add(stepId);
        }
    }

    getPercentComplete() {
        if (this.definedSteps.size === 0) return 0;
        return Math.floor((this.completedSteps.size / this.definedSteps.size) * 100);
    }

    getStepDetails() {
        const defined = Array.from(this.definedSteps);
        const completed = Array.from(this.completedSteps);
        const remaining = defined.filter(id => !this.completedSteps.has(id));

        return { defined, completed, remaining };
    }

    isFullyComplete() {
        return this.definedSteps.size > 0 && this.completedSteps.size === this.definedSteps.size;
    }

    hasStarted() {
        return this.completedSteps.size > 0;
    }
}
