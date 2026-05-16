import { io } from "socket.io-client";

let socketInstance = null;

const getSocketUrl = () => {
  const baseUrl = import.meta.env.VITE_BASEURL || "";

  if (!baseUrl) {
    return undefined;
  }

  return baseUrl.replace(/\/api\/?$/, "");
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
