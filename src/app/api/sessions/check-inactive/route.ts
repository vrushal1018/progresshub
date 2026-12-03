import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { getAdminFromCookies } from "@/lib/auth";
import { processInactiveSessions } from "@/lib/session-manager";

async function isAuthorized(request: NextRequest): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
    return true;
  }
  const admin = await getAdminFromCookies();
  return Boolean(admin);
}

async function handleCheck(request: NextRequest) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectDB();
    const result = await processInactiveSessions();
    return NextResponse.json({
      success: true,
      ...result,
      checkedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("check-inactive error:", error);
    return NextResponse.json(
      { error: "Failed to process inactive sessions" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return handleCheck(request);
}

export async function POST(request: NextRequest) {
  return handleCheck(request);
}
