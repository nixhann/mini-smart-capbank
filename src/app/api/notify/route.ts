export const runtime = "nodejs";

import crypto from "crypto";
import { NextResponse } from "next/server";
import type { PushSubscription } from "web-push";
import {
  getAllSubscriptionsNodeUrl,
  getConfiguredWebPush,
  getPushErrorStatusCode,
  getSubscriptionNodeUrl,
  isValidPushSubscription,
} from "@/lib/webPush";

const SEND_TIMEOUT_MS = 6000;

interface NotifyErrorItem {
  key: string;
  statusCode: number | null;
  message: string;
}

interface NotifySummary {
  total: number;
  sent: number;
  failed: number;
  removed: number;
  errors: NotifyErrorItem[];
}

function isAuthorizedSecret(headerValue: string | null): boolean {
  const expected = process.env.NOTIFY_SECRET?.trim();
  if (!expected || !headerValue) {
    return false;
  }
  const actualBuf = Buffer.from(headerValue);
  const expectedBuf = Buffer.from(expected);
  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function isStrictHttpsSubscription(value: unknown): value is PushSubscription {
  if (!isValidPushSubscription(value)) {
    return false;
  }
  return value.endpoint.trim().startsWith("https://");
}

async function deleteSubscriptionNode(key: string): Promise<void> {
  await fetch(getSubscriptionNodeUrl(encodeURIComponent(key)), {
    method: "DELETE",
    cache: "no-store",
  }).catch((err: unknown) => {
    console.error("[notify] Gagal menghapus node subscription:", {
      key: key.slice(0, 8),
      error: err instanceof Error ? err.message : String(err),
    });
  });
}

async function sendWithTimeout(
  promise: Promise<unknown>,
  timeoutMs: number,
): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const timeoutError = new Error(`Timeout setelah ${timeoutMs} ms`);
      timeoutError.name = "TimeoutError";
      reject(timeoutError);
    }, timeoutMs);
  });

  // Hindari unhandled rejection jika push request gagal setelah timeout menang Promise.race.
  promise.catch(() => undefined);

  try {
    await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

export async function POST(request: Request) {
  const secretHeader = request.headers.get("x-notify-secret");
  if (!isAuthorizedSecret(secretHeader)) {
    return NextResponse.json(
      { error: "Unauthorized: x-notify-secret tidak valid." },
      { status: 401 },
    );
  }

  try {
    const rawBody = (await request.json().catch(() => null)) as {
      title?: unknown;
      body?: unknown;
      url?: unknown;
      tag?: unknown;
    } | null;

    const title =
      rawBody && typeof rawBody.title === "string" && rawBody.title.trim()
        ? rawBody.title.trim()
        : "Mini Smart CapBank";
    const messageBody =
      rawBody && typeof rawBody.body === "string" && rawBody.body.trim()
        ? rawBody.body.trim()
        : "Peringatan status perangkat CapBank.";
    const url =
      rawBody && typeof rawBody.url === "string" && rawBody.url.trim()
        ? rawBody.url.trim()
        : "/";
    const tag =
      rawBody && typeof rawBody.tag === "string" && rawBody.tag.trim()
        ? rawBody.tag.trim()
        : "capbank-alert";

    const listRes = await fetch(getAllSubscriptionsNodeUrl(), {
      method: "GET",
      cache: "no-store",
    });

    if (!listRes.ok) {
      return NextResponse.json(
        { error: `Gagal membaca daftar subscription (${listRes.status}).` },
        { status: 502 },
      );
    }

    const rawSubscriptions = (await listRes.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    const entries =
      rawSubscriptions && typeof rawSubscriptions === "object"
        ? Object.entries(rawSubscriptions)
        : [];

    if (entries.length === 0) {
      const emptySummary: NotifySummary = {
        total: 0,
        sent: 0,
        failed: 0,
        removed: 0,
        errors: [],
      };
      console.log("[notify] Ringkasan:", emptySummary);
      return NextResponse.json(emptySummary, { status: 200 });
    }

    const webpush = getConfiguredWebPush();
    const payload = JSON.stringify({ title, body: messageBody, url, tag });

    const settled = await Promise.allSettled(
      entries.map(async ([key, rawSub]) => {
        const shortKey = key.slice(0, 8);

        if (!isStrictHttpsSubscription(rawSub)) {
          await deleteSubscriptionNode(key);
          console.error("[notify] Subscription korup dihapus:", {
            key: shortKey,
          });
          return { outcome: "removed" as const };
        }

        try {
          const sendPromise = webpush.sendNotification(rawSub, payload, {
            TTL: 300,
            urgency: "high",
            timeout: SEND_TIMEOUT_MS,
          });

          await sendWithTimeout(sendPromise, SEND_TIMEOUT_MS);
          return { outcome: "sent" as const };
        } catch (error) {
          const statusCode = getPushErrorStatusCode(error);
          const message =
            error instanceof Error ? error.message : String(error);

          if (statusCode === 404 || statusCode === 410) {
            await deleteSubscriptionNode(key);
            return { outcome: "removed" as const };
          }

          const errorItem: NotifyErrorItem = {
            key: shortKey,
            statusCode,
            message,
          };
          console.error("[notify] Gagal kirim ke perangkat:", errorItem);
          return { outcome: "failed" as const, errorItem };
        }
      }),
    );

    let sent = 0;
    let failed = 0;
    let removed = 0;
    const errors: NotifyErrorItem[] = [];

    for (const result of settled) {
      if (result.status === "fulfilled") {
        if (result.value.outcome === "sent") {
          sent += 1;
        } else if (result.value.outcome === "removed") {
          removed += 1;
        } else {
          failed += 1;
          errors.push(result.value.errorItem);
        }
      } else {
        failed += 1;
        const reason = result.reason;
        const errorItem: NotifyErrorItem = {
          key: "unknown",
          statusCode: getPushErrorStatusCode(reason),
          message: reason instanceof Error ? reason.message : String(reason),
        };
        console.error("[notify] Uncaught promise error:", errorItem);
        errors.push(errorItem);
      }
    }

    const summary: NotifySummary = {
      total: entries.length,
      sent,
      failed,
      removed,
      errors,
    };

    console.log("[notify] Ringkasan:", summary);
    return NextResponse.json(summary, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal mengirim notifikasi.";
    console.error("[notify] Fatal error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
