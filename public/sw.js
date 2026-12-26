// SmartAgri Service Worker — handles Web Push notifications
self.addEventListener('push', (event) => {
  if (!event.data) return;
  let data = {};
  try { data = event.data.json(); } catch { data = { title: 'SmartAgri', body: event.data.text() }; }

  event.waitUntil(
    self.registration.showNotification(data.title || 'SmartAgri', {
      body:  data.body  || '',
      icon:  data.icon  || '/icon.png',
      badge: '/icon.png',
      vibrate: [200, 100, 200],
      data:  { url: self.location.origin },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow(event.notification.data?.url || '/'));
});
