import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { VisitSession } from "@/models/VisitSession";
import { Visitor } from "@/models/Visitor";
import { getVisitorFromCookies } from "@/lib/auth";
import { sessionActivitySchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const visitorAuth = await getVisitorFromCookies();
    if (!visitorAuth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = sessionActivitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    await connectDB();
    const now = new Date();
    const update: Record<string, unknown> = {
      $set: { lastActivityAt: now },
    };
    if (parsed.data.section) {
      update.$addToSet = { viewedSections: parsed.data.section };
    }

    const updated = await VisitSession.findOneAndUpdate(
      {
        _id: parsed.data.sessionId,
        visitorId: visitorAuth.visitorId,
        status: "active",
      },
      update,
      { new: true }
    );

    if (!updated) {
      return NextResponse.json(
        { error: "Active session not found", ended: true },
        { status: 404 }
      );
    }

    await Visitor.findByIdAndUpdate(visitorAuth.visitorId, { lastSeenAt: now });

    return NextResponse.json({ success: true, lastActivityAt: now });
  } catch (error) {
    console.error("POST /api/sessions/activity error:", error);
    return NextResponse.json(
      { error: "Failed to update activity" },
      { status: 500 }
    );
  }
}
