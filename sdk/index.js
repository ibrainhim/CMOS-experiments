import { ConfigStore } from './core/config.js';
import { StepTracker } from './core/steps.js';
import { IntegrityEngine } from './core/integrity.js';
import { DeliveryAgent } from './core/delivery.js';
import { ClickProtector } from './protectors/click.js';
import { VideoProtector } from './protectors/video.js';
import { ScrollProtector } from './protectors/scroll.js';

class CyberModuleSDK {
    constructor() {
        this.configStore = new ConfigStore();
        this.stepTracker = new StepTracker();
        this.integrityEngine = new IntegrityEngine(this.configStore);
        this.deliveryAgent = new DeliveryAgent(this.configStore);

        // Protectors
        this.clickProtector = new ClickProtector(this.integrityEngine);
        this.videoProtector = new VideoProtector(this.integrityEngine);
        this.scrollProtector = new ScrollProtector(this.integrityEngine);

        this.#initUnloadHandler();
        this.deliveryAgent.restoreFromLocal();
    }

    #initUnloadHandler() {
        const handlers = ['pagehide', 'beforeunload', 'visibilitychange'];
        handlers.forEach(evt => {
            window.addEventListener(evt, (e) => {
                if (evt === 'visibilitychange') {
                    if (document.visibilityState === 'hidden') this.sendUnloadSignal();
                } else {
                    this.sendUnloadSignal();
                }
            }, { capture: true });
        });
    }

    sendUnloadSignal() {
        if (this.deliveryAgent.finalSignalStatus === 'success') return;

        const hasViolations = this.integrityEngine.violations.length > 0;
        if (!this.stepTracker.hasStarted() && !hasViolations) return;

        const isFull = this.stepTracker.isFullyComplete();
        const event = isFull ? 'module_complete' : 'module_incomplete';

        const payload = {
            event,
            percent_complete: this.stepTracker.getPercentComplete(),
            integrity: this.integrityEngine.getIntegrityBlock(),
            steps: this.stepTracker.getStepDetails()
        };

        if (isFull) {
            payload.completion_token = this.#generateToken();
        }

        const endpoint = this.configStore.resolveUrl(this.configStore.config.endpoint_module);
        this.deliveryAgent.sendImmediateBeacon(endpoint, payload);
    }

    configure(config) {
        this.configStore.configure(config);
        console.info(`[CMOS] Configured module "${this.configStore.config.module_id}"`);

        if (this.configStore.isAuthorized() && this.stepTracker.isFullyComplete()) {
            this.completeModule();
        }
    }

    defineSteps(stepIds) {
        this.stepTracker.defineSteps(stepIds);
    }

    progressStep(stepId) {
        this.stepTracker.progressStep(stepId);
        console.info(`[CMOS] Step progress: ${stepId}`);

        this.integrityEngine.checkSessionIntegrity();

        if (this.stepTracker.isFullyComplete() && this.configStore.isAuthorized()) {
            this.completeModule();
        }
    }

    completeModule(options = {}) {
        const isFull = this.stepTracker.isFullyComplete();
        const event = isFull ? 'module_complete' : 'module_incomplete';

        const payload = {
            event,
            percent_complete: this.stepTracker.getPercentComplete(),
            integrity: this.integrityEngine.getIntegrityBlock(),
            steps: this.stepTracker.getStepDetails(),
        };

        if (isFull) {
            payload.completion_token = this.#generateToken();
        }

        this.deliveryAgent.send(event, payload, options.route);
    }

    submitFeedback(options) {
        const payload = {
            event: 'module_feedback',
            ...options
        };
        this.deliveryAgent.send('module_feedback', payload, options.route);
    }

    // Protector APIs
    protectNextClick(selector, options) {
        this.clickProtector.attach(selector, options);
    }

    protectVideo(selector, options) {
        this.videoProtector.attach(selector, options);
    }

    protectScroll(selector, options) {
        this.scrollProtector.attach(selector, options);
    }

    #generateToken() {
        return btoa(`sha256:${Date.now()}-${this.configStore.config.session_id}`);
    }
}

const cyberModule = new CyberModuleSDK();
window.cyberModule = cyberModule;
export default cyberModule;
