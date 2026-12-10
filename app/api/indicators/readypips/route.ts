import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { getDatabase } from "@/lib/mongodb";

/**
 * Serves ReadyPips / Janestradescom Pine Script strategy.
 * Prefers admin-saved MongoDB copy, falls back to public file.
 */
export async function GET() {
  try {
    let source = "";
    let from: "mongodb" | "file" = "file";
    let name = "Janestradescom";
    let version = "6";
    let enabled = true;

    try {
      const db = await getDatabase();
      const doc = await db
        .collection("pine_scripts")
        .findOne({ id: "readypips-v6" });
      if (doc?.source) {
        source = String(doc.source);
        from = "mongodb";
        name = String(doc.name || name);
        version = String(doc.version || version);
        enabled = doc.enabled !== false;
      }
    } catch {
      /* fall through to file */
    }

    if (!source) {
      const filePath = path.join(
        process.cwd(),
        "public",
        "indicators",
        "readypips-strategy.pine"
      );
      source = await readFile(filePath, "utf8");
    }

    return NextResponse.json(
      {
        success: true,
        status: "ok",
        name,
        shorttitle: "RP v6",
        version,
        pineVersion: "5",
        type: "strategy",
        overlay: true,
        worksOnAnyPair: true,
        enabled,
        sourceFrom: from,
        note: "Ready to run in TradingView Pine Editor. Uses syminfo.tickerid — any Forex, Gold, Crypto, or Index chart.",
        source,
        publicUrl: "/indicators/readypips-strategy.pine",
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, max-age=30",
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
