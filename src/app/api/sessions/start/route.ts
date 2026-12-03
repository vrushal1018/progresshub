import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { VisitSession } from "@/models/VisitSession";
import { Visitor } from "@/models/Visitor";
import { getVisitorFromCookies } from "@/lib/auth";
import {
  INACTIVITY_THRESHOLD_MS,
  processInactiveSessions,
} from "@/lib/session-manager";

export async function POST() {
  try {
    const visitorAuth = await getVisitorFromCookies();
    if (!visitorAuth) {
      return NextResponse.json(
        { error: "Visitor registration required" },
        { status: 401 }
      );
    }

    await connectDB();

    // Opportunistically process any stale sessions in the background
    await processInactiveSessions().catch((err) =>
      console.error("Background inactivity check error:", err)
    );

    const visitor = await Visitor.findById(visitorAuth.visitorId);
    if (!visitor) {
      return NextResponse.json({ error: "Visitor not found" }, { status: 404 });
    }

    const now = new Date();
    const recentThreshold = new Date(now.getTime() - INACTIVITY_THRESHOLD_MS);

    // Reuse active session if still within the 2-minute window
    const existingActive = await VisitSession.findOne({
      visitorId: visitor._id,
      status: "active",
      lastActivityAt: { $gt: recentThreshold },
    }).sort({ startedAt: -1 });

    if (existingActive) {
      existingActive.lastActivityAt = now;
      await existingActive.save();
      return NextResponse.json({
        sessionId: String(existingActive._id),
        resumed: true,
      });
    }

    await Visitor.findByIdAndUpdate(visitor._id, { lastSeenAt: now });

    const session = await VisitSession.create({
      visitorId: visitor._id,
      startedAt: now,
      lastActivityAt: now,
      status: "active",
      viewedSections: ["hero"],
    });

    return NextResponse.json(
      {
        sessionId: String(session._id),
        resumed: false,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/sessions/start error:", error);
    return NextResponse.json(
      { error: "Failed to start session" },
      { status: 500 }
    );
  }
}
