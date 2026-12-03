import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { VisitorNote } from "@/models/VisitorNote";
import { getAdminFromCookies, getVisitorFromCookies } from "@/lib/auth";
import { visitorNoteSchema } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const scope = searchParams.get("scope");

    if (scope === "mine") {
      const visitor = await getVisitorFromCookies();
      if (!visitor) {
        return NextResponse.json({ items: [] });
      }
      await connectDB();
      const items = await VisitorNote.find({ visitorId: visitor.visitorId })
        .select("title message projectOrArea status createdAt")
        .sort({ createdAt: -1 })
        .limit(20)
        .lean();
      return NextResponse.json({ items });
    }

    const admin = await getAdminFromCookies();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const items = await VisitorNote.find().sort({ createdAt: -1 }).lean();
    return NextResponse.json({ items });
  } catch (error) {
    console.error("GET /api/visitor-notes error:", error);
    return NextResponse.json(
      { error: "Failed to load visitor notes" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const visitor = await getVisitorFromCookies();
    if (!visitor) {
      return NextResponse.json(
        { error: "Please check in as a visitor first" },
        { status: 401 }
      );
    }

    const rate = checkRateLimit(
      `visitor-note:${visitor.visitorId}`,
      10,
      10 * 60 * 1000
    );
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many submissions. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = visitorNoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    await connectDB();
    const created = await VisitorNote.create({
      visitorId: visitor.visitorId,
      visitorName: visitor.name,
      visitorEmail: visitor.email,
      title: parsed.data.title,
      message: parsed.data.message,
      projectOrArea: parsed.data.projectOrArea || "General",
      status: "new",
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/visitor-notes error:", error);
    return NextResponse.json(
      { error: "Failed to submit note" },
      { status: 500 }
    );
  }
}
