import { initializeApp, getApps } from "firebase/app";
import { getMessaging, getToken, isSupported, onMessage } from "firebase/messaging";
import notificationService from "./notification.service";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "",
};

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY || "";

export const isFirebaseWebConfigured = () =>
  Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.projectId &&
      firebaseConfig.messagingSenderId &&
      firebaseConfig.appId &&
      VAPID_KEY
  );

function getFirebaseAppInstance() {
  if (!isFirebaseWebConfigured()) return null;
  if (getApps().length > 0) return getApps()[0];
  return initializeApp(firebaseConfig);
}

export async function requestAndRegisterFcmToken() {
  if (typeof window === "undefined" || !("Notification" in window)) {
    throw new Error("Browser notifications are not supported on this device.");
  }
  if (!isFirebaseWebConfigured()) {
    throw new Error(
      "Firebase Web Messaging credentials (VITE_FIREBASE_*) are not configured."
    );
  }
  const supported = await isSupported();
  if (!supported) {
    throw new Error("Firebase Messaging is not supported in this browser.");
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    throw new Error("Notification permission was not granted.");
  }

  const app = getFirebaseAppInstance();
  const messaging = getMessaging(app);

  let registration;
  if ("serviceWorker" in navigator) {
    const qs = new URLSearchParams({
      apiKey: firebaseConfig.apiKey,
      projectId: firebaseConfig.projectId,
      messagingSenderId: firebaseConfig.messagingSenderId,
      appId: firebaseConfig.appId,
    }).toString();
    registration = await navigator.serviceWorker.register(
      `/firebase-messaging-sw.js?${qs}`
    );
  }

  const token = await getToken(messaging, {
    vapidKey: VAPID_KEY,
    serviceWorkerRegistration: registration,
  });

  if (!token) {
    throw new Error("Failed to obtain FCM registration token.");
  }

  await notificationService.registerFcmToken({
    token,
    platform: "WEB",
    deviceLabel: navigator.userAgent?.slice(0, 60) || "Web Browser",
  });

  return token;
}

export async function subscribeForegroundFcm(callback) {
  if (!isFirebaseWebConfigured()) return () => {};
  const supported = await isSupported().catch(() => false);
  if (!supported) return () => {};
  const app = getFirebaseAppInstance();
  if (!app) return () => {};
  const messaging = getMessaging(app);
  return onMessage(messaging, callback);
}
