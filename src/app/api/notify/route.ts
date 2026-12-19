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

    if (!rawSubscriptions || typeof rawSubscriptions !== "object") {
      return NextResponse.json({ sent: 0, failed: 0, removed: 0 });
    }

    const entries = Object.entries(rawSubscriptions).filter(
      (entry): entry is [string, PushSubscription] =>
        isValidPushSubscription(entry[1]),
    );

    if (entries.length === 0) {
      return NextResponse.json({ sent: 0, failed: 0, removed: 0 });
    }

    const webpush = getConfiguredWebPush();
    const payload = JSON.stringify({ title, body: messageBody, url, tag });

    const results = await Promise.allSettled(
      entries.map(async ([key, subscription]) => {
        try {
          await webpush.sendNotification(subscription, payload, {
            TTL: 300,
            urgency: "high",
          });
          return { key, status: "sent" as const };
        } catch (error) {
          const statusCode = getPushErrorStatusCode(error);
          if (statusCode === 404 || statusCode === 410) {
            await fetch(getSubscriptionNodeUrl(key), {
              method: "DELETE",
              cache: "no-store",
            }).catch(() => undefined);
            return { key, status: "removed" as const };
          }
          throw error;
        }
      }),
    );

    let sent = 0;
    let failed = 0;
    let removed = 0;

    for (const result of results) {
      if (result.status === "fulfilled") {
        if (result.value.status === "sent") {
          sent += 1;
        } else {
          removed += 1;
        }
      } else {
        failed += 1;
      }
    }

    return NextResponse.json({ sent, failed, removed });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal mengirim notifikasi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
