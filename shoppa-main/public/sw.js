 
const CACHE_NAME = "shoppa-v1";

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Receive and display push notifications
self.addEventListener("push", (event) => {
  let data = {
    title: "SHOPPA Notification",
    body: "You have a new update.",
    url: "/admin"
  };

  if (event.data) {
    try {
      data = { ...data, ...event.data.json() };
    } catch (error) {
      data.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/shoppa-icon-192.png",
      badge: "/shoppa-icon-192.png",
      data: {
        url: data.url || "/admin"
      }
    })
  );
});

// Open SHOPPA when notification is clicked
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const url = event.notification.data?.url || "/admin";

  event.waitUntil(
    self.clients.matchAll({
      type: "window",
      includeUncontrolled: true
    }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          client.navigate(url);
          return client.focus();
        }
      }

      return self.clients.openWindow(url);
    })
  );
});

// Keep existing network behaviour
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    fetch(event.request).catch(() => {
      return new Response(
        "SHOPPA is currently offline. Please check your internet connection.",
        {
          headers: { "Content-Type": "text/plain" }
        }
      );
    })
  );
});
