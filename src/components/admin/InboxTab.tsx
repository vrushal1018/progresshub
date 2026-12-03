"use client";

import React, { useEffect, useState } from "react";
import {
  Inbox,
  CheckCircle2,
  Trash2,
  Loader2,
  PlusCircle,
  RefreshCw,
} from "lucide-react";
import { useToast } from "@/components/Toast";

interface VisitorNoteItem {
  _id: string;
  visitorName: string;
  visitorEmail?: string;
  title: string;
  message: string;
  projectOrArea: string;
  status: "new" | "reviewed" | "converted";
  createdAt: string;
}

export default function InboxTab() {
  const { showToast } = useToast();
  const [items, setItems] = useState<VisitorNoteItem[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadNotes() {
    setLoading(true);
    try {
      const res = await fetch("/api/visitor-notes", { cache: "no-store" });
      const json = await res.json();
      if (res.ok) setItems(json.items || []);
    } catch {
      showToast("Failed to load visitor inputs", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNotes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function updateStatus(id: string, status: "reviewed" | "converted") {
    try {
      const res = await fetch(`/api/visitor-notes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error();
      setItems((prev) =>
        prev.map((item) => (item._id === id ? { ...item, status } : item))
      );
      showToast(
        json.emailSent
          ? "Updated & visitor notified by email!"
          : "Status updated",
        "success"
      );
    } catch {
      showToast("Failed to update status", "error");
    }
  }

  async function convertToTask(note: VisitorNoteItem) {
    try {
      const res = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: note.title,
          description: `${note.message} (Requested by ${note.visitorName})`,
          category: note.projectOrArea || "Visitor Request",
          status: "Planned",
          visibility: "public",
          tags: ["visitor-request"],
        }),
      });
      if (!res.ok) throw new Error();
      await updateStatus(note._id, "converted");
      showToast("Added to Daily Progress as Planned!", "success");
    } catch {
      showToast("Failed to add to Daily Progress", "error");
    }
  }

  async function deleteNote(id: string) {
    if (!confirm("Delete this visitor input?")) return;
    try {
      const res = await fetch(`/api/visitor-notes/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setItems((prev) => prev.filter((item) => item._id !== id));
      showToast("Deleted", "info");
    } catch {
      showToast("Failed to delete", "error");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Visitor Inputs &amp; Task Suggestions
          </h2>
          <p className="text-xs text-slate-500">
            Tasks, ideas, and notes submitted by visitors on your live progress dashboard.
          </p>
        </div>

        <button
          onClick={loadNotes}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
          Loading visitor inputs...
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
          <Inbox className="w-8 h-8 mx-auto text-slate-300 mb-2" />
          No visitor inputs or task suggestions yet.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((note) => (
            <div
              key={note._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      note.status === "new"
                        ? "bg-sky-50 text-sky-700"
                        : note.status === "converted"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {note.status}
                  </span>
                  <span className="text-xs font-semibold text-indigo-600">
                    {note.projectOrArea}
                  </span>
                  <span className="text-xs text-slate-400">
                    from <strong className="text-slate-700">{note.visitorName}</strong>
                    {note.visitorEmail ? ` (${note.visitorEmail})` : ""} •{" "}
                    {new Date(note.createdAt).toLocaleString()}
                  </span>
                </div>

                <h3 className="font-bold text-slate-900">{note.title}</h3>
                <p className="text-sm text-slate-600">{note.message}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {note.status !== "converted" && (
                  <button
                    onClick={() => convertToTask(note)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    Add to Planned
                  </button>
                )}
                {note.status === "new" && (
                  <button
                    onClick={() => updateStatus(note._id, "reviewed")}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Mark Reviewed
                  </button>
                )}
                <button
                  onClick={() => deleteNote(note._id)}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
