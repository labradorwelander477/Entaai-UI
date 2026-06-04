import React, {useEffect, useRef, useState} from "react";
import {useDispatch, useSelector} from "react-redux";

import Slideup from "@/components/util/Slideup/Slideup";
import Trigger from "./components/Trigger/Trigger";
import Container from "./components/Container/Container";
import CameraModel from "./components/CameraModel/CameraModel.jsx";

import sls from "@/services/ServerLinkService";
import vcs from "@/services/VoiceChatService";
import is from "@/services/InputService";

import {
    setConnected,
    setFailed,
    setError,
    setMessage,
} from "@/store/slices/connectionSlice";

import {
    setChatInputType,
    setChatInputPayload,
    addMessage,
    updateLastMessage,
    setHistory,
} from "@/store/slices/chatSlice";

import {
    setSpeaking,
    setRecording,
    setConnecting,
    setImages,
    setTriggerActive,
    setBalanceStatus,
} from "@/store/slices/assistantSlice";

const ConditionalWrapper = ({condition, wrapper, children}) =>
    condition ? wrapper(children) : children;

export default function HTask({trigger = true, chat = true, voiceOnly}) {
    const dispatch = useDispatch();
    const {trigger: triggerState} = useSelector((state) => state.assistant);
    const chatHistory = useSelector((state) => state.chat.history);
    const assistantImages = useSelector((state) => state.assistant.images);
    const [cameraOpen, setCameraOpen] = useState(false);
    const historyLoaded = useRef(false);
    const chatHistoryRef = useRef([]);
    const defaultAssistantVideo = "/assets/videos/agent_compat.mp4";

    const appendCacheBust = (url, token) => {
        if (!url) return null;
        const key = token ? String(token) : String(Date.now());
        if (!key) return url;
        return url.includes("?")
            ? `${url}&v=${encodeURIComponent(key)}`
            : `${url}?v=${encodeURIComponent(key)}`;
    };

    const resolveMediaUrl = useRef((path) => {
        if (!path) return null;
        if (/^https?:\/\//i.test(path)) return path;
        const base = sls.API_BASE ? sls.API_BASE.replace(/\/api\/?$/i, "") : "";
        if (!base) return path;
        return `${base}/${path.replace(/^\/+/, "")}`;
    });

    useEffect(() => {
        chatHistoryRef.current = Array.isArray(chatHistory) ? chatHistory : [];
    }, [chatHistory]);

    useEffect(() => {
        const normalizeMessage = (value) => {
            if (typeof value === "string") return value;
            if (value === null || value === undefined) return "";
            try {
                return JSON.stringify(value);
            } catch {
                return String(value);
            }
        };

        const loadHistory = async (session) => {
            if (historyLoaded.current) return;
            if (!session?.deviceId || !session?.assistantId) return;
            try {
                const response = await sls.api_fetch(`/chat-messages?agent_id=${session.assistantId}`);
                if (!response.ok) return;
                const data = await response.json();
                if (!Array.isArray(data)) return;

                const ordered = [...data].sort((a, b) => {
                    const aTime = Date.parse(a.created_at || "") || 0;
                    const bTime = Date.parse(b.created_at || "") || 0;
                    if (aTime && bTime) return aTime - bTime;
                    return (a.id || 0) - (b.id || 0);
                });

                const canonicalize = (value) =>
                    String(value || "")
                        .replace(/Image generated:|Images generated:/gi, "")
                        .replace(/\s+/g, " ")
                        .trim();

                const rawHistory = ordered
                    .map((msg) => ({
                        message: normalizeMessage(msg.content),
                        from: msg.role === "user" ? "user" : "bot",
                        createdAt: Date.parse(msg.created_at || "") || 0,
                    }))
                    .filter((msg) => msg.message.trim());

                const history = rawHistory
                    .filter((msg, idx, arr) => {
                        if (idx === 0) return true;
                        const prev = arr[idx - 1];
                        if (!prev || prev.from !== msg.from) return true;
                        const sameContent = canonicalize(prev.message) === canonicalize(msg.message);
                        if (!sameContent) return true;
                        if (!prev.createdAt || !msg.createdAt) return false;
                        return Math.abs(msg.createdAt - prev.createdAt) > 5000;
                    })
                    .map(({message, from}) => ({message, from}));

                vcs.pushChatHistory(history);
                dispatch(setHistory(history));
                historyLoaded.current = true;
            } catch (error) {
            }
        };

        sls.on_connect = async (ss) => {
            const normalizedSession = {
                ...ss,
                deviceId: sls.get_device_id() || ss.deviceId,
            };
            vcs.setup_ws(normalizedSession);
            dispatch(setConnected(true));
            dispatch(setMessage("Connection Received"));
            if (normalizedSession.assistantId) {
                try {
                    const resp = await sls.api_fetch(`/agents/${normalizedSession.assistantId}/media-status`);
                    if (resp.ok) {
                        const data = await resp.json();
                        const videoUrl = data?.video_url || "";
                        const imageUrl = appendCacheBust(
                            resolveMediaUrl.current(data?.image_url),
                            data?.task_id || data?.video_url || data?.image_url,
                        );

                        if (videoUrl || imageUrl) {
                            dispatch(
                                setImages({
                                    video: videoUrl || null,
                                    gif: imageUrl || null,
                                    png: imageUrl || null,
                                    fullBody: Boolean(data?.full_body),
                                }),
                            );
                        } else if (
                            !assistantImages?.video &&
                            !assistantImages?.png &&
                            !assistantImages?.gif
                        ) {
                            dispatch(
                                setImages({
                                    video: defaultAssistantVideo,
                                    gif: null,
                                    png: null,
                                    fullBody: false,
                                }),
                            );
                        }
                    }
                } catch {
                }
            }
            await loadHistory(normalizedSession);
        };

        sls.on_fail = (code, msg) => {
            dispatch(setFailed(true));
            dispatch(setError(`Failed! E${code}: ${msg}`));
        };

        sls.on_assistant_load = (gif, png) => dispatch(setImages({gif, png}));

        vcs.on_chat_input = ({type, ...payload}) => {
            dispatch(setChatInputType(type));
            dispatch(setChatInputPayload(payload));
        };

        vcs.on_panel_input = is.set_input;

        vcs.on_message = (message) => {
            const normalized = String(message?.message || "").toLowerCase();
            const isInsufficient = message?.from === "bot" && !message?.stream && (normalized.includes("insufficient") || normalized.includes("recharge"));
            if (isInsufficient) {
                dispatch(
                    setBalanceStatus({
                        blocked: true,
                        message:
                            message?.message || "Balance is insufficient. Please recharge.",
                    }),
                );
                return;
            }

            if (message?.from === "bot" && !message?.stream) {
                dispatch(setBalanceStatus({blocked: false, message: ""}));
            }

            const history = chatHistoryRef.current;

            const last = history[history.length - 1];

            if (message?.stream) {
                dispatch(updateLastMessage(message));
                return;
            }

            if (last && last.from === message?.from) {
                if (last.stream || last.message === message?.message) {
                    dispatch(updateLastMessage(message));
                    return;
                }
            }
            dispatch(addMessage(message));
        };

        vcs.on_speak_start = () => dispatch(setSpeaking(true));

        vcs.on_speak_end = () => dispatch(setSpeaking(false));

        vcs.on_connecting_change = (connecting) => dispatch(setConnecting(Boolean(connecting)));

        vcs.on_record_start = () => dispatch(setRecording(true));

        vcs.on_record_stop = () => dispatch(setRecording(false));

        vcs.on_qr_image = () => setCameraOpen(true);

        vcs.on_qr_abort = () => setCameraOpen(false);

        sls.connect();
        is.ws_send = vcs.ws_send;
        is.send_text_message = vcs.send_text_message;
    }, [dispatch]);

    const handleCapture = (dataUrl) => {
        const rawBase64 = dataUrl.split(",")[1];
        vcs.ws_send({
            type: "command",
            command: "qr.image",
            payload: {image: rawBase64},
        });
        setCameraOpen(false);
    };

    const nextActiveHandle = (nextActive) => {
        if (nextActive) return;
        try {
            vcs.stop_recording();
        } catch {
        }
        try {
            vcs.stop_active_audio(false);
        } catch {
        }
        dispatch(setSpeaking(false));
        dispatch(setRecording(false));
        dispatch(setConnecting(false));
    }

    return (
        <>
            <ConditionalWrapper
                condition={trigger}
                wrapper={(children) => (
                    <Slideup
                        Trigger={Trigger}
                        active={triggerState.active}
                        setActive={(state) => dispatch(setTriggerActive(state))}
                        onActiveChange={(nextActive) => nextActiveHandle(nextActive)}
                    >
                        {children}
                    </Slideup>
                )}
            >
                <Container chat={chat} voiceOnly={voiceOnly}/>
            </ConditionalWrapper>
            <CameraModel
                visible={cameraOpen}
                onCapture={handleCapture}
                onClose={() => setCameraOpen(false)}
            />
        </>
    );
}
