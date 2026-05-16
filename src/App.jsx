  import { Routes, Route, Navigate } from "react-router-dom";
  import Feed from "./pages/Feed.jsx";
  import Messages from "./pages/Messages.jsx";
  import Connections from "./pages/Connections.jsx";
  import Profil from "./pages/Profil.jsx";
  import CreatePost from "./pages/CreatePost.jsx";
  import ChatBox from "./pages/ChatBox.jsx";
  import Discover from "./pages/Discover.jsx";
  import Login from "./pages/Login.jsx";
  import { useUser, useAuth } from "@clerk/clerk-react";
  import Layout from "./pages/Layout.jsx";
  import Loading from "./components/Loading.jsx";
  import { Toaster } from "react-hot-toast";
  import { useEffect } from "react";
  import { useDispatch } from "react-redux";
  import { fetchUser } from "./features/user/userSlice.js";
  import { fetchConnections } from "./features/connections/connectionsSlice.js";
  import { emitAppSync } from "./services/appSync.js";
  import { connectRealtime, disconnectRealtime } from "./services/socket.js";
  import { notifyMessagesChanged } from "./services/messages.js";

  const App = () => {
    const { user, isLoaded } = useUser();
    const { getToken } = useAuth();
    const dispatch = useDispatch(); 

    useEffect(() => {
      const fetchData = async () => {
        if (user) {
          const token = await getToken();
          dispatch(fetchUser(token));
          dispatch(fetchConnections(token));
        }
      };
      fetchData();
    }, [user, getToken, dispatch]);

    useEffect(() => {
      if (!user?.id) {
        disconnectRealtime();
        return undefined;
      }

      const socket = connectRealtime(user.id);

      const refreshCurrentUserData = async () => {
        const token = await getToken();
        dispatch(fetchUser(token));
        dispatch(fetchConnections(token));
      };

      const handleSocialChanged = async (payload) => {
        emitAppSync({
          domain: "social",
          ...payload,
        });
        await refreshCurrentUserData();
      };

      const handleMessagesChanged = (payload) => {
        notifyMessagesChanged(payload);
      };

      socket.on("social:changed", handleSocialChanged);
      socket.on("messages:changed", handleMessagesChanged);

      return () => {
        socket.off("social:changed", handleSocialChanged);
        socket.off("messages:changed", handleMessagesChanged);
      };
    }, [user?.id, getToken, dispatch]);

    // Attendre que l'utilisateur soit chargé
    if (!isLoaded) {
      return <Loading />;
    }

    return (
      <>
        <Toaster />
        <Routes>
          {/* Route principale */}
          <Route path="/" element={user ? <Layout /> : <Login />}>
            {user && (
              <>
                <Route index element={<Feed />} />
                <Route path="messages" element={<Messages />} />
                <Route path="messages/chat" element={<ChatBox />} />
                <Route path="profil" element={<Profil />} />
                <Route path="profil/view" element={<Profil />} />
                <Route path="create-post" element={<CreatePost />} />
                <Route path="chat" element={<ChatBox />} />
                <Route path="discover" element={<Discover />} />
                <Route path="connections" element={<Connections />} />
              </>
            )}
          </Route>

          {/* Fallback route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </>
    );
  };

  export default App;
