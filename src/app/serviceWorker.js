import { clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, matchPrecache, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { flushWorkouts, syncEvent, syncTag } from '../shared/offline';

registerRoute(new NavigationRoute(async ({ request }) => {
  try {
    return await fetch(request, { cache: 'no-cache' });
  } catch {
    return (await matchPrecache('index.html')) || Response.error();
  }
}, { denylist: [/^\/api\//] }));

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
self.skipWaiting();
clientsClaim();

self.addEventListener('sync', (event) => {
  if (event.tag === syncTag) {
    event.waitUntil((async () => {
      const sent = await flushWorkouts();
      const clients = await self.clients.matchAll({ type: 'window' });
      for (const client of clients) client.postMessage({ type: syncEvent, sent });
    })());
  }
});
