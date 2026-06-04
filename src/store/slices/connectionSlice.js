import {createSlice} from "@reduxjs/toolkit";

const connectionSlice = createSlice({
    name: "connection",
    initialState: {
        is_connected: false,
        is_failed: null,
        message: "",
        error: "",
    },
    reducers: {
        setConnected: (state, action) => {
            state.is_connected = action.payload;
        },
        setFailed: (state, action) => {
            state.is_failed = action.payload;
        },
        setMessage: (state, action) => {
            state.message = action.payload;
        },
        setError: (state, action) => {
            state.error = action.payload;
        },
    },
});

export const {setConnected, setFailed, setMessage, setError} = connectionSlice.actions;
export default connectionSlice.reducer;
