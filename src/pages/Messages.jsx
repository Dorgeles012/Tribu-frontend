import React from "react";
import { MessageSquare, RefreshCw, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import moment from "moment";
import Loading from "../components/Loading.jsx";
import { useDispatch } from "react-redux";
import {
  fetchConversations,
  subscribeToMessagesChanged,
} from "../services/messages.js";
import { openChat, openProfile } from "../features/navigation/navigationSlice.js";

const Messages = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { getToken } = useAuth();
  const [conversations, setConversations] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  const loadConversations = React.useCallback(async (showLoader = true) => {
    try {
      if (showLoader) {
        setLoading(true);
      }
      setError("");
      const token = await getToken();
      const data = await fetchConversations(token);

      if (!data.success) {
        throw new Error(data.message || "Impossible de charger les conversations");
      }

      const sortedConversations = [...(data.conversations || [])].sort(
        (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
      );

      setConversations(sortedConversations);
    } catch (loadError) {
      setError(loadError.message || "Impossible de charger les conversations");
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  React.useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  React.useEffect(() => {
    return subscribeToMessagesChanged(() => {
      loadConversations(false);
    });
  }, [loadConversations]);

  if (loading) {
    return <Loading height="70vh" />;
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 md:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Messages</h1>
            <p className="mt-2 text-slate-600">
              Vos conversations sont triées automatiquement du plus récent au plus ancien.
            </p>
          </div>

          <button
            type="button"
            onClick={loadConversations}
            className="inline-flex items-center gap-2 self-start rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            <RefreshCw className="h-4 w-4" />
            Actualiser
          </button>
        </div>

        {error ? (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-red-700">
            <p className="font-medium">Chargement impossible</p>
            <p className="mt-1 text-sm">{error}</p>
          </div>
        ) : conversations.length === 0 ? (
          <div className="rounded-[28px] border border-dashed border-slate-300 bg-white p-10 text-center">
            <MessageSquare className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-4 text-lg font-semibold text-slate-900">
              Aucune conversation disponible
            </h2>
            <p className="mt-2 text-sm text-slate-500">
             Commencez une conversation en visitant le profil d'un utilisateur et en cliquant sur "Envoyer un message".
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {conversations.map((conversation) => (
              <div
                key={conversation.user._id}
                className="flex flex-col gap-4 rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md md:flex-row md:items-center md:justify-between"
              >
                <button
                  type="button"
                  onClick={() => {
                    dispatch(openChat(conversation.user._id));
                    navigate("/messages/chat");
                  }}
                  className="flex flex-1 items-center gap-4 text-left"
                >
                  <img
                    src={
                      conversation.user.profile_picture ||
                      conversation.user.image ||
                      "/default-avatar.png"
                    }
                    alt={conversation.user.full_name || "Utilisateur"}
                    className="h-14 w-14 rounded-full object-cover"
                  />

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <p className="min-w-0 flex-1 truncate text-base font-semibold text-slate-900">
                        {conversation.user.full_name || "Utilisateur"}
                      </p>
                      <p className="shrink-0 text-xs text-slate-400">
                        {moment(conversation.updatedAt).fromNow()}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <p className="min-w-0 flex-1 truncate text-sm text-slate-600">
                        {conversation.lastMessage.text ||
                          (conversation.lastMessage.message_type === "image"
                            ? "Photo"
                            : "Nouveau message")}
                      </p>
                      {conversation.unseenCount > 0 && (
                        <span className="inline-flex min-w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 px-2 py-1 text-xs font-semibold text-white">
                          {conversation.unseenCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      dispatch(openProfile(conversation.user._id));
                      navigate("/profil/view");
                    }}
                    className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                  >
                    Voir le profil
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      dispatch(openChat(conversation.user._id));
                      navigate("/messages/chat");
                    }}
                    className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
                  >
                    Ouvrir
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Messages;
