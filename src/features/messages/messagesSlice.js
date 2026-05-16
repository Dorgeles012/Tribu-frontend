import { createSlice } from "@reduxjs/toolkit";

const initialState = {
    messages: []
};

const messagesSlide = createSlice({
    name: 'messages' ,
    initialState,
    reducers:{

    }
})

export default messagesSlide.reducer
