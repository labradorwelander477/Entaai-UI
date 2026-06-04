import {createSlice} from "@reduxjs/toolkit";

const chatSlice = createSlice({
    name: "chat",
    initialState: {
        history: [],
        input: {
            type: null,
            payload: {},
        },
    },
    reducers: {
        setHistory: (state, action) => {
            state.history = Array.isArray(action.payload) ? action.payload : [];
        },
        addMessage: (state, action) => {
            state.history.push(action.payload);
        },
        updateLastMessage: (state, action) => {
            const payload = action.payload || {};
            const {from} = payload;
            const lastIndex = state.history.length - 1;
            const last = state.history[lastIndex];
            if (last && from && last.from === from) {
                state.history[lastIndex] = {...last, ...payload};
                return;
            }
            state.history.push(payload);
        },
        setChatInputType: (state, action) => {
            state.input.type = action.payload;
        },
        setChatInputPayload: (state, action) => {
            state.input.payload = action.payload;
        },
    },
});

export const {
    setHistory,
    addMessage,
    updateLastMessage,
    setChatInputType,
    setChatInputPayload,
} = chatSlice.actions;
export default chatSlice.reducer;
