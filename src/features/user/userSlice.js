import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../api/axios.js";
import toast from "react-hot-toast";

const initialState = {
  value: null,
};

// Récupérer les données utilisateur
export const fetchUser = createAsyncThunk("user/fetchUser", async (token) => {
  const { data } = await api.get("/api/user/data", {
    headers: { Authorization: `Bearer ${token}` }, 
  });
  return data.success ? data.user : null;
});

// Mettre à jour l’utilisateur
export const updateUser = createAsyncThunk(
  "user/update",
  async ({ userData, token }, { rejectWithValue }) => {
    const { data } = await api.put("/api/users/update-profile", userData, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (data.success) {
      toast.success(data.message);
      return data.data?.user || data.user;
    }

    toast.error(data.message || "Impossible de mettre a jour le profil");
    return rejectWithValue(data);
  }
);

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    applyFollowState(state, action) {
      if (!state.value) {
        return;
      }

      const { targetUserId, isFollowing } = action.payload;
      const following = new Set(state.value.following || []);

      if (isFollowing) {
        following.add(targetUserId);
      } else {
        following.delete(targetUserId);
      }

      state.value = {
        ...state.value,
        following: Array.from(following),
      };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUser.fulfilled, (state, action) => {
        state.value = action.payload;
      })
      .addCase(updateUser.fulfilled, (state, action) => {
        if (action.payload) {
          state.value = action.payload;
        }
      });
  },
});

export const { applyFollowState } = userSlice.actions;
export default userSlice.reducer; 
