import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * TradingView Alert Webhook
 *
 * URL to paste in TradingView → Create Alert → Notifications → Webhook URL:
 *   https://YOUR_DOMAIN/api/tradingview-webhook
 *
 * Prerequisites on TradingView:
 *   1. Enable 2FA (Profile → Security)
 *   2. Paid plan required for webhooks
 *   3. Alert message can be plain text or JSON
 *
 * Example alert message (JSON):
 * {
 *   "secret": "optional-shared-secret",
 *   "ticker": "{{ticker}}",
 *   "action": "buy",
 *   "price": "{{close}}",
 *   "time": "{{timenow}}",
 *   "interval": "{{interval}}",
 *   "message": "ReadyPips BUY"
 * }
 */

// In-memory ring buffer of last alerts (survives until serverless instance recycles)
const recentAlerts: Array<{
  at: string;
  payload: unknown;
  contentType: string | null;
}> = [];
const MAX_RECENT = 50;

function pushAlert(payload: unknown, contentType: string | null) {
  recentAlerts.unshift({
    at: new Date().toISOString(),
    payload,
    contentType,
  });
  if (recentAlerts.length > MAX_RECENT) recentAlerts.length = MAX_RECENT;
}

function ok(extra: Record<string, unknown> = {}) {
  return NextResponse.json(
    {
      success: true,
      status: "ok",
      message: "Webhook received successfully",
      service: "readypips-tradingview",
      timestamp: new Date().toISOString(),
      ...extra,
    },
    { status: 200 }
  );
}

export async function GET() {
  return NextResponse.json(
    {
      success: true,
      status: "ok",
      message: "TradingView webhook endpoint is healthy",
      service: "readypips-tradingview",
      path: "/api/tradingview-webhook",
      method: "POST",
      recentCount: recentAlerts.length,
      recent: recentAlerts.slice(0, 10),
      timestamp: new Date().toISOString(),
      setup: {
        step1: "Enable 2FA on TradingView (Profile → Security)",
        step2: "Open chart with indicator → Alt+A (Option+A on Mac)",
        step3:
          "Notifications tab → check Webhook URL → paste this endpoint URL",
        step4: "Create alert → verify Log tab shows HTTP 200",
      },
    },
    { status: 200 }
  );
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
        // TradingView often sends plain text alert messages
        payload = { text: raw };
      }
    }
  } catch {
    payload = null;
  }

  // Optional shared secret (set TRADINGVIEW_WEBHOOK_SECRET in env)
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
      // Still return 200 quickly if you prefer TV not to retry — here we reject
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

  pushAlert(payload, contentType);
  console.log("[TradingView webhook]", JSON.stringify(payload)?.slice(0, 500));

  // Respond fast — TradingView expects HTTP 200
  return ok({
    received: payload,
    bytes: raw.length,
  });
}

// Some clients probe with OPTIONS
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
