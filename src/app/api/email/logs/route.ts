import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { EmailLog } from "@/models/EmailLog";
import { getAdminFromCookies } from "@/lib/auth";

export async function GET() {
  try {
    const admin = await getAdminFromCookies();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const logs = await EmailLog.find()
      .populate("visitorId", "name email")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return NextResponse.json({ items: logs });
  } catch (error) {
    console.error("GET /api/email/logs error:", error);
    return NextResponse.json(
      { error: "Failed to load email logs" },
      { status: 500 }
    );
  }
}
