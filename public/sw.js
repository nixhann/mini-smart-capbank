// Service Worker ringan untuk PWA & Web Push "Mini Smart CapBank"
// Tanpa cache agresif agar data monitoring & kontrol selalu segar.

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  event.respondWith(fetch(event.request));
});

self.addEventListener("push", (event) => {
  let title = "Mini Smart CapBank";
  let body = "Ada pembaruan status dari perangkat CapBank.";
  let url = "/";
  let tag = "capbank-alert";

  if (event.data) {
    try {
      const data = event.data.json();
      if (data && typeof data === "object") {
        if (typeof data.title === "string" && data.title.trim()) {
          title = data.title.trim();
        }
        if (typeof data.body === "string" && data.body.trim()) {
          body = data.body.trim();
        }
        if (typeof data.url === "string" && data.url.trim()) {
          url = data.url.trim();
        }
        if (typeof data.tag === "string" && data.tag.trim()) {
          tag = data.tag.trim();
        }
      }
    } catch {
      const fallbackText = event.data.text();
      if (fallbackText && fallbackText.trim()) {
        body = fallbackText.trim();
      }
    }
  }

  // Wajib selalu menampilkan notifikasi saat event push masuk agar izin iOS tidak dicabut.
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: tag || "capbank-alert",
      renotify: true,
      data: { url: url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl =
    (event.notification &&
      event.notification.data &&
      typeof event.notification.data.url === "string" &&
      event.notification.data.url) ||
    "/";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ("focus" in client) {
            if ("navigate" in client && targetUrl) {
              return client.navigate(targetUrl).then(() => client.focus()).catch(() => client.focus());
            }
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      }),
  );
});
