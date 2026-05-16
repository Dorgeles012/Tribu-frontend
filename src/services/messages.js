import api from "../api/axios.js";
import { APP_SYNC_EVENT, emitAppSync } from "./appSync.js";

export const notifyMessagesChanged = (detail = {}) => {
  emitAppSync({
    domain: "messages",
    ...detail,
  });
};

export const subscribeToMessagesChanged = (listener) => {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleEvent = (event) => {
    if (event.detail?.domain !== "messages") {
      return;
    }

    listener(event.detail || {});
  };

  window.addEventListener(APP_SYNC_EVENT, handleEvent);
  return () => window.removeEventListener(APP_SYNC_EVENT, handleEvent);
};

const withAuth = (token) => ({
  headers: { Authorization: `Bearer ${token}` },
});

export const fetchConversations = async (token) => {
  const { data } = await api.get("/api/message/conversations", withAuth(token));
  return data;
};

export const fetchConversationMessages = async (userId, token) => {
  const { data } = await api.get(
    `/api/message/conversation/${userId}`,
    withAuth(token)
  );
  return data;
};

export const sendConversationMessage = async (payload, token) => {
  const { data } = await api.post("/api/message/send", payload, withAuth(token));
  return data;
};

export const fetchConversationParticipant = async (userId, token) => {
  const { data } = await api.post(
    "/api/user/profile",
    { profileId: userId },
    withAuth(token)
  );
  return data;
};
