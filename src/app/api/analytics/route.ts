import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Visitor } from "@/models/Visitor";
import { VisitSession } from "@/models/VisitSession";
import { Project } from "@/models/Project";
import { Progress } from "@/models/Progress";
import { EmailLog } from "@/models/EmailLog";
import { getAdminFromCookies } from "@/lib/auth";
import { processInactiveSessions } from "@/lib/session-manager";

export async function GET() {
  try {
    const admin = await getAdminFromCookies();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    // Ensure stale sessions are finalized before computing analytics
    await processInactiveSessions().catch(() => null);

    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
      totalVisitors,
      todayVisitors,
      weeklyVisitors,
      monthlyVisitors,
      returningVisitors,
      totalProjects,
      completedTasks,
      ongoingTasks,
      plannedTasks,
      activeSessions,
      endedSessions,
      emailStatsRaw,
      recentSessions,
      recentProgress,
      allSessionsForSections,
    ] = await Promise.all([
      Visitor.countDocuments(),
      Visitor.countDocuments({ lastSeenAt: { $gte: startOfToday } }),
      Visitor.countDocuments({ lastSeenAt: { $gte: sevenDaysAgo } }),
      Visitor.countDocuments({ lastSeenAt: { $gte: thirtyDaysAgo } }),
      Visitor.countDocuments({ visitCount: { $gt: 1 } }),
      Project.countDocuments(),
      Progress.countDocuments({ status: "Completed" }),
      Progress.countDocuments({ status: "In Progress" }),
      Progress.countDocuments({ status: "Planned" }),
      VisitSession.countDocuments({ status: "active" }),
      VisitSession.find({ status: "ended" })
        .select("startedAt endedAt lastActivityAt thankYouSentAt")
        .lean(),
      EmailLog.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      VisitSession.find()
        .populate("visitorId", "name email")
        .sort({ startedAt: -1 })
        .limit(8)
        .lean(),
      Progress.find().sort({ date: -1, createdAt: -1 }).limit(5).lean(),
      VisitSession.find({ startedAt: { $gte: thirtyDaysAgo } })
        .select("startedAt viewedSections")
        .lean(),
    ]);

    // Pending follow-ups: ended sessions without thankYouSentAt or failed emails
    const pendingFollowUps = endedSessions.filter(
      (s) => !s.thankYouSentAt
    ).length;

    // Average session duration (seconds)
    let totalDurationSec = 0;
    for (const s of endedSessions) {
      const end = s.endedAt
        ? new Date(s.endedAt).getTime()
        : new Date(s.lastActivityAt).getTime();
      totalDurationSec += Math.max(
        0,
        (end - new Date(s.startedAt).getTime()) / 1000
      );
    }
    const avgVisitDurationSec =
      endedSessions.length > 0
        ? Math.round(totalDurationSec / endedSessions.length)
        : 0;

    // Email delivery breakdown
    const emailStats = {
      sent: 0,
      failed: 0,
      pending: 0,
      skipped: 0,
    };
    for (const row of emailStatsRaw) {
      if (row._id in emailStats) {
        emailStats[row._id as keyof typeof emailStats] = row.count;
      }
    }

    // Most viewed sections
    const sectionCounts: Record<string, number> = {};
    const dailyMap: Record<string, number> = {};

    // Initialize last 14 days
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      dailyMap[key] = 0;
    }

    for (const s of allSessionsForSections) {
      const dateKey = new Date(s.startedAt).toISOString().slice(0, 10);
      if (dateKey in dailyMap) {
        dailyMap[dateKey] += 1;
      }
      for (const sec of s.viewedSections || []) {
        sectionCounts[sec] = (sectionCounts[sec] || 0) + 1;
      }
    }

    const topSections = Object.entries(sectionCounts)
      .map(([section, views]) => ({ section, views }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 8);

    const dailyChart = Object.entries(dailyMap).map(([date, visits]) => ({
      date,
      label: date.slice(5),
      visits,
    }));

    return NextResponse.json({
      overview: {
        totalVisitors,
        todayVisitors,
        weeklyVisitors,
        monthlyVisitors,
        returningVisitors,
        totalProjects,
        completedTasks,
        ongoingTasks,
        plannedTasks,
        activeSessions,
        pendingFollowUps,
        avgVisitDurationSec,
      },
      emailStats,
      topSections,
      dailyChart,
      recentSessions,
      recentProgress,
    });
  } catch (error) {
    console.error("GET /api/analytics error:", error);
    return NextResponse.json(
      { error: "Failed to load analytics" },
      { status: 500 }
    );
  }
}
