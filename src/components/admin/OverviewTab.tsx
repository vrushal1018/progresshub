"use client";

import React, { useEffect, useState } from "react";
import {
  Users,
  UserCheck,
  FolderKanban,
  CheckCircle2,
  Clock,
  MailWarning,
  Loader2,
  RefreshCw,
} from "lucide-react";

interface OverviewResponse {
  overview: {
    totalVisitors: number;
    todayVisitors: number;
    totalProjects: number;
    completedTasks: number;
    ongoingTasks: number;
    pendingFollowUps: number;
  };
  dailyChart: Array<{ date: string; label: string; visits: number }>;
  recentSessions: Array<{
    _id: string;
    startedAt: string;
    status: string;
    thankYouSentAt?: string;
    visitorId?: { name?: string; email?: string };
  }>;
  recentProgress: Array<{
    _id: string;
    title: string;
    status: string;
    category: string;
    date: string;
  }>;
}

export default function OverviewTab() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/analytics", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load overview");
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin mr-2" />
        Loading dashboard metrics...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-rose-50 border border-rose-200 text-rose-700 p-6 rounded-2xl flex items-center justify-between">
        <span>{error || "Unable to load overview data."}</span>
        <button
          onClick={load}
          className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  const cards = [
    {
      label: "Total Visitors",
      value: data.overview.totalVisitors,
      icon: Users,
      color: "text-sky-600 bg-sky-50",
    },
    {
      label: "Today's Visitors",
      value: data.overview.todayVisitors,
      icon: UserCheck,
      color: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "Total Projects",
      value: data.overview.totalProjects,
      icon: FolderKanban,
      color: "text-indigo-600 bg-indigo-50",
    },
    {
      label: "Completed Tasks",
      value: data.overview.completedTasks,
      icon: CheckCircle2,
      color: "text-teal-600 bg-teal-50",
    },
    {
      label: "Ongoing Tasks",
      value: data.overview.ongoingTasks,
      icon: Clock,
      color: "text-amber-600 bg-amber-50",
    },
    {
      label: "Pending Follow-ups",
      value: data.overview.pendingFollowUps,
      icon: MailWarning,
      color: "text-rose-600 bg-rose-50",
    },
  ];

  const maxVisits = Math.max(1, ...data.dailyChart.map((d) => d.visits));

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button
          onClick={load}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between shadow-xs"
            >
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {card.label}
                </p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {card.value}
                </p>
              </div>
              <div className={`p-3 rounded-xl ${card.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* 14-day Visitor Chart */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <h2 className="text-sm font-semibold text-slate-900 mb-4">
          Visitor Sessions (Last 14 Days)
        </h2>
        <div className="flex items-end gap-2 h-40 pt-4">
          {data.dailyChart.map((day) => {
            const heightPct = Math.round((day.visits / maxVisits) * 100);
            return (
              <div
                key={day.date}
                className="flex-1 flex flex-col items-center gap-1.5 group"
              >
                <div className="text-[11px] font-medium text-slate-600 opacity-0 group-hover:opacity-100 transition">
                  {day.visits}
                </div>
                <div className="w-full bg-slate-100 rounded-t-md h-28 flex items-end overflow-hidden">
                  <div
                    className="w-full bg-sky-500 rounded-t-md transition-all duration-300"
                    style={{ height: `${Math.max(4, heightPct)}%` }}
                    title={`${day.date}: ${day.visits} visits`}
                  />
                </div>
                <span className="text-[10px] text-slate-400">{day.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Two-column activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Visitor Activity */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">
            Recent Visitor Activity
          </h2>
          {data.recentSessions.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No visitor sessions recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentSessions.map((s) => (
                <div
                  key={s._id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {s.visitorId?.name || "Visitor"}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {s.visitorId?.email || ""} •{" "}
                      {new Date(s.startedAt).toLocaleString()}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                      s.status === "active"
                        ? "bg-emerald-50 text-emerald-700"
                        : s.thankYouSentAt
                        ? "bg-sky-50 text-sky-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {s.status === "active"
                      ? "Active"
                      : s.thankYouSentAt
                      ? "Email Sent"
                      : "Ended"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Daily Progress Overview */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">
            Latest Daily Progress
          </h2>
          {data.recentProgress.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No daily progress updates yet. Add one in the Daily Progress tab!
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentProgress.map((p) => (
                <div
                  key={p._id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {p.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {p.category} • {new Date(p.date).toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                      p.status === "Completed"
                        ? "bg-emerald-50 text-emerald-700"
                        : p.status === "In Progress"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
