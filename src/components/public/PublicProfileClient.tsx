"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  MapPin,
  Github,
  ExternalLink,
  CheckCircle2,
  Clock,
  Sparkles,
  Calendar,
  Compass,
  Rocket,
  FolderKanban,
  PackageCheck,
  ListTodo,
  Send,
  Loader2,
} from "lucide-react";
import type { IProfileData, IProgressItem, IProjectItem } from "@/types";
import VisitorGateModal from "@/components/public/VisitorGateModal";
import { useToast } from "@/components/Toast";

type ProgressFilter = "all" | "today" | "In Progress" | "Planned" | "Completed";

function isSameDay(isoDate: string, refDate: Date): boolean {
  const d = new Date(isoDate);
  return (
    d.getFullYear() === refDate.getFullYear() &&
    d.getMonth() === refDate.getMonth() &&
    d.getDate() === refDate.getDate()
  );
}

export default function PublicProfileClient({
  profile,
  progressItems,
  projectItems,
  initialVisitor,
}: {
  profile: IProfileData;
  progressItems: IProgressItem[];
  projectItems: IProjectItem[];
  initialVisitor: { id: string; name: string } | null;
}) {
  const { showToast } = useToast();
  const [visitor, setVisitor] = useState(initialVisitor);
  const [progressFilter, setProgressFilter] = useState<ProgressFilter>("all");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteProject, setNoteProject] = useState("General");
  const [noteMessage, setNoteMessage] = useState("");
  const [sendingNote, setSendingNote] = useState(false);
  const [myNotes, setMyNotes] = useState<
    Array<{
      _id: string;
      title: string;
      message: string;
      projectOrArea: string;
      status: "new" | "reviewed" | "converted";
      createdAt: string;
    }>
  >([]);
  const sessionIdRef = useRef<string | null>(null);
  const lastPingRef = useRef<number>(0);

  // Start / resume session once visitor is identified
  useEffect(() => {
    if (!visitor) return;

    let cancelled = false;

    async function startSession() {
      try {
        const res = await fetch("/api/sessions/start", { method: "POST" });
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled && json.sessionId) {
          sessionIdRef.current = json.sessionId;
          lastPingRef.current = Date.now();
        }
      } catch {
        // Ignore transient network errors
      }
    }

    startSession();

    fetch("/api/visitor-notes?scope=mine", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && Array.isArray(data.items)) {
          setMyNotes(data.items);
        }
      })
      .catch(() => null);

    const pingActivity = (section?: string) => {
      const sid = sessionIdRef.current;
      if (!sid) return;
      const now = Date.now();
      if (!section && now - lastPingRef.current < 15000) return;
      lastPingRef.current = now;

      fetch("/api/sessions/activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: sid, section }),
        keepalive: true,
      }).catch(() => null);
    };

    const handleInteraction = () => pingActivity();
    const events = ["scroll", "mousemove", "keydown", "touchstart"];
    events.forEach((ev) =>
      window.addEventListener(ev, handleInteraction, { passive: true })
    );

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        pingActivity();
      }
    }, 45000);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.target.id) {
            pingActivity(entry.target.id);
          }
        }
      },
      { threshold: 0.3 }
    );

    document.querySelectorAll("section[id]").forEach((sec) => {
      observer.observe(sec);
    });

    const sendExitBeacon = (reason: string) => {
      const sid = sessionIdRef.current;
      if (!sid) return;
      const payload = JSON.stringify({ sessionId: sid, reason });
      if (navigator.sendBeacon) {
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon("/api/sessions/exit", blob);
      } else {
        fetch("/api/sessions/exit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        }).catch(() => null);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        pingActivity();
      }
    };

    const handlePageHide = () => {
      sendExitBeacon("browser_exit");
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      cancelled = true;
      clearInterval(interval);
      observer.disconnect();
      events.forEach((ev) => window.removeEventListener(ev, handleInteraction));
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, [visitor]);

  const now = useMemo(() => new Date(), []);

  const todayTasks = useMemo(
    () =>
      progressItems.filter(
        (p) => p.status === "In Progress" || isSameDay(p.date, now)
      ),
    [progressItems, now]
  );

  const upcomingWork = useMemo(
    () => progressItems.filter((p) => p.status === "Planned"),
    [progressItems]
  );

  const ongoingProjects = useMemo(
    () => projectItems.filter((p) => p.status === "Ongoing"),
    [projectItems]
  );

  const deliveredProjects = useMemo(
    () => projectItems.filter((p) => p.status === "Completed"),
    [projectItems]
  );

  const filteredProgress = useMemo(() => {
    if (progressFilter === "all") return progressItems;
    if (progressFilter === "today") return todayTasks;
    return progressItems.filter((p) => p.status === progressFilter);
  }, [progressFilter, progressItems, todayTasks]);

  if (!visitor) {
    return (
      <VisitorGateModal
        ownerName={profile.name}
        onRegistered={(v) => setVisitor(v)}
      />
    );
  }

  async function handleNoteSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSendingNote(true);
    try {
      const res = await fetch("/api/visitor-notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: noteTitle,
          message: noteMessage,
          projectOrArea: noteProject,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Could not send input", "error");
        return;
      }
      showToast(`Sent to ${profile.name}!`, "success");
      if (json.item) {
        setMyNotes((prev) => [json.item, ...prev]);
      }
      setNoteTitle("");
      setNoteMessage("");
      setNoteProject("General");
    } catch {
      showToast("Network error while sending", "error");
    } finally {
      setSendingNote(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-5 py-3.5 flex items-center justify-between">
          <a href="#hero" className="flex items-center gap-2 font-bold text-slate-900">
            <span className="h-7 w-7 rounded-lg bg-slate-900 text-white text-xs flex items-center justify-center font-bold">
              {profile.name.charAt(0)}
            </span>
            <span>{profile.name}&apos;s ProgressHub</span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600">
            <a href="#today" className="hover:text-slate-900 transition">
              Today&apos;s Tasks
            </a>
            <a href="#ongoing-projects" className="hover:text-slate-900 transition">
              Ongoing Projects
            </a>
            <a href="#delivered-projects" className="hover:text-slate-900 transition">
              Delivered
            </a>
            <a href="#roadmap" className="hover:text-slate-900 transition">
              Upcoming Plan
            </a>
            <a href="#progress" className="hover:text-slate-900 transition">
              Work Log
            </a>
          </nav>

          <span className="text-xs font-medium px-3 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
            Welcome, {visitor.name}
          </span>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-8 space-y-12">
        {/* Hero + Live KPI Strip */}
        <section
          id="hero"
          className="bg-slate-950 text-white rounded-3xl p-6 sm:p-10 shadow-xl"
        >
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.name}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-slate-700 shrink-0"
                />
              ) : (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-500 text-slate-950 flex items-center justify-center text-2xl font-extrabold shrink-0">
                  {profile.name.charAt(0)}
                </div>
              )}

              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-semibold">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live Progress Dashboard
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  {profile.name}
                </h1>
                <p className="text-sm font-medium text-sky-300">
                  {profile.headline}
                </p>
              </div>
            </div>

            {profile.location && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 bg-slate-900 px-3 py-2 rounded-xl border border-slate-800">
                <MapPin className="w-3.5 h-3.5 text-sky-400" />
                {profile.location}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-7">
            <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Today&apos;s Tasks
              </div>
              <div className="text-2xl font-bold text-white mt-1">
                {todayTasks.length}
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <FolderKanban className="w-3.5 h-3.5 text-sky-400" />
                Ongoing Projects
              </div>
              <div className="text-2xl font-bold text-white mt-1">
                {ongoingProjects.length}
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <PackageCheck className="w-3.5 h-3.5 text-emerald-400" />
                Projects Delivered
              </div>
              <div className="text-2xl font-bold text-white mt-1">
                {deliveredProjects.length}
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Compass className="w-3.5 h-3.5 text-indigo-400" />
                Upcoming Tasks
              </div>
              <div className="text-2xl font-bold text-white mt-1">
                {upcomingWork.length}
              </div>
            </div>
          </div>
        </section>

        {/* 1. Today's Tasks */}
        <section id="today" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Today&apos;s Tasks
                </h2>
                <p className="text-xs text-slate-500">
                  What is actively being worked on today
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold">
              {todayTasks.length} active
            </span>
          </div>

          {todayTasks.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No tasks logged for today yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {todayTasks.map((task) => (
                <div
                  key={task._id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-sky-600 uppercase tracking-wider">
                      {task.category}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        task.status === "Completed"
                          ? "bg-emerald-50 text-emerald-700"
                          : task.status === "In Progress"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-sky-50 text-sky-700"
                      }`}
                    >
                      {task.status}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900">{task.title}</h3>
                  <p className="text-sm text-slate-600">{task.description}</p>
                  {task.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {task.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 2. Ongoing Projects */}
        <section id="ongoing-projects" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-sky-50 text-sky-600">
                <Rocket className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Ongoing Projects
                </h2>
                <p className="text-xs text-slate-500">
                  Projects currently in active development
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-xs font-bold">
              {ongoingProjects.length} ongoing
            </span>
          </div>

          {ongoingProjects.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No ongoing projects listed right now.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {ongoingProjects.map((project) => (
                <ProjectCard key={project._id} project={project} />
              ))}
            </div>
          )}
        </section>

        {/* 3. Projects Delivered */}
        <section id="delivered-projects" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                <PackageCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Projects Delivered
                </h2>
                <p className="text-xs text-slate-500">
                  Completed and shipped projects
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
              {deliveredProjects.length} delivered
            </span>
          </div>

          {deliveredProjects.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              Delivered projects will appear here.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {deliveredProjects.map((project) => (
                <ProjectCard key={project._id} project={project} />
              ))}
            </div>
          )}
        </section>

        {/* 4. What's Going To Be Done (Upcoming Project & Task List) */}
        <section id="roadmap" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                <ListTodo className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  What&apos;s Going To Be Done Next
                </h2>
                <p className="text-xs text-slate-500">
                  Planned tasks and upcoming deliverables across projects
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold">
              {upcomingWork.length} planned
            </span>
          </div>

          {upcomingWork.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No upcoming planned tasks added yet.
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="divide-y divide-slate-100">
                {upcomingWork.map((item) => (
                  <div
                    key={item._id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[11px] font-bold">
                          {item.category}
                        </span>
                        <span className="text-xs text-slate-400">
                          Target:{" "}
                          {new Date(item.date).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                      <h3 className="font-bold text-slate-900">{item.title}</h3>
                      <p className="text-sm text-slate-600">
                        {item.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {item.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px]"
                        >
                          #{tag}
                        </span>
                      ))}
                      <span className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-semibold">
                        Planned
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 5. Full Daily Progress Timeline */}
        <section id="progress" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-500" />
              <h2 className="text-xl font-bold text-slate-900">
                Full Daily Progress Log
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "all", label: `All (${progressItems.length})` },
                  { id: "today", label: `Today (${todayTasks.length})` },
                  { id: "In Progress", label: "In Progress" },
                  { id: "Planned", label: "Planned" },
                  { id: "Completed", label: "Completed" },
                ] as Array<{ id: ProgressFilter; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setProgressFilter(tab.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    progressFilter === tab.id
                      ? "bg-slate-900 text-white"
                      : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredProgress.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              No updates match this filter yet.
            </div>
          ) : (
            <div className="relative pl-6 border-l-2 border-slate-200 space-y-5">
              {filteredProgress.map((item) => (
                <div key={item._id} className="relative">
                  <span
                    className={`absolute -left-[31px] top-1.5 h-3.5 w-3.5 rounded-full border-2 border-white ${
                      item.status === "Completed"
                        ? "bg-emerald-500"
                        : item.status === "In Progress"
                        ? "bg-amber-500"
                        : "bg-sky-500"
                    }`}
                  />
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-medium text-slate-500">
                        {new Date(item.date).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}{" "}
                        • {item.category}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          item.status === "Completed"
                            ? "bg-emerald-50 text-emerald-700"
                            : item.status === "In Progress"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-sky-50 text-sky-700"
                        }`}
                      >
                        {item.status === "Completed" ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {item.status}
                      </span>
                    </div>
                    <h3 className="font-bold text-slate-900">{item.title}</h3>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                      {item.description}
                    </p>
                    {item.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {item.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px]"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        {/* 6. Drop a Task or Input for Owner */}
        <section
          id="suggest"
          className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs"
        >
          <div className="max-w-2xl space-y-1 mb-5">
            <h2 className="text-xl font-bold text-slate-900">
              Suggest a Task or Leave Input for {profile.name}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Have a feature idea, task request, or feedback? Drop it here and{" "}
              {profile.name} will see it directly in the admin inbox.
            </p>
          </div>

          <form onSubmit={handleNoteSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <input
                  type="text"
                  required
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Task or topic (e.g. Add dark mode to project X)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <select
                  value={noteProject}
                  onChange={(e) => setNoteProject(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="General">General</option>
                  {projectItems.map((proj) => (
                    <option key={proj._id} value={proj.title}>
                      {proj.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <textarea
              required
              rows={3}
              value={noteMessage}
              onChange={(e) => setNoteMessage(e.target.value)}
              placeholder="Write your task details, feedback, or suggestion..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={sendingNote}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-60 transition cursor-pointer"
              >
                {sendingNote ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Send to {profile.name}
                  </>
                )}
              </button>
            </div>
          </form>

          {myNotes.length > 0 && (
            <div className="mt-8 pt-6 border-t border-slate-100 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Your Submitted Inputs ({myNotes.length})
              </h3>
              <div className="space-y-2.5">
                {myNotes.map((n) => (
                  <div
                    key={n._id}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900">
                        {n.title}
                      </div>
                      <div className="text-xs text-slate-500">
                        {n.projectOrArea} •{" "}
                        {new Date(n.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold w-fit shrink-0 ${
                        n.status === "converted"
                          ? "bg-emerald-50 text-emerald-700"
                          : n.status === "reviewed"
                          ? "bg-sky-50 text-sky-700"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {n.status === "converted"
                        ? "Added to Roadmap"
                        : n.status === "reviewed"
                        ? `Reviewed by ${profile.name}`
                        : "Pending Review"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-slate-200 py-8 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} {profile.name} • Live Progress Dashboard on ProgressHub
      </footer>
    </div>
  );
}

function ProjectCard({ project }: { project: IProjectItem }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col">
      {project.coverImage && (
        <img
          src={project.coverImage}
          alt={project.title}
          className="h-44 w-full object-cover bg-slate-100"
        />
      )}
      <div className="p-6 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="text-lg font-bold text-slate-900">{project.title}</h3>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
              project.status === "Completed"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-sky-50 text-sky-700"
            }`}
          >
            {project.status}
          </span>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed mb-4 flex-1">
          {project.description}
        </p>

        {project.techStack.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {project.techStack.map((tech) => (
              <span
                key={tech}
                className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
              >
                {tech}
              </span>
            ))}
          </div>
        )}

        {(project.liveUrl || project.githubUrl) && (
          <div className="pt-3 border-t border-slate-100 flex items-center gap-4 text-xs font-semibold">
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-sky-600 hover:text-sky-700"
              >
                Live Demo <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            {project.githubUrl && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-slate-700 hover:text-slate-900"
              >
                Source Code <Github className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
