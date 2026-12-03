import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Visitor } from "@/models/Visitor";
import { getVisitorFromCookies } from "@/lib/auth";

export async function GET() {
  try {
    const tokenPayload = await getVisitorFromCookies();
    if (!tokenPayload) {
      return NextResponse.json({ recognized: false }, { status: 200 });
    }

    await connectDB();
    const visitor = await Visitor.findById(tokenPayload.visitorId)
      .select("name visitCount")
      .lean();

    if (!visitor) {
      return NextResponse.json({ recognized: false }, { status: 200 });
    }

    return NextResponse.json({
      recognized: true,
      visitor: {
        id: String(visitor._id),
        name: visitor.name,
        visitCount: visitor.visitCount,
      },
    });
  } catch (error) {
    console.error("GET /api/visitors/me error:", error);
    return NextResponse.json({ recognized: false }, { status: 200 });
  }
}
