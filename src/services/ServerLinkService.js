// sweetalert2 is ESM-first; depending on bundler interop, require("sweetalert2") may return
// either the Swal object OR { default: Swal }. Normalize so Swal.fire is always callable.
const _SwalImport = require("sweetalert2");
const Swal =
    _SwalImport && typeof _SwalImport.fire === "function"
        ? _SwalImport
        : _SwalImport &&
        _SwalImport.default &&
        typeof _SwalImport.default.fire === "function"
            ? _SwalImport.default
            : _SwalImport;

function _swalFire(options) {
    const opts = options && typeof options === "object" ? options : {};
    const candidates = [
        Swal,
        _SwalImport,
        _SwalImport && _SwalImport.default,
        Swal && Swal.default,
    ];
    for (const c of candidates) {
        if (c && typeof c.fire === "function") {
            return c.fire(opts);
        }
        // Some bundlers may expose the default export as a callable function.
        if (typeof c === "function") {
            try {
                return c(opts);
            } catch {
            }
        }
    }
    // Last-resort fallback: never crash the app due to an alert lib mismatch.
    try {
        const title = String(opts.title || "").trim();
        const text = String(opts.text || opts.html || "").trim();
        if (typeof window !== "undefined" && typeof window.alert === "function") {
            window.alert([title, text].filter(Boolean).join("\n\n"));
        }
    } catch {
    }
    return Promise.resolve({isConfirmed: false});
}

/**
 * ServerLinkService - Resolves auth, device, and assistant context for REST endpoints.
 */
class ServerLinkService {
    ENDPOINTS = {
        devices: "/devices",
        agents: "/agents",
    };

    STORAGE_KEYS = {
        authToken: "htask_auth_token",
        deviceId: "htask_device_id",
        deviceIdentifier: "htask_device_identifier",
        assistantId: "htask_assistant_id",
        assistantName: "htask_assistant_name",
        voice: "htask_voice",
        sttLanguage: "htask_stt_language",
    };

    constructor(
        API_BASE =
            process.env.REACT_APP_API_BASE ||
            process.env.REACT_APP_SERVER_URL ||
            "https://assistant-agent.entaai.net/api",
        AUTH_TOKEN = process.env.REACT_APP_AUTH_TOKEN?.trim() ||
            process.env.REACT_APP_AUTH_KEY?.trim(),
        on_connect = console.info,
        on_fail = console.error,
        on_assistant_load = console.log,
        alert_info = (title, desc) => _swalFire({title, text: desc, icon: "info"}),
        alert_error = (title, desc) => _swalFire({title, text: desc, icon: "error"}),
    ) {
        this.API_BASE = this.normalize_base(API_BASE);
        this.AUTH_TOKEN = AUTH_TOKEN;
        this.on_connect = on_connect;
        this.on_fail = on_fail;
        this.on_assistant_load = on_assistant_load;
        this.alert_info = alert_info;
        this.alert_error = alert_error;

        this.status = false;
        this.requested = false;
        this.connect = this.connect.bind(this);
    }

    normalize_base(url) {
        if (!url) return "";
        const value = String(url || "").trim();
        if (!value) return "";
        const isHttpsPage = typeof window !== "undefined" && window.location?.protocol === "https:";
        const isAssistantAgent = /\/\/assistant-agent\.entaai\.net\b/i.test(value);
        const upgraded =
            (isHttpsPage || isAssistantAgent) && value.startsWith("http://")
                ? value.replace(/^http:\/\//i, "https://")
                : value;
        return upgraded.replace(/\/+$/, "");
    }

    get_embed_root() {
        return (
            document.getElementById("entaai_embed") ||
            document.getElementById("htask") ||
            document.body
        );
    }

    get_param(keys) {
        const params = new URLSearchParams(window.location.search);
        for (const key of keys) {
            const value = params.get(key);
            if (value) return String(value).trim();
        }
        try {
            const wanted = new Set(
                (keys || []).map((k) => String(k || "").trim()).filter(Boolean),
            );
            for (const [k, v] of params.entries()) {
                const kt = String(k || "").trim();
                if (wanted.has(kt) && v) return String(v).trim();
            }
        } catch {
        }
        return null;
    }

    get_attr(keys) {
        const root = this.get_embed_root();
        for (const key of keys) {
            const value = root?.getAttribute(key);
            if (value) return String(value).trim();
        }
        // Robust fallback: tolerate accidental whitespace in attribute names.
        try {
            const el = root;
            const wanted = new Set(
                (keys || []).map((k) => String(k || "").trim()).filter(Boolean),
            );
            const attrs = el && el.attributes ? Array.from(el.attributes) : [];
            for (const a of attrs) {
                const name = String(a && a.name ? a.name : "").trim();
                if (wanted.has(name)) {
                    const v = el.getAttribute(a.name);
                    if (v) return String(v).trim();
                }
            }
        } catch {
        }
        return null;
    }

    get_storage(key) {
        try {
            return localStorage.getItem(key);
        } catch {
            return null;
        }
    }

    set_storage(key, value) {
        try {
            localStorage.setItem(key, value);
        } catch {
        }
    }

    get_auth_token() {
        return (
            this.AUTH_TOKEN ||
            this.get_param(["auth_token", "auth_key", "token", "embed_token"]) ||
            this.get_attr(["auth_token", "auth_key", "token", "embed_token"]) ||
            this.get_storage(this.STORAGE_KEYS.authToken) ||
            this.get_storage("ai_test_user_token") ||
            process.env.REACT_APP_AUTH_TOKEN?.trim() ||
            process.env.REACT_APP_AUTH_KEY?.trim()
        );
    }

    get_device_id() {
        return (
            this.get_storage(this.STORAGE_KEYS.deviceId) ||
            this.get_storage("ai_test_device_id") ||
            this.get_param(["device_id", "assistant_device_id"]) ||
            this.get_attr(["device_id", "assistant_device_id"])
        );
    }

    get_explicit_device_id() {
        return (
            this.get_param(["device_id", "assistant_device_id"]) ||
            this.get_attr(["device_id", "assistant_device_id"])
        );
    }

    get_assistant_id() {
        return (
            this.get_param(["assistant_id", "agent_id"]) ||
            this.get_attr(["assistant_id", "agent_id"]) ||
            this.get_storage(this.STORAGE_KEYS.assistantId) ||
            process.env.REACT_APP_ASSISTANT_ID?.trim()
        );
    }

    get_assistant_name() {
        return (
            this.get_param(["assistant_name", "assistant", "agent_name", "agent"]) ||
            this.get_attr(["assistant_name", "assistant", "agent_name", "agent"]) ||
            this.get_storage(this.STORAGE_KEYS.assistantName) ||
            process.env.REACT_APP_ASSISTANT_NAME?.trim()
        );
    }

    get_voice() {
        return (
            this.get_param(["voice", "assistant_voice", "assistantVoice"]) ||
            this.get_attr([
                "voice",
                "assistant_voice",
                "data-voice",
                "data-assistant-voice",
            ]) ||
            this.get_storage(this.STORAGE_KEYS.voice) ||
            process.env.REACT_APP_ASSISTANT_VOICE?.trim()
        );
    }

    get_stt_language() {
        return (
            this.get_param(["stt_language", "speech_language", "input_language"]) ||
            this.get_attr(["stt_language", "speech_language", "data-stt-language"]) ||
            this.get_storage(this.STORAGE_KEYS.sttLanguage) ||
            process.env.REACT_APP_STT_LANGUAGE?.trim() ||
            "auto"
        );
    }

    get_device_identifier() {
        let identifier = this.get_storage(this.STORAGE_KEYS.deviceIdentifier);
        if (!identifier) {
            if (window.crypto && crypto.randomUUID) {
                identifier = crypto.randomUUID();
            } else {
                identifier = `device_${Math.random().toString(16).slice(2)}`;
            }
            this.set_storage(this.STORAGE_KEYS.deviceIdentifier, identifier);
        }
        return identifier;
    }

    async api_fetch(path, options = {}) {
        const headers = options.headers ? {...options.headers} : {};
        const token = this.AUTH_TOKEN || this.get_auth_token();
        let url = `${this.API_BASE}${path}`;
        if (token && !url.includes("auth_token=")) {
            const joiner = url.includes("?") ? "&" : "?";
            url = `${url}${joiner}auth_token=${encodeURIComponent(token)}`;
        }
        return await fetch(url, {
            ...options,
            headers: {
                ...headers,
                Accept: "application/json",
                ...(token
                    ? {Authorization: `Bearer ${token}`, "X-Auth-Token": token}
                    : {}),
            },
        });
    }

    async ensure_device() {
        // Device creation must be handled server-side (e.g., at registration).
        // Try to reuse a stored device; if none, pick the first returned by /devices.
        const cached = this.get_device_id();
        try {
            const resp = await this.api_fetch(this.ENDPOINTS.devices);
            if (!resp.ok) return cached;
            const data = await resp.json();
            const devices = Array.isArray(data)
                ? data
                : Array.isArray(data?.devices)
                    ? data.devices
                    : [];
            if (!devices.length) return cached;
            // Prefer explicit default, else most recently seen (by last_seen or highest id).
            const sorted = [...devices].sort((a, b) => {
                const aSeen = Date.parse(a.last_seen_at || "") || 0;
                const bSeen = Date.parse(b.last_seen_at || "") || 0;
                if (aSeen !== bSeen) return bSeen - aSeen;
                return (b.id || 0) - (a.id || 0);
            });
            const preferred = devices.find((d) => d.is_default) || sorted[0];
            const id = preferred?.id ? String(preferred.id) : null;
            if (id) {
                this.set_storage(this.STORAGE_KEYS.deviceId, id);
                return id;
            }
            return cached;
        } catch {
            return cached;
        }
    }

    async resolve_device_id_from_auth_token(token) {
        const authToken = String(token || "").trim();
        if (!authToken) return null;
        try {
            const url = `${this.API_BASE}/get-device-id-by-auth-token?auth_token=${encodeURIComponent(authToken)}`;
            const response = await fetch(url, {
                headers: {
                    Accept: "application/json",
                    Authorization: `Bearer ${authToken}`,
                    "X-Auth-Token": authToken,
                },
            });
            if (!response.ok) return null;
            const data = await response.json();
            const id = data?.device_id ?? data?.id ?? null;
            if (!id) return null;
            const normalized = String(id).trim();
            return normalized || null;
        } catch {
            return null;
        }
    }

    async fetch_devices() {
        try {
            const resp = await this.api_fetch(this.ENDPOINTS.devices);
            if (!resp.ok) return [];
            const data = await resp.json();
            return Array.isArray(data)
                ? data
                : Array.isArray(data?.devices)
                    ? data.devices
                    : [];
        } catch {
            return [];
        }
    }

    async get_device_default_agent_id(deviceId) {
        if (!deviceId) return null;
        const devices = await this.fetch_devices();
        const d = devices.find((x) => String(x?.id) === String(deviceId));
        return d?.default_agent_id ? String(d.default_agent_id) : null;
    }

    async fetch_agents(deviceId = null) {
        const url = deviceId
            ? `${this.ENDPOINTS.agents}?device_id=${deviceId}`
            : this.ENDPOINTS.agents;
        let response = await this.api_fetch(url);
        if (!response.ok && deviceId) {
            response = await this.api_fetch(this.ENDPOINTS.agents);
        }
        if (!response.ok) {
            return [];
        }
        const data = await response.json();
        return Array.isArray(data) ? data : [];
    }

    resolve_agent_from_list(agents, assistantId, assistantName) {
        if (!Array.isArray(agents) || !agents.length) return null;
        if (assistantId) {
            const byId =
                agents.find((agent) => String(agent.id) === String(assistantId)) ||
                null;
            if (byId) return byId;
            if (assistantName) {
                return agents.find((agent) => agent.name === assistantName) || null;
            }
            return null;
        }
        if (assistantName) {
            return agents.find((agent) => agent.name === assistantName) || null;
        }
        if (agents.length === 1) {
            return agents[0];
        }
        return null;
    }

    async create_agent_record(deviceId, assistantName) {
        const response = await this.api_fetch(this.ENDPOINTS.agents, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
                device_id: Number(deviceId),
                name: assistantName,
                description: null,
                config: null,
            }),
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.detail || "Failed to create agent record.");
        }

        const data = await response.json();
        return data.agent || null;
    }

    async ensure_agent_record(deviceId, assistantId, assistantName) {
        const agents = await this.fetch_agents(deviceId);
        let agent = this.resolve_agent_from_list(
            agents,
            assistantId,
            assistantName,
        );
        if (agent) return agent;

        if (assistantName) {
            agent = await this.create_agent_record(deviceId, assistantName);
            if (agent) return agent;
        }

        if (assistantId) {
            throw new Error(
                "Assistant ID not found for this device. Provide assistant_name or device_id.",
            );
        }

        return null;
    }

    async connect(force_reconnect = false) {
        if (this.requested && !force_reconnect) return;

        this.requested = true;
        this.status = false;

        try {
            this.AUTH_TOKEN = this.get_auth_token();
            if (!this.AUTH_TOKEN) {
                this.alert_info(
                    "Enter Auth Token",
                    "Please provide an auth token to proceed.",
                );
                _swalFire({
                    title: "Enter Auth Token (Required):",
                    input: "text",
                    inputPlaceholder: "Auth Token",
                    confirmButtonText: "Submit",
                }).then((r) => {
                    if (r.isConfirmed && r.value) {
                        this.AUTH_TOKEN = r.value.trim();
                        this.set_storage(this.STORAGE_KEYS.authToken, this.AUTH_TOKEN);
                        this.connect(true);
                    }
                });
                return;
            }
            this.set_storage(this.STORAGE_KEYS.authToken, this.AUTH_TOKEN);

            const explicitDeviceId = this.get_explicit_device_id();
            let deviceId =
                explicitDeviceId ||
                this.get_storage(this.STORAGE_KEYS.deviceId) ||
                this.get_storage("ai_test_device_id");
            const explicitAssistantId =
                this.get_param(["assistant_id", "agent_id"]) ||
                this.get_attr(["assistant_id", "agent_id"]);

            const explicitAssistantName =
                this.get_param([
                    "assistant_name",
                    "assistant",
                    "agent_name",
                    "agent",
                ]) ||
                this.get_attr(["assistant_name", "assistant", "agent_name", "agent"]);
            const hasEmbedToken = Boolean(
                this.get_param(["auth_token", "auth_key", "token", "embed_token"]) ||
                this.get_attr(["auth_token", "auth_key", "token", "embed_token"]),
            );
            let assistantId = explicitAssistantId || this.get_storage(this.STORAGE_KEYS.assistantId);
            let assistantName =
                process.env.REACT_APP_ASSISTANT_NAME?.trim() ||
                explicitAssistantName ||
                this.get_storage(this.STORAGE_KEYS.assistantName);

            if (hasEmbedToken && !explicitAssistantId && !explicitAssistantName) {
                assistantId = null;
                assistantName = null;
            }
            const voice = this.get_voice();
            const explicitSttLanguage = this.get_stt_language();

            // In embed mode, resolve device directly from token to avoid cross-browser drift.
            if (hasEmbedToken && !explicitDeviceId) {
                const tokenResolvedDeviceId =
                    await this.resolve_device_id_from_auth_token(this.AUTH_TOKEN);
                if (tokenResolvedDeviceId) {
                    deviceId = tokenResolvedDeviceId;
                    this.set_storage(this.STORAGE_KEYS.deviceId, String(deviceId));
                }
            }

            // Do not create new devices; reuse resolved/stored or first from API.
            if (!deviceId) {
                deviceId = await this.ensure_device();
            }

            const agents = await this.fetch_agents(deviceId);
            let agent = this.resolve_agent_from_list(
                agents,
                assistantId,
                assistantName,
            );
            if (!agent && assistantId && deviceId) {
                const defaultAgentId = await this.get_device_default_agent_id(deviceId);
                if (defaultAgentId) {
                    agent = this.resolve_agent_from_list(agents, defaultAgentId, null);
                    if (agent) {
                        this.alert_info(
                            "Assistant Not Found",
                            `assistant_id=${assistantId} was not found for device_id=${deviceId}. Falling back to default assistant_id=${defaultAgentId} (${agent.name}).`,
                        );
                        assistantId = String(agent.id);
                        assistantName = agent.name;
                    }
                }
            }

            if (!agent && agents.length === 1) {
                agent = agents[0];
                assistantId = String(agent.id);
                assistantName = agent.name;
            }

            // Final guard for embed stability: if no assistant selector was provided,
            // always attach to a valid assistant for the resolved device.
            if (!agent && agents.length > 0) {
                let fallback = null;
                const defaultAgentId = await this.get_device_default_agent_id(deviceId);
                if (defaultAgentId) {
                    fallback = this.resolve_agent_from_list(agents, defaultAgentId, null);
                }
                agent = fallback || agents[0];
                assistantId = String(agent.id);
                assistantName = agent.name;
            }

            if (agent) {
                assistantId = String(agent.id);
                assistantName = agent.name;
                if (!deviceId && agent.device_id) deviceId = String(agent.device_id);
            }
            const resolvedVoice = String(
                voice ||
                agent?.config?.voice ||
                agent?.config?.voice_id ||
                agent?.voice ||
                agent?.voice_id ||
                "",
            ).trim();
            const persistedSttLanguage = String(
                agent?.config?.stt_language || agent?.config?.language || "",
            )
                .trim()
                .toLowerCase();
            const sttLanguage = (
                persistedSttLanguage ||
                explicitSttLanguage ||
                "auto"
            ).trim();

            if (!assistantName) {
                const options =
                    Array.isArray(agents) && agents.length
                        ? `Available assistants for device_id=${deviceId}: ` +
                        agents
                            .map((a) => `${a.id}:${a.name}`)
                            .slice(0, 12)
                            .join(", ") +
                        (agents.length > 12 ? `, ... (+${agents.length - 12} more)` : "")
                        : `No assistants found for device_id=${deviceId}.`;
                throw new Error(
                    `Assistant name is required. Provide assistant_name or a valid assistant_id. ${options}`,
                );
            }

            if (assistantId) {
                this.set_storage(this.STORAGE_KEYS.assistantId, String(assistantId));
            }
            this.set_storage(this.STORAGE_KEYS.assistantName, assistantName);
            if (deviceId) {
                this.set_storage(this.STORAGE_KEYS.deviceId, String(deviceId));
            }
            if (resolvedVoice) {
                this.set_storage(this.STORAGE_KEYS.voice, resolvedVoice);
            }
            if (sttLanguage) {
                this.set_storage(this.STORAGE_KEYS.sttLanguage, sttLanguage);
            }

            this.status = true;
            const session = {
                apiBase: this.API_BASE,
                authToken: this.AUTH_TOKEN,
                deviceId,
                assistantId: assistantId ? String(assistantId) : null,
                assistantName,
                voice: resolvedVoice || null,
                language: sttLanguage || "auto",
                quickMode: Boolean(agent?.config?.quick_mode),
            };
            this.on_connect(session);
        } catch (error) {
            const message = error?.message || "Connection failed.";
            this.alert_error("Connection Failed", message);
            this.on_fail("connect", message);
        }
    }
}

const sls = new ServerLinkService();
window.sls = sls;
export default sls;
