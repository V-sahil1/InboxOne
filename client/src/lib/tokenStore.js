/**
 * In-memory access-token store.
 *
 * The access token is deliberately kept in a module variable, NOT localStorage
 * or a readable cookie — this keeps it out of reach of XSS-injected scripts.
 * It is lost on a full page reload, which is fine: the httpOnly refresh-token
 * cookie lets us silently mint a new one on startup (see AuthProvider).
 */

let accessToken = null;

// Called when the session can no longer be recovered (refresh failed). The
// AuthProvider registers a handler here so it can reset React state + redirect.
let onSessionExpired = null;

export function getAccessToken() {
  return accessToken;
}

export function setAccessToken(token) {
  accessToken = token || null;
}

export function clearAccessToken() {
  accessToken = null;
}

export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler;
}

export function notifySessionExpired() {
  clearAccessToken();
  if (typeof onSessionExpired === 'function') onSessionExpired();
}
