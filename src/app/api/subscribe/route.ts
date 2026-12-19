export const runtime = "nodejs";

import { NextResponse } from "next/server";
import {
  getSubscriptionNodeUrl,
  hashSubscriptionEndpoint,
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

    const subscription = body.subscription;
    const endpointHash = hashSubscriptionEndpoint(subscription.endpoint);
    const nodeUrl = getSubscriptionNodeUrl(endpointHash);

    const record = {
      endpoint: subscription.endpoint,
      expirationTime: subscription.expirationTime ?? null,
      keys: {
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
      },
      updatedAt: Date.now(),
    };

    const firebaseRes = await fetch(nodeUrl, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(record),
      cache: "no-store",
    });

    if (!firebaseRes.ok) {
      const detail = await firebaseRes.text().catch(() => "");
      return NextResponse.json(
        {
          error: `Gagal menyimpan subscription ke Firebase (${firebaseRes.status}).`,
          detail,
        },
        { status: 502 },
      );
    }

    return NextResponse.json({ ok: true, id: endpointHash });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Terjadi kesalahan server.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      endpoint?: unknown;
    } | null;

    if (
      !body ||
      typeof body.endpoint !== "string" ||
      body.endpoint.trim().length === 0
    ) {
      return NextResponse.json(
        { error: "Endpoint subscription wajib diisi." },
        { status: 400 },
      );
    }

    const endpointHash = hashSubscriptionEndpoint(body.endpoint.trim());
    const nodeUrl = getSubscriptionNodeUrl(endpointHash);

    const firebaseRes = await fetch(nodeUrl, {
      method: "DELETE",
      cache: "no-store",
    });

    if (!firebaseRes.ok) {
      const detail = await firebaseRes.text().catch(() => "");
      return NextResponse.json(
        {
          error: `Gagal menghapus subscription dari Firebase (${firebaseRes.status}).`,
          detail,
        },
        { status: 502 },
      );
    }

    return NextResponse.json({ ok: true, id: endpointHash });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Terjadi kesalahan server.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
