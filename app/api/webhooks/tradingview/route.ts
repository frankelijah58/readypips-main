import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Alias of /api/tradingview-webhook
 * URL: https://readypips.com/api/webhooks/tradingview
 */
export async function GET() {
  const base = process.env.NEXT_PUBLIC_APP_URL || "https://readypips.com";
  try {
    const res = await fetch(`${base}/api/tradingview-webhook`, {
      cache: "no-store",
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      {
        success: true,
        status: "ok",
        message: "TradingView webhook alias is healthy",
        path: "/api/webhooks/tradingview",
        primary: "/api/tradingview-webhook",
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  }
}

export async function POST(req: NextRequest) {
  const contentType = req.headers.get("content-type");
  let payload: unknown = null;
  let raw = "";

  try {
    raw = await req.text();
    if (raw) {
      try {
        payload = JSON.parse(raw);
      } catch {
        payload = { text: raw };
      }
    }
  } catch {
    payload = null;
  }

  const expected = process.env.TRADINGVIEW_WEBHOOK_SECRET;
  if (expected) {
    const provided =
      req.headers.get("x-webhook-secret") ||
      (payload &&
      typeof payload === "object" &&
      payload !== null &&
      "secret" in payload
        ? String((payload as { secret?: string }).secret || "")
        : "");
    if (provided !== expected) {
      return NextResponse.json(
        {
          success: false,
          status: "unauthorized",
          message: "Invalid webhook secret",
        },
        { status: 401 }
      );
    }
  }

  console.log(
    "[TradingView webhook alias]",
    JSON.stringify(payload)?.slice(0, 500)
  );

  return NextResponse.json(
    {
      success: true,
      status: "ok",
      message: "Webhook received successfully",
      service: "readypips-tradingview",
      received: payload,
      bytes: raw.length,
      contentType,
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      Allow: "GET, POST, OPTIONS",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, x-webhook-secret",
    },
  });
}
