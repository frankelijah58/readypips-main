import { NextRequest, NextResponse } from "next/server";

/**
 * Test webhook endpoint.
 * GET  -> health-style OK
 * POST -> echoes payload with success: true
 */
export async function GET() {
  return NextResponse.json(
    {
      success: true,
      status: "ok",
      message: "Webhook test endpoint is healthy",
      service: "readypips",
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}

export async function POST(req: NextRequest) {
  let body: unknown = null;

  try {
    const text = await req.text();
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }

  return NextResponse.json(
    {
      success: true,
      status: "ok",
      message: "Webhook received successfully",
      received: body,
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
