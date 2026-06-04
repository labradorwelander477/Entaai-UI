import {configureStore} from "@reduxjs/toolkit";

import inputReducer from "./slices/inputSlice";
import chatReducer from "./slices/chatSlice";
import assistantReducer from "./slices/assistantSlice";
import connectionReducer from "./slices/connectionSlice";

const store = configureStore({
    reducer: {
        input: inputReducer,
        chat: chatReducer,
        assistant: assistantReducer,
        connection: connectionReducer,
    },
});

store.subscribe(() => {
    console.log("Redux Store Updated:", store.getState());
});

export default store;
