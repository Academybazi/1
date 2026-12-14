/* Academy Web Push Service Worker
 * Scope: https://academybazi.github.io/1/
 * No cache interception is enabled; existing site behavior remains unchanged.
 */
"use strict";

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (_) {
    payload = { body: event.data ? event.data.text() : "" };
  }

  const title = String(payload.title || "آکادمی مسابقات و دانایی").slice(0, 120);
  const options = {
    body: String(payload.body || payload.message || "پیام جدیدی در آکادمی داری.").slice(0, 500),
    tag: String(payload.tag || "academy-notification").slice(0, 100),
    renotify: Boolean(payload.renotify),
    data: {
      url: payload.url || "/1/",
      notificationId: payload.notification_id || null
    }
  };

  if (Array.isArray(payload.actions)) {
    options.actions = payload.actions.slice(0, 2).map((action) => ({
      action: String(action.action || "").slice(0, 40),
      title: String(action.title || "").slice(0, 40)
    }));
  }

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const requested = event.notification?.data?.url || "/1/";
  let target;
  try {
    target = new URL(requested, self.location.origin);
  } catch (_) {
    target = new URL("/1/", self.location.origin);
  }

  // Notifications may only navigate within this academy origin and /1/ app.
  if (target.origin !== self.location.origin || !target.pathname.startsWith("/1/")) {
    target = new URL("/1/", self.location.origin);
  }

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if (new URL(client.url).origin === self.location.origin &&
          new URL(client.url).pathname.startsWith("/1/")) {
        await client.navigate(target.href);
        return client.focus();
      }
    }
    return self.clients.openWindow(target.href);
  })());
});

self.addEventListener("pushsubscriptionchange", (event) => {
  // Re-subscription is intentionally handled by the page after the next signed-in visit.
  // This avoids storing or sending credentials from the service worker.
  event.waitUntil(Promise.resolve());
});
