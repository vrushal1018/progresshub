import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Visitor } from "@/models/Visitor";
import { visitorRegisterSchema } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
import { signVisitorToken, VISITOR_COOKIE_NAME } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";
    const rate = checkRateLimit(`visitor-reg:${ip}`, 10, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many submissions. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = visitorRegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid registration data" },
        { status: 400 }
      );
    }

    await connectDB();
    const now = new Date();
    const email = parsed.data.email.toLowerCase();

    const existing = await Visitor.findOne({ email });
    let visitor;
    if (existing) {
      existing.name = parsed.data.name;
      existing.lastSeenAt = now;
      existing.consentAt = now;
      existing.visitCount += 1;
      visitor = await existing.save();
    } else {
      visitor = await Visitor.create({
        name: parsed.data.name,
        email,
        consentAt: now,
        firstSeenAt: now,
        lastSeenAt: now,
        visitCount: 1,
      });
    }

    const token = await signVisitorToken({
      visitorId: String(visitor._id),
      name: visitor.name,
      email: visitor.email,
    });

    const response = NextResponse.json(
      {
        visitor: {
          id: String(visitor._id),
          name: visitor.name,
          returning: Boolean(existing),
        },
      },
      { status: 201 }
    );

    response.cookies.set(VISITOR_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 days
    });

    return response;
  } catch (error) {
    console.error("POST /api/visitors/register error:", error);
    return NextResponse.json(
      { error: "Failed to register visitor" },
      { status: 500 }
    );
  }
}
