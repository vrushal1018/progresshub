import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Progress } from "@/models/Progress";
import { getAdminFromCookies } from "@/lib/auth";
import { progressSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const scope = searchParams.get("scope");
    const status = searchParams.get("status");
    const category = searchParams.get("category");

    const admin = scope === "admin" ? await getAdminFromCookies() : null;
    const filter: Record<string, unknown> = {};

    if (!admin) {
      filter.visibility = "public";
    }
    if (status && status !== "all") {
      filter.status = status;
    }
    if (category && category !== "all") {
      filter.category = category;
    }

    const items = await Progress.find(filter).sort({ date: -1, createdAt: -1 }).lean();
    return NextResponse.json({ items });
  } catch (error) {
    console.error("GET /api/progress error:", error);
    return NextResponse.json(
      { error: "Failed to load progress updates" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminFromCookies();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = progressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    await connectDB();
    const created = await Progress.create({
      ...parsed.data,
      date: parsed.data.date ? new Date(parsed.data.date) : new Date(),
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/progress error:", error);
    return NextResponse.json(
      { error: "Failed to create progress update" },
      { status: 500 }
    );
  }
}
