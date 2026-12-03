import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Visitor } from "@/models/Visitor";
import { VisitSession } from "@/models/VisitSession";
import { EmailLog } from "@/models/EmailLog";
import { getAdminFromCookies } from "@/lib/auth";

export async function GET() {
  try {
    const admin = await getAdminFromCookies();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const visitors = await Visitor.find().sort({ lastSeenAt: -1 }).lean();

    const enriched = await Promise.all(
      visitors.map(async (v) => {
        const lastSession = await VisitSession.findOne({ visitorId: v._id })
          .sort({ startedAt: -1 })
          .lean();
        const lastEmail = await EmailLog.findOne({ visitorId: v._id })
          .sort({ createdAt: -1 })
          .lean();

        let lastSessionDurationSec = 0;
        if (lastSession) {
          const endTime = lastSession.endedAt
            ? new Date(lastSession.endedAt).getTime()
            : new Date(lastSession.lastActivityAt).getTime();
          lastSessionDurationSec = Math.max(
            0,
            Math.round(
              (endTime - new Date(lastSession.startedAt).getTime()) / 1000
            )
          );
        }

        return {
          ...v,
          _id: String(v._id),
          lastSessionDurationSec,
          lastEmailStatus: lastEmail?.status || "pending",
        };
      })
    );

    return NextResponse.json({ items: enriched });
  } catch (error) {
    console.error("GET /api/visitors error:", error);
    return NextResponse.json(
      { error: "Failed to load visitors" },
      { status: 500 }
    );
  }
}
