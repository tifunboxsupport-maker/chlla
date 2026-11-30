import fs from "node:fs";
import admin from "firebase-admin";
import { env } from "./env.js";

let initialized = false;
let messagingInstance = null;

export const isFirebaseConfigured = () =>
  Boolean(
    env.FIREBASE_SERVICE_ACCOUNT_PATH ||
      (env.FIREBASE_PROJECT_ID &&
        env.FIREBASE_CLIENT_EMAIL &&
        env.FIREBASE_PRIVATE_KEY)
  );

export const getFirebaseMessaging = () => {
  if (messagingInstance) return messagingInstance;
  if (!isFirebaseConfigured()) return null;

  if (!initialized && admin.apps.length === 0) {
    let credential = null;
    if (
      env.FIREBASE_SERVICE_ACCOUNT_PATH &&
      fs.existsSync(env.FIREBASE_SERVICE_ACCOUNT_PATH)
    ) {
      const raw = JSON.parse(
        fs.readFileSync(env.FIREBASE_SERVICE_ACCOUNT_PATH, "utf8")
      );
      credential = admin.credential.cert(raw);
    } else if (
      env.FIREBASE_PROJECT_ID &&
      env.FIREBASE_CLIENT_EMAIL &&
      env.FIREBASE_PRIVATE_KEY
    ) {
      credential = admin.credential.cert({
        projectId: env.FIREBASE_PROJECT_ID,
        clientEmail: env.FIREBASE_CLIENT_EMAIL,
        privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
      });
    }

    if (credential) {
      admin.initializeApp({ credential });
      initialized = true;
    }
  }

  if (admin.apps.length > 0) {
    messagingInstance = admin.messaging();
  }
  return messagingInstance;
};
