import { NextRequest, NextResponse } from "next/server";
import { readFile, writeFile, mkdir } from "fs/promises";
import path from "path";
import jwt from "jsonwebtoken";
import { getDatabase } from "@/lib/mongodb";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const COLLECTION = "pine_scripts";
const SCRIPT_ID = "readypips-v6";
const PINE_REL = path.join("public", "indicators", "readypips-strategy.pine");

function getToken(req: NextRequest) {
  const auth = req.headers.get("authorization") || "";
  if (auth.startsWith("Bearer ")) return auth.slice(7);
  return null;
}

async function requireAdmin(req: NextRequest) {
  const token = getToken(req);
  if (!token) return { error: "Unauthorized", status: 401 as const };

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) return { error: "Server misconfigured", status: 500 as const };

    const decoded = jwt.verify(token, secret) as {
      userId?: string;
      id?: string;
      role?: string;
      isAdmin?: boolean;
    };

    const userId = decoded.userId || decoded.id;
    if (!userId) return { error: "Unauthorized", status: 401 as const };

    const db = await getDatabase();
    const user = await db.collection("users").findOne({
      $or: [{ _id: userId as any }, { email: (decoded as any).email }],
    });

    // Also try ObjectId if string
    let dbUser = user;
    if (!dbUser) {
      try {
        const { ObjectId } = await import("mongodb");
        if (ObjectId.isValid(userId)) {
          dbUser = await db.collection("users").findOne({ _id: new ObjectId(userId) });
        }
      } catch {
        /* ignore */
      }
    }

    const role = String(dbUser?.role || decoded.role || "");
    const isAdmin =
      dbUser?.isAdmin === true ||
      decoded.isAdmin === true ||
      role === "admin" ||
      role === "super_admin" ||
      role === "moderator";

    if (!isAdmin) return { error: "Admin only", status: 403 as const };

    return { user: dbUser || decoded };
  } catch {
    return { error: "Unauthorized", status: 401 as const };
  }
}

async function loadSourceFromDisk(): Promise<string> {
  const filePath = path.join(process.cwd(), PINE_REL);
  return readFile(filePath, "utf8");
}

export async function GET(req: NextRequest) {
  const gate = await requireAdmin(req);
  if ("error" in gate && gate.error) {
    return NextResponse.json(
      { success: false, message: gate.error },
      { status: gate.status }
    );
  }

  try {
    const db = await getDatabase();
    const doc = await db.collection(COLLECTION).findOne({ id: SCRIPT_ID });

    let source = doc?.source as string | undefined;
    if (!source) {
      source = await loadSourceFromDisk();
    }

    return NextResponse.json({
      success: true,
      id: SCRIPT_ID,
      name: doc?.name || "Janestradescom / ReadyPips v6",
      version: doc?.version || "6",
      pineVersion: "5",
      source,
      updatedAt: doc?.updatedAt || null,
      updatedBy: doc?.updatedBy || null,
      enabled: doc?.enabled !== false,
    });
  } catch (e: any) {
    console.error("[admin/pine GET]", e);
    return NextResponse.json(
      { success: false, message: e?.message || "Failed to load" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  const gate = await requireAdmin(req);
  if ("error" in gate && gate.error) {
    return NextResponse.json(
      { success: false, message: gate.error },
      { status: gate.status }
    );
  }

  try {
    const body = await req.json();
    const source = String(body?.source || "");
    if (!source.trim()) {
      return NextResponse.json(
        { success: false, message: "source is required" },
        { status: 400 }
      );
    }
    if (source.length > 500_000) {
      return NextResponse.json(
        { success: false, message: "source too large" },
        { status: 400 }
      );
    }

    const enabled = body?.enabled !== false;
    const name = String(body?.name || "Janestradescom / ReadyPips v6");
    const version = String(body?.version || "6");
    const now = new Date();

    const db = await getDatabase();
    await db.collection(COLLECTION).updateOne(
      { id: SCRIPT_ID },
      {
        $set: {
          id: SCRIPT_ID,
          name,
          version,
          source,
          enabled,
          updatedAt: now,
          updatedBy:
            (gate as any).user?.email ||
            (gate as any).user?.userId ||
            "admin",
        },
      },
      { upsert: true }
    );

    // Mirror to public file so /api/indicators/readypips stays in sync
    try {
      const dir = path.join(process.cwd(), "public", "indicators");
      await mkdir(dir, { recursive: true });
      await writeFile(path.join(dir, "readypips-strategy.pine"), source, "utf8");
    } catch (fileErr) {
      console.warn("[admin/pine] file write skipped (read-only FS?)", fileErr);
    }

    return NextResponse.json({
      success: true,
      message: "Pine script saved",
      id: SCRIPT_ID,
      updatedAt: now.toISOString(),
      enabled,
    });
  } catch (e: any) {
    console.error("[admin/pine PUT]", e);
    return NextResponse.json(
      { success: false, message: e?.message || "Failed to save" },
      { status: 500 }
    );
  }
}
