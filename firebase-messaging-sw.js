// Firebase Cloud Messaging background handler.
// This file must live at the site root (same level as index.html) and be named exactly this.
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

// Same config as index.html — kept in sync manually since service workers
// can't import from the page.
firebase.initializeApp({
  apiKey: "AIzaSyCDdJFH1bkJzooSpz4h4RMzXzXXfE1aaB8",
  authDomain: "habit-tracker-a28b1.firebaseapp.com",
  projectId: "habit-tracker-a28b1",
  storageBucket: "habit-tracker-a28b1.firebasestorage.app",
  messagingSenderId: "347456719462",
  appId: "1:347456719462:web:962929a650c65079413ba7",
  measurementId: "G-6F9V2QRQPH"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = (payload.notification && payload.notification.title) || 'Starbound';
  const body = (payload.notification && payload.notification.body) || "Don't lose your streak tonight.";
  self.registration.showNotification(title, {
    body,
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    data: { url: './index.html' }
  });
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow('./index.html');
    })
  );
});
