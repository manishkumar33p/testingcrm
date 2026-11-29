
// const CACHE_NAME = 'niss-crm-v1';

// self.addEventListener('install', (event) => {
//   self.skipWaiting();
// });

// self.addEventListener('activate', (event) => {
//   event.waitUntil(
//     (async () => {
//       const keys = await caches.keys();

//       await Promise.all(
//         keys
//           .filter((key) => key !== CACHE_NAME)
//           .map((key) => caches.delete(key))
//       );

//       await self.clients.claim();
//     })()
//   );
// });

// Temporary Service Worker Disabled
self.addEventListener('install', (event) => {
  self.skipWaiting();
});
