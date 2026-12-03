import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { VisitorNote } from "@/models/VisitorNote";
import { getAdminFromCookies } from "@/lib/auth";
import { sendVisitorNoteStatusEmail } from "@/lib/email";
import { z } from "zod";

const patchSchema = z.object({
  status: z.enum(["new", "reviewed", "converted"]),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminFromCookies();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    await connectDB();
    const updated = await VisitorNote.findByIdAndUpdate(
      id,
      { status: parsed.data.status },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    let emailSent = false;
    if (
      (parsed.data.status === "reviewed" ||
        parsed.data.status === "converted") &&
      updated.visitorEmail
    ) {
      const emailRes = await sendVisitorNoteStatusEmail({
        visitorName: updated.visitorName,
        recipientEmail: updated.visitorEmail,
        noteTitle: updated.title,
        status: parsed.data.status,
      });
      emailSent = emailRes.sent;
    }

    return NextResponse.json({ item: updated, emailSent });
  } catch (error) {
    console.error("PATCH /api/visitor-notes/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update note" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminFromCookies();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    await connectDB();
    const deleted = await VisitorNote.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/visitor-notes/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete note" },
      { status: 500 }
    );
  }
}
