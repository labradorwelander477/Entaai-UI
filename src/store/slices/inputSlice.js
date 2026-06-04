import {createSlice} from "@reduxjs/toolkit";

const inputSlice = createSlice({
    name: "input",
    initialState: {
        payload: null,
        state: {
            active: false,
            height: "default",
        },
        type: null,
    },
    reducers: {
        setInput: (state, action) => {
            state.payload = action.payload;
        },
        setMode: (state, action) => {
            state.state.height = action.payload === "fullscreen" ? "100vh" : "default";
        },
        setActive: (state, action) => {
            state.state.active = action.payload;
        },
        setType: (state, action) => {
            state.type = action.payload;
        },
    },
});

export const {setInput, setMode, setActive, setType} = inputSlice.actions;
export default inputSlice.reducer;
