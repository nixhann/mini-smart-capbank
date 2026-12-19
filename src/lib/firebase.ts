import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getDatabase, type Database } from "firebase/database";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const requiredEntries: ReadonlyArray<[string, string | undefined]> = [
  ["NEXT_PUBLIC_FIREBASE_API_KEY", firebaseConfig.apiKey],
  ["NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN", firebaseConfig.authDomain],
  ["NEXT_PUBLIC_FIREBASE_DATABASE_URL", firebaseConfig.databaseURL],
  ["NEXT_PUBLIC_FIREBASE_PROJECT_ID", firebaseConfig.projectId],
  ["NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET", firebaseConfig.storageBucket],
  ["NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID", firebaseConfig.messagingSenderId],
  ["NEXT_PUBLIC_FIREBASE_APP_ID", firebaseConfig.appId],
];

export const missingFirebaseEnvVars: string[] = requiredEntries
  .filter(([, value]) => !value || value.trim().length === 0)
  .map(([key]) => key);

export const isFirebaseConfigured: boolean =
  Boolean(firebaseConfig.databaseURL && firebaseConfig.apiKey && firebaseConfig.projectId);

export const RTDB_PATHS = {
  realtime: "/capacitor_bank/realtime",
  history: "/capacitor_bank/history",
  control: "/capacitor_bank/control",
} as const;

let cachedApp: FirebaseApp | null = null;
let cachedDb: Database | null = null;

export function getRealtimeDb(): Database | null {
  if (typeof window === "undefined") {
    return null;
  }

  if (!isFirebaseConfigured) {
    return null;
  }

  try {
    if (!cachedApp) {
      cachedApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    }
    if (!cachedDb) {
      cachedDb = getDatabase(cachedApp);
    }
    return cachedDb;
  } catch (error) {
    console.error("Gagal menginisialisasi Firebase Realtime Database:", error);
    return null;
  }
}
