import { requestWorkoutSync, syncEvent } from '@/shared/offline';

export function startOfflineSupport() {
  window.addEventListener('online', requestWorkoutSync);
  window.addEventListener('focus', requestWorkoutSync);
  window.setInterval(() => { if (navigator.onLine) requestWorkoutSync(); }, 30_000);
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data?.type === syncEvent) {
        window.dispatchEvent(new CustomEvent(syncEvent, { detail: { sent: event.data.sent } }));
      }
    });
    void navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.warn('Не удалось включить офлайн-режим', error);
    });
  }
  requestWorkoutSync();
}
