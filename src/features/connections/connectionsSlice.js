import { createSlice } from "@reduxjs/toolkit";
import api from "../../api/axios";
import { createAsyncThunk } from "@reduxjs/toolkit";
const initialState = {
    connections:[],
    pendingConnections: [],
    followers: [],
    following: []
};

// Récupérer les connexions
export const fetchConnections = createAsyncThunk("connections/fetchConnections", async (token) => {
    try {
        const { data } = await api.get("/api/user/connections", {
            headers: { Authorization: `Bearer ${token}` }
        })
        return data.success ? data.data : null;
    } catch (error) {
        console.error('Erreur lors de la récupération des connexions:', error);
        throw error;
    }
})

const connectionsSlice = createSlice({
    name: 'connections' ,
    initialState,
    reducers:{

    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchConnections.fulfilled, (state, action) => {
                if (action.payload) {
                    state.connections = action.payload.connections || []
                    state.followers = action.payload.followers || []
                    state.following = action.payload.following || []
                    state.pendingConnections = action.payload.pendingConnections || []
                }
            })
            .addCase(fetchConnections.rejected, (state, action) => {
                console.error('Erreur lors du chargement des connexions:', action.error);
                // Réinitialiser les données en cas d'erreur
                state.connections = []
                state.followers = []
                state.following = []
                state.pendingConnections = []
            })
    }

})

export default connectionsSlice.reducer