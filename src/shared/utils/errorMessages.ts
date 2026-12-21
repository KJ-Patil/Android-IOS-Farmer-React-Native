const FIREBASE_CODE_MESSAGES: Record<string, string> = {
  'auth/invalid-verification-code': 'Invalid OTP. Please check and try again.',
  'auth/invalid-credential': 'Invalid OTP. Please check and try again.',
  'auth/invalid-verification-id': 'OTP session expired. Please request a new OTP.',
  'auth/code-expired': 'OTP has expired. Please request a new OTP.',
  'auth/session-expired': 'OTP has expired. Please request a new OTP.',
  'auth/too-many-requests': 'Too many attempts. Please try again later.',
  'auth/network-request-failed': 'Network error. Please check your internet connection.',
  'auth/user-disabled': 'This account has been disabled. Please contact support.',
  'auth/user-not-found': 'Account not found. Please register first.',
  'auth/operation-not-allowed': 'This sign-in method is currently unavailable.',
  'auth/requires-recent-login': 'Please sign in again to continue.',
  'auth/quota-exceeded': 'Service is temporarily busy. Please try again later.',
  'permission-denied': 'You do not have permission to perform this action.',
  'unauthenticated': 'Please sign in again to continue.',
  'unavailable': 'Unable to connect. Please check your internet connection.',
  'deadline-exceeded': 'Request timed out. Please try again.',
  'resource-exhausted': 'Service is temporarily busy. Please try again later.',
  'not-found': 'The requested record was not found.',
  'already-exists': 'This record already exists.',
  'failed-precondition': 'Action cannot be completed right now. Please try again.',
  'cancelled': 'Operation was cancelled.',
  'storage/unauthorized': 'You do not have permission to access this file.',
  'storage/canceled': 'Upload was cancelled.',
  'storage/quota-exceeded': 'Storage limit reached. Please try again later.',
  'storage/object-not-found': 'File not found.',
  'storage/retry-limit-exceeded': 'Network error. Please check your internet connection.',
};

const RAW_INTERNAL_PATTERN =
  /firebase|firestore|google\.com|\((?:auth|firestore|storage|functions)\/[^)]+\)|\b(?:auth|firestore|storage|functions)\/[a-z0-9-]+|missing or insufficient permissions|failed to get document because the client is offline/i;

export function getUserFriendlyError(
  err: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  if (!err) return fallback;

  const maybeErr = err as { code?: unknown; message?: unknown };
  const code = typeof maybeErr?.code === 'string' ? maybeErr.code : '';
  if (code && FIREBASE_CODE_MESSAGES[code]) {
    return FIREBASE_CODE_MESSAGES[code];
  }

  const rawMsg =
    typeof err === 'string'
      ? err.trim()
      : typeof maybeErr?.message === 'string'
        ? maybeErr.message.trim()
        : '';

  if (!rawMsg) return fallback;

  if (/client is offline|network request failed|network error/i.test(rawMsg)) {
    return 'Network error. Please check your internet connection.';
  }
  if (/missing or insufficient permissions|permission[- ]denied/i.test(rawMsg)) {
    return 'You do not have permission to perform this action.';
  }
  if (RAW_INTERNAL_PATTERN.test(rawMsg)) {
    return fallback;
  }

  return rawMsg;
}
