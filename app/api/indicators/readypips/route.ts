import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

/**
 * Serves ReadyPips / Janestradescom Pine Script strategy v6.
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
        name: "Janestradescom",
        shorttitle: "RP v6",
        version: "6",
        pineVersion: "5",
        type: "strategy",
        overlay: true,
        worksOnAnyPair: true,
        note: "Ready to run in TradingView Pine Editor. Uses syminfo.tickerid — any Forex, Gold, Crypto, or Index chart.",
        source,
        publicUrl: "/indicators/readypips-strategy.pine",
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, max-age=60",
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
