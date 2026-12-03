import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Progress } from "@/models/Progress";
import { Project } from "@/models/Project";
import { Profile } from "@/models/Profile";
import { getAdminFromCookies } from "@/lib/auth";
import { z } from "zod";

const generateSchema = z.object({
  range: z.enum(["today", "7d", "30d", "custom"]).default("7d"),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  includePrivate: z.boolean().default(false),
  style: z.enum(["executive", "detailed"]).default("detailed"),
});

export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminFromCookies();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = generateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid parameters" },
        { status: 400 }
      );
    }

    await connectDB();

    const now = new Date();
    let start: Date;
    let end: Date = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59,
      999
    );

    if (parsed.data.range === "today") {
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (parsed.data.range === "7d") {
      start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (parsed.data.range === "30d") {
      start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else {
      start = parsed.data.fromDate
        ? new Date(parsed.data.fromDate)
        : new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      if (parsed.data.toDate) {
        const d = new Date(parsed.data.toDate);
        end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
      }
    }

    const visibilityFilter = parsed.data.includePrivate
      ? {}
      : { visibility: "public" };

    const [updates, projects, profile] = await Promise.all([
      Progress.find({
        ...visibilityFilter,
        date: { $gte: start, $lte: end },
      })
        .sort({ date: -1 })
        .lean(),
      Project.find(visibilityFilter).sort({ createdAt: -1 }).lean(),
      Profile.findOne({
        slug: (process.env.NEXT_PUBLIC_PROFILE_SLUG || "vrushal").toLowerCase(),
      })
        .select("name")
        .lean(),
    ]);

    const ownerName = profile?.name || "Vrushal";
    const completed = updates.filter((u) => u.status === "Completed");
    const inProgress = updates.filter((u) => u.status === "In Progress");
    const planned = updates.filter((u) => u.status === "Planned");
    const ongoingProjects = projects.filter((p) => p.status === "Ongoing");
    const deliveredProjects = projects.filter((p) => p.status === "Completed");

    const rangeLabel = `${start.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    })} – ${end.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })}`;

    const subject = `Progress Report (${rangeLabel}) — ${ownerName}`;

    const lines: string[] = [];
    lines.push(`Progress Report: ${rangeLabel}`);
    lines.push(`Prepared by: ${ownerName}`);
    lines.push("");
    lines.push("Summary:");
    lines.push(`- Completed Tasks: ${completed.length}`);
    lines.push(`- In Progress Tasks: ${inProgress.length}`);
    lines.push(`- Planned / Upcoming Tasks: ${planned.length}`);
    lines.push(`- Ongoing Projects: ${ongoingProjects.length}`);
    lines.push(`- Projects Delivered: ${deliveredProjects.length}`);
    lines.push("");

    const formatList = (
      heading: string,
      items: typeof updates,
      detailed: boolean
    ) => {
      if (items.length === 0) return;
      lines.push(`${heading}:`);
      for (const item of items) {
        const dateStr = new Date(item.date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
        lines.push(`• [${item.category}] ${item.title} (${dateStr})`);
        if (detailed && item.description) {
          lines.push(`  ${item.description}`);
        }
      }
      lines.push("");
    };

    const isDetailed = parsed.data.style === "detailed";
    formatList("Completed Work", completed, isDetailed);
    formatList("Currently In Progress", inProgress, isDetailed);
    formatList("Planned Next", planned, isDetailed);

    if (ongoingProjects.length > 0) {
      lines.push("Ongoing Projects:");
      for (const p of ongoingProjects) {
        lines.push(`• ${p.title}`);
        if (isDetailed && p.description) {
          lines.push(`  ${p.description}`);
        }
      }
      lines.push("");
    }

    if (deliveredProjects.length > 0) {
      lines.push("Delivered Projects:");
      for (const p of deliveredProjects) {
        lines.push(`• ${p.title}`);
      }
      lines.push("");
    }

    lines.push(`Regards,\n${ownerName}`);

    return NextResponse.json({
      subject,
      reportBody: lines.join("\n"),
      stats: {
        completed: completed.length,
        inProgress: inProgress.length,
        planned: planned.length,
        ongoingProjects: ongoingProjects.length,
        deliveredProjects: deliveredProjects.length,
      },
    });
  } catch (error) {
    console.error("POST /api/reports/generate error:", error);
    return NextResponse.json(
      { error: "Failed to generate progress report" },
      { status: 500 }
    );
  }
}
