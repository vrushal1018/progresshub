"use client";

import React, { useState } from "react";
import {
  FileText,
  Sparkles,
  Send,
  Copy,
  Download,
  Loader2,
} from "lucide-react";
import { useToast } from "@/components/Toast";

export default function ReportsTab() {
  const { showToast } = useToast();
  const [range, setRange] = useState<"today" | "7d" | "30d" | "custom">("7d");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [style, setStyle] = useState<"detailed" | "executive">("detailed");
  const [includePrivate, setIncludePrivate] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [sending, setSending] = useState(false);

  const [subject, setSubject] = useState("");
  const [reportBody, setReportBody] = useState("");
  const [recipientsInput, setRecipientsInput] = useState("");
  const [stats, setStats] = useState<{
    completed: number;
    inProgress: number;
    planned: number;
    ongoingProjects: number;
    deliveredProjects: number;
  } | null>(null);

  async function handleGenerate() {
    setGenerating(true);
    try {
      const res = await fetch("/api/reports/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          range,
          fromDate: range === "custom" ? fromDate : undefined,
          toDate: range === "custom" ? toDate : undefined,
          style,
          includePrivate,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Failed to generate report", "error");
        return;
      }
      setSubject(json.subject);
      setReportBody(json.reportBody);
      setStats(json.stats);
      showToast("Progress report generated!", "success");
    } catch {
      showToast("Error generating report", "error");
    } finally {
      setGenerating(false);
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const recipients = recipientsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (recipients.length === 0) {
      showToast("Enter at least one recipient email", "error");
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/reports/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipients, subject, reportBody }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Failed to send report", "error");
        return;
      }
      showToast("Progress report emailed successfully!", "success");
    } catch {
      showToast("Network error sending report", "error");
    } finally {
      setSending(false);
    }
  }

  async function copyReport() {
    if (!reportBody) return;
    await navigator.clipboard.writeText(`${subject}\n\n${reportBody}`);
    showToast("Report copied to clipboard!", "success");
  }

  function downloadReport() {
    if (!reportBody) return;
    const blob = new Blob([`# ${subject}\n\n${reportBody}`], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `progress-report-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Generator Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex items-center gap-2.5">
          <FileText className="w-5 h-5 text-sky-500" />
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Generate Progress Report
            </h2>
            <p className="text-xs text-slate-500">
              Automatically compile your completed, in-progress, and planned work into a shareable report.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Time Period
            </label>
            <select
              value={range}
              onChange={(e) => setRange(e.target.value as typeof range)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="custom">Custom Date Range</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Report Style
            </label>
            <select
              value={style}
              onChange={(e) => setStyle(e.target.value as typeof style)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="detailed">Detailed Breakdown</option>
              <option value="executive">Executive Summary</option>
            </select>
          </div>

          <div className="flex items-end">
            <label className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 w-full cursor-pointer text-sm text-slate-700">
              <input
                type="checkbox"
                checked={includePrivate}
                onChange={(e) => setIncludePrivate(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-500"
              />
              Include Private Updates
            </label>
          </div>
        </div>

        {range === "custom" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                From Date
              </label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                To Date
              </label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm transition cursor-pointer disabled:opacity-60"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generate Report
              </>
            )}
          </button>

          {stats && (
            <div className="hidden md:flex items-center gap-3 text-xs text-slate-500">
              <span>Completed: <strong>{stats.completed}</strong></span>
              <span>In Progress: <strong>{stats.inProgress}</strong></span>
              <span>Planned: <strong>{stats.planned}</strong></span>
            </div>
          )}
        </div>
      </div>

      {/* Preview, Edit & Email Report */}
      <form
        onSubmit={handleSend}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900">
            Report Editor &amp; Email Delivery
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyReport}
              disabled={!reportBody}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy
            </button>
            <button
              type="button"
              onClick={downloadReport}
              disabled={!reportBody}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download .md
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Recipient Email(s) (comma-separated)
          </label>
          <input
            type="text"
            required
            value={recipientsInput}
            onChange={(e) => setRecipientsInput(e.target.value)}
            placeholder="manager@company.com, client@example.com"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Email Subject
          </label>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Progress Report..."
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Report Content (editable before sending)
          </label>
          <textarea
            required
            rows={12}
            value={reportBody}
            onChange={(e) => setReportBody(e.target.value)}
            placeholder="Click 'Generate Report' above to auto-fill from MongoDB, or write your custom progress report here..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={sending || !reportBody}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-50 transition cursor-pointer"
          >
            {sending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Sending Email...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Mail Progress Report
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
