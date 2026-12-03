"use client";

import React, { useEffect, useState } from "react";
import { Loader2, MailCheck, Repeat, Timer, CalendarDays } from "lucide-react";

interface AnalyticsData {
  overview: {
    todayVisitors: number;
    weeklyVisitors: number;
    monthlyVisitors: number;
    avgVisitDurationSec: number;
    returningVisitors: number;
  };
  emailStats: {
    sent: number;
    failed: number;
    pending: number;
    skipped: number;
  };
  topSections: Array<{ section: string; views: number }>;
  dailyChart: Array<{ date: string; label: string; visits: number }>;
}

export default function AnalyticsTab() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/analytics", { cache: "no-store" });
        const json = await res.json();
        if (res.ok) setData(json);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading || !data) {
    return (
      <div className="py-16 flex items-center justify-center text-slate-500">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        Loading analytics...
      </div>
    );
  }

  const totalEmails =
    data.emailStats.sent +
    data.emailStats.failed +
    data.emailStats.pending +
    data.emailStats.skipped;
  const maxSectionViews = Math.max(
    1,
    ...data.topSections.map((s) => s.views)
  );

  const avgMin = Math.floor(data.overview.avgVisitDurationSec / 60);
  const avgSec = data.overview.avgVisitDurationSec % 60;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <CalendarDays className="w-4 h-4 text-sky-500" /> Daily Visitors
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {data.overview.todayVisitors}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <CalendarDays className="w-4 h-4 text-indigo-500" /> Weekly Visitors
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {data.overview.weeklyVisitors}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <CalendarDays className="w-4 h-4 text-violet-500" /> Monthly Visitors
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {data.overview.monthlyVisitors}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Timer className="w-4 h-4 text-amber-500" /> Avg Visit Duration
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {avgMin}m {avgSec}s
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Repeat className="w-4 h-4 text-emerald-500" /> Returning Visitors
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {data.overview.returningVisitors}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Most Viewed Sections */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-4">
            Most Viewed Profile Sections
          </h3>
          {data.topSections.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No section view data yet.
            </p>
          ) : (
            <div className="space-y-3">
              {data.topSections.map((sec) => (
                <div key={sec.section} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium text-slate-700">
                    <span className="capitalize">{sec.section}</span>
                    <span>{sec.views} views</span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-500 rounded-full"
                      style={{
                        width: `${Math.round(
                          (sec.views / maxSectionViews) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Email Delivery Statistics */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <MailCheck className="w-4 h-4 text-sky-500" />
            <h3 className="text-sm font-bold text-slate-900">
              Email Delivery Statistics
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
              <div className="text-xs font-medium text-emerald-700">Sent</div>
              <div className="text-2xl font-bold text-emerald-900 mt-1">
                {data.emailStats.sent}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-100">
              <div className="text-xs font-medium text-rose-700">Failed</div>
              <div className="text-2xl font-bold text-rose-900 mt-1">
                {data.emailStats.failed}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-100">
              <div className="text-xs font-medium text-amber-700">Pending</div>
              <div className="text-2xl font-bold text-amber-900 mt-1">
                {data.emailStats.pending}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs font-medium text-slate-600">
                Total Logged
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {totalEmails}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
