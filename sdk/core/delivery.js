/**
 * CMOS Signal Delivery Agent
 */
export class DeliveryAgent {
    constructor(configStore) {
        this.configStore = configStore;
        this.retryCount = 3;
        this.retryDelays = [1000, 3000, 9000];
        this.finalSignalStatus = 'none'; // 'none' | 'pending' | 'success'

        // Check for previous session failures
        this.restoreFromLocal();
    }

    async send(event, payload, customRoute = null, customMethod = null) {
        // Prevent duplicate final signals (completion/incomplete)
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
                console.info(`[CMOS] Signal delivered: ${event}`);
            } else if (response.status >= 500 || response.status === 429) {
                throw new Error(response.status);
            } else {
                if (isFinal) this.finalSignalStatus = 'none';
                console.warn(`[CMOS] Signal dropped: Client error ${response.status}`);
            }
        } catch (e) {
            if (isFinal) this.finalSignalStatus = 'none';
            console.error(`[CMOS] Signal failed: ${e.message}. Retrying...`);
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
        this.finalSignalStatus = 'success'; // Treat beacon as final as we can't track it
        const json = JSON.stringify(payload);
        navigator.sendBeacon(endpoint, json);
    }
}
