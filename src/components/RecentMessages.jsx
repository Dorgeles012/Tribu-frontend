import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import moment from "moment";
import { useDispatch } from "react-redux";
import {
  fetchConversations,
  subscribeToMessagesChanged,
} from "../services/messages.js";
import { openChat } from "../features/navigation/navigationSlice.js";

const RecentMessages = () => {
  const { getToken } = useAuth();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [conversations, setConversations] = React.useState([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let isMounted = true;

    const loadRecentMessages = async (showLoader = true) => {
      try {
        if (showLoader) {
          setLoading(true);
        }
        const token = await getToken();
        const data = await fetchConversations(token);

        if (!isMounted || !data.success) {
          return;
        }

        setConversations((data.conversations || []).slice(0, 5));
      } catch {
        if (isMounted) {
          setConversations([]);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadRecentMessages();
    const unsubscribe = subscribeToMessagesChanged(() => {
      loadRecentMessages(false);
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [getToken]);

  return (
    <div className="mt-4 w-full max-w-xs rounded-[24px] bg-white p-4 text-xs text-slate-800 shadow">
      <h1 className="mb-4 text-sm font-semibold text-slate-900">Messages récents</h1>

      {loading ? (
        <p className="py-6 text-center text-slate-400">Chargement...</p>
      ) : conversations.length === 0 ? (
        <p className="py-6 text-center text-slate-400">
          Aucune conversation disponible
        </p>
      ) : (
        <div className="flex max-h-72 flex-col overflow-y-auto">
          {conversations.map((conversation) => (
            <button
              type="button"
              key={conversation.user._id}
              onClick={() => {
                dispatch(openChat(conversation.user._id));
                navigate("/messages/chat");
              }}
              className="flex items-start gap-3 rounded-2xl px-2 py-3 transition hover:bg-slate-100"
            >
              <img
                src={
                  conversation.user.profile_picture ||
                  conversation.user.image ||
                  "/default-avatar.png"
                }
                alt={conversation.user.full_name || "Utilisateur"}
                className="h-10 w-10 rounded-full object-cover"
              />

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-3">
                  <p className="truncate text-sm font-medium text-slate-800">
                    {conversation.user.full_name || "Utilisateur"}
                  </p>
                  <p className="shrink-0 text-[10px] text-slate-400">
                    {moment(conversation.updatedAt).fromNow()}
                  </p>
                </div>

                <div className="mt-1 flex items-center justify-between gap-3">
                  <p className="truncate text-xs text-slate-500">
                    {conversation.lastMessage.text ||
                      (conversation.lastMessage.message_type === "image"
                        ? "Photo"
                        : "Nouveau message")}
                  </p>
                  {conversation.unseenCount > 0 && (
                    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {conversation.unseenCount}
                    </span>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default RecentMessages;
