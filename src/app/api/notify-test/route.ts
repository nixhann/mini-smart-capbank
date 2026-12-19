export const runtime = "nodejs";

import { NextResponse } from "next/server";
import {
  getConfiguredWebPush,
  getPushErrorStatusCode,
  isValidPushSubscription,
} from "@/lib/webPush";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      subscription?: unknown;
    } | null;

    if (!body || !isValidPushSubscription(body.subscription)) {
      return NextResponse.json(
        { error: "Subscription tidak valid. Wajib memiliki endpoint dan keys." },
        { status: 400 },
      );
    }

    const webpush = getConfiguredWebPush();
    const payload = JSON.stringify({
      title: "Mini Smart CapBank",
      body: "Notifikasi berhasil aktif di perangkat ini.",
      url: "/",
      tag: "capbank-test",
    });

    await webpush.sendNotification(body.subscription, payload, {
      TTL: 60,
      urgency: "high",
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    const statusCode = getPushErrorStatusCode(error);
    const message =
      error instanceof Error ? error.message : "Gagal mengirim notifikasi tes.";
    return NextResponse.json(
      { error: message, statusCode },
      { status: statusCode === 404 || statusCode === 410 ? 410 : 500 },
    );
  }
}
