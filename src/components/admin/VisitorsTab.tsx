"use client";

import React, { useEffect, useState } from "react";
import {
  Loader2,
  Mail,
  RefreshCw,
  Clock,
  Send,
} from "lucide-react";
import type { IVisitorItem, IVisitSessionItem, IEmailLogItem } from "@/types";
import { useToast } from "@/components/Toast";

function formatDuration(sec?: number) {
  if (!sec || sec <= 0) return "0s";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export default function VisitorsTab() {
  const { showToast } = useToast();
  const [subTab, setSubTab] = useState<"visitors" | "sessions" | "emails">(
    "visitors"
  );
  const [visitors, setVisitors] = useState<IVisitorItem[]>([]);
  const [sessions, setSessions] = useState<IVisitSessionItem[]>([]);
  const [emailLogs, setEmailLogs] = useState<IEmailLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkingInactive, setCheckingInactive] = useState(false);

  async function loadAll() {
    setLoading(true);
    try {
      const [vRes, sRes, eRes] = await Promise.all([
        fetch("/api/visitors", { cache: "no-store" }),
        fetch("/api/sessions", { cache: "no-store" }),
        fetch("/api/email/logs", { cache: "no-store" }),
      ]);
      const [vJson, sJson, eJson] = await Promise.all([
        vRes.json(),
        sRes.json(),
        eRes.json(),
      ]);
      if (vRes.ok) setVisitors(vJson.items || []);
      if (sRes.ok) setSessions(sJson.items || []);
      if (eRes.ok) setEmailLogs(eJson.items || []);
    } catch {
      showToast("Failed to load visitor data", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function runInactivityCheck() {
    setCheckingInactive(true);
    try {
      const res = await fetch("/api/sessions/check-inactive", {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      showToast(
        `Processed ${json.processedCount} inactive session(s)`,
        "success"
      );
      loadAll();
    } catch {
      showToast("Failed to check inactive sessions", "error");
    } finally {
      setCheckingInactive(false);
    }
  }

  async function triggerThankYou(sessionId: string) {
    try {
      const res = await fetch("/api/email/send-thankyou", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      const json = await res.json();
      if (json.status === "sent") {
        showToast("Thank-you email sent!", "success");
      } else {
        showToast(json.message || `Status: ${json.status}`, "info");
      }
      loadAll();
    } catch {
      showToast("Failed to send email", "error");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {[
            { id: "visitors", label: `Visitors (${visitors.length})` },
            { id: "sessions", label: `Sessions (${sessions.length})` },
            { id: "emails", label: `Email Logs (${emailLogs.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id as typeof subTab)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                subTab === tab.id
                  ? "bg-slate-900 text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={runInactivityCheck}
            disabled={checkingInactive}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold transition cursor-pointer disabled:opacity-60"
          >
            <Clock className="w-3.5 h-3.5" />
            {checkingInactive ? "Checking..." : "Process Inactive Sessions"}
          </button>
          <button
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
          Loading records...
        </div>
      ) : subTab === "visitors" ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-3.5 px-5">Visitor</th>
                  <th className="py-3.5 px-4">First Visit</th>
                  <th className="py-3.5 px-4">Last Visit</th>
                  <th className="py-3.5 px-4">Visits</th>
                  <th className="py-3.5 px-4">Last Duration</th>
                  <th className="py-3.5 px-5">Email Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visitors.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-10 text-center text-slate-500"
                    >
                      No visitors registered yet.
                    </td>
                  </tr>
                ) : (
                  visitors.map((v) => (
                    <tr key={v._id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-slate-900">
                          {v.name}
                        </div>
                        <div className="text-xs text-slate-500">{v.email}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {new Date(v.firstSeenAt).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {new Date(v.lastSeenAt).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-800">
                        {v.visitCount}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {formatDuration(v.lastSessionDurationSec)}
                      </td>
                      <td className="py-3.5 px-5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                            v.lastEmailStatus === "sent"
                              ? "bg-emerald-50 text-emerald-700"
                              : v.lastEmailStatus === "failed"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {v.lastEmailStatus || "pending"}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : subTab === "sessions" ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-3.5 px-5">Visitor</th>
                  <th className="py-3.5 px-4">Started</th>
                  <th className="py-3.5 px-4">Duration</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">End Reason</th>
                  <th className="py-3.5 px-5 text-right">Follow-Up</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sessions.map((s) => {
                  const vis =
                    typeof s.visitorId === "object" ? s.visitorId : null;
                  return (
                    <tr key={s._id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-slate-900">
                          {vis?.name || "Visitor"}
                        </div>
                        <div className="text-xs text-slate-500">
                          {vis?.email || ""}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {new Date(s.startedAt).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {formatDuration(s.durationSec)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                            s.status === "active"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500">
                        {s.endReason || "—"}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {s.thankYouSentAt ? (
                          <span className="text-xs font-medium text-emerald-600">
                            Sent
                          </span>
                        ) : (
                          <button
                            onClick={() => triggerThankYou(s._id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 cursor-pointer"
                          >
                            <Send className="w-3 h-3" /> Send Now
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-3.5 px-5">Recipient</th>
                  <th className="py-3.5 px-4">Subject</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Sent / Attempted</th>
                  <th className="py-3.5 px-5 text-right">Retry</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {emailLogs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-10 text-center text-slate-500"
                    >
                      No email logs yet.
                    </td>
                  </tr>
                ) : (
                  emailLogs.map((log) => (
                    <tr key={log._id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-slate-900">
                          {log.recipientEmail}
                        </div>
                        {log.errorMessage && (
                          <div className="text-xs text-rose-600 mt-0.5 max-w-xs truncate">
                            {log.errorMessage}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {log.subject}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                            log.status === "sent"
                              ? "bg-emerald-50 text-emerald-700"
                              : log.status === "failed"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {new Date(
                          log.sentAt || log.createdAt
                        ).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {log.status !== "sent" && (
                          <button
                            onClick={() => triggerThankYou(log.sessionId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                          >
                            <Mail className="w-3 h-3" /> Retry
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
