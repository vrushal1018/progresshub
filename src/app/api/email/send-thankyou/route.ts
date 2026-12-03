import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { getAdminFromCookies } from "@/lib/auth";
import { sendThankYouEmailForSession } from "@/lib/email";
import { z } from "zod";

const bodySchema = z.object({
  sessionId: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminFromCookies();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "sessionId is required" },
        { status: 400 }
      );
    }

    await connectDB();
    const result = await sendThankYouEmailForSession(parsed.data.sessionId);
    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/email/send-thankyou error:", error);
    return NextResponse.json(
      { error: "Failed to send thank-you email" },
      { status: 500 }
    );
  }
}
