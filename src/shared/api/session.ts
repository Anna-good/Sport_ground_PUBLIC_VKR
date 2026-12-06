let refreshInProgress: Promise<Response> | null = null;

export function refreshSession() {
  if (refreshInProgress === null) {
    refreshInProgress = fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'same-origin',
    }).finally(() => {
      refreshInProgress = null;
    });
  }

  return refreshInProgress;
}