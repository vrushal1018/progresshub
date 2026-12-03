import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { VisitSession } from "@/models/VisitSession";
import { getVisitorFromCookies } from "@/lib/auth";
import { sessionExitSchema } from "@/lib/validation";
import { endSessionAndNotify } from "@/lib/session-manager";

export async function POST(request: NextRequest) {
  try {
    const visitorAuth = await getVisitorFromCookies();
    if (!visitorAuth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // sendBeacon may send text/plain or application/json
    const rawText = await request.text();
    let parsedJson: unknown = {};
    try {
      parsedJson = JSON.parse(rawText);
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const parsed = sessionExitSchema.safeParse(parsedJson);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    await connectDB();

    // Ensure session belongs to this visitor
    const session = await VisitSession.findOne({
      _id: parsed.data.sessionId,
      visitorId: visitorAuth.visitorId,
    }).select("_id");

    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    const result = await endSessionAndNotify(
      String(session._id),
      parsed.data.reason || "browser_exit"
    );

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error("POST /api/sessions/exit error:", error);
    return NextResponse.json(
      { error: "Failed to close session" },
      { status: 500 }
    );
  }
}
