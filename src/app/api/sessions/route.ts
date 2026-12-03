import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { VisitSession } from "@/models/VisitSession";
import { getAdminFromCookies } from "@/lib/auth";
import { processInactiveSessions } from "@/lib/session-manager";

export async function GET() {
  try {
    const admin = await getAdminFromCookies();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    // Run inactivity check so admin always sees up-to-date session states
    await processInactiveSessions().catch(() => null);

    const sessions = await VisitSession.find()
      .populate("visitorId", "name email")
      .sort({ startedAt: -1 })
      .limit(100)
      .lean();

    const items = sessions.map((s) => {
      const end = s.endedAt
        ? new Date(s.endedAt).getTime()
        : new Date(s.lastActivityAt).getTime();
      const durationSec = Math.max(
        0,
        Math.round((end - new Date(s.startedAt).getTime()) / 1000)
      );
      return {
        ...s,
        _id: String(s._id),
        durationSec,
      };
    });

    return NextResponse.json({ items });
  } catch (error) {
    console.error("GET /api/sessions error:", error);
    return NextResponse.json(
      { error: "Failed to load sessions" },
      { status: 500 }
    );
  }
}
