/**
 * CMOS SDK v3.6 - Visibility-Aware Protectors (IntersectionObserver)
 */
(function (window) {
    class ConfigStore {
        constructor() {
            this.config = {
                module_id: null,
                module_version: null,
                session_id: crypto.randomUUID(),
                user_id: null,
                auth_token: null,
                auth_required: false,
                endpoint_module: null,
                endpoint_feedback: null,
                endpoint: null,
                method_module: 'POST',
                method_feedback: 'POST',
                integrity_mode: 'observe'
            };
            this.customFields = {};
        }
        configure(newConfig) {
            const { module_id, module_version, session_id, user_id, auth_token, auth_required, endpoint_module, endpoint_feedback, endpoint, method_module, method_feedback, integrity_mode, ...extras } = newConfig;
            Object.assign(this.config, {
                ...(module_id && { module_id }),
                ...(module_version && { module_version }),
                ...(session_id && { session_id: session_id === 'auto' ? crypto.randomUUID() : session_id }),
                ...(user_id && { user_id }),
                ...(auth_token && { auth_token }),
                ...(auth_required !== undefined && { auth_required }),
                ...(endpoint_module && { endpoint_module }),
                ...(endpoint_feedback && { endpoint_feedback }),
                ...(endpoint && { endpoint }),
                ...(method_module && { method_module }),
                ...(method_feedback && { method_feedback }),
                ...(integrity_mode && { integrity_mode }),
            });
            Object.assign(this.customFields, extras);
        }
        isAuthorized() { return !this.config.auth_required || !!(this.config.user_id && this.config.auth_token); }
        getPayload(basePayload) {
            return {
                ...basePayload,
                module_id: this.config.module_id,
                module_version: this.config.module_version,
                user_id: this.config.user_id,
                session_id: this.config.session_id,
                timestamp: Math.floor(Date.now() / 1000),
                integrity_mode: this.config.integrity_mode,
                ...this.customFields
            };
        }
        resolveUrl(urlTemplate) {
            const t = urlTemplate || this.config.endpoint;
            if (!t) return null;
            return t.replace(/{(\w+)}/g, (match, key) => {
                return this.config[key] || this.customFields[key] || match;
            });
        }
    }

    class StepTracker {
        constructor() {
            this.definedSteps = new Set();
            this.completedSteps = new Set();
        }
        defineSteps(stepIds) { stepIds.forEach(id => this.definedSteps.add(id)); }
        progressStep(stepId) { if (this.definedSteps.has(stepId)) this.completedSteps.add(stepId); }
        getPercentComplete() { return this.definedSteps.size === 0 ? 0 : Math.floor((this.completedSteps.size / this.definedSteps.size) * 100); }
        getStepDetails() {
            const defined = Array.from(this.definedSteps);
            const completed = Array.from(this.completedSteps);
            const remaining = defined.filter(id => !this.completedSteps.has(id));
            return { defined, completed, remaining };
        }
        isFullyComplete() { return this.definedSteps.size > 0 && this.completedSteps.size === this.definedSteps.size; }
        hasStarted() { return this.completedSteps.size > 0; }
    }

    class IntegrityEngine {
        constructor(configStore) {
            this.configStore = configStore;
            this.violations = [];
        }
        addViolation(type, step_id, description) {
            if (this.configStore.config.integrity_mode === 'silent') return;
            this.violations.push({ type, step_id, description });
        }
        getVerdict() { return this.violations.length > 0 ? "suspicious" : "clean"; }
        getSummary() {
            if (this.violations.length === 0) return null;
            const unique = Array.from(new Set(this.violations.map(v => v.description)));
            return unique.slice(0, 3).join(", ");
        }
        getIntegrityBlock() { return { verdict: this.getVerdict(), violations: this.violations, summary: this.getSummary() }; }
        checkSessionIntegrity() {
            if (document.visibilityState === 'hidden') {
                this.addViolation('background_progression', null, 'Tab was backgrounded during a required activity.');
            }
        }
    }

    class DeliveryAgent {
        constructor(configStore) {
            this.configStore = configStore;
            this.retryCount = 3;
            this.retryDelays = [1000, 3000, 9000];
            this.finalSignalStatus = 'none'; // 'none' | 'pending' | 'success'
        }
        async send(event, payload, customRoute = null, customMethod = null) {
            const isFinal = (event === 'module_complete' || event === 'module_incomplete');
            if (isFinal) {
                if (this.finalSignalStatus !== 'none') return;
                this.finalSignalStatus = 'pending';
            }
            const finalPayload = this.configStore.getPayload(payload);
            const method = customMethod || (event === "module_feedback" ? this.configStore.config.method_feedback : this.configStore.config.method_module);
            const endpointTemplate = customRoute || (event === "module_feedback" ? this.configStore.config.endpoint_feedback : this.configStore.config.endpoint_module) || this.configStore.config.endpoint;
            const endpoint = this.configStore.resolveUrl(endpointTemplate);
            if (!endpoint) {
                if (isFinal) this.finalSignalStatus = 'none';
                return;
            }
            const authHeader = this.configStore.config.auth_token ? { 'Authorization': `Bearer ${this.configStore.config.auth_token}` } : {};
            try {
                const response = await fetch(endpoint, {
                    method,
                    headers: { 'Content-Type': 'application/json', ...authHeader },
                    body: JSON.stringify(finalPayload)
                });
                if (response.ok) {
                    if (isFinal) this.finalSignalStatus = 'success';
                } else if (response.status >= 500 || response.status === 429) {
                    throw new Error(response.status);
                } else {
                    if (isFinal) this.finalSignalStatus = 'none';
                }
            } catch (e) {
                if (isFinal) this.finalSignalStatus = 'none';
                this.handleFailure({ event, payload: finalPayload, method, endpointTemplate });
            }
        }
        async handleFailure(signal, attempt = 0) {
            if (attempt < this.retryCount) {
                setTimeout(() => this.send(signal.event, signal.payload, signal.endpointTemplate, signal.method, attempt + 1), this.retryDelays[attempt]);
            } else {
                this.saveToLocal(signal);
            }
        }
        saveToLocal(signal) {
            const key = `cmos_pending_${this.configStore.config.session_id}`;
            const pending = JSON.parse(localStorage.getItem(key) || '[]');
            pending.push(signal);
            localStorage.setItem(key, JSON.stringify(pending));
        }
        restoreFromLocal() {
            const key = `cmos_pending_${this.configStore.config.session_id}`;
            const pending = JSON.parse(localStorage.getItem(key) || '[]');
            if (pending.length > 0) {
                localStorage.removeItem(key);
                pending.forEach(s => this.send(s.event, s.payload.timestamp ? s.payload : this.configStore.getPayload(s.payload), s.endpointTemplate, s.method));
            }
        }
        sendImmediateBeacon(endpoint, payload) {
            if (!endpoint || this.finalSignalStatus === 'success') return;
            this.finalSignalStatus = 'success';
            navigator.sendBeacon(endpoint, JSON.stringify(payload));
        }
    }

    class ClickProtector {
        constructor(integrityEngine) { this.integrityEngine = integrityEngine; }
        attach(selector, options) {
            const { step_id, content = null, on_fail = null } = options;
            const element = document.querySelector(selector);
            if (!element) return;
            const contentElement = content ? document.querySelector(content) : element.parentElement;
            const words = contentElement ? contentElement.innerText.split(/\s+/).length : 50;
            const requiredDwellTime = Math.max(2, Math.floor(words / 4)) * 1000;
            let startTime = null;
            let hasClickedCorrectly = false;
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting && !startTime) {
                        startTime = Date.now();
                        observer.disconnect();
                    }
                });
            }, { threshold: 0.1 });
            observer.observe(element);
            element.addEventListener('click', (event) => {
                const elapsed = startTime ? (Date.now() - startTime) : 0;
                const mode = this.integrityEngine.configStore?.config.integrity_mode || 'observe';
                if (elapsed < requiredDwellTime && !hasClickedCorrectly) {
                    const desc = `User clicked too fast (${Math.floor(elapsed / 1000)}s, required ${Math.floor(requiredDwellTime / 1000)}s)`;
                    this.integrityEngine.addViolation('next_click_too_fast', step_id, desc);
                    if (mode === 'engage') {
                        event.preventDefault(); event.stopImmediatePropagation();
                        if (on_fail) on_fail(desc);
                        return false;
                    }
                }
                hasClickedCorrectly = true;
            });
        }
    }

    class VideoProtector {
        constructor(integrityEngine) { this.integrityEngine = integrityEngine; }
        attach(selector, options) {
            const { step_id, min_watch_percent = 80, on_fail = null } = options;
            const element = document.querySelector(selector);
            if (!element) return;
            let watched = 0, lastTime = 0, seeking = false, duration = 0;
            element.addEventListener('loadedmetadata', () => duration = element.duration);
            element.addEventListener('timeupdate', () => {
                if (seeking) return;
                const delta = element.currentTime - lastTime;
                if (delta > 0 && delta < 1) watched += delta;
                lastTime = element.currentTime;
            });
            element.addEventListener('seeking', () => seeking = true);
            element.addEventListener('seeked', () => { seeking = false; lastTime = element.currentTime; });
            element.addEventListener('volumechange', () => {
                if (element.muted || element.volume < 0.1) this.integrityEngine.addViolation('video_muted', step_id, 'User muted training video.');
            });
            element.addEventListener('ended', () => {
                const pc = (watched / duration) * 100;
                if (pc < min_watch_percent) {
                    const d = `Watched only ${Math.floor(pc)}% (req ${min_watch_percent}%)`;
                    this.integrityEngine.addViolation('video_skipped', step_id, d);
                    if (on_fail) on_fail(d);
                }
            });
        }
    }

    class ScrollProtector {
        constructor(integrityEngine) { this.integrityEngine = integrityEngine; }
        attach(selector, options) {
            const { step_id, required_percent = 90, min_dwell_time = 5000, on_fail = null } = options;
            const element = document.querySelector(selector);
            if (!element) return;
            let maxPc = 0, start = Date.now();
            element.addEventListener('scroll', () => {
                const pc = ((element.scrollTop + element.clientHeight) / element.scrollHeight) * 100;
                if (pc > maxPc) maxPc = pc;
            }, { passive: true });
            this.check = () => {
                const dt = Date.now() - start;
                if (maxPc < required_percent || dt < min_dwell_time) {
                    const d = `Scroll ${Math.floor(maxPc)}% (req ${required_percent}%). Time ${Math.floor(dt / 1000)}s (req ${min_dwell_time / 1000}s).`;
                    this.integrityEngine.addViolation('scroll_skipped', step_id, d);
                    if (on_fail) on_fail(d);
                    return false;
                }
                return true;
            };
        }
    }

    class CyberModuleSDK {
        constructor() {
            this.configStore = new ConfigStore();
            this.stepTracker = new StepTracker();
            this.integrityEngine = new IntegrityEngine(this.configStore);
            this.deliveryAgent = new DeliveryAgent(this.configStore);
            this.clickProtector = new ClickProtector(this.integrityEngine);
            this.videoProtector = new VideoProtector(this.integrityEngine);
            this.scrollProtector = new ScrollProtector(this.integrityEngine);
            this.#initUnloadHandler();
            this.deliveryAgent.restoreFromLocal();
        }
        #initUnloadHandler() {
            ['pagehide', 'beforeunload', 'visibilitychange'].forEach(evt => {
                window.addEventListener(evt, () => {
                    if (evt === 'visibilitychange' && document.visibilityState !== 'hidden') return;
                    this.sendUnloadSignal();
                }, { capture: true });
            });
        }
        sendUnloadSignal() {
            if (this.deliveryAgent.finalSignalStatus === 'success') return;
            const hasViolations = this.integrityEngine.violations.length > 0;
            if (!this.stepTracker.hasStarted() && !hasViolations) return;
            const isFull = this.stepTracker.isFullyComplete();
            const payload = {
                event: isFull ? 'module_complete' : 'module_incomplete',
                percent_complete: this.stepTracker.getPercentComplete(),
                integrity: this.integrityEngine.getIntegrityBlock(),
                steps: this.stepTracker.getStepDetails()
            };
            if (isFull) payload.completion_token = this.generateToken();
            const endpoint = this.configStore.resolveUrl(this.configStore.config.endpoint_module);
            this.deliveryAgent.sendImmediateBeacon(endpoint, payload);
        }
        configure(config) { this.configStore.configure(config); }
        defineSteps(stepIds) { this.stepTracker.defineSteps(stepIds); }
        progressStep(stepId) {
            this.stepTracker.progressStep(stepId);
            this.integrityEngine.checkSessionIntegrity();
            if (this.stepTracker.isFullyComplete() && this.configStore.isAuthorized()) this.completeModule();
        }
        completeModule(options = {}) {
            const isFull = this.stepTracker.isFullyComplete();
            const event = isFull ? 'module_complete' : 'module_incomplete';
            const payload = {
                event,
                percent_complete: this.stepTracker.getPercentComplete(),
                integrity: this.integrityEngine.getIntegrityBlock(),
                steps: this.stepTracker.getStepDetails()
            };
            if (isFull) payload.completion_token = this.generateToken();
            this.deliveryAgent.send(event, payload, options.route);
        }
        submitFeedback(options) { this.deliveryAgent.send('module_feedback', { event: 'module_feedback', ...options }, options.route); }
        protectNextClick(selector, options) { this.clickProtector.attach(selector, options); }
        protectVideo(selector, options) { this.videoProtector.attach(selector, options); }
        protectScroll(selector, options) { this.scrollProtector.attach(selector, options); }
        generateToken() { return btoa(`sha256:${Date.now()}-${this.configStore.config.session_id}`); }
    }
    window.cyberModule = new CyberModuleSDK();
})(window);
