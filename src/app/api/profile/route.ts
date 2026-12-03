import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Profile } from "@/models/Profile";
import { getAdminFromCookies } from "@/lib/auth";
import { profileUpdateSchema } from "@/lib/validation";
import { ensureAdminAndProfileSeeded } from "@/lib/seed";

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    await ensureAdminAndProfileSeeded();

    const { searchParams } = new URL(request.url);
    const slug = (
      searchParams.get("slug") ||
      process.env.NEXT_PUBLIC_PROFILE_SLUG ||
      "vrushal"
    ).toLowerCase();

    const profile = await Profile.findOne({ slug }).lean();
    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const admin = await getAdminFromCookies();
    if (!admin) {
      // Omit private email template settings from public response
      const {
        emailSubjectTemplate: _subj,
        emailBodyTemplate: _body,
        ...publicProfile
      } = profile;
      return NextResponse.json({ profile: publicProfile });
    }

    return NextResponse.json({ profile });
  } catch (error) {
    console.error("GET /api/profile error:", error);
    return NextResponse.json(
      { error: "Failed to load profile" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const admin = await getAdminFromCookies();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid profile data" },
        { status: 400 }
      );
    }

    await connectDB();
    const slug = (process.env.NEXT_PUBLIC_PROFILE_SLUG || "vrushal").toLowerCase();
    const updated = await Profile.findOneAndUpdate(
      { slug },
      { $set: parsed.data },
      { new: true, upsert: true }
    );

    return NextResponse.json({ profile: updated });
  } catch (error) {
    console.error("PUT /api/profile error:", error);
    return NextResponse.json(
      { error: "Failed to update profile" },
      { status: 500 }
    );
  }
}
