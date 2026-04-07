/**
 * CMOS Configuration Store
 */
export class ConfigStore {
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
            integrity_mode: 'observe', // 'silent' | 'engage' | 'observe'
        };
        this.customFields = {};
    }

    configure(newConfig) {
        const {
            module_id, module_version, session_id, user_id, auth_token,
            auth_required, endpoint_module, endpoint_feedback, endpoint,
            method_module, method_feedback, ...extras
        } = newConfig;

        // Merge standard fields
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
            ...(newConfig.integrity_mode && { integrity_mode: newConfig.integrity_mode }),
        });

        // Deep-merge remaining as custom fields
        Object.assign(this.customFields, extras);
    }

    isAuthorized() {
        if (!this.config.auth_required) return true;
        return !!(this.config.user_id && this.config.auth_token);
    }

    getPayload(basePayload) {
        return {
            ...basePayload,
            module_id: this.config.module_id,
            module_version: this.config.module_version,
            user_id: this.config.user_id,
            session_id: this.config.session_id,
            timestamp: Math.floor(Date.now() / 1000),
            ...this.customFields
        };
    }

    resolveUrl(urlTemplate) {
        if (!urlTemplate) return this.config.endpoint;
        return urlTemplate.replace(/{(\w+)}/g, (match, key) => {
            return this.config[key] || this.customFields[key] || match;
        });
    }
}
