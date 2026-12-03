import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { getAdminFromCookies } from "@/lib/auth";
import { sendProgressReportEmail } from "@/lib/email";
import { z } from "zod";

const sendSchema = z.object({
  recipients: z
    .array(z.string().email("Invalid recipient email"))
    .min(1, "At least one valid recipient email is required")
    .max(10),
  subject: z.string().trim().min(2, "Subject is required").max(200),
  reportBody: z.string().trim().min(10, "Report body is too short").max(15000),
});

export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminFromCookies();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = sendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid email payload" },
        { status: 400 }
      );
    }

    await connectDB();
    const result = await sendProgressReportEmail(parsed.data);

    if (!result.sent) {
      return NextResponse.json(
        { error: result.message || "Failed to send progress report" },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      messageId: result.messageId,
    });
  } catch (error) {
    console.error("POST /api/reports/send error:", error);
    return NextResponse.json(
      { error: "Failed to send progress report" },
      { status: 500 }
    );
  }
}
