import React from "react";
import ReactDOM from "react-dom/client";
import {Provider} from "react-redux";
import store from "@/store/index.js";
import App from "@/App";
import config from "@/config";
import vcs from "@/services/VoiceChatService";
import {setHistory} from "@/store/slices/chatSlice";

import "@/style/main.css";

const buildStorageKey = "assistant-ui-build-version";

const storage = {
    get() {
        try {
            return localStorage.getItem(buildStorageKey);
        } catch {
            return null;
        }
    },
    set(value) {
        try {
            localStorage.setItem(buildStorageKey, value);
        } catch {
        }
    },
};

async function ensureFreshBuild() {
    try {
        const response = await fetch(`/build.json?t=${Date.now()}`, {cache: "no-store"});
        if (!response.ok) return;
        const payload = await response.json();
        const nextVersion = payload?.version || payload?.built_at;
        if (!nextVersion) return;
        const current = storage.get() || window.__ASSISTANT_UI_VERSION;
        if (current && current !== nextVersion) {
            storage.set(nextVersion);
            window.location.reload();
            return;
        }
        if (!current) {
            storage.set(nextVersion);
        }
    } catch {
    }
}

async function bootstrap() {
    await ensureFreshBuild();
    const root = ReactDOM.createRoot(
        document.getElementById(config.mode === "Embed" ? "entaai_embed" : "root")
    );
    root.render(
        <Provider store={store}>
            <App/>
        </Provider>
    );

    const clearRuntimeState = (useBeacon = false) => {
        try {
            store.dispatch(setHistory([]));
        } catch {
        }
        try {
            vcs.reset_session_state({useBeacon, preserveAudioCallbacks: true});
        } catch {
        }
    };

    window.addEventListener("message", (event) => {
        let data = event?.data;
        if (!data) return;
        if (typeof data === "string") {
            try {
                data = JSON.parse(data);
            } catch {
                return;
            }
        }
        if (!data || typeof data !== "object") return;
        const command = data.command || data.type;
        if (command === "stop_audio" || (data.type === "vcs" && data.command === "stop_audio")) {
            clearRuntimeState(false);
            return;
        }
        if ((data.command === "set_voice" || (data.type === "vcs" && data.command === "set_voice")) && typeof data.voice === "string") {
            try {
                vcs.set_voice(data.voice);
            } catch {
            }
        }
    });

    const checkFreshBuild = () => {
        ensureFreshBuild();
    };
    window.addEventListener("focus", checkFreshBuild);
    window.addEventListener("pagehide", () => clearRuntimeState(true));
    window.addEventListener("beforeunload", () => clearRuntimeState(true));
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) checkFreshBuild();
    });
    setInterval(checkFreshBuild, 30000);
}

bootstrap();
