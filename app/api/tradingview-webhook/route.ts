import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * TradingView Alert Webhook
 *
 * URL: https://www.readypips.com/api/tradingview-webhook
 *
 * Alerts are stored in MongoDB (collection: tradingview_alerts)
 * so GET /recent works across serverless instances.
 */

const COLLECTION = "tradingview_alerts";
const MAX_STORED = 200;

async function saveAlert(doc: {
  at: Date;
  payload: unknown;
  contentType: string | null;
  rawPreview: string;
}) {
  try {
    const db = await getDatabase();
    const col = db.collection(COLLECTION);
    await col.insertOne(doc);
    // Keep collection small
    const count = await col.countDocuments();
    if (count > MAX_STORED) {
      const extra = count - MAX_STORED;
      const old = await col
        .find({})
        .sort({ at: 1 })
        .limit(extra)
        .project({ _id: 1 })
        .toArray();
      if (old.length) {
        await col.deleteMany({ _id: { $in: old.map((o) => o._id) } });
      }
    }
    return true;
  } catch (e) {
    console.error("[TradingView webhook] persist failed", e);
    return false;
  }
}

async function listRecent(limit = 20) {
  try {
    const db = await getDatabase();
    const rows = await db
      .collection(COLLECTION)
      .find({})
      .sort({ at: -1 })
      .limit(limit)
      .toArray();
    return rows.map((r) => ({
      id: String(r._id),
      at: r.at instanceof Date ? r.at.toISOString() : r.at,
      payload: r.payload,
      contentType: r.contentType ?? null,
    }));
  } catch (e) {
    console.error("[TradingView webhook] list failed", e);
    return [];
  }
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
  const recent = await listRecent(20);
  return NextResponse.json(
    {
      success: true,
      status: "ok",
      message: "TradingView webhook endpoint is healthy",
      service: "readypips-tradingview",
      path: "/api/tradingview-webhook",
      method: "POST",
      storage: "mongodb",
      recentCount: recent.length,
      recent,
      timestamp: new Date().toISOString(),
      setup: {
        step1: "Enable 2FA on TradingView (Profile → Security)",
        step2: "Open chart with indicator → Alt+A (Option+A on Mac)",
        step3:
          "Notifications tab → check Webhook URL → paste https://www.readypips.com/api/tradingview-webhook",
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

  const saved = await saveAlert({
    at: new Date(),
    payload,
    contentType,
    rawPreview: raw.slice(0, 2000),
  });

  console.log(
    "[TradingView webhook]",
    saved ? "saved" : "not-saved",
    JSON.stringify(payload)?.slice(0, 500)
  );

  return ok({
    received: payload,
    bytes: raw.length,
    saved,
  });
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
