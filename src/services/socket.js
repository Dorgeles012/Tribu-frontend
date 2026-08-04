import { io } from "socket.io-client";

let socketInstance = null;

const getSocketUrl = () => {
  const configuredUrl = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_BASEURL || "";

  if (configuredUrl) {
    return configuredUrl.replace(/\/api\/?$/, "").replace(/\/$/, "");
  }

  if (typeof window !== "undefined" && window.location.hostname === "localhost") {
    return "http://localhost:5000";
  }

  return undefined;
};

export const connectRealtime = (userId) => {
  if (!userId) {
    return null;
  }

  if (socketInstance) {
    socketInstance.auth = { userId };

    if (!socketInstance.connected) {
      socketInstance.connect();
    }

    socketInstance.emit("join:user", userId);
    return socketInstance;
  }

  socketInstance = io(getSocketUrl(), {
    autoConnect: true,
    transports: ["websocket", "polling"],
    auth: { userId },
  });

  return socketInstance;
};

export const getRealtimeSocket = () => socketInstance;

export const disconnectRealtime = () => {
  if (!socketInstance) {
    return;
  }

  socketInstance.disconnect();
  socketInstance = null;
};
