import { io } from 'socket.io-client';

import { getAccessToken } from './tokenStore.js';

/**
 * Lazily-created Socket.IO client singleton. The access token is supplied via
 * an `auth` callback so the *current* token is read on every (re)connect —
 * important after a silent refresh rotates it.
 */
let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io(import.meta.env.VITE_SOCKET_URL || '/', {
      autoConnect: false,
      withCredentials: true,
      auth: (cb) => cb({ token: getAccessToken() }),
    });
  }
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
