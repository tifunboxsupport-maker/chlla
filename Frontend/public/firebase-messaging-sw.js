/* eslint-disable no-undef */
// Firebase Cloud Messaging Service Worker for background web push notifications.
// Configure query params or replace firebaseConfig with your Firebase Web App credentials.
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");

const params = new URL(self.location.href).searchParams;
const apiKey = params.get("apiKey");
const projectId = params.get("projectId");
const messagingSenderId = params.get("messagingSenderId");
const appId = params.get("appId");

if (apiKey && projectId && messagingSenderId && appId) {
  firebase.initializeApp({
    apiKey,
    projectId,
    messagingSenderId,
    appId,
  });

  const messaging = firebase.messaging();
  messaging.onBackgroundMessage((payload) => {
    const title = payload?.notification?.title || "VoyaRide Notification";
    const options = {
      body: payload?.notification?.body || "",
      data: payload?.data || {},
    };
    self.registration.showNotification(title, options);
  });
}
