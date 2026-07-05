/**
 * Extract a human-readable message from an Axios error raised against our API.
 * The backend returns `{ success:false, message, code, details }`; we prefer
 * the first field-level detail, then the top-level message, then a fallback.
 */
export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  if (data?.details?.length && data.details[0]?.message) {
    return data.details[0].message;
  }
  if (data?.message) return data.message;
  if (error?.message === 'Network Error') return 'Cannot reach the server.';
  return fallback;
}
