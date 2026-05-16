export const APP_SYNC_EVENT = "tribu:app-sync";

export const emitAppSync = (detail = {}) => {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(
    new CustomEvent(APP_SYNC_EVENT, {
      detail: {
        ...detail,
        at: Date.now(),
      },
    })
  );
};

export const subscribeToAppSync = (listener) => {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleEvent = (event) => {
    listener(event.detail || {});
  };

  window.addEventListener(APP_SYNC_EVENT, handleEvent);

  return () => {
    window.removeEventListener(APP_SYNC_EVENT, handleEvent);
  };
};
