const STALE_CACHE_NAMES = [
  "static-video-assets",
  "static-audio-assets",
  "cross-origin",
  "start-url",
  "pages",
  "others",
  "next-data",
];

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      ...STALE_CACHE_NAMES.map((name) => caches.delete(name)),
      self.clients.claim(),
    ])
  );
});

self.addEventListener("push", (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload = { body: event.data.text() };
    }
  }

  const title = payload.title || "Kala";
  const body = payload.body || "Ada pembaruan penting dari pasanganmu.";
  const icon = payload.icon || "/icons/icon-192x192.png";
  const url = payload.url || "/";
  const tag = payload.tag || "kala-notif";

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon,
      badge: "/icons/icon-192x192.png",
      tag,
      renotify: true,
      vibrate: [180, 80, 180],
      data: { url },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (clientsList) => {
      for (const client of clientsList) {
        if ("focus" in client) {
          try {
            if ("navigate" in client && typeof client.navigate === "function") {
              await client.navigate(targetUrl);
            }
          } catch {
            // ignore navigation errors on unfocused/foreign clients
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
