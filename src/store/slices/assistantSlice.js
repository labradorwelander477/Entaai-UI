import {createSlice} from "@reduxjs/toolkit";

const assistantSlice = createSlice({
    name: "assistant",
    initialState: {
        images: {
            gif: null,
            png: null,
            video: null,
            fullBody: false,
        },
        state: {
            is_speaking: false,
            is_recording: false,
            is_muted: false,
            is_connecting: false,
        },
        balance: {
            blocked: false,
            message: "",
        },
        trigger: {
            active: false,
        },
    },
    reducers: {
        setImages: (state, action) => {
            state.images = {...state.images, ...action.payload};
        },
        setVideo: (state, action) => {
            state.images.video = action.payload;
        },
        setSpeaking: (state, action) => {
            state.state.is_speaking = action.payload;
        },
        setRecording: (state, action) => {
            state.state.is_recording = action.payload;
        },
        setMuted: (state, action) => {
            state.state.is_muted = action.payload;
        },
        setConnecting: (state, action) => {
            state.state.is_connecting = action.payload;
        },
        setTriggerActive: (state, action) => {
            state.trigger.active = action.payload;
        },
        setBalanceStatus: (state, action) => {
            const {blocked, message} = action.payload || {};
            state.balance.blocked = Boolean(blocked);
            state.balance.message = String(message || "");
        },
    },
});

export const {
    setImages,
    setVideo,
    setSpeaking,
    setRecording,
    setMuted,
    setConnecting,
    setTriggerActive,
    setBalanceStatus,
} = assistantSlice.actions;
export default assistantSlice.reducer;
