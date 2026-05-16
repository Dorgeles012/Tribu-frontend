import React from "react";
import { ArrowLeft, Ban, SendHorizontal, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import { useSelector } from "react-redux";
import api from "../api/axios.js";
import Loading from "../components/Loading.jsx";
import {
  fetchConversationMessages,
  fetchConversationParticipant,
  sendConversationMessage,
  notifyMessagesChanged,
  subscribeToMessagesChanged,
} from "../services/messages.js";

const defaultBlockStatus = {
  blockedByCurrentUser: false,
  blockedCurrentUser: false,
  isBlocked: false,
};

const ChatBox = () => {
  const navigate = useNavigate();
  const { getToken } = useAuth();
  const currentUser = useSelector((state) => state.user.value);
  const selectedChatUserId = useSelector(
    (state) => state.navigation.selectedChatUserId
  );
  const id = selectedChatUserId;
  const [participant, setParticipant] = React.useState(null);
  const [messages, setMessages] = React.useState([]);
  const [text, setText] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [sending, setSending] = React.useState(false);
  const [blocking, setBlocking] = React.useState(false);
  const [error, setError] = React.useState("");
  const [blockStatus, setBlockStatus] = React.useState(defaultBlockStatus);
  const messagesEndRef = React.useRef(null);
  const isMessagingBlocked = Boolean(blockStatus.isBlocked);

  const scrollToBottom = React.useCallback((behavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  }, []);

  const loadConversation = React.useCallback(async (showLoader = true) => {
    try {
      if (showLoader) {
        setLoading(true);
      }
      setError("");
      const token = await getToken();
      const data = await fetchConversationMessages(id, token);

      if (!data.success) {
        throw new Error(data.message || "Impossible de charger la conversation");
      }

      setParticipant(data.participant || null);
      setMessages(data.messages || []);
      setBlockStatus(data.blockStatus || defaultBlockStatus);
    } catch (loadError) {
      try {
        const token = await getToken();
        const profileData = await fetchConversationParticipant(id, token);

        if (profileData.success) {
          setParticipant(profileData.user || null);
          setMessages([]);
          setBlockStatus(defaultBlockStatus);
          setError("");
          return;
        }
      } catch {
        // noop
      }

      setError(loadError.message || "Impossible de charger la conversation");
    } finally {
      setLoading(false);
    }
  }, [getToken, id]);

  React.useEffect(() => {
    if (!id) {
      navigate("/messages", { replace: true });
      return;
    }

    loadConversation();
  }, [id, loadConversation, navigate]);

  React.useEffect(() => {
    return subscribeToMessagesChanged((event) => {
      if (!event?.conversationUserId) {
        loadConversation(false);
        return;
      }

      if (event.conversationUserId === id || event.actorUserId === id) {
        loadConversation(false);
      }
    });
  }, [id, loadConversation]);

  React.useEffect(() => {
    if (!loading) {
      scrollToBottom(messages.length > 12 ? "smooth" : "auto");
    }
  }, [loading, messages, scrollToBottom]);

  const handleToggleBlock = async () => {
    if (!participant?._id || blocking) {
      return;
    }

    const shouldBlock = !blockStatus.blockedByCurrentUser;
    const previousState = blockStatus;

    try {
      setBlocking(true);
      setError("");
      setBlockStatus({
        blockedByCurrentUser: shouldBlock,
        blockedCurrentUser: previousState.blockedCurrentUser,
        isBlocked: shouldBlock || previousState.blockedCurrentUser,
      });

      const token = await getToken();
      const endpoint = shouldBlock ? "/api/user/block-user" : "/api/user/unblock-user";
      const { data } = await api.post(
        endpoint,
        { id: participant._id },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!data.success) {
        throw new Error(data.message || "Action impossible");
      }

      setBlockStatus(data.blockStatus || defaultBlockStatus);
    } catch (blockError) {
      setBlockStatus(previousState);
      setError(
        blockError.response?.data?.message ||
          blockError.message ||
          "Action impossible"
      );
    } finally {
      setBlocking(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!text.trim() || sending || !currentUser || isMessagingBlocked) {
      return;
    }

    const token = await getToken();
    const messageText = text.trim();
    const optimisticId = `temp-${Date.now()}`;
    const optimisticMessage = {
      _id: optimisticId,
      text: messageText,
      message_type: "text",
      createdAt: new Date().toISOString(),
      seen: false,
      from_user_id: {
        _id: currentUser._id,
        full_name: currentUser.full_name,
        username: currentUser.username,
        profile_picture: currentUser.profile_picture || currentUser.image,
      },
      to_user_id: {
        _id: id,
      },
    };

    setSending(true);
    setText("");
    setMessages((previousMessages) => [...previousMessages, optimisticMessage]);

    try {
      const data = await sendConversationMessage(
        { to_user_id: id, text: messageText },
        token
      );

      if (!data.success) {
        throw new Error(data.message || "Envoi impossible");
      }

      setMessages((previousMessages) =>
        previousMessages.map((message) =>
          message._id === optimisticId ? data.message : message
        )
      );
      notifyMessagesChanged({
        type: "created",
        conversationUserId: id,
        actorUserId: currentUser?._id,
        messageId: data.message?._id,
      });
    } catch (sendError) {
      setMessages((previousMessages) =>
        previousMessages.filter((message) => message._id !== optimisticId)
      );
      setText(messageText);
      setError(
        sendError.response?.data?.message ||
          sendError.message ||
          "Envoi impossible"
      );
      if (sendError.response?.data?.blockStatus) {
        setBlockStatus(sendError.response.data.blockStatus);
      }
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return <Loading height="70vh" />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      <div className="border-b border-slate-200 bg-white px-4 py-4 md:px-8">
        <div className="mx-auto flex max-w-8xl items-center gap-4">
          <button
            type="button"
            onClick={() => navigate("/messages")}
            className="inline-flex rounded-2xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100"
            aria-label="Retour aux messages"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <img
            src={participant?.profile_picture || participant?.image || "/default-avatar.png"}
            alt={participant?.full_name || "Utilisateur"}
            className="h-12 w-12 rounded-full object-cover"
          />

          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-semibold text-slate-900">
              {participant?.full_name || "Conversation"}
            </p>
            <p className="truncate text-sm text-slate-500">
              @{participant?.username || "utilisateur"}
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleBlock}
            disabled={blocking || !participant?._id}
            className={`inline-flex items-center gap-2 rounded-2xl border px-3 py-2 text-sm font-medium transition ${
              blockStatus.blockedByCurrentUser
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                : "border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
            } disabled:cursor-not-allowed disabled:opacity-60`}
            aria-label={
              blockStatus.blockedByCurrentUser
                ? "Debloquer l'utilisateur"
                : "Bloquer l'utilisateur"
            }
            title={
              blockStatus.blockedByCurrentUser
                ? "Debloquer l'utilisateur"
                : "Bloquer l'utilisateur"
            }
          >
            {blockStatus.blockedByCurrentUser ? (
              <ShieldCheck className="h-4 w-4" />
            ) : (
              <Ban className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">
              {blocking
                ? "Patientez..."
                : blockStatus.blockedByCurrentUser
                ? "Debloquer"
                : "Bloquer"}
            </span>
          </button>
        </div>
      </div>

      <div className="flex-1 px-4 py-6 md:px-8">
        <div className="mx-auto flex h-[calc(100vh-130px)] max-w-8xl flex-col overflow-hidden rounded-[32px] border border-slate-200 bg-white shadow-sm">
          <div className="flex-1 space-y-4 overflow-y-auto bg-[linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)] px-4 py-6 md:px-6">
            {error && (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {isMessagingBlocked && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                {blockStatus.blockedByCurrentUser
                  ? "Vous avez bloqué cet utilisateur. Debloquez-le pour reprendre la conversation."
                  : "Cet utilisateur vous a bloqué. Vous ne pouvez plus lui envoyer de messages."}
              </div>
            )}

            {messages.length === 0 ? (
              <div className="flex h-full items-center justify-center text-center text-slate-400">
                <div>
                  <p className="text-lg font-medium text-slate-600">
                    Commencez la conversation
                  </p>
                  <p className="mt-1 text-sm">
                    Votre premier message apparaitra ici.
                  </p>
                </div>
              </div>
            ) : (
              messages.map((message) => {
                const isOwnMessage =
                  (typeof message.from_user_id === "string"
                    ? message.from_user_id
                    : message.from_user_id?._id) === currentUser?._id;

                const sender =
                  typeof message.from_user_id === "object"
                    ? message.from_user_id
                    : isOwnMessage
                    ? currentUser
                    : participant;

                return (
                  <div
                    key={message._id}
                    className={`flex items-end gap-3 ${
                      isOwnMessage ? "justify-end" : "justify-start"
                    }`}
                  >
                    {!isOwnMessage ? (
                      <img
                        src={sender?.profile_picture || sender?.image || "/default-avatar.png"}
                        alt={sender?.full_name || "Utilisateur"}
                        className="mb-1 h-9 w-9 shrink-0 rounded-full object-cover"
                      />
                    ) : null}

                    <div
                      className={`max-w-[84%] rounded-[24px] px-4 py-3 shadow-sm ${
                        isOwnMessage
                          ? "rounded-br-md bg-slate-900 text-white"
                          : "rounded-bl-md bg-white text-slate-800"
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words text-sm leading-6">
                        {message.text || "Message"}
                        <span
                          className={`ml-2 inline-block translate-y-1 align-bottom text-[11px] ${
                            isOwnMessage ? "text-slate-300" : "text-slate-400"
                          }`}
                        >
                          {new Date(message.createdAt).toLocaleTimeString("fr-FR", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </p>
                    </div>

                    {isOwnMessage ? (
                      <img
                        src={
                          currentUser?.profile_picture ||
                          currentUser?.image ||
                          "/default-avatar.png"
                        }
                        alt={currentUser?.full_name || "Utilisateur"}
                        className="mb-1 h-9 w-9 shrink-0 rounded-full object-cover"
                      />
                    ) : null}
                  </div>
                );
              })
            )}

            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-t border-slate-200 bg-white p-4 md:p-5"
          >
            <div className="flex items-end gap-3 rounded-[28px] border border-slate-200 bg-slate-50 p-2">
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                rows={1}
                placeholder={isMessagingBlocked ? "Messagerie indisponible" : "Ecrire un message..."}
                disabled={isMessagingBlocked}
                className="max-h-32 min-h-[52px] flex-1 resize-none bg-transparent px-3 py-3 text-sm text-slate-800 outline-none disabled:cursor-not-allowed disabled:text-slate-400"
              />
              <button
                type="submit"
                disabled={!text.trim() || sending || isMessagingBlocked}
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                aria-label="Envoyer"
              >
                <SendHorizontal className="h-5 w-5" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ChatBox;
