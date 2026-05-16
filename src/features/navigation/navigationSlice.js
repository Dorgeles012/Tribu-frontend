import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  selectedChatUserId: null,
  selectedProfileId: null,
};

const navigationSlice = createSlice({
  name: "navigation",
  initialState,
  reducers: {
    openChat(state, action) {
      state.selectedChatUserId = action.payload || null;
    },
    clearChat(state) {
      state.selectedChatUserId = null;
    },
    openProfile(state, action) {
      state.selectedProfileId = action.payload || null;
    },
    clearProfile(state) {
      state.selectedProfileId = null;
    },
  },
});

export const { openChat, clearChat, openProfile, clearProfile } =
  navigationSlice.actions;

export default navigationSlice.reducer;
