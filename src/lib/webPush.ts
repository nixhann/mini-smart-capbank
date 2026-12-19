import crypto from "crypto";
import * as webpush from "web-push";
import type { PushSubscription } from "web-push";

export const PUSH_SUBSCRIPTIONS_PATH = "/capacitor_bank/push_subscriptions";

let isVapidConfigured = false;

export function getConfiguredWebPush() {
  const subject = process.env.VAPID_SUBJECT?.trim();
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();

  if (!subject || !publicKey || !privateKey) {
    throw new Error(
      "Konfigurasi VAPID belum lengkap (VAPID_SUBJECT, NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY).",
    );
  }

  if (!isVapidConfigured) {
    webpush.setVapidDetails(subject, publicKey, privateKey);
    isVapidConfigured = true;
  }

  return webpush;
}

export function getFirebaseDatabaseUrl(): string {
  const rawUrl = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL?.trim();
  if (!rawUrl) {
    throw new Error(
      "NEXT_PUBLIC_FIREBASE_DATABASE_URL belum diatur di environment variable.",
    );
  }
  return rawUrl.replace(/\/+$/, "");
}

export function hashSubscriptionEndpoint(endpoint: string): string {
  return crypto.createHash("sha256").update(endpoint).digest("hex");
}

export function isValidPushSubscription(value: unknown): value is PushSubscription {
  if (!value || typeof value !== "object") {
    return false;
  }
  const sub = value as Record<string, unknown>;
  if (typeof sub.endpoint !== "string" || !sub.endpoint.trim()) {
    return false;
  }
  if (!sub.keys || typeof sub.keys !== "object") {
    return false;
  }
  const keys = sub.keys as Record<string, unknown>;
  return (
    typeof keys.p256dh === "string" &&
    keys.p256dh.trim().length > 0 &&
    typeof keys.auth === "string" &&
    keys.auth.trim().length > 0
  );
}

export function getSubscriptionNodeUrl(endpointHash: string): string {
  const dbUrl = getFirebaseDatabaseUrl();
  return `${dbUrl}${PUSH_SUBSCRIPTIONS_PATH}/${endpointHash}.json`;
}

export function getAllSubscriptionsNodeUrl(): string {
  const dbUrl = getFirebaseDatabaseUrl();
  return `${dbUrl}${PUSH_SUBSCRIPTIONS_PATH}.json`;
}

export function getPushErrorStatusCode(error: unknown): number | null {
  if (error && typeof error === "object" && "statusCode" in error) {
    const code = (error as { statusCode?: unknown }).statusCode;
    return typeof code === "number" ? code : null;
  }
  return null;
}
