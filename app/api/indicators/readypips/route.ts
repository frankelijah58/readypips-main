import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

/**
 * Serves the READYPIPS.COM Pine Script strategy.
 * Works on any market pair via syminfo.tickerid on TradingView.
 */
export async function GET() {
  try {
    const filePath = path.join(
      process.cwd(),
      "public",
      "indicators",
      "readypips-strategy.pine"
    );
    const source = await readFile(filePath, "utf8");

    return NextResponse.json(
      {
        success: true,
        status: "ok",
        name: "READYPIPS.COM",
        version: "5",
        type: "strategy",
        overlay: true,
        worksOnAnyPair: true,
        note: "Uses syminfo.tickerid — apply on any Forex, Gold, Crypto, or Index chart in TradingView.",
        source,
        publicUrl: "/indicators/readypips-strategy.pine",
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, max-age=300",
        },
      }
    );
  } catch (error) {
    console.error("Indicator load error:", error);
    return NextResponse.json(
      {
        success: false,
        status: "error",
        message: "Could not load indicator source",
      },
      { status: 500 }
    );
  }
}
